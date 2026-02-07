'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Home,
  Package,
  Building2,
  ShoppingCart,
  DollarSign,
  Receipt,
  BarChart3,
  UserCircle,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';

const nav: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/dashboard', label: 'Inicio', icon: Home },
  { href: '/dashboard/products', label: 'Productos', icon: Package },
  { href: '/dashboard/suppliers', label: 'Proveedores', icon: Building2 },
  { href: '/dashboard/purchase-orders', label: 'Órdenes de compra', icon: ShoppingCart },
  { href: '/dashboard/sales', label: 'Ventas', icon: DollarSign },
  { href: '/dashboard/clients', label: 'Historial clientes', icon: UserCircle },
  { href: '/dashboard/expenses', label: 'Gastos', icon: Receipt },
  { href: '/dashboard/reports', label: 'Reportes', icon: BarChart3 },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { token, user, loading, logout: authLogout } = useAuth();

  useEffect(() => {
    if (!loading && !token) router.replace('/login');
  }, [token, loading, router]);

  const logout = () => {
    authLogout();
    queryClient.clear();
    router.replace('/login');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50/90">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-gray-200 border-t-blue-600"></div>
          <p className="text-sm text-gray-500">Cargando...</p>
        </div>
      </div>
    );
  }
  
  if (!token) return null;

  const roleLabels: Record<string, string> = {
    admin: 'Administrador',
    operador: 'Operador',
    lectura: 'Solo lectura',
  };

  return (
    <div className="flex min-h-screen bg-gray-50/90">
      {/* Sidebar */}
      <aside className="flex w-64 flex-col bg-gray-900/95 text-white shadow-2xl backdrop-blur-sm">
        <div className="min-w-0 border-b border-gray-800/60 px-4 py-4 sm:px-5 sm:py-5">
          <h2 className="truncate text-lg font-bold tracking-tight text-white sm:text-xl">Sistema Inventario</h2>
          <p className="mt-0.5 truncate text-xs text-gray-400 sm:text-sm" title="Gestión empresarial">Gestión empresarial</p>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {nav.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center rounded-xl px-4 py-3 font-medium transition-all duration-200 ease-out active:scale-[0.98] ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30'
                    : 'text-gray-300 hover:bg-gray-800/80 hover:text-white'
                }`}
              >
                <item.icon className="mr-3 h-5 w-5 shrink-0 opacity-90" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-gray-800/60 p-4">
          <div className="mb-3 flex items-center">
            <div className="mr-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 font-semibold text-white shadow-inner">
              {user?.email?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{user?.email}</p>
              <p className="text-xs text-gray-400">{roleLabels[user?.role || '']}</p>
            </div>
          </div>
          <button
            onClick={logout}
            type="button"
            className="w-full rounded-xl py-2.5 px-4 text-sm text-gray-300 transition-all duration-200 ease-out hover:bg-gray-800/80 hover:text-white"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
