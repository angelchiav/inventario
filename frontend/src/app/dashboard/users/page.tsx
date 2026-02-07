'use client';

import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api';

type User = { id: string; email: string; role: string };

export default function UsersPage() {
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => apiGet<User[]>('/api/v1/users'),
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Usuarios</h1>
      {isLoading ? <p>Cargando...</p> : (
        <div className="bg-white rounded shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="text-left p-3">Email</th>
                <th className="text-left p-3">Rol</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="p-3">{u.email}</td>
                  <td className="p-3">{u.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
