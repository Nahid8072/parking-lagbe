package auth

import (
	"context"
	"net/http"
	"strings"

	"github.com/MicahParks/keyfunc/v3"
	"github.com/golang-jwt/jwt/v5"

	"parkinglagbe/internal/platform"
)

type Claims struct {
	UserRole string `json:"user_role"` // added by account.access_token_hook
	jwt.RegisteredClaims
}

type User struct{ ID, Role string }

type ctxKey struct{}

func From(ctx context.Context) User { u, _ := ctx.Value(ctxKey{}).(User); return u }

// UserID is the signed-in user of this request.
func UserID(r *http.Request) string { return From(r.Context()).ID }

// Middleware checks the Supabase access token against the project's public keys.
// supabaseURL looks like https://<project-ref>.supabase.co
// jwksURL may be empty. It is for local containers, which must fetch the keys from a
// different address than the one written in the token.
func Middleware(ctx context.Context, supabaseURL, jwksURL string) (func(http.Handler) http.Handler, error) {
	issuer := supabaseURL + "/auth/v1"
	if jwksURL == "" {
		jwksURL = issuer + "/.well-known/jwks.json"
	}
	keys, err := keyfunc.NewDefaultCtx(ctx, []string{jwksURL})
	if err != nil {
		return nil, err
	}
	parser := jwt.NewParser(
		jwt.WithValidMethods([]string{"ES256", "RS256"}), // never accept HS256 or "none"
		jwt.WithIssuer(issuer),
		jwt.WithAudience("authenticated"),
		jwt.WithExpirationRequired(),
	)
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			raw, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
			var c Claims
			if ok {
				_, err := parser.ParseWithClaims(raw, &c, keys.Keyfunc)
				ok = err == nil && c.Subject != "" && c.UserRole != "suspended"
			}
			if !ok {
				platform.Unauthenticated.Write(w)
				return
			}
			next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), ctxKey{}, User{c.Subject, c.UserRole})))
		})
	}, nil
}

func RequireRole(role string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if From(r.Context()).Role != role {
				platform.Forbidden.Write(w)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
