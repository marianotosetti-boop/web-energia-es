# STATE — Registro de Ejecución y Cierre de Sprint 2 (`energia.focofinancieroes.com`)

Última actualización: 2026-12-08 (Sprint 2 finalizado · QA aprobado · Listo para push/deploy)

## Resumen Ejecutivo

- **Alcance:** Ejecutado 100% dentro de `web-energia-es`. Ninguna otra carpeta de `webs-finanzas` fue modificada y las 20 rutas indexadas preexistentes se mantienen intactas.
- **Resultado de Build (`npm run build` / `astro build`):** `EXIT 0` en `3.84s` (22 documentos HTML prerenderizados en `dist/`, 0 errores de compilación, 0 enlaces internos rotos).
- **Listo para Push / Deploy en Cloudflare Pages:** **SÍ** (`@astrojs/cloudflare` configurado, lógica 100% client-side sin librerías externas pesadas).

---

## Matriz de Estado Final por Tarea

| ID | Tarea | Estado | Entregable / Verificación |
|---|---|---|---|
| **PASO 0** | Archivos de control (`AGENT_RULES.md`, `BACKLOG.md`, `STATE.md`) | `DONE` | Creados en la raíz de `web-energia-es`. |
| **T-00** | Auditoría técnica de arquitectura, componentes y URLs | `DONE` | Mapa técnico de Astro 5 + React 19 + Cloudflare y 20 rutas base. |
| **T-01** | Base de datos energía España 2026 (`src/data/es-energy-2026.json`) | `PENDING_HUMAN_VERIFY` | JSON modular con tarifa 2.0TD, IEE 5,1127%, IVA, 50 provincias + Ceuta y Melilla (HSP) y ayudas IRPF/IBI/CAE. |
| **T-02** | Simulador 1: Comparador PVPC vs. Mercado Libre 2.0TD | `DONE` | Publicado en `/comparador-pvpc-vs-mercado-libre-tramos-20td`. |
| **T-03** | Simulador 2: Amortización Placas Solares y Ayudas por Provincia | `DONE` | Publicado en `/calculadora-amortizacion-placas-solares-ayudas-provincia`. |
| **T-04** | Exportación 100% client-side (`.csv`/`.xlsx` y `PDF`) | `DONE` | Botones `Descargar Reporte .csv/.xlsx` y `Exportar Resumen PDF` nativos en navegador con marca `energia.focofinancieroes.com`. |
| **T-05** | Enlazado interno, `affiliates.json`, `JSON-LD` y sitemap | `DONE` | Tarjetas contextuales en las 5 calculadoras y 5 guías, `rel="sponsored nofollow"`, `SoftwareApplication` + `FAQPage` + `BreadcrumbList` y `sitemap.xml` + `sitemap-index.xml`. |
| **T-06** | Build completo de producción y QA final | `DONE` | 22 páginas HTML auditadas, 0 enlaces internos rotos, corrección `className` en `BreakdownBar.tsx` para React 19. |

---

## Elementos en `PENDING_HUMAN_VERIFY`

1. **`src/data/es-energy-2026.json` (Parámetros Energéticos y Fiscales España 2026):**
   - **Tarifa 2.0TD e Impuestos:** Potencias P1 (`30,81 €/kW·año` PVPC ref. / `34,68 €/kW·año` libre ref.) y P2 (`1,42 €/kW·año` PVPC ref. / `4,38 €/kW·año` libre ref.); tramos horarios P1 Punta, P2 Llano y P3 Valle (incluyendo desplazamiento horario en Ceuta y Melilla); IVA `21%` editable (compatible con IGIC/IPSI), Impuesto Especial sobre la Electricidad `5,1127%` (suelo `0,5 €/MWh`), alquiler de contador `0,81 €/mes` y financiación Bono Social `0,39 €/mes`. *Fuentes: CNMC, MITECO y REE / e·sios.*
   - **Precios Medios Orientativos (Editables en UI):** PVPC (`0,218 / 0,146 / 0,098 €/kWh`), Mercado Libre Fija 24h (`0,124 €/kWh`) y Mercado Libre 3 Tramos (`0,189 / 0,132 / 0,086 €/kWh`).
   - **Tabla Solar Provincial (50 provincias + Ceuta y Melilla = 52 territorios):** Horas Solares Pico anuales efectivas (`hspAnnual`, de `1.190` en Gipuzkoa a `1.910` en Las Palmas). *Fuentes: Atlas de Radiación Solar AEMET / IDAE / PVGIS.*
   - **Ayudas y Deducciones:** Tramos IRPF eficiencia energética `20%` (base máx. `5.000 €`), `40%` (base máx. `7.500 €`) y `60%` (hasta `15.000 €` acumulados) con aviso específico para Haciendas Forales (Álava, Bizkaia, Gipuzkoa y Navarra); bonificación IBI municipal configurable (`50%` × `4 años` por defecto) y referencia a monetización CAE (`200 €` orientativos). *Fuentes: Agencia Tributaria (AEAT) y MITECO.*
2. **`src/data/affiliates.json` (URLs comerciales de afiliados):**
   - Los bloques contextuales de comercializadoras 2.0TD e instaladores solares renderizan `rel="sponsored nofollow"` con URLs institucionales válidas temporales (`comparador.cnmc.gob.es`, `esios.ree.es`, `idae.es` con `"isPlaceholderUrl": true`) listas para reemplazar por los enlaces definitivos de afiliación o captación de leads.

---

## Inventario de Archivos Creados y Modificados

### Archivos Creados (11)
- `AGENT_RULES.md`
- `BACKLOG.md`
- `STATE.md`
- `src/data/es-energy-2026.json`
- `src/utils/clientReportExport.ts`
- `src/components/calculators/ReportExportButtons.tsx`
- `src/components/calculators/PvpcVsFreeMarket20TdCalculator.tsx`
- `src/components/calculators/SolarProvincePayback2026Calculator.tsx`
- `src/components/ContextualAffiliateBlock.astro`
- `src/pages/comparador-pvpc-vs-mercado-libre-tramos-20td.astro`
- `src/pages/calculadora-amortizacion-placas-solares-ayudas-provincia.astro`
- `src/pages/sitemap.xml.ts`

### Archivos Modificados (17)
- `public/robots.txt`
- `src/data/affiliates.json`
- `src/components/BaseLayout.astro`
- `src/components/CalculatorLayout.astro`
- `src/components/RelatedCalculators.astro`
- `src/components/charts/BreakdownBar.tsx`
- `src/pages/index.astro`
- `src/pages/comparador-tarifa-luz-pvpc-fija.astro`
- `src/pages/calculadora-placas-solares-autoconsumo.astro`
- `src/pages/calculadora-bateria-virtual-excedentes.astro`
- `src/pages/calculadora-coche-electrico-vs-gasolina.astro`
- `src/pages/calculadora-aerotermia-vs-gas.astro`
- `src/pages/guias/tarifa-luz-pvpc-vs-fija-espana.astro`
- `src/pages/guias/rentabilidad-placas-solares-espana-2026.astro`
- `src/pages/guias/deducciones-irpf-ibi-autoconsumo-espana.astro`
- `src/pages/guias/cuanto-cuesta-cargar-coche-electrico-casa.astro`
- `src/pages/guias/aerotermia-pisos-chalets-espana.astro`
