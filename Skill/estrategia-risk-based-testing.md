---
name: estrategia-risk-based-testing
description: Diseña estrategias de Risk-Based Testing (RBT) para evaluar, clasificar y priorizar módulos o casos de prueba según Impacto de Negocio y Probabilidad de Falla, distribuyendo el esfuerzo QA bajo restricciones de tiempo. Úsala cuando el usuario necesite priorizar pruebas, calcular matrices de riesgo (I x P), gestionar ventanas de despliegue reducidas o justificar cobertura ante negocio.
---

# Estrategia de Risk-Based Testing (RBT) y Priorización de Pruebas

## Objetivo
Establecer una estrategia cuantitativa y defendible de Pruebas Basadas en Riesgo (*Risk-Based Testing*) que priorice el esfuerzo QA donde el riesgo funcional, financiero, regulatorio o técnico es mayor, maximizando la detección temprana de defectos críticos.

## Cuándo activar esta skill
- Cuando existen restricciones de tiempo, presupuesto o personal antes de un pase a producción.
- Cuando se requiere clasificar módulos, historias o casos de prueba por nivel de criticidad.
- Cuando el equipo necesita sustentar ante Product Owners o Release Managers qué se probará exhaustivamente y qué riesgo residual se asume.

## Modelo Cuantitativo RBT

### Fórmula de Exposición al Riesgo
$$R = I 	imes P$$
Donde **$R$** (Exposición al Riesgo) oscila entre **1 y 25 puntos**.

### Escala de Impacto de Negocio ($I$: 1 a 5)
- **5 (Catastrófico):** Pérdida financiera directa, brecha de seguridad/datos (PII), incumplimiento regulatorio (SBS, Indecopi, GDPR) o caída del flujo core de ingresos.
- **4 (Mayor):** Degradación severa de una funcionalidad crítica sin alternativa fácil (*workaround*) o afectación masiva a usuarios.
- **3 (Moderado):** Fallo funcional relevante pero con alternativa operativa temporal.
- **2 (Menor):** Inconveniente funcional limitado a un grupo reducido o flujo secundario.
- **1 (Insignificante):** Problema cosmético, texto menor o preferencia visual sin impacto operativo.

### Escala de Probabilidad de Falla Técnica ($P$: 1 a 5)
- **5 (Muy Alta):** Código completamente nuevo, alta complejidad algorítmica, integración con API/SDK externo nuevo o historial frecuente de bugs.
- **4 (Alta):** Cambios profundos en código *legacy*, múltiples dependencias o desarrolladores nuevos en el módulo.
- **3 (Media):** Modificación moderada en componente conocido con cobertura de pruebas parcial.
- **2 (Baja):** Cambio menor en módulo estable con pruebas automatizadas previas.
- **1 (Muy Baja):** Componente maduro, sin cambios recientes y aislado de dependencias.

### Matriz de Severidad, Prioridad y Acción QA
| Puntaje ($I 	imes P$) | Nivel de Riesgo | Prioridad | Profundidad y Estrategia de Pruebas |
|---|---|---|---|
| **16 – 25** | **Crítico** | **P1** | Pruebas exhaustivas: E2E, BVA, negativas, concurrencia, seguridad básica y automatización obligatoria. |
| **10 – 15** | **Alto** | **P2** | Cobertura completa de flujos principales, alternativos clave y validación de APIs. |
| **5 – 9** | **Medio** | **P3** | *Happy Path* + sesión exploratoria acotada (15–30 min). |
| **1 – 4** | **Bajo** | **P4** | *Smoke Test* visual rápido o diferir si hay restricción estricta de tiempo. |

## Flujo de Trabajo
1. **Inventario de Alcance:** Lista los módulos, funcionalidades o casos de prueba proporcionados por el usuario.
2. **Evaluación Justificada:** Asigna $I$ y $P$ con una justificación explícita de negocio y técnica para cada ítem.
3. **Cálculo y Ranking:** Calcula $R = I 	imes P$, ordena de mayor a menor riesgo y asigna prioridad (`P1` a `P4`).
4. **Asignación de Esfuerzo:** Si el usuario indica una restricción de horas (ej. 12 horas disponibles), distribuye el tiempo proporcionalmente concentrando entre el **65% y 80%** en riesgos `P1` y `P2`.
5. **Gestión de Riesgo Residual y Criterios Go/No-Go:** Declara explícitamente qué riesgos `P3`/`P4` quedan parcialmente cubiertos o diferidos, y define los criterios objetivos de salida a producción.

## Reglas Estrictas
1. **No inventes puntajes sin sustento:** Cada número de $I$ y $P$ debe tener una razón concreta ligada al contexto del usuario.
2. **Aritmética verificable:** Verifica que $I 	imes P = R$ y que la suma de horas asignadas coincida exactamente con la ventana disponible.
3. **Comunicación ejecutiva:** Incluye siempre un párrafo corto listo para enviar al Product Owner / Release Manager documentando la cobertura acordada y el riesgo residual.

## Plantilla de Salida

```markdown
## 1. Contexto y Restricciones
- **Sistema / Release:** [Nombre]
- **Restricción operativa:** [Ej. 12 horas disponibles frente a 40 horas estimadas]

## 2. Matriz de Priorización RBT
| Orden | Módulo / Caso | Impacto ($I$) | Probabilidad ($P$) | Riesgo ($I 	imes P$) | Nivel / Prioridad | Horas / Esfuerzo | Estrategia QA | Justificación |
|---|---|---|---|---|---|---|---|---|
| 1 | ... | 5 | 5 | 25 | Crítico (P1) | 5h | Exhaustiva + BVA + Concurrencia | ... |

## 3. Distribución del Esfuerzo y Riesgo Residual
- **Cobertura P1 + P2:** [X% del esfuerzo total]
- **Riesgo residual asumido:** [Qué queda en Smoke Test o diferido]

## 4. Criterios de Salida (Go / No-Go)
- **GO:** 0 defectos críticos/bloqueantes abiertos en P1; 100% de casos P1 ejecutados y aprobados.
- **NO-GO:** Cualquier fallo abierto en P1 o tasa de fallo > 10% en P2.

## 5. Mensaje Ejecutivo para Aprobación de Stakeholders
> [Texto breve y claro para formalizar el alcance basado en riesgo por correo/Slack]
```

## Ejemplo de Uso

**Entrada del usuario:**
> Lanzamiento de billetera digital "PayFácil" con 12 horas de pruebas para 5 módulos: Pago QR (API nueva), Login Biométrico (SDK externo), Redondeo de Ahorro, Exportar CSV y Cambio de Foto de Perfil.

**Salida esperada (extracto):**
- **Pago QR:** $I=5 	imes P=5 = 25$ (P1, 5h).
- **Login Biométrico:** $I=5 	imes P=4 = 20$ (P1, 4h).
- **Redondeo de Ahorro:** $I=4 	imes P=3 = 12$ (P2, 2h).
- **Exportar CSV:** $I=2 	imes P=3 = 6$ (P3, 1h).
- **Cambio de Foto:** $I=1 	imes P=2 = 2$ (P4, 0h - diferido con riesgo residual documentado).
