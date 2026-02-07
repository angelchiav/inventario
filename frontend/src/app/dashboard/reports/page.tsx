'use client';

import { useQuery } from '@tanstack/react-query';
import { useState, useRef, useCallback } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  LabelList,
} from 'recharts';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { apiGet } from '@/lib/api';
import { exportToExcel, exportToPdf } from '@/lib/exportReport';

function toLocalYYYYMMDD(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const fromTo = () => {
  const now = new Date();
  const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  return { from, to: toLocalYYYYMMDD(now) };
};

type EvolutionRow = { month: string; sales_total: number; purchases_total: number };

const COLORS = ['#2563eb', '#16a34a', '#dc2626', '#f59e0b', '#8b5cf6'];

export default function ReportsPage() {
  const [range, setRange] = useState(fromTo());
  const [exportingPdf, setExportingPdf] = useState(false);
  const chartResumenRef = useRef<HTMLDivElement>(null);
  const chartDistribucionRef = useRef<HTMLDivElement>(null);
  const chartEvolucionRef = useRef<HTMLDivElement>(null);
  const chartTopProductsRef = useRef<HTMLDivElement>(null);
  const chartStockBajoRef = useRef<HTMLDivElement>(null);

  const reportQueryOpts = { staleTime: 0, refetchOnWindowFocus: true };

  const { data: purchases } = useQuery({
    queryKey: ['reports', 'purchases', range],
    queryFn: () => apiGet<{ total: number }>(`/api/v1/reports/purchases?from=${range.from}&to=${range.to}`),
    ...reportQueryOpts,
  });
  const { data: sales } = useQuery({
    queryKey: ['reports', 'sales', range],
    queryFn: () => apiGet<{ total: number }>(`/api/v1/reports/sales?from=${range.from}&to=${range.to}`),
    ...reportQueryOpts,
  });
  const { data: expenses } = useQuery({
    queryKey: ['reports', 'expenses', range],
    queryFn: () => apiGet<{ total: number }>(`/api/v1/reports/expenses?from=${range.from}&to=${range.to}`),
    ...reportQueryOpts,
  });
  const { data: lowStock = [] } = useQuery({
    queryKey: ['reports', 'low-stock'],
    queryFn: () =>
      apiGet<Array<{ sku: string; name: string; current_stock: number; min_stock: number }>>(
        '/api/v1/reports/low-stock'
      ),
    ...reportQueryOpts,
  });
  const { data: topProducts = [] } = useQuery({
    queryKey: ['reports', 'top-products', range],
    queryFn: () =>
      apiGet<Array<{ sku: string; name: string; total_quantity: number }>>(
        `/api/v1/reports/top-products?from=${range.from}&to=${range.to}&limit=10`
      ),
    ...reportQueryOpts,
  });
  const { data: evolution = [] } = useQuery({
    queryKey: ['reports', 'evolution', range],
    queryFn: () =>
      apiGet<EvolutionRow[]>(`/api/v1/reports/evolution?from=${range.from}&to=${range.to}`),
    ...reportQueryOpts,
  });

  const profit = (sales?.total ?? 0) - (purchases?.total ?? 0) - (expenses?.total ?? 0);
  const resumenBarras = [
    { name: 'Ventas', valor: sales?.total ?? 0, fill: COLORS[0] },
    { name: 'Compras', valor: purchases?.total ?? 0, fill: COLORS[1] },
    { name: 'Gastos', valor: expenses?.total ?? 0, fill: COLORS[2] },
    { name: 'Utilidad', valor: profit, fill: profit >= 0 ? COLORS[4] : '#dc2626' },
  ].filter((d) => d.valor !== 0 || d.name === 'Utilidad');

  const evolutionConUtilidad = evolution.map((r) => ({
    ...r,
    utilidad: r.sales_total - r.purchases_total,
  }));

  const pieData = [
    { name: 'Ventas', value: sales?.total ?? 0, color: COLORS[0] },
    { name: 'Compras', value: purchases?.total ?? 0, color: COLORS[1] },
    { name: 'Gastos', value: expenses?.total ?? 0, color: COLORS[2] },
  ].filter((d) => d.value > 0);

  const formatMonth = (v: string) => {
    const [y, m] = v.split('-');
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return `${months[parseInt(m, 10) - 1]} ${y}`;
  };

  const handleExportExcel = useCallback(() => {
    exportToExcel({
      from: range.from,
      to: range.to,
      sales: sales?.total ?? 0,
      purchases: purchases?.total ?? 0,
      expenses: expenses?.total ?? 0,
      evolution,
      topProducts,
      lowStock,
    });
  }, [range, sales, purchases, expenses, evolution, topProducts, lowStock]);

  const handleExportPdf = useCallback(async () => {
    setExportingPdf(true);
    try {
      await exportToPdf({
        from: range.from,
        to: range.to,
        sales: sales?.total ?? 0,
        purchases: purchases?.total ?? 0,
        expenses: expenses?.total ?? 0,
        evolution,
        topProducts,
        lowStock,
        chartRefs: {
          resumen: chartResumenRef.current,
          distribucion: chartDistribucionRef.current,
          evolucion: chartEvolucionRef.current,
          topProducts: chartTopProductsRef.current,
          stockBajo: chartStockBajoRef.current,
        },
      });
    } finally {
      setExportingPdf(false);
    }
  }, [range, sales, purchases, expenses, evolution, topProducts, lowStock]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Reportes</h1>
          <p className="text-gray-600">Análisis y estadísticas del inventario</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="btn-primary flex items-center gap-2"
          >
            <FileSpreadsheet className="h-4 w-4" /> Exportar Excel
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="btn-secondary flex items-center gap-2 disabled:opacity-50"
          >
            <FileText className="h-4 w-4" /> {exportingPdf ? 'Generando PDF…' : 'Exportar PDF'}
          </button>
        </div>
      </div>

      <div className="card mb-6">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Rango de fechas</h3>
        <div className="flex flex-wrap gap-4 items-center">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Desde</label>
            <input
              type="date"
              value={range.from}
              onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
              className="input max-w-[180px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Hasta</label>
            <input
              type="date"
              value={range.to}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
              className="input max-w-[180px]"
            />
          </div>
        </div>
      </div>

      {/* Resumen numérico */}
      <div className="grid gap-4 md:grid-cols-4 mb-8">
        <div className="card bg-blue-50 border-blue-200">
          <h3 className="text-sm font-medium text-blue-800 mb-1">Ventas</h3>
          <p className="text-2xl font-bold text-blue-600">
            ${(sales?.total ?? 0).toLocaleString('es-CL')}
          </p>
        </div>
        <div className="card bg-green-50 border-green-200">
          <h3 className="text-sm font-medium text-green-800 mb-1">Compras</h3>
          <p className="text-2xl font-bold text-green-600">
            ${(purchases?.total ?? 0).toLocaleString('es-CL')}
          </p>
        </div>
        <div className="card bg-red-50 border-red-200">
          <h3 className="text-sm font-medium text-red-800 mb-1">Gastos</h3>
          <p className="text-2xl font-bold text-red-600">
            ${(expenses?.total ?? 0).toLocaleString('es-CL')}
          </p>
        </div>
        <div className={`card ${profit >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-orange-50 border-orange-200'}`}>
          <h3 className="text-sm font-medium text-gray-800 mb-1">Utilidad</h3>
          <p className={`text-2xl font-bold ${profit >= 0 ? 'text-emerald-600' : 'text-orange-600'}`}>
            ${profit.toLocaleString('es-CL')}
          </p>
        </div>
      </div>

      {/* Gráfico: Resumen del período (barras) */}
      {resumenBarras.length > 0 && (
        <div ref={chartResumenRef} className="card mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Resumen del período
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resumenBarras}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                <Tooltip formatter={(value: number) => [`$${value.toLocaleString('es-CL')}`, '']} />
                <Bar dataKey="valor" name="Monto" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="valor" position="top" formatter={(v: number) => `$${Number(v).toLocaleString('es-CL')}`} />
                  {resumenBarras.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Gráfico circular: Distribución */}
        {pieData.length > 0 && (
          <div ref={chartDistribucionRef} className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Distribución del período
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, value }) => `${name}: $${Number(value).toLocaleString('es-CL')}`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => [`$${value.toLocaleString('es-CL')}`, '']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 text-sm text-gray-600 flex flex-wrap gap-x-6 gap-y-1 justify-center">
              {pieData.map((d) => (
                <span key={d.name}>
                  <strong>{d.name}:</strong> ${Number(d.value).toLocaleString('es-CL')}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Evolución ventas vs compras */}
        {evolution.length > 0 && (
          <div ref={chartEvolucionRef} className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Evolución ventas vs compras
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={evolution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} tickFormatter={formatMonth} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                  <Tooltip
                    formatter={(value: number) => [`$${value.toLocaleString('es-CL')}`, '']}
                    labelFormatter={(label) => formatMonth(label)}
                  />
                  <Legend />
                  <Bar dataKey="sales_total" name="Ventas" fill="#2563eb" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="sales_total" position="top" formatter={(v: number) => `$${Number(v).toLocaleString('es-CL')}`} />
                </Bar>
                  <Bar dataKey="purchases_total" name="Compras" fill="#16a34a" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="purchases_total" position="top" formatter={(v: number) => `$${Number(v).toLocaleString('es-CL')}`} />
                </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Utilidad por mes (línea) */}
      {evolutionConUtilidad.length > 0 && (
        <div className="card mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Utilidad por mes
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={evolutionConUtilidad}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} tickFormatter={formatMonth} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                <Tooltip
                  formatter={(value: number) => [`$${value.toLocaleString('es-CL')}`, '']}
                  labelFormatter={(label) => formatMonth(label)}
                />
                <Legend />
                <Line type="monotone" dataKey="utilidad" name="Utilidad" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4 }}>
                <LabelList dataKey="utilidad" position="top" formatter={(v: number) => `$${Number(v).toLocaleString('es-CL')}`} />
              </Line>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Productos más vendidos */}
        {topProducts.length > 0 && (
          <div ref={chartTopProductsRef} className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Productos más vendidos
            </h2>
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topProducts.map((p) => ({
                    name: p.name.length > 25 ? p.name.slice(0, 25) + '…' : p.name,
                    unidades: p.total_quantity,
                  }))}
                  layout="vertical"
                  margin={{ left: 100, right: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" width={95} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value: number) => [value, 'Unidades']} />
                  <Bar dataKey="unidades" name="Unidades" fill="#2563eb" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Stock bajo */}
        {lowStock.length > 0 && (
          <div ref={chartStockBajoRef} className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Productos con stock bajo
            </h2>
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={lowStock.slice(0, 10).map((p) => ({
                    name: p.name.length > 20 ? p.name.slice(0, 20) + '…' : p.name,
                    actual: p.current_stock,
                    minimo: p.min_stock,
                  }))}
                  layout="vertical"
                  margin={{ left: 100, right: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" width={95} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="actual" name="Stock actual" fill="#dc2626" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="minimo" name="Stock mínimo" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Listas de respaldo */}
      {topProducts.length > 0 && (
        <div className="card mb-6">
          <h3 className="font-medium mb-3">Productos más vendidos (lista)</h3>
          <ul className="space-y-2">
            {topProducts.map((p, i) => (
              <li key={i} className="flex justify-between">
                <span>{p.name} ({p.sku})</span>
                <span className="font-semibold">{p.total_quantity} ud.</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {lowStock.length > 0 && (
        <div className="card">
          <h3 className="font-medium mb-3">Stock bajo (lista)</h3>
          <ul className="space-y-2">
            {lowStock.slice(0, 10).map((p, i) => (
              <li key={i} className="flex justify-between">
                <span>{p.name}</span>
                <span className="text-amber-600 font-medium">
                  {p.current_stock} / {p.min_stock}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
