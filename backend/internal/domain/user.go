package domain

import "github.com/google/uuid"

// Role represents user authorization level.
type Role string

const (
	RoleAdmin     Role = "admin"
	RoleOperador  Role = "operador"
	RoleLectura   Role = "lectura"
)

// User is the aggregate root for authentication and authorization.
type User struct {
	ID           uuid.UUID
	Email        string
	PasswordHash string
	Role         Role
}

// CanWrite returns true if the user can create/update/delete (not read-only).
func (u User) CanWrite() bool {
	return u.Role == RoleAdmin || u.Role == RoleOperador
}

// IsAdmin returns true for admin role (e.g. user management).
func (u User) IsAdmin() bool {
	return u.Role == RoleAdmin
}
