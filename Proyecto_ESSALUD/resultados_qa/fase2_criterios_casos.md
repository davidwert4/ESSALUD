# Fase 2: criterios de aceptación y casos de prueba

**Base:** `historias_de_usuario_citas_turnos_v2.md`

## 1. Resumen y supuestos
- **HU analizadas:** HU-00 a HU-03.
- `[SUPUESTO]` S1: el turno no se repite por médico y día, garantizado por la base de datos.
- `[SUPUESTO]` S2: la reserva usa el paciente de la sesión, no uno enviado por el navegador.
- `[SUPUESTO]` S3: los datos de demostración crean la cita de hoy al cargar.
- `[SUPUESTO]` S4: dato inválido responde 400; conflicto, 409; credenciales erróneas, 401.

**Datos comunes**
- D = fecha de la prueba (America/Lima).
- Usuarios: `recepcion1`, `paciente1` (Luis Rojas), `paciente2` (Rosa Díaz); clave en la variable `CLAVE_DEMO`.
- Médicos: Ana Muñoz (Cardiología) y Juan O'Connor (Pediatría).
- Horarios: H1 = Muñoz, D+1 10:00; H2 = Muñoz, D+1 10:30.
- Precargadas: C1 = `paciente1` con Muñoz hoy, `Reservada`; C2 = `paciente2` con Muñoz hoy, `Reservada`.

## 2. Criterios de aceptación (Gherkin)

```gherkin
# language: es
Característica: Citas y turnos

  Esquema del escenario: AC-01 Inicio de sesión
    Cuando ingreso con usuario "<usuario>" y clave "<clave>"
    Entonces obtengo "<resultado>"
    Ejemplos:
      | usuario    | clave      | resultado                            |
      | recepcion1 | CLAVE_DEMO | el menú de recepción                 |
      | paciente1  | CLAVE_DEMO | el menú de paciente                  |
      | paciente1  | mala123    | "Usuario o contraseña incorrectos."  |

  Escenario: AC-02 Cierre de sesión
    Dado que "paciente1" cerró sesión
    Cuando pide sus citas
    Entonces recibe 401

  Esquema del escenario: AC-03 Registro de médicos y horarios
    Dado que "recepcion1" tiene sesión
    Cuando registra <dato>
    Entonces el sistema responde <resultado>
    Ejemplos:
      | dato                                | resultado    |
      | médico "Ana Muñoz", "Cardiología"   | éxito        |
      | médico con nombre "   "             | 400          |
      | horario de Muñoz D+1 11:00          | éxito        |
      | otra vez el horario H1              | 409          |
      | horario de Muñoz D-1 10:00          | 400          |

  Escenario: AC-04 Reserva de un horario libre
    Dado que H1 está libre
    Cuando "paciente1" lo reserva
    Entonces la cita queda "Reservada", H1 deja de estar libre y aparece en sus citas

  Escenario: AC-05 Reserva simultánea
    Dado que H2 está libre
    Cuando "paciente1" y "paciente2" lo reservan a la vez
    Entonces solo uno lo consigue
    Y el otro ve "El horario ya no está disponible."

  Escenario: AC-06 Asignación de turnos
    Dado que C1 y C2 están "Reservada"
    Cuando recepción asigna turno a C1 y luego a C2
    Entonces reciben los turnos 1 y 2, pasan a "En espera" y la cola sale en ese orden

  Escenario: AC-07 Atención
    Dado que C1 está "En espera"
    Cuando recepción la marca atendida
    Entonces pasa a "Atendida"

  Escenario: AC-08 Permisos
    Dado que "paciente1" tiene sesión
    Cuando intenta asignar un turno
    Entonces recibe 403
```

## 3. Casos de prueba

