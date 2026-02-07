'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { apiGet } from '@/lib/api';

type SaleItem = { product_id: string; quantity: number; unit_price: number };
type Sale = {
  id: string;
  total: number;
  client_name?: string;
  user_id?: string;
  created_at: string;
  items: SaleItem[];
};

export default function SaleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  
  const { data: sale, isLoading } = useQuery({
    queryKey: ['sales', id],
    queryFn: () => apiGet<Sale>(`/api/v1/sales/${id}`),
  });

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Cargando...</p>
      </div>
    );
  }

  if (!sale) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 mb-4">Venta no encontrada</p>
        <Link href="/dashboard/sales" className="btn-primary">Volver a ventas</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <Link href="/dashboard/sales" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
          ← Volver a ventas
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Detalle de Venta</h1>
        <p className="text-gray-600">ID: {sale.id}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="text-lg font-semibold mb-4">Productos vendidos</h2>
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
                  {sale.items.map((item, index) => (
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
                <dt className="text-sm font-medium text-gray-600">Cliente</dt>
                <dd className="text-gray-900">{sale.client_name || 'Cliente final'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Fecha</dt>
                <dd className="text-gray-900">{new Date(sale.created_at).toLocaleString('es-CL')}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Total</dt>
                <dd className="text-2xl font-bold text-blue-600">${sale.total.toLocaleString('es-CL')}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
