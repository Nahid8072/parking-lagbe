package platform

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

const Stream = "events"

// RelayOutbox moves committed events from <schema>.outbox to the Redis stream.
// Every replica may run it: SKIP LOCKED gives each one different rows.
// Delivery is at least once, so consumers must tolerate repeats.
func RelayOutbox(ctx context.Context, db *pgxpool.Pool, rdb *redis.Client, schema string) error {
	table := pgx.Identifier{schema, "outbox"}.Sanitize()
	return pgx.BeginFunc(ctx, db, func(tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `select id, topic, payload::text from `+table+`
			where published_at is null order by id limit 100 for update skip locked`)
		if err != nil {
			return err
		}
		type event struct {
			ID             int64
			Topic, Payload string
		}
		events, err := pgx.CollectRows(rows, pgx.RowToStructByPos[event])
		if err != nil {
			return err
		}
		for _, e := range events {
			if err := rdb.XAdd(ctx, &redis.XAddArgs{
				Stream: Stream, MaxLen: 100_000, Approx: true,
				Values: map[string]any{"id": fmt.Sprintf("%s:%d", schema, e.ID), "topic": e.Topic, "payload": e.Payload},
			}).Err(); err != nil {
				return err // the transaction rolls back and the next run retries
			}
			if _, err := tx.Exec(ctx, `update `+table+` set published_at = now() where id = $1`, e.ID); err != nil {
				return err
			}
		}
		return nil
	})
}

type Handler func(ctx context.Context, topic string, payload []byte) error

// Consume reads the stream as one member of a consumer group. The group name is
// the service name, so each event reaches every service once, on any replica.
func Consume(ctx context.Context, rdb *redis.Client, group, consumer string, h Handler) error {
	if err := rdb.XGroupCreateMkStream(ctx, Stream, group, "0").Err(); err != nil && !strings.HasPrefix(err.Error(), "BUSYGROUP") {
		return err
	}
	handle := func(msgs []redis.XMessage) {
		for _, m := range msgs {
			topic, _ := m.Values["topic"].(string)
			payload, _ := m.Values["payload"].(string)
			if err := h(ctx, topic, []byte(payload)); err != nil {
				slog.Error("event failed, will be retried", "group", group, "topic", topic, "id", m.ID, "err", err)
				continue // not acknowledged, so XAutoClaim picks it up again
			}
			rdb.XAck(ctx, Stream, group, m.ID)
		}
	}
	for ctx.Err() == nil {
		// Take over events that a crashed or failing replica left unacknowledged.
		if msgs, _, err := rdb.XAutoClaim(ctx, &redis.XAutoClaimArgs{
			Stream: Stream, Group: group, Consumer: consumer, MinIdle: 30 * time.Second, Start: "0", Count: 50,
		}).Result(); err == nil {
			handle(msgs)
		}
		res, err := rdb.XReadGroup(ctx, &redis.XReadGroupArgs{
			Group: group, Consumer: consumer, Streams: []string{Stream, ">"}, Count: 50, Block: 5 * time.Second,
		}).Result()
		if errors.Is(err, redis.Nil) {
			continue
		}
		if err != nil {
			// Redis is down, or it came back empty and the group is gone. The caller
			// tries again, which creates the group anew.
			return err
		}
		for _, s := range res {
			handle(s.Messages)
		}
	}
	return ctx.Err()
}
