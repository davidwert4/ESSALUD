# Historias de Usuario — ESSALUD: Citas y Turnos

**Versión:** 2.0 · **Fecha:** 12/12/2026
**Documento base:** `Lista_requerimientos_citas_turnos.md`
**Objetivo:** proyecto pequeño para presentación. Este archivo basta para construirlo.

## Reglas generales
- **Tecnología:** HTML, Node.js (Express) y SQLite. Se ve bien en computadora y celular (`RNF-02`).
- **Roles:** Paciente y Recepcionista.
- **Estados:** `Reservada` → `En espera` → `Atendida`. No hay cancelación.
- **Hora:** `America/Lima`.
- **Seguridad:** contraseñas cifradas con bcrypt; el backend valida el rol (sin sesión 401, rol no permitido 403).
- **Mensajes:** toda acción muestra un mensaje claro de éxito o error.

## Historias

### HU-00: Inicio de sesión (`RNF-01`)
**Como** usuario, **quiero** iniciar sesión **para** ver las opciones de mi rol.
- Usuarios precargados: una recepcionista y dos pacientes.
- Credenciales erróneas: "Usuario o contraseña incorrectos."
- Cada rol ve solo sus opciones y puede cerrar sesión.

### HU-01: Médicos y horarios (`RF-01`)
**Como** Recepcionista, **quiero** registrar médicos y sus horarios **para** que los pacientes puedan reservar.
- Médico: nombre y especialidad, ambos obligatorios.
- Horario: médico, fecha y hora. Cada horario admite una sola cita.
- No se admite repetir el horario de un médico ni registrar uno pasado.

### HU-02: Reserva de citas (`RF-02`, `RN-01`)
**Como** Paciente, **quiero** elegir un médico y un horario libre **para** reservar mi cita.
- Solo se muestran horarios libres y futuros.
- Al reservar, la cita queda `Reservada` y el horario deja de estar disponible.
- Si dos pacientes reservan a la vez, solo uno lo consigue; el otro ve "El horario ya no está disponible."
- El paciente ve sus citas con médico, fecha, hora, estado y turno.

### HU-03: Atención por turnos (`RF-03`, `RN-02`)
**Como** Recepcionista, **quiero** asignar un turno al paciente que llega **para** atenderlo en orden.
- Ve las citas de hoy, filtradas por médico, con el nombre del paciente.
- "Asignar turno" solo para citas `Reservada` de hoy; la cita pasa a `En espera`.
- El turno es correlativo por médico y por día, empieza en 1 y sigue el orden de llegada.
- La cola se muestra ordenada por turno.
- "Marcar atendida" solo para citas `En espera`; la cita pasa a `Atendida`.

## Datos

| Entidad | Campos |
|---|---|
| Usuario | usuario (único), contraseña cifrada, nombre, rol |
| Medico | nombre, especialidad |
| Horario | médico, fecha, hora (únicos juntos) |
| Cita | paciente, horario (único), estado, turno |

**Datos de demostración:** dos médicos, con horarios para hoy y mañana, y una cita `Reservada` para hoy. Las contraseñas salen de variables de entorno.

## Demostración (criterio de aceptación)
1. Recepción registra un médico y un horario.
2. El paciente reserva y ve su cita.
3. Recepción asigna el turno a una cita de hoy.
4. Recepción la marca como atendida.

## Fuera de esta versión
Pagos, cancelación, registro de usuarios, edición o borrado, historia clínica, seguros, notificaciones, varias sedes y app móvil. Quien no se presenta queda como `Reservada`.
