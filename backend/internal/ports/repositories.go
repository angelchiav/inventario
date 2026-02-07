package ports

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/domain"
)

// TxRunner runs a function inside a database transaction; used for confirm/cancel PO and register sale.
type TxRunner interface {
	RunInTx(ctx context.Context, fn func(ctx context.Context) error) error
}

// UserRepository persists and retrieves users.
type UserRepository interface {
	GetByID(ctx context.Context, id uuid.UUID) (*domain.User, error)
	GetByEmail(ctx context.Context, email string) (*domain.User, error)
	List(ctx context.Context) ([]domain.User, error)
	Create(ctx context.Context, email, passwordHash string, role domain.Role) (*domain.User, error)
	Update(ctx context.Context, id uuid.UUID, email *string, passwordHash *string, role *domain.Role) error
	Delete(ctx context.Context, id uuid.UUID) error
}

// ProductRepository persists and retrieves products (scoped by user).
type ProductRepository interface {
	GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.Product, error)
	GetBySKU(ctx context.Context, userID uuid.UUID, sku string) (*domain.Product, error)
	List(ctx context.Context, userID uuid.UUID, nameFilter, skuFilter *string) ([]domain.Product, error)
	Create(ctx context.Context, userID uuid.UUID, p domain.Product) (*domain.Product, error)
	Update(ctx context.Context, userID uuid.UUID, p domain.Product) error
	Delete(ctx context.Context, userID, id uuid.UUID) error
}

// StockRepository records and queries stock movements; current stock is derived from sum of movements.
type StockRepository interface {
	CreateMovement(ctx context.Context, m domain.StockMovement) error
	GetCurrentStock(ctx context.Context, productID uuid.UUID) (float64, error)
	ListMovementsByProduct(ctx context.Context, productID uuid.UUID, limit, offset int) ([]domain.StockMovement, error)
}

// SupplierRepository persists and retrieves suppliers (scoped by user).
type SupplierRepository interface {
	GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.Supplier, error)
	List(ctx context.Context, userID uuid.UUID) ([]domain.Supplier, error)
	Create(ctx context.Context, userID uuid.UUID, s domain.Supplier) (*domain.Supplier, error)
	Update(ctx context.Context, userID uuid.UUID, s domain.Supplier) error
	Delete(ctx context.Context, userID, id uuid.UUID) error
}

// ClientRepository persists clients (customers) with full contact data (scoped by user).
type ClientRepository interface {
	List(ctx context.Context, userID uuid.UUID, filterQ, filterEmail, filterPhone string) ([]domain.Client, error)
	GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.Client, error)
	Create(ctx context.Context, userID uuid.UUID, c domain.Client) (*domain.Client, error)
	Update(ctx context.Context, userID uuid.UUID, c domain.Client) error
	ListClientNames(ctx context.Context, userID uuid.UUID) ([]string, error)
}

// PurchaseOrderRepository persists purchase orders and items (scoped by user).
type PurchaseOrderRepository interface {
	GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.PurchaseOrder, error)
	List(ctx context.Context, userID uuid.UUID, status *string) ([]domain.PurchaseOrder, error)
	Create(ctx context.Context, userID uuid.UUID, supplierID uuid.UUID) (*domain.PurchaseOrder, error)
	UpdateStatus(ctx context.Context, userID uuid.UUID, id uuid.UUID, status domain.PurchaseOrderStatus) error
	UpdateTotal(ctx context.Context, userID uuid.UUID, id uuid.UUID, total float64) error
	GetItems(ctx context.Context, userID uuid.UUID, orderID uuid.UUID) ([]domain.PurchaseOrderItem, error)
	AddItem(ctx context.Context, orderID uuid.UUID, productID uuid.UUID, quantity, unitPrice float64) error
	DeleteItems(ctx context.Context, userID uuid.UUID, orderID uuid.UUID) error
}

// SaleRepository persists sales and items; supports transaction for register sale.
// SaleItemWithProduct is a sale item with product SKU and name (for reports).
type SaleItemWithProduct struct {
	ProductID   uuid.UUID
	ProductSKU  string
	ProductName string
	Quantity    float64
	UnitPrice   float64
}

type SaleRepository interface {
	GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.Sale, error)
	List(ctx context.Context, userID uuid.UUID, from, to *time.Time) ([]domain.Sale, error)
	Create(ctx context.Context, userID uuid.UUID, clientName *string, total float64) (*domain.Sale, error)
	AddItem(ctx context.Context, saleID uuid.UUID, productID uuid.UUID, quantity, unitPrice float64) error
	ListSalesByClientName(ctx context.Context, userID uuid.UUID, clientName string) ([]domain.Sale, error)
	GetSaleItemsWithProduct(ctx context.Context, saleID uuid.UUID) ([]SaleItemWithProduct, error)
}

// ExpenseRepository persists expenses for reporting (scoped by user).
type ExpenseRepository interface {
	GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.Expense, error)
	List(ctx context.Context, userID uuid.UUID, from, to *time.Time, typeFilter *domain.ExpenseType) ([]domain.Expense, error)
	Create(ctx context.Context, userID uuid.UUID, e domain.Expense) (*domain.Expense, error)
	Update(ctx context.Context, userID uuid.UUID, e domain.Expense) error
	Delete(ctx context.Context, userID, id uuid.UUID) error
}

// ReportRepository provides read-only aggregated data for reports (scoped by user).
type ReportRepository interface {
	PurchasesMonthly(ctx context.Context, userID uuid.UUID, from, to time.Time) (float64, error)
	SalesMonthly(ctx context.Context, userID uuid.UUID, from, to time.Time) (float64, error)
	ExpensesByPeriod(ctx context.Context, userID uuid.UUID, from, to time.Time, typeFilter *domain.ExpenseType) (float64, error)
	TopProducts(ctx context.Context, userID uuid.UUID, from, to time.Time, limit int) ([]domain.ReportTopProductRow, error)
	LowStock(ctx context.Context, userID uuid.UUID) ([]domain.ReportLowStockRow, error)
	EvolutionMonthly(ctx context.Context, userID uuid.UUID, from, to time.Time) ([]domain.ReportEvolutionRow, error)
}