| ID | Trazabilidad | Título | Tipo | Técnica | Precondiciones | Pasos | Datos | Resultado esperado |
|---|---|---|---|---|---|---|---|---|
| TC-001 | HU-00 / AC-01 | Ingresar como recepción | Positivo | EP | Usuario precargado | 1. Ingresar usuario y clave 2. Enviar | `recepcion1`, `CLAVE_DEMO` | Menú de recepción |
| TC-002 | HU-00 / AC-01 | Rechazar clave errónea | Negativo | EP | Usuario precargado | 1. Ingresar 2. Enviar | `paciente1`, `mala123` | 401, mensaje de credenciales, sin sesión |
| TC-003 | HU-00 / AC-02 | Bloquear tras cerrar sesión | Negativo | EP | Sesión de `paciente1` | 1. Cerrar sesión 2. Pedir sus citas | Sesión cerrada | 401 |
| TC-004 | HU-01 / AC-03 | Registrar médico y horario | Positivo | EP | Sesión de recepción | 1. Crear médico 2. Crear horario | `Carla Peña`, `Medicina General`, D+1 09:00 | Ambos guardados |
| TC-005 | HU-01 / AC-03 | Rechazar nombre vacío | Negativo | EP | Sesión de recepción | 1. Crear médico | Nombre `"   "` | 400, no se guarda |
| TC-006 | HU-01 / AC-03 | Rechazar horario repetido | Negativo | EP | H1 existe | 1. Registrar H1 otra vez | Muñoz, D+1 10:00 | 409 |
| TC-007 | HU-01 / AC-03 | Rechazar horario pasado | Límite | BVA | Sesión de recepción | 1. Registrar horario | Muñoz, hora actual menos 1 min | 400 |
| TC-008 | HU-02 / AC-04 | Reservar horario libre | Positivo | EP | H1 libre | 1. Elegir Muñoz 2. Reservar H1 | H1 | `Reservada`; H1 ya no se muestra |
| TC-009 | HU-02 / AC-05 | Evitar doble reserva | Negativo | Tabla de decisión | H2 libre, dos sesiones | 1. Enviar ambas reservas a la vez | H2 | Una se crea; la otra 409 |
| TC-010 | HU-02 / AC-04 | Ver solo citas propias | Negativo | EP | C1 y C2 cargadas | 1. Abrir "Mis citas" | `paciente1` | Ve C1, no C2 |
| TC-011 | HU-02 / AC-04 | Ignorar paciente enviado | Negativo | EP | H1 libre | 1. Reservar agregando otro paciente en la petición | H1, id de `paciente2` | La cita queda para `paciente1` (S2) |
| TC-012 | HU-03 / AC-06 | Asignar turnos en orden | Positivo | Flujo E2E | C1 y C2 `Reservada` | 1. Turno a C1 2. Turno a C2 3. Ver cola | C1, C2 | Turnos 1 y 2, `En espera`, ordenados |
| TC-013 | HU-03 / AC-06 | Evitar segundo turno | Negativo | Tabla de decisión | C1 `En espera` con turno 1 | 1. Asignar turno otra vez | C1 | 409; conserva el 1 |
| TC-014 | HU-03 / AC-06 | Rechazar turno de otro día | Negativo | BVA | Cita de D+1 `Reservada` | 1. Asignar turno por API | Cita en H1 | 409 |
| TC-015 | HU-03 / AC-07 | Marcar atendida | Positivo | Flujo E2E | C1 `En espera` | 1. Marcar atendida | C1 | `Atendida` |
| TC-016 | HU-03 / AC-07 | Rechazar atención sin turno | Negativo | Tabla de decisión | C2 `Reservada` | 1. Marcar atendida por API | C2 | 409 |
| TC-017 | HU-03 / AC-08 | Impedir turno a paciente | Negativo | EP | Sesión de `paciente1` | 1. Llamar a asignar turno | C1 | 403 |

## Pendiente
El primer turno de un día nuevo vuelve a ser 1: probarlo cargando una cita atendida de ayer con turno 1.
