# AGENT_RULES — Reglas Operativas (`web-energia-es` / `energia.focofinancieroes.com`)

1. **Alcance Estricto:** Trabajar exclusivamente dentro de la carpeta `web-energia-es`. No tocar ninguna otra carpeta de `webs-finanzas`.
2. **Ejecución Autónoma Continua:** Ejecutar las tareas secuencialmente de principio a fin sin solicitar confirmación intermedia. Detenerse únicamente si se requiere una credencial externa o ante un bloqueo crítico tras agotar los reintentos.
3. **Preservación del Sistema Visual y SEO:**
   - Preservar estrictamente el sistema visual existente del proyecto: tipografía, paleta cromática, barras de desglose, bloques de metodología, barra móvil de resultados y contenedores de Google AdSense.
   - No romper ni eliminar ninguna URL actualmente indexada.
4. **Límite Anti-Bucle (Máximo 2 Intentos):**
   - Máximo **2 intentos** de corrección ante cualquier error de build o de código.
   - Si el error persiste al segundo intento, revertir ese cambio puntual, marcar la tarea como `BLOCKED` en `STATE.md` documentando el error exacto y continuar con la siguiente tarea.
5. **Arquitectura Estática 100% Client-Side:**
   - Priorizar lógica 100% client-side liviana (sin dependencias externas pesadas) totalmente compatible con despliegue estático en **Cloudflare Pages**.
