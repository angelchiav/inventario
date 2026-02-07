'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { apiGet } from '@/lib/api';

export default function ProductDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => apiGet<{ id: string; sku: string; name: string; unit: string; unit_price?: number; min_stock: number; max_stock?: number }>(`/api/v1/products/${id}`),
    enabled: !!id,
  });
  const { data: stock } = useQuery({
    queryKey: ['product', id, 'stock'],
    queryFn: () => apiGet<{ current_stock: number }>(`/api/v1/products/${id}/stock`),
    enabled: !!id,
  });
  const { data: movements = [] } = useQuery({
    queryKey: ['product', id, 'movements'],
    queryFn: () => apiGet<Array<{ type: string; quantity: number; created_at: string }>>(`/api/v1/products/${id}/movements?limit=20`),
    enabled: !!id,
  });

  if (isLoading || !product) return <p>Cargando...</p>;

  return (
    <div>
      <Link href="/dashboard/products" className="text-blue-600 hover:underline mb-4 inline-block">← Productos</Link>
      <h1 className="text-2xl font-semibold mb-4">{product.name} ({product.sku})</h1>
      <div className="bg-white rounded shadow p-4 mb-4">
        {product.unit_price != null && (
          <p><strong>Precio neto:</strong> ${product.unit_price.toLocaleString('es-CL')} <span className="text-gray-600">(con IVA 19%: ${(product.unit_price * 1.19).toLocaleString('es-CL')})</span></p>
        )}
        <p><strong>Stock actual:</strong> {stock?.current_stock ?? '-'}</p>
        <p><strong>Mínimo:</strong> {product.min_stock}</p>
        <p><strong>Máximo:</strong> {product.max_stock ?? '-'}</p>
      </div>
      <h2 className="font-medium mb-2">Últimos movimientos</h2>
      <div className="bg-white rounded shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="text-left p-3">Tipo</th>
              <th className="text-left p-3">Cantidad</th>
              <th className="text-left p-3">Fecha</th>
            </tr>
          </thead>
          <tbody>
            {movements.map((m, i) => (
              <tr key={i} className="border-t">
                <td className="p-3">{m.type}</td>
                <td className="p-3">{m.quantity}</td>
                <td className="p-3">{new Date(m.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
