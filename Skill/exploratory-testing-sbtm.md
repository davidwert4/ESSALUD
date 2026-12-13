---
name: exploratory-testing-sbtm
description: Diseña sesiones estructuradas de Exploratory Testing bajo SBTM (Session-Based Test Management), generando Test Charters, hipótesis de prueba con heurísticas (SFDPOT y Personas) y plantillas de documentación de hallazgos. Úsala cuando el usuario quiera descubrir defectos no contemplados en casos formales, planificar sesiones exploratorias o documentar bugs y notas de sesión.
---

# Exploratory Testing Asistido (SBTM, Hipótesis y Hallazgos)

## Objetivo
Estructurar, guiar y documentar sesiones profesionales de Pruebas Exploratorias mediante **SBTM** (*Session-Based Test Management*), evitando el testing improvisado (*ad-hoc*) y maximizando el descubrimiento de comportamientos inesperados a través de hipótesis de prueba y heurísticas.

## Cuándo activar esta skill
- Cuando ya se cubrieron los casos formales y se busca descubrir defectos ocultos o no contemplados en los requisitos.
- Cuando se recibe una funcionalidad nueva con documentación escasa o incompleta.
- Cuando el usuario solicita crear *Test Charters*, hipótesis exploratorias, aplicar heurísticas como **SFDPOT** o documentar hallazgos de una sesión exploratoria.

## Flujo de Trabajo

### Paso 1: Definición de Test Charters (Cartas de Prueba)
Formula entre 1 y 3 Charters enfocados usando la fórmula estándar de Elisabeth Hendrickson:
> **Explorar** `[módulo, funcionalidad o área]` **con** `[recursos, datos, herramientas o personas]` **para descubrir** `[riesgos, comportamientos o información específica]`.

Asigna a cada Charter una duración *Time-Boxed* (ej. **45 o 60 minutos**) y un objetivo de cobertura.

### Paso 2: Generación de Hipótesis de Prueba con Heurísticas
Deriva hipótesis falsables (*"Creo que si hago [X], el sistema podría fallar haciendo [Y] debido a [Z]"*) combinando:
1. **Heurística SFDPOT** (*Heuristic Test Strategy Model* de James Bach):
   - **S (Structure / Estructura):** Código, componentes, cookies, caché, LocalStorage, servicios.
   - **F (Function / Función):** Cálculos, reglas de negocio, validaciones, estados, permisos.
   - **D (Data / Datos):** Volúmenes, formatos, límites, caracteres especiales, datos corruptos.
   - **P (Platform / Plataforma):** Navegadores, sistemas operativos, resoluciones, zoom, accesibilidad.
   - **O (Operations / Operación):** Secuencias inusuales de usuario, navegación solo teclado, interrupciones.
   - **T (Time / Tiempo):** Timeouts, sesiones largas, concurrencia, cambios de hora/fecha.
2. **Personas de Prueba (Opcional según contexto):** Ej. *"Usuario impaciente (múltiples clics)"*, *"Usuario con red inestable"*, *"Usuario malicioso"*, *"Adulto mayor con zoom al 200%"*.

### Paso 3: Guía de Ejecución y Registro de Sesión (SBTM)
Proporciona una **Hoja de Sesión SBTM** lista para completar durante o después de la exploración, separando:
- Distribución del tiempo (**T**esting / **B**ug Investigation / **S**etup — regla TBS).
- Notas cronológicas de exploración.
- **Hallazgos (Bugs)** con pasos reproducibles y severidad.
- **Preguntas / Riesgos abiertos** para el equipo.

## Reglas Estrictas
1. **Hipótesis verificables:** Toda hipótesis debe indicar claramente qué acción se probará y qué fallo potencial se busca comprobar.
2. **Distinción clara:** Separa explícitamente **Defectos confirmados (Bugs)** de **Dudas funcionales (Issues/Questions)** y **Mejoras de usabilidad**.
3. **Accionabilidad inmediata:** Cada punto de SFDPOT debe traducirse en un ataque o experimento concreto aplicable al sistema del usuario, nunca en definiciones teóricas vacías.

## Plantilla de Salida

```markdown
## 1. Test Charters (SBTM)
- **Charter 01 (Duración: 45 min):** Explorar [objetivo] con [recursos/persona] para descubrir [riesgo].
- **Charter 02 (Duración: 45 min):** ...

## 2. Hipótesis de Prueba (Matriz SFDPOT)
| ID | Dimensión SFDPOT | Hipótesis de Prueba | Experimento / Ataque Concreto | Señal de Fallo (Oráculo) |
|---|---|---|---|---|
| HYP-01 | S - Estructura | Si se elimina el token de sesión en LocalStorage durante el checkout... | Borrar LocalStorage en el paso 2 y pulsar "Confirmar" | El sistema cobra sin sesión o muestra error 500 sin redirigir a login |

## 3. Hoja de Sesión SBTM (Plantilla de Documentación de Hallazgos)
- **ID Sesión:** `SBTM-001` | **Tester:** `[Nombre]` | **Fecha:** `[YYYY-MM-DD]` | **Entorno:** `[QA / Staging]`
- **Charter ejecutado:** `[Charter 01]`
- **Distribución TBS:** Testing: `__%` | Bug Investigation: `__%` | Setup: `__%`

### Hallazgos y Defectos Detectados
| ID | Tipo (Bug / Duda / UX) | Severidad | Descripción del Hallazgo | Pasos de Reproducción | Evidencia / Logs |
|---|---|---|---|---|---|
| FIND-01 | Bug | Alta | ... | 1. ... 2. ... | `[Adjuntar captura / HAR / Console log]` |

### Próximos Pasos / Nuevos Charters Sugeridos
- [Áreas sospechosas detectadas que requieren una nueva sesión]
```

## Ejemplo de Uso

**Entrada del usuario:**
> Quiero realizar pruebas exploratorias en el módulo de carrito de compras y checkout de un e-commerce web y móvil.

**Salida esperada (extracto):**
- **Charter 01 (45 min):** Explorar el flujo de carrito y checkout con la persona *"Comprador con conexión inestable y múltiples pestañas"* para descubrir inconsistencias de inventario, precios o cobros duplicados.
- **Hipótesis SFDPOT:** `Structure` (limpiar cookies antes de pagar), `Function` (cambiar cantidad mientras se aplica cupón), `Data` (pegar 500 caracteres en dirección de envío), `Platform` (botón Pagar con zoom 200% en iOS), `Operations` (usar botón Atrás del navegador tras confirmar pago), `Time` (dejar el carrito abierto 45 min y pagar tras vencer una promoción).
