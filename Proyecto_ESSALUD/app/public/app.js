'use strict';

const $ = (selector) => document.querySelector(selector);

// Los datos del servidor se insertan siempre como texto, nunca como HTML.
function crear(etiqueta, atributos = {}, ...hijos) {
  const nodo = Object.assign(document.createElement(etiqueta), atributos);
  nodo.append(...hijos);
  return nodo;
}

// ---------- Fechas (hora de Lima) ----------
const hoyLima = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());

const comoFecha = (iso) => new Date(`${iso}T00:00:00Z`);
const formatear = (iso, opciones) =>
  new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', ...opciones }).format(comoFecha(iso));
const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

function nombreDia(iso) {
  const dias = (comoFecha(iso) - comoFecha(hoyLima())) / 86400000;
  const fecha = formatear(iso, { weekday: 'long', day: 'numeric', month: 'long' });
  if (dias === 0) return `Hoy, ${fecha}`;
  if (dias === 1) return `Mañana, ${fecha}`;
  return mayuscula(fecha);
}

const iniciales = (nombre) =>
  nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => [...p][0].toUpperCase()).join('');

// ---------- Avisos y peticiones ----------
let ocultarAviso;

function mostrarMensaje(texto, tipo = 'exito') {
  const caja = $('#mensaje');
  clearTimeout(ocultarAviso);
  caja.textContent = texto;
  caja.className = `mensaje ${tipo}`;
  caja.hidden = !texto;
  // Los errores se quedan hasta la siguiente acción.
  if (texto && tipo === 'exito') ocultarAviso = setTimeout(() => { caja.hidden = true; }, 4000);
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

// ---------- Piezas comunes ----------
const vacio = (etiqueta, texto) => crear(etiqueta, { className: 'vacio', textContent: texto });

function pintar(lista, elementos, textoVacio) {
  lista.replaceChildren(...(elementos.length ? elementos : [vacio('li', textoVacio)]));
}

const chipEstado = (estado) =>
  crear('span', { className: `estado ${estado.toLowerCase().replace(' ', '-')}`, textContent: estado });

const textoItem = (titulo, detalle) =>
  crear('div', { className: 'item-texto' },
    crear('strong', { textContent: titulo }),
    crear('small', { textContent: detalle }));

const avatar = (nombre) =>
  crear('span', { className: 'avatar', textContent: iniciales(nombre), ariaHidden: 'true' });

/** Radio con aspecto de tarjeta o de botón. */
function opcion(grupo, valor, marcada, alElegir, ...contenido) {
  const radio = crear('input', { type: 'radio', name: grupo, value: valor, checked: marcada });
  radio.addEventListener('change', alElegir);
  return crear('label', { className: 'opcion' }, radio, crear('span', {}, ...contenido));
}

// ---------- Paciente ----------
let medicoElegido = null;
let horarioElegido = null;

function elegirHorario(medico, horario) {
  horarioElegido = horario;
  $('#confirmar').hidden = !horario;
  $('#resumen').textContent = horario
    ? `${medico.nombre} · ${nombreDia(horario.fecha)} · ${horario.hora}`
    : '';
}

async function cargarLibres() {
  const medico = medicoElegido;
  const caja = $('#libres');
  if (!medico) {
    elegirHorario(null, null);
    return caja.replaceChildren(vacio('p', 'Elige un médico para ver sus horarios libres.'));
  }
  const libres = await api(`horarios/libres?medicoId=${medico.id}`);
  if (medicoElegido?.id !== medico.id) return; // Cambió de médico mientras cargaba.

  // Conserva la selección solo si ese horario sigue libre.
  const vigente = libres.find((h) => h.id === horarioElegido?.id) ?? null;
  elegirHorario(medico, vigente);
  if (!libres.length) {
    return caja.replaceChildren(vacio('p', 'No hay horarios libres para este médico.'));
  }

  // Sin Map.groupBy: faltaría en celulares con navegadores algo antiguos.
  const porDia = new Map();
  for (const h of libres) porDia.set(h.fecha, [...(porDia.get(h.fecha) ?? []), h]);
  caja.replaceChildren(...[...porDia].flatMap(([fecha, horarios]) => [
    crear('p', { className: 'dia', textContent: nombreDia(fecha) }),
    crear('div', { className: 'horas' }, ...horarios.map((h) =>
      opcion('horario', h.id, h.id === vigente?.id, () => elegirHorario(medico, h), h.hora))),
  ]));
}

async function cargarPaciente() {
  const [medicos, citas] = await Promise.all([api('medicos'), api('citas/mias')]);
  medicoElegido = medicos.find((m) => m.id === medicoElegido?.id) ?? null;

  const cajaMedicos = $('#medicos-reserva');
  cajaMedicos.replaceChildren(...medicos.map((m) =>
    opcion('medico', m.id, m.id === medicoElegido?.id, () => {
      medicoElegido = m;
      elegirHorario(null, null);
      accion(null, cargarLibres);
    }, avatar(m.nombre), textoItem(m.nombre, m.especialidad))));
  if (!medicos.length) cajaMedicos.replaceChildren(vacio('p', 'Todavía no hay médicos registrados.'));

  await cargarLibres();

  pintar($('#mis-citas'), citas.map((c) =>
    crear('li', { className: 'item' },
      crear('div', { className: 'fecha' },
        crear('strong', { textContent: formatear(c.fecha, { day: 'numeric' }) }),
        crear('small', { textContent: formatear(c.fecha, { month: 'short' }).replace('.', '') })),
      textoItem(c.medico, `${c.especialidad} · ${c.hora}`),
      crear('div', { className: 'item-pie' },
        chipEstado(c.estado),
        crear('span', { className: 'turno', textContent: c.turno ? `Turno ${c.turno}` : 'Sin turno' })))
  ), 'Todavía no tienes citas.');
}

$('#reservar').addEventListener('click', (evento) => {
  if (!horarioElegido) return;
  const horarioId = horarioElegido.id;
  accion(evento.currentTarget, () => api('citas', { horarioId }), cargarPaciente);
});

// ---------- Recepción ----------
function tarjetaTurno(cita) {
  const marca = cita.turno
    ? crear('div', { className: 'numero-turno' },
      crear('small', { textContent: 'Turno' }),
      crear('strong', { textContent: cita.turno }))
    : crear('div', { className: 'hora', textContent: cita.hora });

  const item = crear('li', { className: 'item' },
    marca,
    textoItem(cita.paciente, `${cita.hora} · ${cita.medico}`));

  const siguiente = {
    Reservada: ['Asignar turno', 'turno', 'principal'],
    'En espera': ['Marcar atendida', 'atender', 'secundario'],
  }[cita.estado];
  if (siguiente) {
    const [etiqueta, ruta, estilo] = siguiente;
    const boton = crear('button', { type: 'button', className: `boton ${estilo}`, textContent: etiqueta });
    boton.addEventListener('click', () =>
      accion(boton, () => api(`citas/${cita.id}/${ruta}`, {}), cargarCitasHoy));
    item.append(crear('div', { className: 'item-pie' }, boton));
  }
  return item;
}

async function cargarCitasHoy() {
  const medicoId = $('#filtro-medico').value;
  const citas = await api(`citas/hoy?medicoId=${encodeURIComponent(medicoId)}`);
  for (const [lista, estado, textoVacio] of [
    ['reservadas', 'Reservada', 'No quedan pacientes por llegar.'],
    ['cola', 'En espera', 'No hay pacientes en espera.'],
    ['atendidas', 'Atendida', 'Todavía no se atendió a nadie.'],
  ]) {
    const deEstado = citas.filter((c) => c.estado === estado);
    $(`#n-${lista}`).textContent = deEstado.length;
    pintar($(`#${lista}`), deEstado.map(tarjetaTurno), textoVacio);
  }
}

function llenarSelect(select, medicos, primera) {
  const elegido = select.value;
  select.replaceChildren(
    new Option(primera, ''),
    ...medicos.map((m) => new Option(`${m.nombre} · ${m.especialidad}`, m.id))
  );
  if (medicos.some((m) => String(m.id) === elegido)) select.value = elegido;
}

async function cargarRecepcion() {
  $('#fecha-hoy').textContent = nombreDia(hoyLima());
  const medicos = await api('medicos');
  llenarSelect($('#medico-horario'), medicos, 'Elige un médico…');
  llenarSelect($('#filtro-medico'), medicos, 'Todos');
  pintar($('#lista-medicos'), medicos.map((m) =>
    crear('li', { className: 'item' }, avatar(m.nombre), textoItem(m.nombre, m.especialidad))
  ), 'Todavía no hay médicos registrados.');
  await cargarCitasHoy();
}

function abrirPanel(id) {
  for (const boton of document.querySelectorAll('.pestanas button')) {
    boton.setAttribute('aria-pressed', boton.dataset.panel === id);
  }
  for (const panel of document.querySelectorAll('.panel')) panel.hidden = panel.id !== id;
}

for (const boton of document.querySelectorAll('.pestanas button')) {
  boton.addEventListener('click', () => abrirPanel(boton.dataset.panel));
}

// ---------- Sesión ----------
function mostrarClave(visible) {
  $('#clave').type = visible ? 'text' : 'password';
  $('#ver-clave').textContent = visible ? 'Ocultar' : 'Mostrar';
  $('#ver-clave').setAttribute('aria-pressed', visible);
}

function mostrarVista(usuario) {
  $('#vista-login').hidden = Boolean(usuario);
  $('#vista-paciente').hidden = usuario?.rol !== 'Paciente';
  $('#vista-recepcion').hidden = usuario?.rol !== 'Recepcionista';
  $('#barra').hidden = !usuario;
  $('#quien').textContent = usuario?.nombre ?? '';
  $('#quien-rol').textContent = usuario?.rol ?? '';
  $('#avatar').textContent = usuario ? iniciales(usuario.nombre) : '';
  $('#saludo').textContent = usuario ? `Hola, ${usuario.nombre.split(' ')[0]}` : '';
  if (!usuario) {
    // No dejar datos de la sesión anterior en pantalla.
    medicoElegido = null;
    elegirHorario(null, null);
    for (const caja of document.querySelectorAll('[data-dinamico]')) caja.replaceChildren();
    for (const formulario of document.forms) formulario.reset();
    for (const select of document.querySelectorAll('select')) select.replaceChildren();
    abrirPanel('panel-atencion');
    mostrarClave(false);
  }
}

async function entrar(usuario) {
  mostrarVista(usuario);
  await (usuario.rol === 'Paciente' ? cargarPaciente() : cargarRecepcion());
}

$('#ver-clave').addEventListener('click', () => mostrarClave($('#clave').type === 'password'));

$('#form-login').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const formulario = evento.target;
  accion(evento.submitter, async () => {
    const usuario = await api('login', Object.fromEntries(new FormData(formulario)));
    formulario.reset();
    mostrarClave(false);
    await entrar(usuario);
  });
});

$('#salir').addEventListener('click', (evento) =>
  accion(evento.currentTarget, async () => {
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

$('#filtro-medico').addEventListener('change', () => accion(null, cargarCitasHoy));
$('#actualizar').addEventListener('click', (evento) => accion(evento.currentTarget, cargarRecepcion));

api('yo').then(entrar).catch((error) => {
  mostrarVista(null);
  if (error.status !== 401) mostrarMensaje(error.message, 'error');
});
