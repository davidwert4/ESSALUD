'use strict';

const $ = (selector) => document.querySelector(selector);

// Los datos del servidor se insertan siempre como texto, nunca como HTML.
function crear(etiqueta, atributos = {}, ...hijos) {
  const nodo = Object.assign(document.createElement(etiqueta), atributos);
  nodo.append(...hijos);
  return nodo;
}

const fechaCorta = (iso) => iso.split('-').reverse().join('/');

function mostrarMensaje(texto, tipo = 'exito') {
  const caja = $('#mensaje');
  caja.textContent = texto;
  caja.className = `mensaje ${tipo}`;
  caja.hidden = !texto;
}

async function api(ruta, cuerpo) {
  let respuesta;
  try {
    respuesta = await fetch(`/api/${ruta}`, cuerpo === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
  } catch {
    throw new Error('No hay conexión con el servidor.');
  }
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    if (respuesta.status === 401 && ruta !== 'login') mostrarVista(null);
    const error = new Error(datos.error || 'Ocurrió un error.');
    error.status = respuesta.status;
    throw error;
  }
  return datos;
}

/** Ejecuta una acción, muestra su resultado y evita el doble clic. */
async function accion(boton, tarea, refrescar) {
  if (boton) boton.disabled = true;
  mostrarMensaje('');
  try {
    const datos = await tarea();
    if (datos?.mensaje) mostrarMensaje(datos.mensaje);
  } catch (error) {
    mostrarMensaje(error.message, 'error');
  } finally {
    if (boton) boton.disabled = false;
  }
  if (refrescar) await refrescar().catch((error) => mostrarMensaje(error.message, 'error'));
}

function pintar(lista, elementos, vacio) {
  lista.replaceChildren(
    ...(elementos.length ? elementos : [crear('li', { className: 'vacio', textContent: vacio })])
  );
}

function llenarMedicos(select, medicos, primera) {
  const elegido = select.value;
  select.replaceChildren(
    new Option(primera, ''),
    ...medicos.map((m) => new Option(`${m.nombre} · ${m.especialidad}`, m.id))
  );
  if (medicos.some((m) => String(m.id) === elegido)) select.value = elegido;
}

const chipEstado = (estado) =>
  crear('span', { className: `estado ${estado.toLowerCase().replace(' ', '-')}`, textContent: estado });

function fila(titulo, detalle, ...extras) {
  return crear('li', {},
    crear('div', {},
      crear('strong', { textContent: titulo }),
      crear('span', { className: 'detalle', textContent: detalle })),
    crear('div', { className: 'acciones' }, ...extras));
}

// ---------- Paciente ----------
async function cargarLibres() {
  const medicoId = $('#medico-reserva').value;
  if (!medicoId) return pintar($('#libres'), [], 'Elige un médico para ver sus horarios libres.');
  const libres = await api(`horarios/libres?medicoId=${encodeURIComponent(medicoId)}`);
  if ($('#medico-reserva').value !== medicoId) return; // Cambió de médico mientras cargaba.
  pintar($('#libres'), libres.map((h) => {
    const boton = crear('button', { type: 'button', textContent: 'Reservar' });
    boton.addEventListener('click', () =>
      accion(boton, () => api('citas', { horarioId: h.id }), cargarPaciente));
    return fila(`${fechaCorta(h.fecha)} · ${h.hora}`, '', boton);
  }), 'No hay horarios libres para este médico.');
}

async function cargarPaciente() {
  const [medicos, citas] = await Promise.all([api('medicos'), api('citas/mias')]);
  llenarMedicos($('#medico-reserva'), medicos, 'Elige un médico…');
  await cargarLibres();
  pintar($('#mis-citas'), citas.map((c) =>
    fila(`${fechaCorta(c.fecha)} · ${c.hora}`, `${c.medico} · ${c.especialidad}`,
      crear('span', { className: 'turno', textContent: c.turno ? `Turno ${c.turno}` : 'Sin turno' }),
      chipEstado(c.estado))
  ), 'Todavía no tienes citas.');
}

