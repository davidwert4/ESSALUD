# Fase 3: estrategia de pruebas basada en riesgo

## 1. Contexto y restricciones
- **Sistema:** ESSALUD Citas y Turnos, primera versión para presentación.
- **Restricción:** no se indicaron horas, así que el esfuerzo se reparte en porcentajes.
- **Base:** 17 casos de `fase2_criterios_casos.md`. Todo el código es nuevo.

## 2. Matriz de priorización (riesgo = impacto × probabilidad)

| Orden | Módulo | I | P | Riesgo | Nivel | Esfuerzo | Casos | Estrategia | Justificación |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Reserva de citas | 5 | 4 | 20 | P1 | 30 % | TC-008 a 011 | Concurrencia, propiedad, automatizar | Flujo principal; dos reservas simultáneas pueden chocar |
| 2 | Turnos y atención | 4 | 4 | 16 | P1 | 28 % | TC-012 a 016 | Flujo completo, estados, automatizar | Ordena la atención; combina estados y numeración |
| 3 | Acceso y permisos | 5 | 3 | 15 | P2 | 22 % | TC-001 a 003, 017 | Positivos, negativos y llamadas directas | Protege datos de pacientes; técnica conocida |
| 4 | Médicos y horarios | 3 | 3 | 9 | P3 | 20 % | TC-004 a 007 | Camino feliz y validaciones | Formulario simple; hay datos precargados como alternativa |

## 3. Distribución y riesgo residual
- **Cobertura P1 + P2:** 80 % del esfuerzo.
- **Riesgo residual:** médicos y horarios se prueban solo con 4 casos. No se prueba carga ni una revisión de seguridad completa.

## 4. Criterios de salida
- **GO:** 100 % de casos P1 y P2 ejecutados y aprobados, sin defectos críticos abiertos.
- **NO-GO:** cualquier fallo en P1, o más de 10 % de fallos en P2 (con 4 casos, basta uno).

## 5. Mensaje para aprobación
> Priorizamos la reserva y los turnos, que sostienen la demostración, y luego el acceso. Médicos y horarios se prueban de forma básica. No se incluyen pruebas de carga.
