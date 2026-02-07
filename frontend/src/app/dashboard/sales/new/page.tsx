'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost } from '@/lib/api';
import { handleFormArrowKeys } from '@/lib/formKeyboardNav';
import { UserPlus } from 'lucide-react';

const IVA_PERCENT = 19;

type Product = { id: string; sku: string; name: string; unit: string; unit_price?: number };
type Client = { id: string; name: string; email?: string; phone?: string; address?: string; rut?: string; notes?: string };

export default function NewSalePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedClientId, setSelectedClientId] = useState('');
  const [items, setItems] = useState<Array<{ product_id: string; quantity: number; unit_price: number }>>([]);
  const [currentProduct, setCurrentProduct] = useState('');
  const [currentQuantity, setCurrentQuantity] = useState('');
  const [stockError, setStockError] = useState<string | null>(null);
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');

  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: () => apiGet<Product[]>('/api/v1/products'),
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => apiGet<Client[]>('/api/v1/clients'),
  });

  const { data: stockData } = useQuery({
    queryKey: ['product-stock', currentProduct],
    queryFn: () => apiGet<{ current_stock: number }>(`/api/v1/products/${currentProduct}/stock`),
    enabled: !!currentProduct,
  });

  const createSaleMutation = useMutation({
    mutationFn: (body: { client_name?: string; items: Array<{ product_id: string; quantity: number; unit_price: number }> }) =>
      apiPost('/api/v1/sales', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      router.push('/dashboard/sales');
    },
  });

  const createClientMutation = useMutation({
    mutationFn: (body: { name: string; email?: string; phone?: string }) => apiPost<Client>('/api/v1/clients', body),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setSelectedClientId(created.id);
      setShowNewClientModal(false);
      setNewClientName('');
      setNewClientEmail('');
      setNewClientPhone('');
    },
  });

  const selectedProduct = products.find((p) => p.id === currentProduct);
  const unitPriceNet = selectedProduct?.unit_price ?? 0;
  const stock = stockData?.current_stock ?? 0;

  const addItem = () => {
    setStockError(null);
    const qty = Number(currentQuantity);
    if (!currentProduct || !qty || qty < 1) return;

    if (selectedProduct?.unit_price == null || selectedProduct.unit_price <= 0) {
      setStockError('Este producto no tiene precio definido. Defina el precio en el catálogo de productos.');
      return;
    }

    if (stock < qty) {
      setStockError(
        `Stock insuficiente. Disponible: ${stock} ${selectedProduct?.unit ?? 'u'}. Solicitado: ${qty}.`
      );
      return;
    }

    const alreadyInCart = items.find((i) => i.product_id === currentProduct);
    if (alreadyInCart && stock < alreadyInCart.quantity + qty) {
      setStockError(
        `Stock insuficiente. En el carrito: ${alreadyInCart.quantity}. Disponible: ${stock}. No se puede sumar ${qty} más.`
      );
      return;
    }

    setItems([
      ...items,
      {
        product_id: currentProduct,
        quantity: qty,
        unit_price: unitPriceNet,
      },
    ]);
    setCurrentProduct('');
    setCurrentQuantity('');
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
    setStockError(null);
  };

  const subtotalNeto = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  const iva = subtotalNeto * (IVA_PERCENT / 100);
  const totalConIva = subtotalNeto + iva;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStockError(null);
    if (items.length === 0) return;

    // Verificación final de stock antes de enviar
    for (const item of items) {
      const p = products.find((x) => x.id === item.product_id);
      if (!p) continue;
      // We would need to re-fetch stock or have it in state - for simplicity we rely on the addItem validation.
      // Optionally we could call GET stock for each product here - skip for now, backend will deduct.
    }

    const clientName = selectedClientId ? clients.find((c) => c.id === selectedClientId)?.name : undefined;
    createSaleMutation.mutate({
      client_name: clientName,
      items,
    });
  };

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newClientName.trim();
    if (!name) return;
    createClientMutation.mutate({
      name,
      email: newClientEmail.trim() || undefined,
      phone: newClientPhone.trim() || undefined,
    });
  };

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const newClientModal =
    showNewClientModal &&
    mounted &&
    typeof document !== 'undefined' &&
    createPortal(
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
          <h3 className="text-lg font-semibold mb-4">Crear cliente</h3>
          <form onSubmit={handleCreateClient} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
              <input
                type="text"
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                className="input"
                placeholder="Nombre o razón social"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={newClientEmail}
                onChange={(e) => setNewClientEmail(e.target.value)}
                className="input"
                placeholder="correo@ejemplo.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
              <input
                type="text"
                value={newClientPhone}
                onChange={(e) => setNewClientPhone(e.target.value)}
                className="input"
                placeholder="+56 9 1234 5678"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                className="btn-primary rounded-xl"
                disabled={!newClientName.trim() || createClientMutation.isPending}
              >
                {createClientMutation.isPending ? 'Creando...' : 'Crear'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowNewClientModal(false);
                  setNewClientName('');
                  setNewClientEmail('');
                  setNewClientPhone('');
                }}
                className="btn-secondary rounded-xl"
              >
                Cancelar
              </button>
            </div>
            {createClientMutation.isError && (
              <p className="text-sm text-red-600">
                {(createClientMutation.error as Error).message}
              </p>
            )}
          </form>
        </div>
      </div>,
      document.body
    );

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">Nueva Venta</h1>
        <p className="text-gray-500 text-sm">Registra una nueva venta. El precio se toma del producto y se suma IVA (19%).</p>
      </div>

      <form onSubmit={handleSubmit} onKeyDown={handleFormArrowKeys} className="space-y-6">
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Cliente (opcional)</h2>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Seleccionar cliente
              </label>
              <select
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="input"
              >
                <option value="">Sin cliente</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.email ? ` — ${c.email}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowNewClientModal(true)}
              className="btn-secondary rounded-xl inline-flex items-center gap-2"
            >
              <UserPlus className="h-4 w-4" />
              Crear cliente
            </button>
          </div>
        </div>

        {newClientModal}

        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Productos</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Producto</label>
              <select
                value={currentProduct}
                onChange={(e) => {
                  setCurrentProduct(e.target.value);
                  setStockError(null);
                }}
                className="input"
              >
                <option value="">Seleccionar...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cantidad</label>
              <input
                type="number"
                value={currentQuantity}
                onChange={(e) => {
                  setCurrentQuantity(e.target.value);
                  setStockError(null);
                }}
                className="input"
                placeholder="0"
                min="1"
                step="1"
              />
              {currentProduct && (
                <p className="mt-1 text-xs text-gray-500">
                  Stock disponible: <strong>{stock}</strong> {selectedProduct?.unit ?? 'u'}
                  {selectedProduct?.unit_price != null && selectedProduct.unit_price > 0 && (
                    <> · Precio unit. (neto): ${selectedProduct.unit_price.toLocaleString('es-CL')}</>
                  )}
                </p>
              )}
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={addItem}
                className="btn-primary w-full rounded-xl"
                disabled={!currentProduct || !currentQuantity || Number(currentQuantity) < 1}
              >
                Agregar
              </button>
            </div>
          </div>

          {stockError && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {stockError}
            </div>
          )}

          {items.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <table className="table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>Precio unit. (neto)</th>
                    <th>Subtotal (neto)</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => {
                    const product = products.find((p) => p.id === item.product_id);
                    return (
                      <tr key={index}>
                        <td className="font-medium">{product?.name ?? 'N/A'}</td>
                        <td>{item.quantity}</td>
                        <td>${item.unit_price.toLocaleString('es-CL')}</td>
                        <td className="font-semibold">
                          ${(item.quantity * item.unit_price).toLocaleString('es-CL')}
                        </td>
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
          <div className="card bg-gray-50 rounded-2xl space-y-2">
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
              <span className="text-2xl font-bold text-blue-600">
                ${totalConIva.toLocaleString('es-CL')}
              </span>
            </div>
          </div>
        )}

        <div className="flex gap-4">
          <button
            type="submit"
            className="btn-primary rounded-xl"
            disabled={items.length === 0 || createSaleMutation.isPending}
          >
            {createSaleMutation.isPending ? 'Registrando...' : 'Registrar venta'}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-secondary rounded-xl">
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
