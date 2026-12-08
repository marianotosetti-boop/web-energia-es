# BACKLOG — Sprint 2 (`energia.focofinancieroes.com`)

## T-00: Auditoría Técnica Inicial
- Inspeccionar la estructura de `web-energia-es`, stack tecnológico, componentes visuales reutilizables (barra de desglose, metodología, barra móvil de resultados, AdSense) y rutas actuales indexadas.
- Registrar el mapa técnico completo en `STATE.md`.

## T-01: Base de Datos Energía España 2026
- Crear archivo JSON modular en `src/data/es-energy-2026.json` con:
  1. Estructura de tarifa `2.0TD` (tramos de energía Punta P1, Llano P2 y Valle P3; tramos de potencia P1 y P2) más parámetros fiscales vigentes en España (IVA eléctrico, Impuesto Especial sobre la Electricidad `5,1127%` y alquiler de contador orientativo).
  2. Precios medios de referencia orientativos (editables por el usuario en la UI) para PVPC por tramo vs. tarifa fija y tarifa discriminada de mercado libre.
  3. Tabla de las 50 provincias de España + Ceuta y Melilla (52 territorios) con Horas Solares Pico (HSP) anuales estimadas para autoconsumo fotovoltaico.
  4. Parámetros orientativos de ayudas y deducciones (deducción IRPF por eficiencia energética 20%/40%/60%, bonificación IBI municipal configurable y referencia a Certificados de Ahorro Energético — CAE).
- Marcar como `PENDING_HUMAN_VERIFY` en `STATE.md` detallando las fuentes oficiales y valores cargados.

## T-02: Simulador 1 — Comparador PVPC vs. Mercado Libre por Tramos Horarios 2.0TD
- Crear calculadora profunda para evaluar tarifa regulada (PVPC) frente a mercado libre (tarifa fija 24h o tarifa 3 periodos).
- Requisitos:
  - Inputs: potencia contratada (P1 y P2 en kW), consumo mensual total con perfiles rápidos editables ("Trabajo en casa", "Fuera todo el día", "Fin de semana / Valle") o ingreso directo de kWh en Punta/Llano/Valle, más precios comparados editables.
  - Desglose completo de factura: término de potencia, término de energía por tramo, Impuesto Eléctrico, alquiler de equipo de medida e IVA.
  - Barra de desglose visual, tabla comparativa mensual/anual y veredicto dinámico con el ahorro neto en euros al año.
  - Bloque de metodología, FAQs específicas, AdSense y barra móvil de resultados.

## T-03: Simulador 2 — Calculadora de Amortización de Placas Solares y Ayudas por Provincia
- Crear calculadora de rentabilidad real de autoconsumo fotovoltaico residencial en España según provincia y ayudas fiscales.
- Requisitos:
  - Selector de Provincia (50 provincias + Ceuta y Melilla), gasto eléctrico mensual actual, tipo de vivienda, coste estimado de la instalación (con valor sugerido editable según kWp), % de autoconsumo directo y precio de compensación de excedentes.
  - Controles opcionales para activar deducción de IRPF (20% / 40% / 60%) y bonificación de IBI (% y años).
  - Resultados clave: producción anual estimada (kWh), ahorro anual (€), coste neto tras ayudas, años de amortización (`payback`) y ahorro neto acumulado a 25 años, con barra de desglose y tabla de flujo simplificado.

## T-04: Exportación 100% Client-Side (CSV/XLSX y PDF)
- Agregar botones de descarga directa ("Descargar Reporte .csv/.xlsx" y "Exportar Resumen PDF") en ambos simuladores nuevos (`T-02` y `T-03`).
- Sin librerías externas pesadas, con desglose numérico completo, parámetros seleccionados y marca de `energia.focofinancieroes.com`.

## T-05: Enlazado Interno, Afiliados y SEO Técnico
- Conectar las calculadoras y guías existentes de `web-energia-es` con tarjetas y enlaces contextuales hacia los dos nuevos simuladores.
- Insertar bloques de recomendación contextual listos para afiliados de comercializadoras de luz e instaladores solares (`rel="sponsored nofollow"`) alimentados desde un archivo central `affiliates.json` con URLs válidas temporales (`isPlaceholderUrl: true`).
- Inyectar `JSON-LD` (`SoftwareApplication` + `FAQPage` + `BreadcrumbList`) y actualizar el sitemap (`sitemap.xml` / `sitemap-index.xml`).

## T-06: Build de Producción y QA Final
- Ejecutar build completo de producción (`npm run build`).
- Verificar 0 errores de compilación y 0 enlaces internos rotos sobre el HTML generado.
- Cerrar `STATE.md` con el resumen ejecutivo completo.
