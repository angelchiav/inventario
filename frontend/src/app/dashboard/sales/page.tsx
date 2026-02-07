'use client';

import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { apiGet } from '@/lib/api';

type Sale = { id: string; total: number; client_name?: string; created_at: string };

export default function SalesPage() {
  const [search, setSearch] = useState('');

  const { data: sales = [], isLoading } = useQuery({
    queryKey: ['sales'],
    queryFn: () => apiGet<Sale[]>('/api/v1/sales'),
  });

  const filteredSales = useMemo(() => {
    if (!search.trim()) return sales;
    const q = search.trim().toLowerCase();
    return sales.filter(
      (s) =>
        (s.client_name && s.client_name.toLowerCase().includes(q)) ||
        s.id.toLowerCase().includes(q)
    );
  }, [sales, search]);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Ventas</h1>
          <p className="text-gray-600">Registro de ventas realizadas</p>
        </div>
        <Link href="/dashboard/sales/new" className="btn-primary">
          + Nueva venta
        </Link>
      </div>

      {isLoading ? (
        <div className="card text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando ventas...</p>
        </div>
      ) : sales.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600 mb-4">No hay ventas registradas</p>
          <Link href="/dashboard/sales/new" className="btn-primary">
            Registrar primera venta
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center gap-2">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                placeholder="Buscar por cliente o ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-9"
              />
            </div>
            {search && (
              <span className="text-sm text-gray-500">
                {filteredSales.length} de {sales.length}
              </span>
            )}
          </div>
          <div className="card overflow-hidden rounded-xl p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Cliente</th>
                  <th>Total</th>
                  <th>Fecha</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="font-mono text-sm">{s.id.slice(0, 8)}...</td>
                    <td>{s.client_name || <span className="text-gray-400">Cliente final</span>}</td>
                    <td className="font-semibold text-green-600">${s.total.toLocaleString('es-CL')}</td>
                    <td>{new Date(s.created_at).toLocaleDateString('es-CL')}</td>
                    <td className="text-right">
                      <Link
                        href={`/dashboard/sales/${s.id}`}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Ver detalles
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {filteredSales.length === 0 && search && (
          <p className="mt-2 text-sm text-gray-500">No hay resultados para &quot;{search}&quot;</p>
        )}
        </>
      )}
    </div>
  );
}
