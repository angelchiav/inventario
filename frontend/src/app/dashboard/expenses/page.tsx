'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { Search, Plus, Pencil, Trash2 } from 'lucide-react';
import { apiGet, apiPost, apiPut, apiDelete } from '@/lib/api';

type Expense = { id: string; type: string; amount: number; description?: string; period: string };

const typeLabels: Record<string, string> = {
  rent: 'Arriendo',
  salary: 'Sueldos',
  supplier: 'Proveedor',
  misc: 'Otros',
};

const typeOptions = [
  { value: 'rent', label: 'Arriendo' },
  { value: 'salary', label: 'Sueldos' },
  { value: 'supplier', label: 'Proveedor' },
  { value: 'misc', label: 'Otros' },
];

function todayYYYYMMDD() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export default function ExpensesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [editExpense, setEditExpense] = useState<Expense | null>(null);
  const [form, setForm] = useState({
    type: 'misc',
    amount: '',
    description: '',
    period: todayYYYYMMDD(),
  });

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => apiGet<Expense[]>('/api/v1/expenses'),
  });

  const createMutation = useMutation({
    mutationFn: (body: { type: string; amount: number; description?: string; period: string }) =>
      apiPost<Expense>('/api/v1/expenses', {
        type: body.type,
        amount: body.amount,
        description: body.description || undefined,
        period: body.period,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      setModal(null);
      setForm({ type: 'misc', amount: '', description: '', period: todayYYYYMMDD() });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { type: string; amount: number; description?: string; period: string } }) =>
      apiPut(`/api/v1/expenses/${id}`, {
        type: body.type,
        amount: body.amount,
        description: body.description || undefined,
        period: body.period,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      setModal(null);
      setEditExpense(null);
      setForm({ type: 'misc', amount: '', description: '', period: todayYYYYMMDD() });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/v1/expenses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });

  const filteredExpenses = useMemo(() => {
    let list = expenses;
    if (typeFilter) list = list.filter((e) => e.type === typeFilter);
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter(
      (e) =>
        (e.description && e.description.toLowerCase().includes(q)) ||
        (typeLabels[e.type] && typeLabels[e.type].toLowerCase().includes(q)) ||
        e.period.toLowerCase().includes(q)
    );
  }, [expenses, typeFilter, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!form.period || isNaN(amount) || amount < 0) return;
    if (editExpense) {
      updateMutation.mutate({
        id: editExpense.id,
        body: {
          type: form.type,
          amount,
          description: form.description.trim() || undefined,
          period: form.period,
        },
      });
    } else {
      createMutation.mutate({
        type: form.type,
        amount,
        description: form.description.trim() || undefined,
        period: form.period,
      });
    }
  };

  const openEdit = (exp: Expense) => {
    setEditExpense(exp);
    setForm({
      type: exp.type,
      amount: String(exp.amount),
      description: exp.description ?? '',
      period: exp.period,
    });
    setModal('edit');
  };

  const openCreate = () => {
    setEditExpense(null);
    setForm({ type: 'misc', amount: '', description: '', period: todayYYYYMMDD() });
    setModal('create');
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="mb-1 text-3xl font-bold tracking-tight text-gray-900">Gastos</h1>
          <p className="text-sm text-gray-500">Registro de gastos operativos (sueldos, arriendos, etc.)</p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary rounded-xl inline-flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Nuevo gasto
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            placeholder="Buscar por descripción o período..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="input max-w-[180px]"
        >
          <option value="">Todos los tipos</option>
          {typeOptions.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        {(search || typeFilter) && (
          <span className="text-sm text-gray-500">
            {filteredExpenses.length} de {expenses.length}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="card py-12 text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-gray-200 border-t-blue-600" />
          <p className="text-gray-500">Cargando...</p>
        </div>
      ) : (
        <div className="card overflow-hidden rounded-xl p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Monto</th>
                  <th>Descripción</th>
                  <th>Período</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((e) => (
                  <tr key={e.id} className="hover:bg-gray-50/80 transition-colors duration-150">
                    <td><span className="badge badge-gray">{typeLabels[e.type] ?? e.type}</span></td>
                    <td className="font-medium">${e.amount.toLocaleString('es-CL')}</td>
                    <td>{e.description || '—'}</td>
                    <td>{e.period}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(e)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
                      >
                        <Pencil className="h-4 w-4" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof window !== 'undefined' && window.confirm('¿Eliminar este gasto?')) {
                            deleteMutation.mutate(e.id);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 ml-2"
                      >
                        <Trash2 className="h-4 w-4" />
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredExpenses.length === 0 && (
            <div className="py-12 text-center text-gray-500">
              {expenses.length === 0
                ? 'No hay gastos registrados. Haz clic en "Nuevo gasto" para agregar sueldos, arriendos, etc.'
                : 'No hay resultados para el filtro.'}
            </div>
          )}
        </div>
      )}

      {/* Modal crear / editar */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-semibold mb-4">{editExpense ? 'Editar gasto' : 'Nuevo gasto'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo *</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                  className="input"
                  required
                >
                  {typeOptions.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Monto *</label>
                <input
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  className="input"
                  placeholder="0"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Período (fecha) *</label>
                <input
                  type="date"
                  value={form.period}
                  onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="input"
                  placeholder="Ej: Arriendo enero, Sueldos equipo..."
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="btn-primary rounded-xl"
                  disabled={!form.period || form.amount === '' || Number(form.amount) < 0 || createMutation.isPending || updateMutation.isPending}
                >
                  {editExpense ? (updateMutation.isPending ? 'Guardando...' : 'Guardar') : (createMutation.isPending ? 'Creando...' : 'Crear')}
                </button>
                <button
                  type="button"
                  onClick={() => { setModal(null); setEditExpense(null); }}
                  className="btn-secondary rounded-xl"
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
          </div>
        </div>
      )}
    </div>
  );
}
