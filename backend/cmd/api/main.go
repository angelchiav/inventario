// Package main boots the inventory API: chi router, middleware, and versioned routes.
package main

import (
	"context"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/joho/godotenv"
	apihttp "github.com/inventario/backend/internal/adapters/http"
	"github.com/inventario/backend/internal/adapters/auth"
	"github.com/inventario/backend/internal/adapters/postgres"
	"github.com/inventario/backend/internal/adapters/postgres/sqlc"
	"github.com/inventario/backend/internal/pkg/logger"
	"github.com/jackc/pgx/v5/pgxpool"
)

func main() {
	_ = godotenv.Load("../.env")
	_ = godotenv.Load(".env")

	log := logger.New()
	log.Info().Msg("starting inventory API")

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(apihttp.LoggerContext(log))
	r.Use(middleware.RealIP)
	r.Use(middleware.Recoverer)
	r.Use(apihttp.CORS())
	r.Use(apihttp.RequestLogger(log))

	r.Get("/health", apihttp.HealthHandler)

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal().Msg("DATABASE_URL is not set. Create a .env in the project root (see .env.example) or run: make run-backend")
	}
	pool, err := pgxpool.New(context.Background(), dbURL)
	if err != nil {
		log.Fatal().Err(err).Msg("database connection failed. Is PostgreSQL running? Check DATABASE_URL in .env (e.g. localhost:5434 with Docker or localhost:5432)")
	}
	defer pool.Close()
	queries := sqlc.New(pool)
	userRepo := postgres.NewUserRepository(queries)
	productRepo := postgres.NewProductRepository(queries)
	stockRepo := postgres.NewStockRepository(queries)
	supplierRepo := postgres.NewSupplierRepository(queries)
	poRepo := postgres.NewPurchaseOrderRepository(queries)
	saleRepo := postgres.NewSaleRepository(queries)
	clientRepo := postgres.NewClientRepository(queries)
	expenseRepo := postgres.NewExpenseRepository(queries)
	reportRepo := postgres.NewReportRepository(queries)
	txRunner := postgres.NewTxRunner(pool)
	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		jwtSecret = "dev-secret-change-in-production"
	}
	jwtIssuer := os.Getenv("JWT_ISSUER")
	if jwtIssuer == "" {
		jwtIssuer = "inventario-api"
	}
	issuer := auth.NewIssuer(jwtSecret, jwtIssuer, 24*time.Hour)
	log.Info().Msg("mounting API routes")
	apihttp.MountV1(r, apihttp.RouteDeps{
		UserRepo:     userRepo,
		ProductRepo:  productRepo,
		StockRepo:    stockRepo,
		SupplierRepo: supplierRepo,
		PORepo:       poRepo,
		SaleRepo:     saleRepo,
		ClientRepo:   clientRepo,
		ExpenseRepo:  expenseRepo,
		ReportRepo:   reportRepo,
		TxRunner:     txRunner,
		JWT:          issuer,
	})
	log.Info().Msg("API routes mounted")

	port := os.Getenv("API_PORT")
	if port == "" {
		port = "8080"
	}
	addr := "0.0.0.0:" + port

	srv := &http.Server{Addr: addr, Handler: r} //nolint:gosec
	go func() {
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal().Err(err).Msg("server failed")
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Info().Msg("shutting down server")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Error().Err(err).Msg("server shutdown error")
	}
	log.Info().Msg("server stopped")
}
