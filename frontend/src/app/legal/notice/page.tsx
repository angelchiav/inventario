export default function LegalNoticePage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="card">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Aviso Legal</h1>
          
          <div className="prose prose-gray max-w-none space-y-6">
            <section>
              <h2 className="text-xl font-semibold mb-3">1. Datos Identificativos</h2>
              <p className="text-gray-700 leading-relaxed">
                En cumplimiento del artículo 10 de la Ley N° 20.575 sobre Regulación de Sitios Web y Comercio Electrónico de Chile, 
                se informa que el Sistema de Inventario Empresarial es una plataforma de gestión de inventario operada bajo la 
                legislación chilena.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">2. Objeto</h2>
              <p className="text-gray-700 leading-relaxed">
                El presente aviso legal regula el uso del sitio web y del sistema de gestión de inventario. Al acceder y utilizar 
                este servicio, el usuario acepta las condiciones establecidas en este aviso legal.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">3. Condiciones de Acceso y Uso</h2>
              <p className="text-gray-700 leading-relaxed">
                El acceso al sistema requiere registro previo y la aceptación de los términos y condiciones de uso. El usuario se 
                compromete a utilizar el sistema de manera responsable y conforme a la legislación vigente en Chile.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">4. Responsabilidades</h2>
              <p className="text-gray-700 leading-relaxed">
                El Sistema de Inventario Empresarial se proporciona "tal cual" y "según disponibilidad". No garantizamos la 
                disponibilidad ininterrumpida del servicio ni la ausencia de errores. El usuario es responsable de:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li>La veracidad de los datos proporcionados</li>
                <li>El uso adecuado del sistema</li>
                <li>Mantener la confidencialidad de sus credenciales</li>
                <li>Realizar copias de seguridad de sus datos cuando corresponda</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">5. Propiedad Intelectual e Industrial</h2>
              <p className="text-gray-700 leading-relaxed">
                Todos los contenidos del sistema, incluyendo textos, gráficos, logos, iconos, imágenes, compilaciones de datos y 
                software, son propiedad del Sistema de Inventario Empresarial o de sus proveedores de contenido y están protegidos 
                por las leyes de propiedad intelectual e industrial de Chile.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">6. Protección de Datos</h2>
              <p className="text-gray-700 leading-relaxed">
                El tratamiento de datos personales se realiza de conformidad con la Ley N° 19.628 sobre Protección de la Vida Privada 
                y su reglamento. Para más información, consulte nuestra Política de Privacidad.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">7. Ley Aplicable y Jurisdicción</h2>
              <p className="text-gray-700 leading-relaxed">
                Este aviso legal se rige por la legislación chilena. Para cualquier controversia derivada del uso del sistema, las 
                partes se someten a los juzgados y tribunales de Chile, renunciando expresamente a cualquier otro fuero que pudiera 
                corresponderles.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">8. Modificaciones</h2>
              <p className="text-gray-700 leading-relaxed">
                Nos reservamos el derecho de modificar este aviso legal en cualquier momento. Las modificaciones entrarán en vigor 
                desde su publicación en el sistema. Se recomienda revisar periódicamente este aviso legal.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">9. Enlaces a Terceros</h2>
              <p className="text-gray-700 leading-relaxed">
                El sistema puede contener enlaces a sitios web de terceros. No tenemos control sobre estos sitios y no asumimos 
                responsabilidad por su contenido o políticas de privacidad.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">10. Contacto</h2>
              <p className="text-gray-700 leading-relaxed">
                Para cualquier consulta relacionada con este aviso legal, puede contactarnos a través de los canales de comunicación 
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
