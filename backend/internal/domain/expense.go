package domain

import (
	"time"

	"github.com/google/uuid"
)

// ExpenseType for reporting: rent, salary, supplier, misc.
type ExpenseType string

const (
	ExpenseRent     ExpenseType = "rent"
	ExpenseSalary   ExpenseType = "salary"
	ExpenseSupplier ExpenseType = "supplier"
	ExpenseMisc     ExpenseType = "misc"
)

// Expense is a cost entry for financial reports.
type Expense struct {
	ID          uuid.UUID
	Type        ExpenseType
	Amount      float64
	Description *string
	Period      time.Time
	CreatedAt   time.Time
}
