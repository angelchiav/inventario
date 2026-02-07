package http

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/inventario/backend/internal/adapters/auth"
	"github.com/inventario/backend/internal/ports"
)

// asHandlerFunc wraps an http.Handler so chi accepts it where HandlerFunc is required.
func asHandlerFunc(h http.Handler) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) { h.ServeHTTP(w, r) }
}

// RouteDeps holds dependencies for mounting API routes.
type RouteDeps struct {
	UserRepo     ports.UserRepository
	ProductRepo  ports.ProductRepository
	StockRepo    ports.StockRepository
	SupplierRepo ports.SupplierRepository
	PORepo       ports.PurchaseOrderRepository
	SaleRepo     ports.SaleRepository
	ClientRepo   ports.ClientRepository
	ExpenseRepo  ports.ExpenseRepository
	ReportRepo   ports.ReportRepository
	TxRunner     ports.TxRunner
	JWT          *auth.Issuer
}

// MountV1 mounts /api/v1 routes: login (public), me and products (auth + write where needed).
func MountV1(r chi.Router, deps RouteDeps) {
	r.Route("/api/v1", func(r chi.Router) {
		// Login and register are public
		r.Post("/login", LoginHandler(deps.UserRepo, deps.JWT))
		r.Post("/register", RegisterHandler(deps.UserRepo, deps.JWT))

		r.Group(func(r chi.Router) {
			r.Use(AuthMiddleware(deps.JWT, deps.UserRepo))
			r.Use(RequireAuth)
			r.Get("/me", MeHandler)

			userHandlers := &UserHandlers{UserRepo: deps.UserRepo}
			r.Get("/users", asHandlerFunc(RequireRoleAdmin(http.HandlerFunc(userHandlers.ListUsers))))
			r.Post("/users", asHandlerFunc(RequireRoleAdmin(http.HandlerFunc(userHandlers.CreateUser))))
			r.Get("/users/{id}", asHandlerFunc(RequireRoleAdmin(http.HandlerFunc(userHandlers.GetUser))))
			r.Put("/users/{id}", asHandlerFunc(RequireRoleAdmin(http.HandlerFunc(userHandlers.UpdateUser))))
			r.Delete("/users/{id}", asHandlerFunc(RequireRoleAdmin(http.HandlerFunc(userHandlers.DeleteUser))))
		})

		// Products and stock: require auth; write operations require write role.
		productHandlers := &ProductHandlers{ProductRepo: deps.ProductRepo, StockRepo: deps.StockRepo}
		stockHandlers := &StockHandlers{ProductRepo: deps.ProductRepo, StockRepo: deps.StockRepo}
		r.Group(func(r chi.Router) {
			r.Use(AuthMiddleware(deps.JWT, deps.UserRepo))
			r.Use(RequireAuth)
			r.Get("/products", productHandlers.ListProducts)
			r.Post("/products", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(productHandlers.CreateProduct))))
			r.Get("/products/{id}", productHandlers.GetProduct)
			r.Put("/products/{id}", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(productHandlers.UpdateProduct))))
			r.Delete("/products/{id}", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(productHandlers.DeleteProduct))))
			r.Get("/products/{id}/stock", productHandlers.GetProductStock)
			r.Get("/products/{id}/movements", productHandlers.ListProductMovements)
			r.Post("/stock/movements", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(stockHandlers.CreateStockMovement))))

			supplierHandlers := &SupplierHandlers{SupplierRepo: deps.SupplierRepo}
			r.Get("/suppliers", supplierHandlers.ListSuppliers)
			r.Post("/suppliers", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(supplierHandlers.CreateSupplier))))
			r.Get("/suppliers/{id}", supplierHandlers.GetSupplier)
			r.Put("/suppliers/{id}", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(supplierHandlers.UpdateSupplier))))
			r.Delete("/suppliers/{id}", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(supplierHandlers.DeleteSupplier))))

			poHandlers := &PurchaseOrderHandlers{PORepo: deps.PORepo, StockRepo: deps.StockRepo, TxRunner: deps.TxRunner}
			r.Get("/purchase-orders", poHandlers.ListPurchaseOrders)
			r.Post("/purchase-orders", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(poHandlers.CreatePurchaseOrder))))
			r.Get("/purchase-orders/{id}", poHandlers.GetPurchaseOrder)
			r.Post("/purchase-orders/{id}/items", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(poHandlers.AddPurchaseOrderItem))))
			r.Post("/purchase-orders/{id}/confirm", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(poHandlers.ConfirmPurchaseOrder))))
			r.Post("/purchase-orders/{id}/receive", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(poHandlers.ReceivePurchaseOrder))))
			r.Post("/purchase-orders/{id}/cancel", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(poHandlers.CancelPurchaseOrder))))

			saleHandlers := &SaleHandlers{SaleRepo: deps.SaleRepo, StockRepo: deps.StockRepo, TxRunner: deps.TxRunner}
			r.Post("/sales", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(saleHandlers.RegisterSale))))
			r.Get("/sales", saleHandlers.ListSales)
			r.Get("/sales/{id}", saleHandlers.GetSale)
			r.Get("/clients/history", saleHandlers.GetClientHistory)

			clientHandlers := &ClientHandlers{ClientRepo: deps.ClientRepo}
			r.Get("/clients", clientHandlers.ListClients)
			r.Get("/clients/names", clientHandlers.ListClientNames)
			r.Post("/clients", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(clientHandlers.CreateClient))))
			r.Get("/clients/{id}", clientHandlers.GetClient)
			r.Put("/clients/{id}", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(clientHandlers.UpdateClient))))

			expenseHandlers := &ExpenseHandlers{ExpenseRepo: deps.ExpenseRepo}
			r.Get("/expenses", expenseHandlers.ListExpenses)
			r.Post("/expenses", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(expenseHandlers.CreateExpense))))
			r.Get("/expenses/{id}", expenseHandlers.GetExpense)
			r.Put("/expenses/{id}", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(expenseHandlers.UpdateExpense))))
			r.Delete("/expenses/{id}", asHandlerFunc(RequireRoleWrite(http.HandlerFunc(expenseHandlers.DeleteExpense))))

			reportHandlers := &ReportHandlers{ReportRepo: deps.ReportRepo}
			r.Get("/reports/purchases", reportHandlers.ReportPurchases)
			r.Get("/reports/sales", reportHandlers.ReportSales)
			r.Get("/reports/expenses", reportHandlers.ReportExpenses)
			r.Get("/reports/top-products", reportHandlers.ReportTopProducts)
			r.Get("/reports/low-stock", reportHandlers.ReportLowStock)
			r.Get("/reports/evolution", reportHandlers.ReportEvolution)
		})
	})
}
