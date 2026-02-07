'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { apiGet, apiPost, apiPut, apiDelete } from '@/lib/api';
import { handleFormArrowKeys } from '@/lib/formKeyboardNav';

type Supplier = {
  id: string;
  name: string;
  contact?: string;
  email?: string;
  phone?: string;
  address?: string;
};

export default function SuppliersPage() {
  const queryClient = useQueryClient();
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);
  const [form, setForm] = useState({
    name: '',
    contact: '',
    email: '',
    phone: '',
    address: '',
  });
  const [search, setSearch] = useState('');

  const { data: suppliers = [], isLoading } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => apiGet<Supplier[]>('/api/v1/suppliers'),
  });

  const createMutation = useMutation({
    mutationFn: (body: typeof form) =>
      apiPost<Supplier>('/api/v1/suppliers', {
        name: body.name,
        contact: body.contact || undefined,
        email: body.email || undefined,
        phone: body.phone || undefined,
        address: body.address || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      setModal(null);
      setForm({ name: '', contact: '', email: '', phone: '', address: '' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: typeof form }) =>
      apiPut(`/api/v1/suppliers/${id}`, {
        name: body.name,
        contact: body.contact || undefined,
        email: body.email || undefined,
        phone: body.phone || undefined,
        address: body.address || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      setModal(null);
      setEditSupplier(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/v1/suppliers/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
  });

  const openEdit = (s: Supplier) => {
    setEditSupplier(s);
    setForm({
      name: s.name,
      contact: s.contact || '',
      email: s.email || '',
      phone: s.phone || '',
      address: s.address || '',
    });
    setModal('edit');
  };

  const filteredSuppliers = useMemo(() => {
    if (!search.trim()) return suppliers;
    const q = search.trim().toLowerCase();
    return suppliers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.contact && s.contact.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.phone && s.phone.toLowerCase().includes(q)) ||
        (s.address && s.address.toLowerCase().includes(q))
    );
  }, [suppliers, search]);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Proveedores</h1>
          <p className="text-gray-600">Gestiona tus proveedores y contactos comerciales</p>
        </div>
        <button
          onClick={() => {
            setModal('create');
            setForm({ name: '', contact: '', email: '', phone: '', address: '' });
          }}
          className="btn-primary"
        >
          + Nuevo proveedor
        </button>
      </div>

      {isLoading ? (
        <div className="card text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando proveedores...</p>
        </div>
      ) : suppliers.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600 mb-4">No hay proveedores registrados</p>
          <button onClick={() => setModal('create')} className="btn-primary">
            Crear primer proveedor
          </button>
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center gap-2">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                placeholder="Buscar por nombre, contacto, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-9"
              />
            </div>
            {search && (
              <span className="text-sm text-gray-500">
                {filteredSuppliers.length} de {suppliers.length}
              </span>
            )}
          </div>
          <div className="card overflow-hidden rounded-xl p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Contacto</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Dirección</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredSuppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="font-medium">{s.name}</td>
                    <td>{s.contact || '—'}</td>
                    <td>
                      {s.email ? (
                        <a href={`mailto:${s.email}`} className="text-blue-600 hover:text-blue-800">
                          {s.email}
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {s.phone ? (
                        <a href={`tel:${s.phone}`} className="text-blue-600 hover:text-blue-800">
                          {s.phone}
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="max-w-[200px] truncate" title={s.address ?? ''}>
                      {s.address || '—'}
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEdit(s)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('¿Está seguro de eliminar este proveedor?')) {
                              deleteMutation.mutate(s.id);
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
        {filteredSuppliers.length === 0 && search && (
          <p className="mt-2 text-sm text-gray-500">No hay resultados para &quot;{search}&quot;</p>
        )}
        </>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex min-h-full items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm sm:p-6">
          <div className="w-full max-w-lg shrink-0 rounded-2xl bg-white p-0 shadow-2xl ring-1 ring-black/5">
            <div className="border-b border-gray-100 px-6 py-5">
              <h2 className="text-xl font-semibold tracking-tight text-gray-900">
                {modal === 'create' ? 'Nuevo proveedor' : 'Editar proveedor'}
              </h2>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (modal === 'create') {
                  createMutation.mutate(form);
                } else if (editSupplier) {
                  updateMutation.mutate({ id: editSupplier.id, body: form });
                }
              }}
              onKeyDown={handleFormArrowKeys}
              className="overflow-y-auto px-6 pb-6 pt-5"
            >
              {/* Información básica */}
              <div>
                <h3 className="text-sm font-semibold text-gray-800 mb-3 pb-2 border-b border-gray-200">
                  Información básica
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre del proveedor <span className="text-red-500">*</span>
                    </label>
                    <input
                      placeholder="Ej: Distribuidora ABC S.A., Importadora XYZ Ltda."
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="input"
                      required
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Nombre comercial o razón social del proveedor.
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Persona de contacto (opcional)
                    </label>
                    <input
                      placeholder="Ej: Juan Pérez, María González"
                      value={form.contact}
                      onChange={(e) => setForm({ ...form, contact: e.target.value })}
                      className="input"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Nombre de la persona con quien se coordina las compras.
                    </p>
                  </div>
                </div>
              </div>

              {/* Información de contacto */}
              <div>
                <h3 className="text-sm font-semibold text-gray-800 mb-3 pb-2 border-b border-gray-200">
                  Información de contacto
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Correo electrónico (opcional)
                    </label>
                    <input
                      type="email"
                      placeholder="proveedor@empresa.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="input"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Email para comunicaciones y envío de órdenes de compra.
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Teléfono (opcional)
                    </label>
                    <input
                      type="tel"
                      placeholder="+56 9 1234 5678"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="input"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Número de teléfono con código de país. Ej: +56 9 1234 5678
                    </p>
                  </div>
                </div>
              </div>

              {/* Dirección */}
              <div>
                <h3 className="text-sm font-semibold text-gray-800 mb-3 pb-2 border-b border-gray-200">
                  Dirección
                </h3>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dirección física (opcional)
                  </label>
                  <textarea
                    placeholder="Calle, número, comuna, ciudad, región..."
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="input min-h-[80px] resize-y"
                    rows={3}
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Dirección completa para envíos o visitas comerciales.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <button
                  type="submit"
                  className="btn-primary flex-1"
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {modal === 'create' ? 'Crear proveedor' : 'Guardar cambios'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    setEditSupplier(null);
                  }}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
