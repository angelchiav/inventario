-- Monthly purchases total (from purchase_orders confirmed/received in period), scoped by user.
-- name: ReportPurchasesMonthly :one
SELECT COALESCE(SUM(total), 0)::decimal AS total
FROM purchase_orders
WHERE user_id = $1
  AND status IN ('confirmed', 'received')
  AND confirmed_at >= $2
  AND confirmed_at <= $3;

-- Monthly sales total, scoped by user.
-- name: ReportSalesMonthly :one
SELECT COALESCE(SUM(total), 0)::decimal AS total
FROM sales
WHERE user_id = $1 AND created_at >= $2 AND created_at <= $3;

-- name: ReportSalesTotalByPeriod :one
SELECT COALESCE(SUM(total), 0)::decimal AS total
FROM sales
WHERE user_id = $1 AND created_at >= $2 AND created_at <= $3;

-- Expenses by period and optional type, scoped by user.
-- name: ReportExpensesByPeriod :one
SELECT COALESCE(SUM(amount), 0)::decimal AS total
FROM expenses
WHERE user_id = $1
  AND period >= $2 AND period <= $3
  AND (($4::text = '' OR $4 IS NULL) OR type = $4);

-- Top products by quantity sold in period, scoped by user (sales).
-- name: ReportTopProducts :many
SELECT p.id, p.sku, p.name, SUM(si.quantity)::decimal AS total_quantity
FROM sale_items si
JOIN sales s ON s.id = si.sale_id
JOIN products p ON p.id = si.product_id
WHERE s.user_id = $1 AND s.created_at >= $2 AND s.created_at <= $3
GROUP BY p.id, p.sku, p.name
ORDER BY total_quantity DESC
LIMIT $4;

-- Products with current stock below min_stock, scoped by user.
-- name: ReportLowStock :many
SELECT p.id, p.sku, p.name, p.min_stock, p.unit, stock.current_stock
FROM products p
CROSS JOIN LATERAL (
  SELECT COALESCE(SUM(quantity), 0)::decimal AS current_stock
  FROM stock_movements WHERE product_id = p.id
) stock
WHERE p.user_id = $1 AND stock.current_stock < p.min_stock;

-- Monthly evolution: sales and purchases totals per month, scoped by user.
-- name: ReportEvolutionMonthly :many
SELECT d.month::date AS month,
       COALESCE(s.sales_total, 0)::decimal AS sales_total,
       COALESCE(po.purchases_total, 0)::decimal AS purchases_total
FROM generate_series(
  date_trunc('month', $1::date)::date,
  date_trunc('month', $2::date)::date,
  '1 month'::interval
) AS d(month)
LEFT JOIN (
  SELECT date_trunc('month', sales.created_at)::date AS month, SUM(sales.total) AS sales_total
  FROM sales
  WHERE sales.user_id = $3
  GROUP BY date_trunc('month', sales.created_at)
) s ON s.month = d.month::date
LEFT JOIN (
  SELECT date_trunc('month', purchase_orders.confirmed_at)::date AS month, SUM(purchase_orders.total) AS purchases_total
  FROM purchase_orders
  WHERE purchase_orders.user_id = $3 AND purchase_orders.status IN ('confirmed', 'received') AND purchase_orders.confirmed_at IS NOT NULL
  GROUP BY date_trunc('month', purchase_orders.confirmed_at)
) po ON po.month = d.month::date
ORDER BY d.month;
