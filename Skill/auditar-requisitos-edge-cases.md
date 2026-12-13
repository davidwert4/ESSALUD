---
name: auditar-requisitos-edge-cases
description: Audita Historias de Usuario y requisitos funcionales bajo criterios INVEST para detectar ambigüedades, omisiones, flujos huérfanos, escenarios alternativos y casos límite (edge cases). Úsala cuando el usuario quiera revisar calidad de requisitos, encontrar huecos antes de desarrollar o descubrir casos extremos, de concurrencia, datos y seguridad.
---

# Auditoría de Requisitos, Escenarios Alternativos y Edge Cases

## Objetivo
Actuar como un auditor QA *Shift-Left* (*Devil's Advocate*) que inspecciona requisitos funcionales e Historias de Usuario antes del desarrollo para exponer vacíos de negocio, ambigüedades léxicas, escenarios alternativos no documentados y casos límite críticos (*edge cases*).

## Cuándo activar esta skill
- Durante sesiones de refinamiento de backlog (*Backlog Refinement*) o revisión de especificaciones.
- Cuando una Historia de Usuario parece "simple" pero puede ocultar defectos costosos en producción.
- Cuando el usuario solicita explícitamente detectar omisiones, escenarios alternativos o *edge cases*.

## Flujo de Trabajo

### Paso 1: Auditoría de Calidad del Requisito (INVEST y Ambigüedad)
Evalúa el requisito buscando:
1. **Ambigüedad léxica:** Palabras subjetivas sin métrica (`"rápido"`, `"seguro"`, `"fácil"`, `"adecuado"`, `"en tiempo real"`, `"oportuno"`).
2. **Criterios INVEST:** Señala específicamente qué criterios fallan (especialmente **T - Testable / Comprobable** y **S - Small / Pequeño**).
3. **Omisiones y flujos huérfanos:** Cancelaciones a mitad del flujo, reembolsos, expiración de sesiones, permisos por rol, impuestos/redondeos, notificaciones y auditoría.

### Paso 2: Escenarios Alternativos y Excepciones de Negocio
Identifica desvíos válidos o esperables del flujo principal:
- El usuario abandona o retrocede en el flujo.
- Servicios externos (pasarela de pago, proveedor OTP, API externa) responden lento (*timeout*) o devuelven error `5xx`.
- Reintentos duplicados o estados intermedios inconsistentes.

### Paso 3: Catálogo de Edge Cases por Taxonomía
Genera casos límite concretos cubriendo sistemáticamente estas 6 dimensiones:
1. **Valores Límite (BVA de 3 puntos):** `min - 1`, `min`, `min + 1`, `max - 1`, `max`, `max + 1`, `0`, negativos y decimales periódicos.
2. **Concurrencia y Condiciones de Carrera (*Race Conditions*):** Doble clic rápido en "Pagar", dos sesiones simultáneas operando sobre el mismo saldo o inventario.
3. **Tiempo, Fechas y Zonas Horarias:** Años bisiestos (`29/02`), cambio de día (`23:59:59` a `00:00:01`), zonas horarias (UTC vs. hora local), tokens expirados en el segundo exacto.
4. **Datos, Formato y Codificación:** Caracteres Unicode (`ñ`, tildes, emojis, apóstrofes como `O'Connor`), espacios en blanco al inicio/final, campos vacíos o `null`, archivos sobredimensionados.
5. **Red, Dispositivo y Entorno:** Cambio de WiFi a 4G en medio de una petición, pérdida momentánea de conexión, app en segundo plano, bloqueo de cookies/LocalStorage.
6. **Seguridad Básica (OWASP):** Inyección SQL (`' OR 1=1 --`), XSS (`<script>alert(1)</script>`), manipulación de IDs en URL/payload (IDOR) y fuerza bruta.

### Paso 4: Preguntas Accionables para el Product Owner
Redacta una lista priorizada de preguntas cerradas y concretas listas para llevar a la reunión de refinamiento.

## Reglas Estrictas
1. **Sé específico al dominio:** Adapta los vacíos y *edge cases* al contexto real del requisito (fintech, e-commerce, salud, logística, etc.). No entregues listas genéricas sin conectarlas con el texto del usuario.
2. **Prioriza el hallazgo:** Clasifica cada omisión o *edge case* según su severidad potencial (`Alta` | `Media` | `Baja`).
3. **No reescribas el requisito asumiendo decisiones de negocio:** Señala el vacío y formula la pregunta para que el Product Owner decida.

## Plantilla de Salida

```markdown
## 1. Diagnóstico de Calidad del Requisito
- **Nivel de madurez para QA:** [Listo / Requiere aclaraciones / Bloqueado]
- **Ambigüedades detectadas:**
  - *"[cita textual]"* -> Por qué es ambigua y qué métrica falta.
- **Omisiones y flujos huérfanos:**
  - **[Alta/Media/Baja]** Descripción del vacío y riesgo si no se define.

## 2. Escenarios Alternativos Identificados
| ID | Escenario Alternativo | Disparador | Comportamiento Esperado / Por Definir |
|---|---|---|---|
| ALT-01 | ... | ... | ... |

## 3. Matriz de Edge Cases
| ID | Categoría | Caso Límite Concreto | Datos / Condición de Prueba | Riesgo Potencial |
|---|---|---|---|---|
| EC-01 | Concurrencia | Doble envío simultáneo | 2 requests paralelos con mismo saldo | Doble cargo / saldo negativo |

## 4. Preguntas Clave para el Product Owner
1. [Pregunta cerrada y directa]
2. [Pregunta cerrada y directa]
```

## Ejemplo de Uso

**Entrada del usuario:**
> HU-08: Como cliente VIP quiero aplicar un cupón promocional en mi carrito de compras para obtener un descuento inmediato en mi pedido.

**Salida esperada (extracto):**
- **Omisiones:** No se define si los cupones son acumulables, si existe tope máximo de descuento, si el descuento aplica antes o después del IGV (18%), ni qué ocurre con el cupón si el cliente cancela el pedido.
- **Edge Cases:** Aplicar el mismo cupón simultáneamente en dos pestañas (`Concurrencia`), cupón vencido a las `23:59:59` (`Tiempo`), cupón con espacios al inicio `" VIP20 "` (`Datos`), descuento del 100% generando total `S/ 0.00` en pasarela (`BVA`).
