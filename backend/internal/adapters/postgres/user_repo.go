package postgres

import (
	"context"
	"errors"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/adapters/postgres/sqlc"
	"github.com/inventario/backend/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

// UserRepository implements ports.UserRepository using sqlc and pgx.
// When RunInTx is used elsewhere, queriesFor(ctx) uses the tx from context for the same transaction.
type UserRepository struct {
	queries *sqlc.Queries
}

// NewUserRepository returns a UserRepository that uses the given Queries (from pool).
// When RunInTx is used, queriesFor(ctx) uses the tx from context.
func NewUserRepository(queries *sqlc.Queries) *UserRepository {
	return &UserRepository{queries: queries}
}

// queriesFor returns Queries for this context: tx if present, else default pool.
func (r *UserRepository) queriesFor(ctx context.Context) *sqlc.Queries {
	if tx, ok := TxFromContext(ctx); ok {
		return sqlc.New(tx)
	}
	return r.queries
}

func roleToDomain(role string) domain.Role {
	switch role {
	case "admin":
		return domain.RoleAdmin
	case "operador":
		return domain.RoleOperador
	case "lectura":
		return domain.RoleLectura
	}
	return domain.RoleLectura
}

func userRowToDomain(row sqlc.User) *domain.User {
	return &domain.User{
		ID:           pgtypeToUUID(row.ID),
		Email:        row.Email,
		PasswordHash: row.PasswordHash,
		Role:         roleToDomain(row.Role),
	}
}

func (r *UserRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	row, err := r.queriesFor(ctx).GetUserByID(ctx, uuidToPgtype(id))
	if err != nil {
		if isPgNoRows(err) {
			return nil, nil
		}
		return nil, err
	}
	return userRowToDomain(row), nil
}

func (r *UserRepository) GetByEmail(ctx context.Context, email string) (*domain.User, error) {
	row, err := r.queriesFor(ctx).GetUserByEmail(ctx, email)
	if err != nil {
		if isPgNoRows(err) {
			return nil, nil
		}
		return nil, err
	}
	return userRowToDomain(row), nil
}

func (r *UserRepository) List(ctx context.Context) ([]domain.User, error) {
	rows, err := r.queriesFor(ctx).ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]domain.User, 0, len(rows))
	for _, row := range rows {
		out = append(out, domain.User{
			ID:    pgtypeToUUID(row.ID),
			Email: row.Email,
			Role:  roleToDomain(row.Role),
		})
	}
	return out, nil
}

func (r *UserRepository) Create(ctx context.Context, email, passwordHash string, role domain.Role) (*domain.User, error) {
	row, err := r.queriesFor(ctx).CreateUser(ctx, sqlc.CreateUserParams{
		Email:        email,
		PasswordHash: passwordHash,
		Role:         string(role),
	})
	if err != nil {
		return nil, err
	}
	return &domain.User{
		ID:    pgtypeToUUID(row.ID),
		Email: row.Email,
		Role:  roleToDomain(row.Role),
	}, nil
}

func (r *UserRepository) Update(ctx context.Context, id uuid.UUID, email *string, passwordHash *string, role *domain.Role) error {
	arg := sqlc.UpdateUserParams{ID: uuidToPgtype(id)}
	if email != nil {
		arg.Email = pgtype.Text{String: *email, Valid: true}
	}
	if passwordHash != nil {
		arg.PasswordHash = pgtype.Text{String: *passwordHash, Valid: true}
	}
	if role != nil {
		arg.Role = pgtype.Text{String: string(*role), Valid: true}
	}
	_, err := r.queriesFor(ctx).UpdateUser(ctx, arg)
	return err
}

func (r *UserRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.queriesFor(ctx).DeleteUser(ctx, uuidToPgtype(id))
}

func isPgNoRows(err error) bool {
	return errors.Is(err, pgx.ErrNoRows)
}
