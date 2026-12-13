'use strict';

// Casos de resultados_qa/fase2_criterios_casos.md, sobre la API y una base en memoria.
const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { abrirBase } = require('../src/db');
const { sembrar } = require('../src/seed');
const { crearApp } = require('../src/app');

const CLAVE = 'clave-de-prueba';
const HOY = '2026-12-12';
const MANANA = '2026-12-13';
const AYER = '2026-12-11';

let db;
let servidor;
let base;
let instante;

beforeEach(async () => {
  instante = new Date(`${HOY}T10:00:00-05:00`);
  db = abrirBase(':memory:');
  sembrar(db, { clave: CLAVE, ahora: instante });
  await new Promise((listo) => {
    servidor = crearApp({ db, ahora: () => instante }).listen(0, '127.0.0.1', listo);
  });
  base = `http://127.0.0.1:${servidor.address().port}/api/`;
});

afterEach(async () => {
  servidor.closeAllConnections();
  await new Promise((listo) => servidor.close(listo));
  db.close();
});

/** Cliente con su propia cookie de sesión, como un navegador. */
function cliente() {
  let cookie = '';
  return async (ruta, cuerpo) => {
    const respuesta = await fetch(base + ruta, {
      method: cuerpo === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    const nueva = respuesta.headers.getSetCookie()[0];
    if (nueva) cookie = nueva.split(';')[0];
    return { status: respuesta.status, datos: await respuesta.json() };
  };
}

async function ingresar(usuario) {
  const pedir = cliente();
  const { status } = await pedir('login', { usuario, clave: CLAVE });
  assert.equal(status, 200);
  return pedir;
}

const medicoId = (nombre) => db.prepare('SELECT id FROM medico WHERE nombre = ?').get(nombre).id;
const horarioId = (fecha, hora) =>
  db.prepare('SELECT id FROM horario WHERE medico_id = ? AND fecha = ? AND hora = ?')
    .get(medicoId('Ana Muñoz'), fecha, hora).id;

/** C1 (paciente1) y C2 (paciente2), las dos citas de hoy. */
async function citasDeHoy(recepcion) {
  const { datos } = await recepcion('citas/hoy');
  return [
    datos.find((c) => c.paciente === 'Luis Rojas'),
    datos.find((c) => c.paciente === 'Rosa Díaz'),
  ];
}

test('TC-001 ingresar como recepción', async () => {
  const { status, datos } = await cliente()('login', { usuario: 'recepcion1', clave: CLAVE });
  assert.equal(status, 200);
  assert.equal(datos.rol, 'Recepcionista');
});

test('TC-002 rechazar clave errónea', async () => {
  const pedir = cliente();
  const { status, datos } = await pedir('login', { usuario: 'paciente1', clave: 'mala123' });
  assert.equal(status, 401);
  assert.equal(datos.error, 'Usuario o contraseña incorrectos.');
  assert.equal((await pedir('citas/mias')).status, 401);
});

test('TC-003 bloquear tras cerrar sesión', async () => {
  const paciente = await ingresar('paciente1');
  assert.equal((await paciente('logout', {})).status, 200);
  assert.equal((await paciente('citas/mias')).status, 401);
});

test('TC-004 registrar médico y horario', async () => {
  const recepcion = await ingresar('recepcion1');
  const medico = await recepcion('medicos', { nombre: 'Carla Peña', especialidad: 'Medicina General' });
  assert.equal(medico.status, 201);
  const horario = await recepcion('horarios', { medicoId: medico.datos.id, fecha: MANANA, hora: '09:00' });
  assert.equal(horario.status, 201);
});

test('TC-005 rechazar nombre vacío', async () => {
  const recepcion = await ingresar('recepcion1');
  const { status } = await recepcion('medicos', { nombre: '   ', especialidad: 'Cardiología' });
  assert.equal(status, 400);
  assert.equal((await recepcion('medicos')).datos.length, 2);
});

test('TC-006 rechazar horario repetido', async () => {
  const recepcion = await ingresar('recepcion1');
  const { status } = await recepcion('horarios', { medicoId: medicoId('Ana Muñoz'), fecha: MANANA, hora: '10:00' });
  assert.equal(status, 409);
});

test('TC-007 rechazar horario pasado (límite) y fechas inexistentes', async () => {
  const recepcion = await ingresar('recepcion1');
  const id = medicoId('Ana Muñoz');
  const registrar = async (fecha, hora) => (await recepcion('horarios', { medicoId: id, fecha, hora })).status;
  assert.equal(await registrar(HOY, '09:59'), 400);
  assert.equal(await registrar(HOY, '10:00'), 400);
  assert.equal(await registrar(AYER, '10:00'), 400);
  assert.equal(await registrar('2027-02-30', '10:00'), 400);
  assert.equal(await registrar(HOY, '10:01'), 201);
});

test('TC-008 reservar un horario libre', async () => {
  const paciente = await ingresar('paciente1');
  const h1 = horarioId(MANANA, '10:00');
  assert.equal((await paciente('citas', { horarioId: h1 })).status, 201);
  const libres = (await paciente(`horarios/libres?medicoId=${medicoId('Ana Muñoz')}`)).datos;
  assert.ok(!libres.some((h) => h.id === h1));
  const mias = (await paciente('citas/mias')).datos;
  assert.ok(mias.some((c) => c.fecha === MANANA && c.hora === '10:00' && c.estado === 'Reservada'));
});

test('TC-009 evitar la doble reserva simultánea', async () => {
  const [p1, p2] = await Promise.all([ingresar('paciente1'), ingresar('paciente2')]);
  const h2 = horarioId(MANANA, '10:30');
  const respuestas = await Promise.all([p1('citas', { horarioId: h2 }), p2('citas', { horarioId: h2 })]);
  assert.deepEqual(respuestas.map((r) => r.status).sort(), [201, 409]);
  assert.equal(respuestas.find((r) => r.status === 409).datos.error, 'El horario ya no está disponible.');
});

test('TC-010 cada paciente ve solo sus citas', async () => {
  const paciente = await ingresar('paciente1');
  const { datos } = await paciente('citas/mias');
  assert.equal(datos.length, 1);
  assert.equal(datos[0].hora, '08:00');
});

test('TC-011 ignorar el paciente enviado por el navegador', async () => {
  const paciente = await ingresar('paciente1');
  const otro = db.prepare("SELECT id FROM usuario WHERE usuario = 'paciente2'").get().id;
  const h1 = horarioId(MANANA, '10:00');
  await paciente('citas', { horarioId: h1, pacienteId: otro, paciente_id: otro });
  const cita = db.prepare(
    'SELECT u.usuario FROM cita c JOIN usuario u ON u.id = c.paciente_id WHERE horario_id = ?'
  ).get(h1);
  assert.equal(cita.usuario, 'paciente1');
});

test('no se reserva un horario que ya pasó mientras la pantalla seguía abierta', async () => {
  const paciente = await ingresar('paciente1');
  const horario = horarioId(HOY, '15:00');
  instante = new Date(`${HOY}T15:00:00-05:00`);
  assert.equal((await paciente('citas', { horarioId: horario })).status, 409);
});

test('TC-012 asignar turnos en orden de llegada', async () => {
  const recepcion = await ingresar('recepcion1');
  const [c1, c2] = await citasDeHoy(recepcion);
  // Llega primero quien tiene la cita más tarde.
  assert.equal((await recepcion(`citas/${c2.id}/turno`, {})).datos.turno, 1);
  assert.equal((await recepcion(`citas/${c1.id}/turno`, {})).datos.turno, 2);
  const cola = (await recepcion('citas/hoy')).datos;
  assert.deepEqual(cola.map((c) => [c.turno, c.estado, c.paciente]), [
    [1, 'En espera', 'Rosa Díaz'],
    [2, 'En espera', 'Luis Rojas'],
  ]);
});

test('TC-013 no dar un segundo turno', async () => {
  const recepcion = await ingresar('recepcion1');
  const [c1] = await citasDeHoy(recepcion);
  await recepcion(`citas/${c1.id}/turno`, {});
  assert.equal((await recepcion(`citas/${c1.id}/turno`, {})).status, 409);
  assert.equal((await citasDeHoy(recepcion))[0].turno, 1);
});

test('TC-014 rechazar turno para una cita de otro día', async () => {
  const paciente = await ingresar('paciente1');
  const h1 = horarioId(MANANA, '10:00');
  await paciente('citas', { horarioId: h1 });
  const { id } = db.prepare('SELECT id FROM cita WHERE horario_id = ?').get(h1);
  const recepcion = await ingresar('recepcion1');
  assert.equal((await recepcion(`citas/${id}/turno`, {})).status, 409);
});

test('TC-015 marcar atendida', async () => {
  const recepcion = await ingresar('recepcion1');
  const [c1] = await citasDeHoy(recepcion);
  await recepcion(`citas/${c1.id}/turno`, {});
  assert.equal((await recepcion(`citas/${c1.id}/atender`, {})).status, 200);
  assert.equal((await citasDeHoy(recepcion))[0].estado, 'Atendida');
});

test('TC-016 rechazar la atención sin turno', async () => {
  const recepcion = await ingresar('recepcion1');
  const [, c2] = await citasDeHoy(recepcion);
  assert.equal((await recepcion(`citas/${c2.id}/atender`, {})).status, 409);
});

test('TC-017 un paciente no puede asignar turnos (403) ni alguien sin sesión (401)', async () => {
  const paciente = await ingresar('paciente1');
  assert.equal((await paciente('citas/1/turno', {})).status, 403);
  assert.equal((await paciente('medicos', { nombre: 'X', especialidad: 'Y' })).status, 403);
  assert.equal((await paciente('citas/hoy')).status, 403);
  assert.equal((await cliente()('citas/1/turno', {})).status, 401);
});

test('el turno vuelve a empezar en 1 cada día y es independiente por médico', async () => {
  const recepcion = await ingresar('recepcion1');
  const paciente = await ingresar('paciente1');
  const [c1] = await citasDeHoy(recepcion);
  assert.equal((await recepcion(`citas/${c1.id}/turno`, {})).datos.turno, 1);

  // Cita de hoy con otro médico: también turno 1.
  const oconnor = medicoId("Juan O'Connor");
  const libres = (await paciente(`horarios/libres?medicoId=${oconnor}`)).datos;
  await paciente('citas', { horarioId: libres.find((h) => h.fecha === HOY).id });
  await paciente('citas', { horarioId: horarioId(MANANA, '10:00') });
  const otra = (await recepcion(`citas/hoy?medicoId=${oconnor}`)).datos[0];
  assert.equal((await recepcion(`citas/${otra.id}/turno`, {})).datos.turno, 1);

  // Al día siguiente, con el mismo médico, otra vez turno 1.
  instante = new Date(`${MANANA}T09:00:00-05:00`);
  const [manana] = (await recepcion('citas/hoy')).datos;
  assert.equal((await recepcion(`citas/${manana.id}/turno`, {})).datos.turno, 1);
});
