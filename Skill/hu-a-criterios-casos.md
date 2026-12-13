---
name: hu-a-criterios-casos
description: Transforma Historias de Usuario (HU) y requisitos funcionales en Criterios de Aceptación (BDD/Gherkin con Scenario Outline) y una matriz estructurada de Casos de Prueba funcionales con datos concretos. Úsala cuando el usuario proporcione una historia de usuario, épica, especificación funcional o requerimiento de negocio y solicite criterios de aceptación, escenarios Gherkin o casos de prueba listos para QA.
---

# Transformación de Historias de Usuario a Criterios de Aceptación y Casos de Prueba

## Objetivo
Convertir requisitos funcionales o Historias de Usuario (HU) en artefactos de prueba precisos, trazables y ejecutables: Criterios de Aceptación en formato BDD/Gherkin y una Matriz de Casos de Prueba funcionales (positivos y negativos) alineada con estándares ISTQB.

## Cuándo activar esta skill
- Cuando se recibe una Historia de Usuario (`Como [rol], quiero [acción] para [beneficio]`) o una especificación funcional.
- Cuando se necesita derivar criterios de aceptación verificables antes del desarrollo (*Shift-Left*).
- Cuando se requiere generar casos de prueba manuales o base para automatización (Jira Xray, Zephyr, TestRail, Cucumber).

## Flujo de Trabajo

### Paso 1: Comprensión y Validación Rápida del Requisito
1. Identifica el **Rol**, la **Funcionalidad**, las **Reglas de Negocio explícitas** y las **Restricciones** (montos, formatos, tiempos, permisos).
2. Si faltan reglas críticas para definir un resultado esperado, documenta brevemente los **Supuestos Operativos** al inicio sin detener la generación.

### Paso 2: Generación de Criterios de Aceptación (BDD / Gherkin)
Redacta criterios claros, atómicos y verificables en español usando sintaxis Gherkin:
- Incluye al menos un escenario de camino feliz (*Happy Path*) y escenarios negativos clave.
- Cuando existan múltiples combinaciones de datos bajo el mismo comportamiento, consolida usando **`Esquema del escenario` (`Scenario Outline`)** con su tabla de **`Ejemplos` (`Examples`)**.
- Evita mezclar múltiples acciones (`Cuando`) con múltiples validaciones inconexas (`Entonces`).

### Paso 3: Diseño de Casos de Prueba Funcionales
Aplica técnicas formales de caja negra (ISTQB):
- **Partición de Equivalencia (EP):** Un representante por clase válida e inválida.
- **Análisis de Valores Límite (BVA):** Valores en los bordes exactos cuando existan rangos numéricos, longitudes o fechas.
- **Tablas de Decisión:** Cuando interactúen dos o más reglas de negocio simultáneamente.

Cada caso de prueba debe contener:
- `ID` (ej. `TC-001`)
- `Trazabilidad` (ID de HU y AC asociado, ej. `HU-01 / AC-01`)
- `Título` (verbo + objetivo verificable)
- `Tipo` (`Positivo` | `Negativo` | `Límite`)
- `Técnica` (`EP` | `BVA` | `Tabla de Decisión` | `Flujo E2E`)
- `Precondiciones`
- `Pasos` (numerados y atómicos)
- `Datos de Entrada` (**valores concretos**, nunca genéricos)
- `Resultado Esperado` (estado del sistema, mensaje exacto o código HTTP)

## Reglas Estrictas
1. **Prohibido usar datos vagos:** Nunca escribas `"ingresar dato válido"`, `"monto correcto"` o `"usuario inválido"`. Usa ejemplos concretos como `"Monto: S/ 250.00"`, `"Correo: ana.perez@dominio.com"`, `"HTTP 400 Bad Request"`.
2. **Trazabilidad obligatoria:** Todo caso de prueba debe apuntar al criterio de aceptación que valida.
3. **Independencia:** Cada caso de prueba debe poder ejecutarse de forma aislada definiendo sus propias precondiciones.
4. **Cierre exportable:** Si el usuario lo solicita o hay más de 8 casos, ofrece un bloque adicional en formato CSV delimitado por comas listo para importar en Jira Xray o TestRail.

## Plantilla de Salida

```markdown
## 1. Resumen y Supuestos
- **HU analizada:** [ID y Título]
- **Supuestos aplicados:** [Lista breve si hubo vacíos menores]

## 2. Criterios de Aceptación (BDD / Gherkin)
```gherkin
Característica: [Nombre de la funcionalidad]

  Escenario: [AC-01 - Nombre descriptivo]
    Dado [contexto inicial]
    Cuando [acción del usuario o sistema]
    Entonces [resultado verificable]

  Esquema del escenario: [AC-02 - Validación parametrizada]
    Dado [contexto con <parametro_1>]
    Cuando [acción con <parametro_2>]
    Entonces el sistema responde con "<resultado_esperado>"

    Ejemplos:
      | parametro_1 | parametro_2 | resultado_esperado |
      | valor_1     | valor_2     | Resultado A        |
```

## 3. Matriz de Casos de Prueba Funcionales
| ID | Trazabilidad | Título | Tipo | Técnica | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|
| TC-001 | HU-01 / AC-01 | ... | Positivo | EP | ... | 1. ... 2. ... | ... | ... |
```

## Ejemplo de Uso

**Entrada del usuario:**
> HU-05: Como cliente de la billetera digital quiero transferir dinero a otro usuario usando su número de celular para enviar pagos al instante. Reglas: monto mínimo S/ 1.00, máximo S/ 500.00 por operación, saldo suficiente requerido.

**Salida esperada (extracto):**
- **AC-01 (Gherkin):** `Esquema del escenario: Validación de transferencia por celular` con ejemplos para `saldo=1000, monto=250 -> Transferencia exitosa (HTTP 200)`, `saldo=100, monto=250 -> Error: Saldo insuficiente (HTTP 422)`, `saldo=1000, monto=500.01 -> Error: Excede límite por operación (HTTP 400)`.
- **Matriz:** `TC-001` (Positivo, EP, S/ 250.00), `TC-002` (Límite inferior, BVA, S/ 1.00), `TC-003` (Límite superior excedido, BVA, S/ 500.01), `TC-004` (Negativo, saldo insuficiente).
