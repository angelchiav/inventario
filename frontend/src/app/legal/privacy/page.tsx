export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="card">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Política de Privacidad</h1>
          
          <div className="prose prose-gray max-w-none space-y-6">
            <section>
              <h2 className="text-xl font-semibold mb-3">1. Información que Recopilamos</h2>
              <p className="text-gray-700 leading-relaxed">
                En cumplimiento de la Ley N° 19.628 sobre Protección de la Vida Privada de Chile, recopilamos la siguiente información:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li><strong>Información de cuenta:</strong> correo electrónico, contraseña (encriptada)</li>
                <li><strong>Datos de uso:</strong> registros de acceso, acciones realizadas en el sistema</li>
                <li><strong>Datos empresariales:</strong> información sobre productos, proveedores, ventas, compras y gastos ingresados por el usuario</li>
                <li><strong>Información técnica:</strong> dirección IP, tipo de navegador, sistema operativo</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">2. Uso de la Información</h2>
              <p className="text-gray-700 leading-relaxed">
                Utilizamos la información recopilada para:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li>Proporcionar y mejorar nuestros servicios</li>
                <li>Autenticar usuarios y prevenir fraudes</li>
                <li>Generar reportes y análisis solicitados por el usuario</li>
                <li>Cumplir con obligaciones legales</li>
                <li>Comunicarnos con los usuarios sobre el servicio</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">3. Protección de Datos</h2>
              <p className="text-gray-700 leading-relaxed">
                Implementamos medidas de seguridad técnicas y organizativas apropiadas para proteger sus datos personales contra 
                acceso no autorizado, alteración, divulgación o destrucción. Esto incluye:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li>Encriptación de datos en tránsito y en reposo</li>
                <li>Controles de acceso basados en roles</li>
                <li>Monitoreo regular de seguridad</li>
                <li>Copias de seguridad regulares</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">4. Compartir Información</h2>
              <p className="text-gray-700 leading-relaxed">
                No vendemos, alquilamos ni compartimos sus datos personales con terceros, excepto en las siguientes circunstancias:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li>Cuando sea requerido por ley o por orden judicial</li>
                <li>Con proveedores de servicios que nos ayudan a operar el sistema (bajo acuerdos de confidencialidad)</li>
                <li>Con su consentimiento explícito</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">5. Sus Derechos</h2>
              <p className="text-gray-700 leading-relaxed">
                De acuerdo con la Ley N° 19.628, usted tiene derecho a:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li><strong>Acceso:</strong> Solicitar información sobre los datos personales que tenemos sobre usted</li>
                <li><strong>Rectificación:</strong> Corregir datos inexactos o incompletos</li>
                <li><strong>Cancelación:</strong> Solicitar la eliminación de sus datos personales</li>
                <li><strong>Oposición:</strong> Oponerse al procesamiento de sus datos personales en ciertas circunstancias</li>
                <li><strong>Portabilidad:</strong> Recibir sus datos en un formato estructurado y de uso común</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">6. Cookies y Tecnologías Similares</h2>
              <p className="text-gray-700 leading-relaxed">
                Utilizamos cookies y tecnologías similares para mejorar su experiencia en el sistema. Las cookies son pequeños archivos 
                de texto almacenados en su dispositivo. Puede configurar su navegador para rechazar cookies, aunque esto puede afectar 
                la funcionalidad del sistema.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">7. Retención de Datos</h2>
              <p className="text-gray-700 leading-relaxed">
                Conservamos sus datos personales durante el tiempo necesario para cumplir con los fines para los que fueron recopilados, 
                incluyendo cualquier requisito legal, contable o de informes. Cuando ya no necesitemos sus datos, los eliminaremos de 
                forma segura.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">8. Transferencias Internacionales</h2>
              <p className="text-gray-700 leading-relaxed">
                Sus datos pueden ser procesados y almacenados fuera de Chile. En tales casos, nos aseguramos de que existan salvaguardas 
                adecuadas para proteger sus datos de acuerdo con las leyes chilenas de protección de datos.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">9. Menores de Edad</h2>
              <p className="text-gray-700 leading-relaxed">
                El sistema no está dirigido a menores de 18 años. No recopilamos intencionalmente información personal de menores. 
                Si descubrimos que hemos recopilado información de un menor, la eliminaremos inmediatamente.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">10. Cambios a esta Política</h2>
              <p className="text-gray-700 leading-relaxed">
                Podemos actualizar esta política de privacidad ocasionalmente. Le notificaremos sobre cambios significativos publicando 
                la nueva política en esta página y actualizando la fecha de "última actualización". Le recomendamos revisar esta política 
                periódicamente.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">11. Contacto</h2>
              <p className="text-gray-700 leading-relaxed">
                Si tiene preguntas o inquietudes sobre esta política de privacidad o sobre cómo manejamos sus datos personales, 
                puede contactarnos a través de los canales de comunicación proporcionados en el sistema.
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
