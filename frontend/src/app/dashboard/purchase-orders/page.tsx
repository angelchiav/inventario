'use client';

import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { apiGet } from '@/lib/api';

type PO = { id: string; supplier_id: string; status: string; total: number; created_at: string };
type Supplier = { id: string; name: string };

export default function PurchaseOrdersPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['purchase-orders'],
    queryFn: () => apiGet<PO[]>('/api/v1/purchase-orders'),
  });
  const { data: suppliers = [] } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => apiGet<Supplier[]>('/api/v1/suppliers'),
  });

  const supplierById = (id: string) => suppliers.find((s) => s.id === id)?.name ?? id;

  const filteredOrders = useMemo(() => {
    let list = orders;
    if (statusFilter) list = list.filter((o) => o.status === statusFilter);
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter((o) => supplierById(o.supplier_id).toLowerCase().includes(q));
  }, [orders, statusFilter, search, suppliers]);

  const statusLabels: Record<string, string> = {
    draft: 'Borrador',
    confirmed: 'Confirmada',
    received: 'Recibida',
    cancelled: 'Cancelada',
  };

  const statusBadges: Record<string, string> = {
    draft: 'badge-gray',
    confirmed: 'badge-info',
    received: 'badge-success',
    cancelled: 'badge-danger',
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1 text-3xl font-bold tracking-tight text-gray-900">Órdenes de Compra</h1>
          <p className="text-sm text-gray-500">Gestiona las órdenes de compra a proveedores</p>
        </div>
        <Link href="/dashboard/purchase-orders/new" className="btn-primary rounded-xl">
          + Nueva orden
        </Link>
      </div>

      {isLoading ? (
        <div className="card text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando órdenes...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600 mb-4">No hay órdenes de compra registradas</p>
          <Link href="/dashboard/purchase-orders/new" className="btn-primary">
            Crear primera orden
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                placeholder="Buscar por proveedor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-9"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input max-w-[180px]"
            >
              <option value="">Todos los estados</option>
              <option value="draft">Borrador</option>
              <option value="confirmed">Confirmada</option>
              <option value="received">Recibida</option>
              <option value="cancelled">Cancelada</option>
            </select>
            {(search || statusFilter) && (
              <span className="text-sm text-gray-500">
                {filteredOrders.length} de {orders.length}
              </span>
            )}
          </div>
          <div className="card overflow-hidden rounded-xl p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Estado</th>
                  <th>Proveedor</th>
                  <th>Total</th>
                  <th>Fecha</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                    <td className="font-mono text-sm">{o.id.slice(0, 8)}...</td>
                    <td>
                      <span className={`badge ${statusBadges[o.status] || 'badge-gray'}`}>
                        {statusLabels[o.status] || o.status}
                      </span>
                    </td>
                    <td className="font-medium text-gray-900">{supplierById(o.supplier_id)}</td>
                    <td className="font-semibold">${o.total.toLocaleString('es-CL')}</td>
                    <td>{new Date(o.created_at).toLocaleDateString('es-CL')}</td>
                    <td className="text-right">
                      <Link
                        href={`/dashboard/purchase-orders/${o.id}`}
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
        {filteredOrders.length === 0 && (search || statusFilter) && (
          <p className="mt-2 text-sm text-gray-500">No hay resultados</p>
        )}
        </>
      )}
    </div>
  );
}
