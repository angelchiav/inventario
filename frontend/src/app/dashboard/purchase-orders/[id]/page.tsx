'use client';

import { use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost } from '@/lib/api';

type POItem = { product_id: string; quantity: number; unit_price: number };
type PurchaseOrder = {
  id: string;
  supplier_id: string;
  status: string;
  total: number;
  created_at: string;
  items: POItem[];
};
type Supplier = { id: string; name: string };

export default function PurchaseOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  
  const { data: po, isLoading } = useQuery({
    queryKey: ['purchase-orders', id],
    queryFn: () => apiGet<PurchaseOrder>(`/api/v1/purchase-orders/${id}`),
  });
  const { data: suppliers = [] } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => apiGet<Supplier[]>('/api/v1/suppliers'),
  });

  const supplierName = po ? (suppliers.find((s) => s.id === po.supplier_id)?.name ?? po.supplier_id) : '';

  const confirmMutation = useMutation({
    mutationFn: () => apiPost(`/api/v1/purchase-orders/${id}/confirm`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders', id] });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });

  const receiveMutation = useMutation({
    mutationFn: () => apiPost(`/api/v1/purchase-orders/${id}/receive`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders', id] });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => apiPost(`/api/v1/purchase-orders/${id}/cancel`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders', id] });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Cargando...</p>
      </div>
    );
  }

  if (!po) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 mb-4">Orden de compra no encontrada</p>
        <Link href="/dashboard/purchase-orders" className="btn-primary">Volver</Link>
      </div>
    );
  }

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
      <div className="mb-6">
        <button onClick={() => router.back()} className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
          ← Volver a órdenes
        </button>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Detalle de Orden de Compra</h1>
        <p className="text-gray-600">ID: {po.id}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="text-lg font-semibold mb-4">Productos</h2>
            <div className="border rounded-lg overflow-hidden">
              <table className="table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>Precio unit.</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {po.items.map((item, index) => (
                    <tr key={index}>
                      <td>{item.product_id}</td>
                      <td>{item.quantity}</td>
                      <td>${item.unit_price.toLocaleString('es-CL')}</td>
                      <td className="font-semibold">${(item.quantity * item.unit_price).toLocaleString('es-CL')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <h2 className="text-lg font-semibold mb-4">Información</h2>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-gray-600">Estado</dt>
                <dd>
                  <span className={`badge ${statusBadges[po.status] || 'badge-gray'}`}>
                    {statusLabels[po.status] || po.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Proveedor</dt>
                <dd className="text-gray-900 font-medium">{supplierName}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Fecha</dt>
                <dd className="text-gray-900">{new Date(po.created_at).toLocaleString('es-CL')}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Total</dt>
                <dd className="text-2xl font-bold text-blue-600">${po.total.toLocaleString('es-CL')}</dd>
              </div>
            </dl>
          </div>

          {po.status === 'draft' && (
            <div className="card bg-blue-50 border border-blue-200">
              <h3 className="font-semibold mb-3">Acciones</h3>
              <div className="space-y-2">
                <button
                  onClick={() => confirmMutation.mutate()}
                  disabled={confirmMutation.isPending}
                  className="btn-primary w-full"
                >
                  {confirmMutation.isPending ? 'Confirmando...' : 'Confirmar orden'}
                </button>
                <button
                  onClick={() => cancelMutation.mutate()}
                  disabled={cancelMutation.isPending}
                  className="btn-danger w-full"
                >
                  {cancelMutation.isPending ? 'Cancelando...' : 'Cancelar orden'}
                </button>
              </div>
            </div>
          )}

          {po.status === 'confirmed' && (
            <div className="card bg-green-50 border border-green-200">
              <h3 className="font-semibold mb-3">Acciones</h3>
              <button
                onClick={() => receiveMutation.mutate()}
                disabled={receiveMutation.isPending}
                className="btn-primary w-full"
              >
                {receiveMutation.isPending ? 'Registrando...' : 'Marcar como recibida'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
