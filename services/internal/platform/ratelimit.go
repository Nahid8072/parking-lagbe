package platform

import (
	"context"
	"time"

	"github.com/redis/go-redis/v9"
)

var hit = redis.NewScript(`
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return n`)

// Allow counts in Redis, so the limit holds across every replica.
// If Redis is down the request is allowed: a limiter must not take the API down.
func Allow(ctx context.Context, rdb *redis.Client, key string, limit int64, window time.Duration) bool {
	ctx, cancel := context.WithTimeout(ctx, 250*time.Millisecond)
	defer cancel()
	n, err := hit.Run(ctx, rdb, []string{"rl:" + key}, window.Milliseconds()).Int64()
	return err != nil || n <= limit
}
