'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { apiGet } from '@/lib/api';

type SaleItemReport = {
  product_id: string;
  product_sku: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
};

type ClientSaleReport = {
  sale_id: string;
  client_name: string;
  total: number;
  created_at: string;
  items: SaleItemReport[];
};

export default function ClientHistoryPage() {
  const searchParams = useSearchParams();
  const clientName = searchParams.get('client') ?? '';

  const { data: sales = [], isLoading } = useQuery({
    queryKey: ['clients', 'history', clientName],
    queryFn: () =>
      apiGet<ClientSaleReport[]>(`/api/v1/clients/history?client=${encodeURIComponent(clientName)}`),
    enabled: !!clientName,
  });

  const totalGeneral = sales.reduce((sum, s) => sum + s.total, 0);

  if (!clientName) {
    return (
      <div>
        <Link href="/dashboard/clients" className="mb-4 inline-block text-blue-600 hover:underline">
          ← Volver a clientes
        </Link>
        <div className="card py-12 text-center">
          <p className="text-gray-600">Seleccione un cliente para ver el historial.</p>
          <Link href="/dashboard/clients" className="btn-primary mt-4 inline-block rounded-xl">
            Ir a clientes
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div>
        <Link href="/dashboard/clients" className="mb-4 inline-block text-blue-600 hover:underline">
          ← Volver a clientes
        </Link>
        <div className="card py-12 text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-gray-200 border-t-blue-600" />
          <p className="text-gray-500">Cargando historial...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Link href="/dashboard/clients" className="mb-4 inline-block text-blue-600 hover:underline">
        ← Volver a clientes
      </Link>

      <div className="mb-8">
        <h1 className="mb-1 text-3xl font-bold tracking-tight text-gray-900">
          Reporte de compras: {clientName}
        </h1>
        <p className="text-sm text-gray-500">
          Historial completo de ventas con todas las especificaciones hasta la fecha.
        </p>
      </div>

      {sales.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-gray-600">No hay ventas registradas para este cliente.</p>
        </div>
      ) : (
        <>
          <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm text-gray-500">Cliente</p>
                <p className="text-lg font-semibold text-gray-900">{clientName}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Total ventas (hasta fecha)</p>
                <p className="text-2xl font-bold text-blue-600">
                  ${totalGeneral.toLocaleString('es-CL')}
                </p>
                <p className="text-xs text-gray-500">{sales.length} venta(s)</p>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            {sales.map((sale, idx) => (
              <div key={sale.sale_id} className="card overflow-hidden rounded-xl p-0">
                <div className="border-b border-gray-100 bg-gray-50/80 px-6 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-sm text-gray-500">Venta #{idx + 1}</span>
                      <span className="ml-2 font-mono text-xs text-gray-600">
                        {sale.sale_id.slice(0, 8)}...
                      </span>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Fecha</p>
                        <p className="text-sm font-medium text-gray-900">
                          {new Date(sale.created_at).toLocaleDateString('es-CL', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Total</p>
                        <p className="text-lg font-bold text-gray-900">
                          ${sale.total.toLocaleString('es-CL')}
                        </p>
                      </div>
                      <Link
                        href={`/dashboard/sales/${sale.sale_id}`}
                        className="rounded-xl bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        Ver venta
                      </Link>
                    </div>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Producto (SKU)</th>
                        <th>Cantidad</th>
                        <th>Precio unit.</th>
                        <th className="text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sale.items.map((item, i) => (
                        <tr key={`${sale.sale_id}-${i}`} className="hover:bg-gray-50/80 transition-colors">
                          <td>
                            <p className="font-medium text-gray-900">{item.product_name}</p>
                            <p className="text-xs text-gray-500 font-mono">{item.product_sku}</p>
                          </td>
                          <td>{item.quantity}</td>
                          <td>${item.unit_price.toLocaleString('es-CL')}</td>
                          <td className="text-right font-semibold">
                            ${item.subtotal.toLocaleString('es-CL')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
