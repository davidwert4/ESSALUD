# Fase 4: pruebas exploratorias (SBTM)

## 1. Test charters
- **Charter 01 (45 min):** explorar la reserva de citas con un usuario impaciente y uno con red inestable para descubrir reservas duplicadas u horarios inconsistentes.
- **Charter 02 (45 min):** explorar turnos y permisos con un recepcionista apurado y un paciente malicioso para descubrir turnos repetidos y accesos indebidos.

## 2. Hipótesis (SFDPOT)

| ID | Charter | Dimensión | Hipótesis | Experimento | Señal de fallo |
|---|---|---|---|---|---|
| HYP-01 | 02 | Estructura | Si se borra la cookie de sesión, la acción podría ejecutarse igual | Borrar cookies y pulsar "Asignar turno" | Se asigna turno sin sesión |
| HYP-02 | 02 | Función | Con dos pestañas, una cita podría recibir dos turnos | Asignar desde ambas sin recargar | Cambia el turno o se duplica |
| HYP-03 | 01 | Datos | Un nombre con apóstrofe o `<script>` podría romper la vista | Registrar `O'Connor` y `<script>alert(1)</script>` | Error 500 o se ejecuta el script |
| HYP-04 | 01 | Plataforma | En celular, el botón de reservar podría quedar oculto | Usar 320 px y zoom al 200 % | Desplazamiento horizontal o botón inaccesible |
| HYP-05 | 01 | Operación | El botón atrás podría repetir la reserva | Reservar, volver atrás y reenviar | Segunda cita o error técnico visible |
| HYP-06 | 01 | Tiempo | Una pantalla abierta mucho rato podría permitir reservar una hora pasada | Abrir la lista, esperar a que pase la hora y reservar | La reserva se acepta |

## 3. Hoja de sesión
- **ID:** `SBTM-001` · **Tester:** ________ · **Fecha:** ________ · **Entorno:** local
- **Charter ejecutado:** ____
- **Distribución del tiempo:** pruebas __ % · investigación de errores __ % · preparación __ %
- **Notas:**

### Hallazgos

| ID | Tipo (Bug / Duda / UX) | Severidad | Descripción | Pasos | Evidencia |
|---|---|---|---|---|---|
| FIND-01 | | | | | |

### Nuevos charters sugeridos
-
