'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { apiGet, apiPost, apiPut, apiDelete } from '@/lib/api';
import { handleFormArrowKeys } from '@/lib/formKeyboardNav';

const IVA_PERCENT = 19;

type Product = { id: string; sku: string; name: string; description?: string; unit: string; unit_price?: number; min_stock: number; max_stock?: number };

const initialForm = {
  sku: '',
  name: '',
  description: '',
  unit: 'unit',
  min_stock: 0,
  max_stock: '',
  unit_price: '',
  initial_stock: '',
};

export default function ProductsPage() {
  const queryClient = useQueryClient();
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState('');

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => apiGet<Product[]>('/api/v1/products'),
  });

  const createMutation = useMutation({
    mutationFn: (body: typeof form) =>
      apiPost<Product>('/api/v1/products', {
        sku: body.sku,
        name: body.name,
        description: body.description || undefined,
        unit: body.unit,
        min_stock: body.min_stock,
        max_stock: body.max_stock ? Number(body.max_stock) : null,
        unit_price: body.unit_price ? Number(body.unit_price) : null,
        initial_stock: body.initial_stock ? Number(body.initial_stock) : 0,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      setModal(null);
      setForm(initialForm);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: typeof form }) =>
      apiPut(`/api/v1/products/${id}`, {
        sku: body.sku,
        name: body.name,
        description: body.description || undefined,
        unit: body.unit,
        min_stock: body.min_stock,
        max_stock: body.max_stock ? Number(body.max_stock) : null,
        unit_price: body.unit_price ? Number(body.unit_price) : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      setModal(null);
      setEditProduct(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/v1/products/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });

  const openEdit = (p: Product) => {
    setEditProduct(p);
    setForm({
      ...initialForm,
      sku: p.sku,
      name: p.name,
      description: p.description ?? '',
      unit: p.unit,
      min_stock: p.min_stock,
      max_stock: p.max_stock != null ? String(p.max_stock) : '',
      unit_price: p.unit_price != null ? String(p.unit_price) : '',
    });
    setModal('edit');
  };

  const filteredProducts = useMemo(() => {
    if (!search.trim()) return products;
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
    );
  }, [products, search]);

  const UNIDADES = [
    { value: 'unit', label: 'Unidad (u)' },
    { value: 'kg', label: 'Kilogramo (kg)' },
    { value: 'g', label: 'Gramo (g)' },
    { value: 'L', label: 'Litro (L)' },
    { value: 'ml', label: 'Mililitro (ml)' },
    { value: 'm', label: 'Metro (m)' },
    { value: 'm2', label: 'Metro cuadrado (m²)' },
    { value: 'caja', label: 'Caja' },
    { value: 'pack', label: 'Pack' },
    { value: 'docena', label: 'Docena' },
    { value: 'otro', label: 'Otro' },
  ];

  return (
    <div>
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1 tracking-tight">Productos</h1>
          <p className="text-gray-500 text-sm">Gestiona tu catálogo de productos</p>
        </div>
        <button
          onClick={() => {
            setModal('create');
            setForm(initialForm);
          }}
          className="btn-primary rounded-xl"
        >
          + Nuevo producto
        </button>
      </div>

      {isLoading ? (
        <div className="card text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando productos...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600 mb-4">No hay productos registrados</p>
          <button onClick={() => setModal('create')} className="btn-primary">
            Crear primer producto
          </button>
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                placeholder="Buscar por nombre, SKU o descripción..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-9"
              />
            </div>
            {search && (
              <span className="text-sm text-gray-500">
                {filteredProducts.length} de {products.length}
              </span>
            )}
          </div>
          <div className="card overflow-hidden rounded-xl p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Nombre</th>
                  <th>Descripción</th>
                  <th>Unidad</th>
                  <th>Precio</th>
                  <th>Stock mín.</th>
                  <th>Stock máx.</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/80 transition-colors duration-150">
                    <td className="font-mono text-sm">{p.sku}</td>
                    <td className="font-medium">{p.name}</td>
                    <td className="max-w-[200px] truncate text-gray-600" title={p.description ?? ''}>
                      {p.description || '—'}
                    </td>
                    <td>{p.unit}</td>
                    <td>{p.unit_price != null ? `$${p.unit_price.toLocaleString('es-CL')}` : '—'}</td>
                    <td>{p.min_stock}</td>
                    <td>{p.max_stock ?? '—'}</td>
                    <td className="text-right">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/dashboard/products/${p.id}`}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          Ver
                        </Link>
                        <button
                          onClick={() => openEdit(p)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('¿Está seguro de eliminar este producto?')) {
                              deleteMutation.mutate(p.id);
                            }
                          }}
                          className="text-red-600 hover:text-red-800 font-medium"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {filteredProducts.length === 0 && search && (
          <p className="mt-2 text-sm text-gray-500">No hay resultados para &quot;{search}&quot;</p>
        )}
        </>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex min-h-full items-center justify-center bg-black/40 p-4 backdrop-blur-sm sm:p-6">
          <div className="flex max-h-[calc(100vh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:max-h-[calc(100vh-3rem)]">
            {/* Cabecera fija: siempre visible arriba */}
            <div className="flex-shrink-0 border-b border-gray-100 bg-white px-6 py-5 rounded-t-2xl">
              <h2 className="text-xl font-semibold tracking-tight text-gray-900">
                {modal === 'create' ? 'Nuevo producto' : 'Editar producto'}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {modal === 'create' ? 'Complete los datos del producto' : 'Modifique los campos que necesite'}
              </p>
            </div>
            {/* Contenido con scroll interno */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (modal === 'create') {
                  createMutation.mutate(form);
                } else if (editProduct) {
                  updateMutation.mutate({ id: editProduct.id, body: form });
                }
              }}
              onKeyDown={handleFormArrowKeys}
              className="flex min-h-0 flex-1 flex-col overflow-y-auto"
            >
              <div className="space-y-6 px-6 pb-6 pt-5">
              {/* Datos básicos */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 pb-2 border-b border-gray-100">
                  Datos básicos
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Código SKU <span className="text-red-500">*</span>
                    </label>
                    <input
                      placeholder="Ej: PROD-001, ABC123"
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      className="input"
                      required
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Código único de identificación del producto. No se puede repetir.
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre del producto <span className="text-red-500">*</span>
                    </label>
                    <input
                      placeholder="Ej: Laptop 15 pulgadas, Harina 1kg"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="input"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Especificaciones / Descripción */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 pb-2 border-b border-gray-100">
                  Especificaciones y descripción
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Descripción (opcional)
                    </label>
                    <textarea
                      placeholder="Detalles del producto: marca, modelo, características, presentación..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="input min-h-[80px] resize-y"
                      rows={3}
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Incluya información útil para identificar el producto o su presentación.
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unidad de medida
                    </label>
                    <select
                      value={form.unit}
                      onChange={(e) => setForm({ ...form, unit: e.target.value })}
                      className="input"
                    >
                      {UNIDADES.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-gray-500">
                      Unidad en que se vende o controla el stock (unidad, kg, litro, etc.).
                    </p>
                  </div>
                </div>
              </div>

              {/* Precio */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 pb-2 border-b border-gray-100">
                  Precio
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Precio neto (sin IVA)
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={form.unit_price}
                      onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                      className="input"
                      min="0"
                      step="0.01"
                    />
                    {form.unit_price !== '' && !Number.isNaN(Number(form.unit_price)) && Number(form.unit_price) >= 0 && (
                      <p className="mt-1 text-xs text-gray-600">
                        Precio con IVA ({IVA_PERCENT}%): <strong>${(Number(form.unit_price) * (1 + IVA_PERCENT / 100)).toLocaleString('es-CL')}</strong>
                      </p>
                    )}
                    <p className="mt-1 text-xs text-gray-500">
                      Precio unitario de venta sin IVA. Se calcula automáticamente el valor con IVA.
                    </p>
                  </div>
                </div>
              </div>

              {/* Stock inicial (solo al crear) */}
              {modal === 'create' && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 pb-2 border-b border-gray-100">
                    Stock inicial
                  </h3>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cantidad inicial en bodega
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={form.initial_stock}
                      onChange={(e) => setForm({ ...form, initial_stock: e.target.value })}
                      className="input"
                      min="0"
                      step="0.01"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Stock con el que inicia el producto al crearlo. Opcional.
                    </p>
                  </div>
                </div>
              )}

              {/* Niveles de stock */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 pb-2 border-b border-gray-100">
                  Niveles de stock
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Stock mínimo
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={form.min_stock}
                      onChange={(e) => setForm({ ...form, min_stock: Number(e.target.value) })}
                      className="input"
                      min="0"
                      step="0.01"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Alerta cuando el stock baje de este nivel.
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Stock máximo (opcional)
                    </label>
                    <input
                      type="number"
                      placeholder="Sin límite"
                      value={form.max_stock}
                      onChange={(e) => setForm({ ...form, max_stock: e.target.value })}
                      className="input"
                      min="0"
                      step="0.01"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Límite superior de stock si aplica.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-5 border-t border-gray-100">
                <button
                  type="submit"
                  className="btn-primary flex-1 rounded-xl"
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {modal === 'create' ? 'Crear producto' : 'Guardar cambios'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    setEditProduct(null);
                  }}
                  className="btn-secondary rounded-xl"
                >
                  Cancelar
                </button>
              </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