// ---------- Recepción ----------
function filaRecepcion(cita) {
  const extras = [];
  if (cita.turno) extras.push(crear('span', { className: 'turno', textContent: `Turno ${cita.turno}` }));
  extras.push(chipEstado(cita.estado));
  const siguiente = {
    Reservada: ['Asignar turno', 'turno'],
    'En espera': ['Marcar atendida', 'atender'],
  }[cita.estado];
  if (siguiente) {
    const [etiqueta, ruta] = siguiente;
    const boton = crear('button', { type: 'button', textContent: etiqueta });
    boton.addEventListener('click', () =>
      accion(boton, () => api(`citas/${cita.id}/${ruta}`, {}), cargarCitasHoy));
    extras.push(boton);
  }
  return fila(cita.paciente, `${cita.hora} · ${cita.medico}`, ...extras);
}

async function cargarCitasHoy() {
  const medicoId = $('#filtro-medico').value;
  const citas = await api(`citas/hoy?medicoId=${encodeURIComponent(medicoId)}`);
  const porEstado = (estado) => citas.filter((c) => c.estado === estado).map(filaRecepcion);
  pintar($('#cola'), porEstado('En espera'), 'No hay pacientes en espera.');
  pintar($('#reservadas'), porEstado('Reservada'), 'No quedan pacientes por llegar.');
  pintar($('#atendidas'), porEstado('Atendida'), 'Todavía no se atendió a nadie.');
}

async function cargarRecepcion() {
  const medicos = await api('medicos');
  llenarMedicos($('#medico-horario'), medicos, 'Elige un médico…');
  llenarMedicos($('#filtro-medico'), medicos, 'Todos');
  await cargarCitasHoy();
}

// ---------- Sesión ----------
function mostrarVista(usuario) {
  $('#vista-login').hidden = Boolean(usuario);
  $('#vista-paciente').hidden = usuario?.rol !== 'Paciente';
  $('#vista-recepcion').hidden = usuario?.rol !== 'Recepcionista';
  $('#sesion').hidden = !usuario;
  $('#quien').textContent = usuario ? `${usuario.nombre} (${usuario.rol})` : '';
  if (!usuario) {
    // No dejar datos de la sesión anterior en pantalla.
    for (const lista of document.querySelectorAll('.lista')) lista.replaceChildren();
    for (const formulario of document.forms) formulario.reset();
    for (const select of document.querySelectorAll('select')) select.replaceChildren();
  }
}

async function entrar(usuario) {
  mostrarVista(usuario);
  await (usuario.rol === 'Paciente' ? cargarPaciente() : cargarRecepcion());
}

$('#form-login').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const formulario = evento.target;
  accion(evento.submitter, async () => {
    const usuario = await api('login', Object.fromEntries(new FormData(formulario)));
    formulario.reset();
    await entrar(usuario);
  });
});

$('#salir').addEventListener('click', (evento) =>
  accion(evento.target, async () => {
    const datos = await api('logout', {});
    mostrarVista(null);
    return datos;
  }));

for (const [id, ruta] of [['#form-medico', 'medicos'], ['#form-horario', 'horarios']]) {
  $(id).addEventListener('submit', (evento) => {
    evento.preventDefault();
    const formulario = evento.target;
    accion(evento.submitter, async () => {
      const datos = await api(ruta, Object.fromEntries(new FormData(formulario)));
      formulario.reset();
      return datos;
    }, cargarRecepcion);
  });
}

$('#medico-reserva').addEventListener('change', () => accion(null, cargarLibres));
$('#filtro-medico').addEventListener('change', () => accion(null, cargarCitasHoy));
$('#actualizar').addEventListener('click', (evento) => accion(evento.target, cargarRecepcion));

api('yo').then(entrar).catch((error) => {
  mostrarVista(null);
  if (error.status !== 401) mostrarMensaje(error.message, 'error');
});
