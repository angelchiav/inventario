package app

import (
	"context"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
	"github.com/inventario/backend/internal/pkg/validator"
)

// CreateProduct creates a new product (scoped by user); validates SKU and name. If initialStock > 0, creates an adjustment movement.
func CreateProduct(ctx context.Context, productRepo ports.ProductRepository, stockRepo ports.StockRepository, userID uuid.UUID, p domain.Product, initialStock float64) (*domain.Product, error) {
	if !validator.StringNonEmpty(p.SKU) || !validator.StringNonEmpty(p.Name) {
		return nil, apperr.NewValidation("sku and name are required", nil)
	}
	existing, _ := productRepo.GetBySKU(ctx, userID, p.SKU)
	if existing != nil {
		return nil, apperr.NewConflict("product with this SKU already exists")
	}
	if p.Unit == "" {
		p.Unit = "unit"
	}
	created, err := productRepo.Create(ctx, userID, p)
	if err != nil {
		return nil, err
	}
	if initialStock > 0 {
		m := domain.StockMovement{
			ProductID: created.ID,
			Type:      domain.MovementAdjustment,
			Quantity:  initialStock,
		}
		if err := stockRepo.CreateMovement(ctx, m); err != nil {
			return created, err // return product but report movement error
		}
	}
	return created, nil
}

// GetProduct returns a product by ID (scoped by user); returns not-found if missing.
func GetProduct(ctx context.Context, productRepo ports.ProductRepository, userID, id uuid.UUID) (*domain.Product, error) {
	p, err := productRepo.GetByID(ctx, userID, id)
	if err != nil {
		return nil, apperr.NewInternal("get product", err)
	}
	if p == nil {
		return nil, apperr.NewNotFound("product not found")
	}
	return p, nil
}

// ListProducts returns products with optional name and SKU filters (scoped by user).
func ListProducts(ctx context.Context, productRepo ports.ProductRepository, userID uuid.UUID, nameFilter, skuFilter *string) ([]domain.Product, error) {
	return productRepo.List(ctx, userID, nameFilter, skuFilter)
}

// UpdateProduct updates a product (scoped by user); validates and checks SKU uniqueness if changed.
func UpdateProduct(ctx context.Context, productRepo ports.ProductRepository, userID uuid.UUID, p domain.Product) error {
	if !validator.StringNonEmpty(p.SKU) || !validator.StringNonEmpty(p.Name) {
		return apperr.NewValidation("sku and name are required", nil)
	}
	existing, _ := productRepo.GetByID(ctx, userID, p.ID)
	if existing == nil {
		return apperr.NewNotFound("product not found")
	}
	if existing.SKU != p.SKU {
		bySKU, _ := productRepo.GetBySKU(ctx, userID, p.SKU)
		if bySKU != nil {
			return apperr.NewConflict("product with this SKU already exists")
		}
	}
	return productRepo.Update(ctx, userID, p)
}

// DeleteProduct deletes a product by ID (scoped by user).
func DeleteProduct(ctx context.Context, productRepo ports.ProductRepository, userID, id uuid.UUID) error {
	existing, _ := productRepo.GetByID(ctx, userID, id)
	if existing == nil {
		return apperr.NewNotFound("product not found")
	}
	return productRepo.Delete(ctx, userID, id)
}

// GetProductStock returns current stock (sum of movements) for a product.
func GetProductStock(ctx context.Context, stockRepo ports.StockRepository, productID uuid.UUID) (float64, error) {
	return stockRepo.GetCurrentStock(ctx, productID)
}

// ListProductMovements returns the movement history for a product (audit trail).
func ListProductMovements(ctx context.Context, stockRepo ports.StockRepository, productID uuid.UUID, limit, offset int) ([]domain.StockMovement, error) {
	if limit <= 0 {
		limit = 50
	}
	if limit > 100 {
		limit = 100
	}
	return stockRepo.ListMovementsByProduct(ctx, productID, limit, offset)
}

// CreateStockAdjustment records a manual stock adjustment (type adjustment or return); used for corrections (scoped by user).
func CreateStockAdjustment(ctx context.Context, productRepo ports.ProductRepository, stockRepo ports.StockRepository, userID uuid.UUID, productID uuid.UUID, quantity float64, movementType domain.MovementType) error {
	if movementType != domain.MovementAdjustment && movementType != domain.MovementReturn {
		return apperr.NewValidation("only adjustment or return allowed for manual movements", nil)
	}
	_, err := productRepo.GetByID(ctx, userID, productID)
	if err != nil || productID == uuid.Nil {
		return apperr.NewNotFound("product not found")
	}
	uid := &userID
	m := domain.StockMovement{
		ProductID: productID,
		Type:      movementType,
		Quantity:  quantity,
		UserID:    uid,
	}
	return stockRepo.CreateMovement(ctx, m)
}
