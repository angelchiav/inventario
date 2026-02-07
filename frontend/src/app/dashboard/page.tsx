'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LabelList,
} from 'recharts';
import { DollarSign, ShoppingCart, Receipt, TrendingUp, TrendingDown, Package, BarChart3, Check } from 'lucide-react';
import { apiGet } from '@/lib/api';

/** Formato YYYY-MM-DD en hora local (evita que toISOString desplace el día por UTC). */
function toLocalYYYYMMDD(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Mes actual: día 1 hasta hoy en hora local. */
function currentMonth() {
  const now = new Date();
  const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  return { from, to: toLocalYYYYMMDD(now) };
}

function last6Months() {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  return { from: toLocalYYYYMMDD(from), to: toLocalYYYYMMDD(now) };
}

/** Formato monetario sin decimales innecesarios (nunca muestra ",0" en enteros). */
function formatMoneda(value: number): string {
  const n = Number(value);
  if (Number.isNaN(n)) return '$0';
  const entero = Math.round(n);
  const sinDecimales = Math.abs(n - entero) < 1e-6;
  if (sinDecimales) return `$${entero.toLocaleString('es-CL')}`;
  return `$${n.toLocaleString('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

type EvolutionRow = { month: string; sales_total: number; purchases_total: number };

export default function DashboardPage() {
  const range = currentMonth();
  const evolutionRange = last6Months();

  const {
    data: evolution = [],
    isLoading: evolutionLoading,
    isError: evolutionError,
  } = useQuery({
    queryKey: ['reports', 'evolution', evolutionRange],
    queryFn: () =>
      apiGet<EvolutionRow[]>(
        `/api/v1/reports/evolution?from=${evolutionRange.from}&to=${evolutionRange.to}`
      ),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: lowStock = [], isLoading: loadingLow } = useQuery({
    queryKey: ['reports', 'low-stock'],
    queryFn: () =>
      apiGet<Array<{ product_id: string; sku: string; name: string; current_stock: number; min_stock: number }>>(
        '/api/v1/reports/low-stock'
      ),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: purchases } = useQuery({
    queryKey: ['reports', 'purchases', range],
    queryFn: () => apiGet<{ total: number }>(`/api/v1/reports/purchases?from=${range.from}&to=${range.to}`),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: sales } = useQuery({
    queryKey: ['reports', 'sales', range],
    queryFn: () => apiGet<{ total: number }>(`/api/v1/reports/sales?from=${range.from}&to=${range.to}`),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: expenses } = useQuery({
    queryKey: ['reports', 'expenses', range],
    queryFn: () => apiGet<{ total: number }>(`/api/v1/reports/expenses?from=${range.from}&to=${range.to}`),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: topProducts = [] } = useQuery({
    queryKey: ['reports', 'top-products', range],
    queryFn: () => apiGet<Array<{ sku: string; name: string; total_quantity: number }>>(`/api/v1/reports/top-products?from=${range.from}&to=${range.to}&limit=5`),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const toNum = (v: unknown): number => {
    if (v == null) return 0;
    const n = Number(v);
    return Number.isNaN(n) ? 0 : n;
  };
  const ingresos = toNum(sales?.total);
  const compras = toNum(purchases?.total);
  const gastos = toNum(expenses?.total);
  const profit = ingresos - compras - gastos;

  /** Normaliza mes a YYYY-MM (por si el API devuelve ISO completo). */
  const toMonthKey = (m: string): string => {
    const s = String(m ?? '').slice(0, 7);
    return /^\d{4}-\d{2}$/.test(s) ? s : m;
  };
  /** Evolución con valores numéricos garantizados y redondeados. */
  const evolutionNormalized = (evolution ?? []).map((r) => ({
    month: toMonthKey(r.month),
    sales_total: Math.round(toNum(r.sales_total) * 100) / 100,
    purchases_total: Math.round(toNum(r.purchases_total) * 100) / 100,
  }));
  const evolutionMaxVal = Math.max(
    0,
    ...evolutionNormalized.flatMap((r) => [r.sales_total, r.purchases_total])
  );
  const evolutionMax = Number.isFinite(evolutionMaxVal) ? evolutionMaxVal : 0;
  const chartDomainMax = evolutionMax > 0 ? evolutionMax * 1.05 : 1;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-1">Dashboard</h1>
        <p className="text-gray-600 text-sm">Resumen del mes (compras: solo órdenes confirmadas o recibidas)</p>
      </div>

      {/* Tarjetas de métricas (enrutables) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Link href="/dashboard/sales" className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white transition-all duration-200 hover:shadow-lg hover:scale-[1.02]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium mb-1">Ventas del mes</p>
              <p className="text-3xl font-bold">{formatMoneda(ingresos)}</p>
            </div>
            <DollarSign className="h-10 w-10 opacity-20" />
          </div>
        </Link>

        <Link href="/dashboard/purchase-orders" className="card bg-gradient-to-br from-green-500 to-green-600 text-white transition-all duration-200 hover:shadow-lg hover:scale-[1.02]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium mb-1">Compras del mes</p>
              <p className="text-3xl font-bold">{formatMoneda(compras)}</p>
            </div>
            <ShoppingCart className="h-10 w-10 opacity-20" />
          </div>
        </Link>

        <Link href="/dashboard/expenses" className="card bg-gradient-to-br from-red-500 to-red-600 text-white transition-all duration-200 hover:shadow-lg hover:scale-[1.02]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm font-medium mb-1">Gastos del mes</p>
              <p className="text-3xl font-bold">{formatMoneda(gastos)}</p>
            </div>
            <Receipt className="h-10 w-10 opacity-20" />
          </div>
        </Link>

        <Link href="/dashboard/reports" className={`card bg-gradient-to-br ${profit >= 0 ? 'from-emerald-500 to-emerald-600' : 'from-orange-500 to-orange-600'} text-white transition-all duration-200 hover:shadow-lg hover:scale-[1.02]`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm font-medium mb-1">Utilidad del mes</p>
              <p className="text-3xl font-bold">{formatMoneda(profit)}</p>
            </div>
            {profit >= 0 ? <TrendingUp className="h-10 w-10 opacity-20" /> : <TrendingDown className="h-10 w-10 opacity-20" />}
          </div>
        </Link>
      </div>

      {/* Gráfico evolución ventas vs compras */}
      <div className="card mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Evolución ventas vs compras (últimos meses)
        </h2>
        <div className="h-80 min-h-[320px] w-full">
          {evolutionLoading ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600 mb-2" />
                <p>Cargando evolución…</p>
              </div>
            </div>
          ) : evolutionError ? (
            <div className="flex items-center justify-center h-full text-amber-700 bg-amber-50 rounded-lg p-4">
              No se pudo cargar la evolución. Revisa la conexión e intenta de nuevo.
            </div>
          ) : evolutionNormalized.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minHeight={280}>
              <BarChart
                data={evolutionNormalized}
                margin={{ top: 20, right: 20, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v) => {
                    const s = String(v || '');
                    const [y, m] = s.split('-');
                    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
                    return m ? `${months[parseInt(m, 10) - 1] || m} ${y}` : s;
                  }}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v) => formatMoneda(Number(v))}
                  domain={[0, chartDomainMax]}
                  allowDataOverflow
                />
                <Tooltip
                  formatter={(value: number) => [formatMoneda(Number(value)), '']}
                  labelFormatter={(label) => {
                    const s = String(label ?? '');
                    const [y, m] = s.split('-');
                    const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
                    return m ? `${months[parseInt(m, 10) - 1] || m} ${y}` : s;
                  }}
                />
                <Legend />
                <Bar dataKey="sales_total" name="Ventas" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  <LabelList dataKey="sales_total" position="top" formatter={(v: number) => formatMoneda(Number(v))} />
                </Bar>
                <Bar dataKey="purchases_total" name="Compras" fill="#16a34a" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  <LabelList dataKey="purchases_total" position="top" formatter={(v: number) => formatMoneda(Number(v))} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              No hay datos de evolución en el período seleccionado.
            </div>
          )}
        </div>
      </div>

      {/* Gráfico productos más vendidos */}
      {topProducts.length > 0 && (
        <div className="card mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Productos más vendidos (unidades)
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProducts.map((p) => ({ name: p.name.length > 20 ? p.name.slice(0, 20) + '…' : p.name, unidades: p.total_quantity }))}
                layout="vertical"
                margin={{ left: 80, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={75} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value: number) => [value, 'Unidades']} />
                <Bar dataKey="unidades" name="Unidades" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Accesos rápidos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Link href="/dashboard/products" className="card hover:shadow-md transition-shadow group">
          <div className="flex items-center">
            <Package className="h-8 w-8 mr-4 text-gray-500 group-hover:scale-110 transition-transform" />
            <div>
              <h3 className="font-semibold text-gray-900">Productos</h3>
              <p className="text-sm text-gray-600">Catálogo y stock</p>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/purchase-orders" className="card hover:shadow-md transition-shadow group">
          <div className="flex items-center">
            <ShoppingCart className="h-8 w-8 mr-4 text-gray-500 group-hover:scale-110 transition-transform" />
            <div>
              <h3 className="font-semibold text-gray-900">Órdenes de compra</h3>
              <p className="text-sm text-gray-600">Compras a proveedores</p>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/sales" className="card hover:shadow-md transition-shadow group">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 mr-4 text-gray-500 group-hover:scale-110 transition-transform" />
            <div>
              <h3 className="font-semibold text-gray-900">Ventas</h3>
              <p className="text-sm text-gray-600">Registro de ventas</p>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/reports" className="card hover:shadow-md transition-shadow group">
          <div className="flex items-center">
            <BarChart3 className="h-8 w-8 mr-4 text-gray-500 group-hover:scale-110 transition-transform" />
            <div>
              <h3 className="font-semibold text-gray-900">Reportes</h3>
              <p className="text-sm text-gray-600">Análisis y estadísticas</p>
            </div>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alertas de stock bajo */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Alertas de stock bajo</h2>
            {lowStock.length > 0 && (
              <span className="badge badge-danger">{lowStock.length}</span>
            )}
          </div>
          {loadingLow ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : lowStock && lowStock.length > 0 ? (
            <div className="space-y-3">
              {lowStock.slice(0, 10).map((p, i) => (
                <Link
                  key={i}
                  href={`/dashboard/products/${p.product_id}`}
                  className="flex items-center justify-between p-3 bg-red-50 rounded-xl border border-red-200 hover:bg-red-100/80 transition-colors"
                >
                  <div>
                    <p className="font-medium text-gray-900">{p.name}</p>
                    <p className="text-sm text-gray-600">SKU: {p.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-red-600">Stock: {p.current_stock}</p>
                    <p className="text-xs text-gray-500">Mín: {p.min_stock}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Check className="h-8 w-8 block mx-auto mb-2 text-green-600" />
              <p>Sin alertas de stock bajo</p>
            </div>
          )}
        </div>

        {/* Productos más vendidos */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Productos más vendidos</h2>
          {topProducts.length > 0 ? (
            <div className="space-y-3">
              {topProducts.map((p, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <span className="text-2xl font-bold text-gray-400 mr-3 w-6">#{i + 1}</span>
                    <div>
                      <p className="font-medium text-gray-900">{p.name}</p>
                      <p className="text-sm text-gray-600">SKU: {p.sku}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{p.total_quantity}</p>
                    <p className="text-xs text-gray-500">unidades</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>No hay datos disponibles</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
