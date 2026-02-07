export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="card">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Términos y Condiciones de Uso</h1>
          
          <div className="prose prose-gray max-w-none space-y-6">
            <section>
              <h2 className="text-xl font-semibold mb-3">1. Aceptación de los Términos</h2>
              <p className="text-gray-700 leading-relaxed">
                Al acceder y utilizar el Sistema de Inventario Empresarial, usted acepta estar sujeto a estos términos y condiciones de uso. 
                Si no está de acuerdo con alguna parte de estos términos, no debe utilizar el sistema.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">2. Descripción del Servicio</h2>
              <p className="text-gray-700 leading-relaxed">
                El Sistema de Inventario Empresarial es una plataforma de gestión de inventario que permite a las empresas administrar 
                productos, proveedores, órdenes de compra, ventas, gastos y generar reportes. El servicio se proporciona "tal cual" y 
                está sujeto a disponibilidad.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">3. Registro y Cuentas de Usuario</h2>
              <p className="text-gray-700 leading-relaxed">
                Para utilizar el sistema, debe crear una cuenta proporcionando información precisa y completa. Usted es responsable de 
                mantener la confidencialidad de sus credenciales de acceso y de todas las actividades que ocurran bajo su cuenta. 
                Debe notificar inmediatamente cualquier uso no autorizado de su cuenta.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">4. Uso Aceptable</h2>
              <p className="text-gray-700 leading-relaxed">
                Usted se compromete a utilizar el sistema únicamente para fines legales y de acuerdo con estos términos. Está prohibido:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li>Utilizar el sistema para actividades ilegales o no autorizadas</li>
                <li>Intentar acceder a áreas restringidas del sistema</li>
                <li>Interferir con el funcionamiento del sistema</li>
                <li>Compartir sus credenciales de acceso con terceros</li>
                <li>Realizar ingeniería inversa o intentar extraer el código fuente</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">5. Propiedad Intelectual</h2>
              <p className="text-gray-700 leading-relaxed">
                Todo el contenido del sistema, incluyendo pero no limitado a texto, gráficos, logos, iconos, imágenes y software, 
                es propiedad del Sistema de Inventario Empresarial o de sus proveedores de contenido y está protegido por las leyes 
                de propiedad intelectual de Chile y tratados internacionales.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">6. Limitación de Responsabilidad</h2>
              <p className="text-gray-700 leading-relaxed">
                En la máxima medida permitida por la ley chilena, el Sistema de Inventario Empresarial no será responsable por daños 
                directos, indirectos, incidentales, especiales o consecuentes que resulten del uso o la imposibilidad de usar el sistema, 
                incluso si se ha advertido sobre la posibilidad de tales daños.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">7. Modificaciones del Servicio</h2>
              <p className="text-gray-700 leading-relaxed">
                Nos reservamos el derecho de modificar, suspender o discontinuar cualquier aspecto del servicio en cualquier momento 
                sin previo aviso. No seremos responsables ante usted ni ante ningún tercero por cualquier modificación, suspensión o 
                discontinuación del servicio.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">8. Terminación</h2>
              <p className="text-gray-700 leading-relaxed">
                Podemos terminar o suspender su acceso al sistema inmediatamente, sin previo aviso, por cualquier motivo, incluyendo 
                si incumple estos términos y condiciones. Tras la terminación, su derecho a utilizar el sistema cesará inmediatamente.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">9. Ley Aplicable</h2>
              <p className="text-gray-700 leading-relaxed">
                Estos términos y condiciones se rigen por las leyes de la República de Chile. Cualquier disputa relacionada con estos 
                términos será sometida a la jurisdicción exclusiva de los tribunales de Chile.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">10. Contacto</h2>
              <p className="text-gray-700 leading-relaxed">
                Para cualquier consulta sobre estos términos y condiciones, puede contactarnos a través de los canales de comunicación 
                proporcionados en el sistema.
              </p>
            </section>

            <div className="mt-8 pt-6 border-t border-gray-200">
              <p className="text-sm text-gray-600">
                Última actualización: {new Date().toLocaleDateString('es-CL', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
