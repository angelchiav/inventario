'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost } from '@/lib/api';
import { handleFormArrowKeys } from '@/lib/formKeyboardNav';

const IVA_PERCENT = 19;

type Supplier = { id: string; name: string };
type Product = { id: string; sku: string; name: string; unit: string; unit_price?: number };

export default function NewPurchaseOrderPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [supplierId, setSupplierId] = useState('');
  const [items, setItems] = useState<Array<{ product_id: string; quantity: number; unit_price: number }>>([]);
  const [currentProduct, setCurrentProduct] = useState('');
  const [currentQuantity, setCurrentQuantity] = useState('');

  const { data: suppliers = [] } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => apiGet<Supplier[]>('/api/v1/suppliers'),
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: () => apiGet<Product[]>('/api/v1/products'),
  });

  const createMutation = useMutation({
    mutationFn: async (body: { supplier_id: string; items: Array<{ product_id: string; quantity: number; unit_price: number }> }) => {
      // 1. Crear orden (solo supplier_id)
      const created = await apiPost<{ id: string }>('/api/v1/purchase-orders', { supplier_id: body.supplier_id });
      const orderId = created.id;
      // 2. Agregar cada ítem
      for (const item of body.items) {
        await apiPost(`/api/v1/purchase-orders/${orderId}/items`, {
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
        });
      }
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      router.push('/dashboard/purchase-orders');
    },
  });

  const selectedProduct = products.find((p) => p.id === currentProduct);
  const unitPriceNet = selectedProduct?.unit_price ?? 0;

  const addItem = () => {
    const qty = Number(currentQuantity);
    if (!currentProduct || !qty || qty < 1) return;
    if (unitPriceNet <= 0) return; // producto sin precio definido
    setItems([...items, {
      product_id: currentProduct,
      quantity: qty,
      unit_price: unitPriceNet,
    }]);
    setCurrentProduct('');
    setCurrentQuantity('');
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const subtotalNeto = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  const iva = subtotalNeto * (IVA_PERCENT / 100);
  const totalConIva = subtotalNeto + iva;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || items.length === 0) return;
    createMutation.mutate({
      supplier_id: supplierId,
      items,
    });
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Nueva Orden de Compra</h1>
        <p className="text-gray-600">Crea una nueva orden de compra</p>
      </div>

      <form onSubmit={handleSubmit} onKeyDown={handleFormArrowKeys} className="space-y-6">
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Proveedor</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Seleccionar proveedor *
            </label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="input"
              required
            >
              <option value="">Seleccionar...</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Productos</h2>
          <p className="text-sm text-gray-500 mb-4">
            El precio unitario se toma del producto y se calcula con IVA (19%).
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Producto</label>
              <select
                value={currentProduct}
                onChange={(e) => setCurrentProduct(e.target.value)}
                className="input"
              >
                <option value="">Seleccionar...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
              {currentProduct && (
                <p className="mt-1 text-xs text-gray-500">
                  {unitPriceNet > 0 ? (
                    <>
                      Precio (neto): ${unitPriceNet.toLocaleString('es-CL')} · Con IVA ({IVA_PERCENT}%): $
                      {(unitPriceNet * (1 + IVA_PERCENT / 100)).toLocaleString('es-CL')}
                    </>
                  ) : (
                    <span className="text-amber-600">Sin precio definido en el producto</span>
                  )}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cantidad</label>
              <input
                type="number"
                value={currentQuantity}
                onChange={(e) => setCurrentQuantity(e.target.value)}
                className="input"
                placeholder="0"
                min="1"
                step="1"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={addItem}
                className="btn-primary w-full rounded-xl"
                disabled={!currentProduct || !currentQuantity || Number(currentQuantity) < 1 || unitPriceNet <= 0}
              >
                Agregar
              </button>
            </div>
          </div>

          {items.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <table className="table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>Precio unit. (con IVA)</th>
                    <th>Subtotal (con IVA)</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => {
                    const product = products.find((p) => p.id === item.product_id);
                    const unitConIva = item.unit_price * (1 + IVA_PERCENT / 100);
                    const subtotalConIva = item.quantity * unitConIva;
                    return (
                      <tr key={index}>
                        <td className="font-medium">{product?.name ?? 'N/A'}</td>
                        <td>{item.quantity}</td>
                        <td>${unitConIva.toLocaleString('es-CL')}</td>
                        <td className="font-semibold">${subtotalConIva.toLocaleString('es-CL')}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="text-red-600 hover:text-red-800 font-medium"
                          >
                            Quitar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="card rounded-2xl bg-gray-50 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal (neto)</span>
              <span className="font-medium">${subtotalNeto.toLocaleString('es-CL')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">IVA ({IVA_PERCENT}%)</span>
              <span className="font-medium">${iva.toLocaleString('es-CL')}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-gray-200">
              <span className="text-lg font-semibold text-gray-900">Total (con IVA)</span>
              <span className="text-2xl font-bold text-blue-600">${totalConIva.toLocaleString('es-CL')}</span>
            </div>
          </div>
        )}

        <div className="flex gap-4">
          <button type="submit" className="btn-primary" disabled={!supplierId || items.length === 0 || createMutation.isPending}>
            {createMutation.isPending ? 'Creando...' : 'Crear orden'}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="btn-secondary"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
