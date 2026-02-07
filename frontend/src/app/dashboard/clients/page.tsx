'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import Link from 'next/link';
import { Search, UserCircle, FileText, UserPlus, Pencil } from 'lucide-react';
import { apiGet, apiPost, apiPut } from '@/lib/api';

type Client = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  rut?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
};

export default function ClientsPage() {
  const [filterQ, setFilterQ] = useState('');
  const [filterEmail, setFilterEmail] = useState('');
  const [filterPhone, setFilterPhone] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Client>>({ name: '', email: '', phone: '', address: '', rut: '', notes: '' });
  const queryClient = useQueryClient();

  const queryParams = new URLSearchParams();
  if (filterQ.trim()) queryParams.set('q', filterQ.trim());
  if (filterEmail.trim()) queryParams.set('email', filterEmail.trim());
  if (filterPhone.trim()) queryParams.set('phone', filterPhone.trim());
  const queryString = queryParams.toString();

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['clients', queryString],
    queryFn: () => apiGet<Client[]>(`/api/v1/clients${queryString ? `?${queryString}` : ''}`),
  });

  const createMutation = useMutation({
    mutationFn: (body: Partial<Client>) => apiPost('/api/v1/clients', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['clients', 'names'] });
      setShowForm(false);
      setForm({ name: '', email: '', phone: '', address: '', rut: '', notes: '' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...body }: Partial<Client> & { id: string }) => apiPut(`/api/v1/clients/${id}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['clients', 'names'] });
      setEditingId(null);
      setForm({ name: '', email: '', phone: '', address: '', rut: '', notes: '' });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name?.trim()) return;
    createMutation.mutate({
      name: form.name.trim(),
      email: form.email?.trim() || undefined,
      phone: form.phone?.trim() || undefined,
      address: form.address?.trim() || undefined,
      rut: form.rut?.trim() || undefined,
      notes: form.notes?.trim() || undefined,
    });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !form.name?.trim()) return;
    updateMutation.mutate({
      id: editingId,
      name: form.name.trim(),
      email: form.email?.trim() || undefined,
      phone: form.phone?.trim() || undefined,
      address: form.address?.trim() || undefined,
      rut: form.rut?.trim() || undefined,
      notes: form.notes?.trim() || undefined,
    });
  };

  const startEdit = (c: Client) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      email: c.email ?? '',
      phone: c.phone ?? '',
      address: c.address ?? '',
      rut: c.rut ?? '',
      notes: c.notes ?? '',
    });
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="mb-1 text-3xl font-bold tracking-tight text-gray-900">Clientes</h1>
        <p className="text-sm text-gray-500">
          Lista de clientes con datos de contacto. Crear o editar para usarlos al registrar ventas.
        </p>
      </div>

      {/* Filtros */}
      <div className="card mb-6">
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Search className="h-5 w-5 text-blue-600" />
          Filtros de búsqueda
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Buscar (nombre, email o teléfono)</label>
            <input
              type="search"
              value={filterQ}
              onChange={(e) => setFilterQ(e.target.value)}
              className="input"
              placeholder="Texto..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="text"
              value={filterEmail}
              onChange={(e) => setFilterEmail(e.target.value)}
              className="input"
              placeholder="Filtrar por email"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
            <input
              type="text"
              value={filterPhone}
              onChange={(e) => setFilterPhone(e.target.value)}
              className="input"
              placeholder="Filtrar por teléfono"
            />
          </div>
        </div>
      </div>

      {/* Crear cliente */}
      <div className="card mb-6">
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-blue-600" />
          {editingId ? 'Editar cliente' : 'Crear cliente'}
        </h2>
        {(showForm || editingId) && (
          <form
            onSubmit={editingId ? handleUpdate : handleCreate}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                <input
                  type="text"
                  value={form.name ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="input"
                  placeholder="Nombre o razón social"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="input"
                  placeholder="correo@ejemplo.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                <input
                  type="text"
                  value={form.phone ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="input"
                  placeholder="+56 9 1234 5678"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">RUT</label>
                <input
                  type="text"
                  value={form.rut ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, rut: e.target.value }))}
                  className="input"
                  placeholder="12.345.678-9"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Dirección</label>
              <input
                type="text"
                value={form.address ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                className="input"
                placeholder="Dirección completa"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
              <textarea
                value={form.notes ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                className="input min-h-[80px]"
                placeholder="Notas internas"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                className="btn-primary rounded-xl"
                disabled={!form.name?.trim() || createMutation.isPending || updateMutation.isPending}
              >
                {editingId
                  ? (updateMutation.isPending ? 'Guardando...' : 'Guardar')
                  : (createMutation.isPending ? 'Creando...' : 'Crear cliente')}
              </button>
              <button
                type="button"
                className="btn-secondary rounded-xl"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm({ name: '', email: '', phone: '', address: '', rut: '', notes: '' });
                }}
              >
                Cancelar
              </button>
            </div>
            {(createMutation.isError || updateMutation.isError) && (
              <p className="text-sm text-red-600">
                {(createMutation.error || updateMutation.error) instanceof Error
                  ? (createMutation.error || updateMutation.error).message
                  : 'Error'}
              </p>
            )}
          </form>
        )}
        {!showForm && !editingId && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="btn-primary rounded-xl"
          >
            + Crear cliente
          </button>
        )}
      </div>

      {/* Lista */}
      {isLoading ? (
        <div className="card py-12 text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-gray-200 border-t-blue-600" />
          <p className="text-gray-500">Cargando clientes...</p>
        </div>
      ) : clients.length === 0 ? (
        <div className="card py-12 text-center">
          <UserCircle className="mx-auto mb-4 h-12 w-12 text-gray-300" />
          <p className="mb-2 text-gray-600">No hay clientes</p>
          <p className="text-sm text-gray-500">
            Crea un cliente arriba o registra una venta con nombre de cliente.
          </p>
          <Link href="/dashboard/sales/new" className="btn-primary mt-4 inline-block rounded-xl">
            Nueva venta
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden rounded-xl p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Dirección</th>
                  <th>RUT</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/80 transition-colors duration-150">
                    <td className="font-medium text-gray-900">{c.name}</td>
                    <td className="text-gray-600">{c.email ?? '—'}</td>
                    <td className="text-gray-600">{c.phone ?? '—'}</td>
                    <td className="text-gray-600 max-w-[200px] truncate" title={c.address}>{c.address ?? '—'}</td>
                    <td className="text-gray-600">{c.rut ?? '—'}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => startEdit(c)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
                      >
                        <Pencil className="h-4 w-4" />
                        Editar
                      </button>
                      <Link
                        href={`/dashboard/clients/history?client=${encodeURIComponent(c.name)}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 ml-2"
                      >
                        <FileText className="h-4 w-4" />
                        Historial
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
