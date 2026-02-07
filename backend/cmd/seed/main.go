// Package main seeds the database with an initial admin user when SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are set.
// Usage: SEED_ADMIN_EMAIL=admin@example.com SEED_ADMIN_PASSWORD=secret go run ./cmd/seed
package main

import (
	"context"
	"fmt"
	"os"

	"github.com/inventario/backend/internal/adapters/auth"
	"github.com/inventario/backend/internal/adapters/postgres"
	"github.com/inventario/backend/internal/adapters/postgres/sqlc"
	"github.com/inventario/backend/internal/domain"
	"github.com/jackc/pgx/v5/pgxpool"
)

func main() {
	ctx := context.Background()
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://inventario:inventario_secret@localhost:5434/inventario?sslmode=disable"
	}
	email := os.Getenv("SEED_ADMIN_EMAIL")
	password := os.Getenv("SEED_ADMIN_PASSWORD")
	if email == "" || password == "" {
		fmt.Println("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create an admin user.")
		os.Exit(0)
		return
	}
	pool, err := pgxpool.New(ctx, dbURL)
	if err != nil {
		fmt.Fprintf(os.Stderr, "database: %v\n", err)
		os.Exit(1)
	}
	defer pool.Close()
	queries := sqlc.New(pool)
	userRepo := postgres.NewUserRepository(queries)
	existing, _ := userRepo.GetByEmail(ctx, email)
	if existing != nil {
		fmt.Println("User already exists:", email)
		return
	}
	hash, err := auth.HashPassword(password)
	if err != nil {
		fmt.Fprintf(os.Stderr, "hash: %v\n", err)
		os.Exit(1)
	}
	u, err := userRepo.Create(ctx, email, hash, domain.RoleAdmin)
	if err != nil {
		fmt.Fprintf(os.Stderr, "create user: %v\n", err)
		os.Exit(1)
	}
	fmt.Printf("Admin user created: %s (id: %s)\n", u.Email, u.ID)
}
