# Requerimientos — ESSALUD: Citas y Turnos

**Versión:** 1.0 · **Fecha:** 12/12/2026
**Tipo:** Aplicación web muy pequeña para un hospital (una sede).

## 1. Propósito

Registrar médicos y sus horarios, reservar citas y ordenar la atención del día por turnos.

## 2. Objetivos

- Permitir que el paciente reserve su cita sin hacer cola.
- Evitar que dos pacientes ocupen el mismo horario.
- Atender en orden mediante números de turno.

## 3. Alcance

**Incluido:** médicos y horarios, reserva de citas, asignación de turnos.
**Fuera del alcance:** pagos, historia clínica, seguros, notificaciones, varias sedes y aplicación móvil.

## 4. Actores

| Actor | Función |
| :--- | :--- |
| Recepcionista | Registra médicos y horarios, y asigna turnos. |
| Paciente | Reserva sus citas. |

## 5. Requerimientos funcionales

| ID | Requerimiento |
| :--- | :--- |
| RF-01 | Registrar médicos con su especialidad y horarios. |
| RF-02 | Reservar una cita en un horario libre. |
| RF-03 | Asignar un número de turno al paciente que llega y marcarlo como atendido. |

Estados de la cita: `Reservada` → `En espera` → `Atendida`.

## 6. Requerimientos no funcionales

| ID | Requerimiento |
| :--- | :--- |
| RNF-01 | Inicio de sesión con usuario y contraseña cifrada; cada rol ve solo sus opciones. |
| RNF-02 | Interfaz simple, usable en computadora y celular. |

## 7. Reglas de negocio

| ID | Regla |
| :--- | :--- |
| RN-01 | Un horario de un médico admite una sola cita. |
| RN-02 | El turno es correlativo por médico y por día. |

## 8. Datos y tecnología

- **Entidades:** `Usuario`, `Medico`, `Horario`, `Cita`.
- **Tecnología:** HTML, Node.js (Express) y SQLite.
