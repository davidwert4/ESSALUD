'use strict';

const formatoLima = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Fecha (AAAA-MM-DD) y hora (HH:MM) de un instante, en Lima. */
function enLima(instante) {
  const p = Object.fromEntries(formatoLima.formatToParts(instante).map((x) => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

function fechaValida(texto) {
  if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const d = new Date(`${texto}T00:00:00Z`);
  // Rechaza fechas inexistentes como 2026-02-30.
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(texto);
}

function horaValida(texto) {
  return typeof texto === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(texto);
}

function sumarDias(fecha, dias) {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** true si el horario es posterior al instante dado. */
function esFuturo(horario, instante) {
  const ahora = enLima(instante);
  return `${horario.fecha} ${horario.hora}` > `${ahora.fecha} ${ahora.hora}`;
}

module.exports = { enLima, fechaValida, horaValida, sumarDias, esFuturo };
