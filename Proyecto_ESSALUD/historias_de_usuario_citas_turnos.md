# Historias de Usuario — ESSALUD: Citas y Turnos

**Versión:** 1.0 · **Fecha:** 12/12/2026
**Documento base:** `Lista_requerimientos_citas_turnos.md`

**Definition of Done:** requiere inicio de sesión, respeta el rol del usuario y muestra mensajes claros de error y éxito.

---

### HU-01: Registro de médicos y horarios
* **Trazabilidad:** `RF-01`
* **Historia:** **Como** Recepcionista, **quiero** registrar médicos con su especialidad y horarios, **para** que los pacientes puedan reservar citas.
* **Criterios de aceptación:**
  * Se registra nombre, especialidad, fecha y hora.
  * No se permite repetir el mismo horario para un médico.

### HU-02: Reserva de citas
* **Trazabilidad:** `RF-02`, `RN-01`
* **Historia:** **Como** Paciente, **quiero** elegir un médico y un horario libre, **para** reservar mi cita.
* **Criterios de aceptación:**
  * Solo se muestran horarios libres.
  * Al reservar, la cita queda `Reservada` y el horario deja de estar disponible.

### HU-03: Atención por turnos
* **Trazabilidad:** `RF-03`, `RN-02`
* **Historia:** **Como** Recepcionista, **quiero** asignar un turno al paciente que llega, **para** atenderlo en orden.
* **Criterios de aceptación:**
  * Solo se asigna turno a citas `Reservada` del día; la cita pasa a `En espera`.
  * El número es correlativo por médico (1, 2, 3…).
  * Al atender al paciente, la cita pasa a `Atendida`.
