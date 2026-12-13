---
name: ejecutar-casos-evidencias-ppt
description: Ejecuta casos de prueba (automatizados, API o guiados), genera un informe Markdown con los resultados por caso, crea una estructura de carpetas con evidencias individuales por cada TC y elabora una presentación ejecutiva en PowerPoint (.pptx) dividida en Parte 1 (Enfoque Ejecutivo) y Parte 2 (Explicación Técnica). Úsala cuando el usuario confirme que desea iniciar la ejecución de los casos de prueba.
---

# Ejecución de Casos de Prueba, Evidencias y Presentación Ejecutiva

## Objetivo
Ejecutar la batería de casos de prueba diseñada y priorizada en fases anteriores, recopilar evidencias trazables por cada caso de prueba y consolidar los resultados en dos entregables clave: un reporte técnico en Markdown y una presentación ejecutiva en PowerPoint (`.pptx`) con doble audiencia (Negocio y Tecnología).

## Cuándo activar esta skill
- Cuando el usuario confirme explícitamente que desea iniciar la ejecución de los casos de prueba.
- Cuando se necesite correr una suite de pruebas (API, UI, scripts o ejecución asistida) y generar automáticamente evidencias organizadas y un deck ejecutivo de resultados.

## Flujo de Trabajo Obligatorio

### Paso 1: Preparación y Ejecución de Casos de Prueba
1. Identifica los casos de prueba a ejecutar (priorizando el orden RBT: `P1` $\rightarrow$ `P2` $\rightarrow$ `P3` $\rightarrow$ `P4`).
2. Verifica el entorno de ejecución (URLs, credenciales anonimizadas, colección de Postman/Newman, Playwright, Cypress, Pytest, `curl` o ejecución manual guiada si no hay entorno conectado).
3. Ejecuta cada caso de prueba registrando:
   - `ID del Caso` (ej. `TC-001`)
   - `Prioridad RBT` (`P1`–`P4`)
   - `Estado` (`PASSED` | `FAILED` | `BLOCKED` | `SKIPPED`)
   - `Tiempo de ejecución`
   - `Resultado Obtenido` (código HTTP, payload, estado en UI o error exacto)
   - `Evidencia asociada` (ruta al archivo dentro de su carpeta)

### Paso 2: Creación del Folder de Evidencias por Caso de Prueba
Crea una estructura de directorios limpia y trazable en el proyecto:

```text
resultados_qa/
├── reporte_ejecucion_casos.md
├── presentacion_ejecutiva_qa.pptx
└── evidencias/
    ├── TC-001/
    │   ├── request_response.json
    │   ├── consola_logs.txt
    │   └── captura_o_resumen.md
    ├── TC-002/
    │   └── ...
    └── TC-XXX/
        └── ...
```

* **Regla:** Cada caso de prueba ejecutado (`TC-XXX`) **debe tener su propia subcarpeta** dentro de `resultados_qa/evidencias/TC-XXX/` conteniendo sus logs, respuestas HTTP/JSON, capturas de pantalla o archivo de evidencia correspondiente.

### Paso 3: Generación del Archivo Markdown de Resultados
Crea el archivo `resultados_qa/reporte_ejecucion_casos.md` con:
1. **Resumen Ejecutivo de Ejecución:** Fecha, entorno, total de casos, métricas (`Passed`, `Failed`, `Blocked`, `% de éxito`) y dictamen **Go / No-Go**.
2. **Tabla Detallada por Caso de Prueba:** `ID` | `Título` | `Prioridad` | `Estado` | `Resultado Esperado` | `Resultado Obtenido` | `Ruta de Evidencia`.
3. **Detalle de Defectos Encontrados:** Lista de casos `FAILED` con severidad, pasos de reproducción y causa raíz preliminar.

### Paso 4: Elaboración de la Presentación Ejecutiva en PowerPoint (`.pptx`)
Genera el archivo `resultados_qa/presentacion_ejecutiva_qa.pptx` (usando `python-pptx` o `pptxgenjs` según las herramientas disponibles en el entorno) estructurado estrictamente en **dos partes**:

* **Portada y Resumen General:** Título del release, fecha, KPIs de ejecución (gráfico o tarjetas de `Passed / Failed / Blocked`) y recomendación **Go / No-Go**.
* **PARTE 1: Casos de Prueba Más Relevantes (Enfoque Ejecutivo / Negocio):**
  * Selección de los casos críticos (`P1` y `P2`) y defectos de mayor impacto comercial/financiero.
  * Lenguaje claro para gerencia y Product Owners: qué funcionalidad clave se validó, cuál es el impacto para el cliente/negocio y cuál es el estado actual (semáforo visual).
* **PARTE 2: Casos de Prueba Más Relevantes (Explicación Técnica):**
  * Los mismos casos críticos y hallazgos relevantes, pero profundizando a nivel de ingeniería:
  * Arquitectura o endpoint involucrado, payloads de entrada/salida, códigos HTTP, manejo de concurrencia/idempotencia, valores límite (BVA), trazas de error (*stack traces* o logs) y referencia exacta a la carpeta de evidencia (`evidencias/TC-XXX/`).

## Reglas Estrictas
1. **Cero evidencias falsas:** Si un caso no puede ejecutarse automáticamente por falta de acceso al entorno, márcalo como `BLOCKED` o solicita los logs/capturas al usuario; nunca inventes resultados `PASSED`.
2. **Anonimización:** Antes de guardar logs en `evidencias/` o incluir fragmentos técnicos en la Parte 2 del `.pptx`, enmascara tokens (`Bearer ***`), contraseñas y datos PII.
3. **Verificación de entregables:** Al finalizar, confirma explícitamente las rutas creadas de:
   - El archivo `.md` de resultados.
   - El directorio `evidencias/` con las subcarpetas por caso.
   - El archivo `.pptx` generado.