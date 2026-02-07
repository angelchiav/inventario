import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import Link from 'next/link';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Sistema Inventario Empresarial',
  description: 'Sistema de gestión de inventario empresarial',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={inter.className}>
        <Providers>
          {children}
          <footer className="bg-gray-900 text-white py-8 mt-12">
            <div className="max-w-7xl mx-auto px-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div>
                  <h3 className="font-semibold mb-4">Sistema Inventario</h3>
                  <p className="text-gray-400 text-sm">
                    Gestión de inventario empresarial para optimizar sus operaciones.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold mb-4">Enlaces Legales</h3>
                  <ul className="space-y-2 text-sm">
                    <li>
                      <Link href="/legal/terms" className="text-gray-400 hover:text-white transition-colors">
                        Términos y Condiciones
                      </Link>
                    </li>
                    <li>
                      <Link href="/legal/privacy" className="text-gray-400 hover:text-white transition-colors">
                        Política de Privacidad
                      </Link>
                    </li>
                    <li>
                      <Link href="/legal/notice" className="text-gray-400 hover:text-white transition-colors">
                        Aviso Legal
                      </Link>
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-4">Contacto</h3>
                  <p className="text-gray-400 text-sm">
                    Para consultas, contáctenos a través del sistema.
                  </p>
                </div>
              </div>
              <div className="border-t border-gray-800 mt-8 pt-6 text-center text-sm text-gray-400">
                <p>© {new Date().getFullYear()} Sistema Inventario Empresarial. Todos los derechos reservados.</p>
                <p className="mt-2">Cumplimiento con Ley N° 19.628 y Ley N° 20.575 de Chile</p>
              </div>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
