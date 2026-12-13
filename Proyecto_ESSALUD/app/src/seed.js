'use strict';

const bcrypt = require('bcryptjs');
const { enLima, sumarDias } = require('./fecha');

const estaVacia = (db) => db.prepare('SELECT COUNT(*) AS n FROM usuario').get().n === 0;

/** Carga los datos de demostración en una base vacía. */
function sembrar(db, { clave, ahora = new Date() }) {
  if (!clave) {
    throw new Error('Falta la variable CLAVE_DEMO. Copia .env.example como .env.');
  }
  const hoy = enLima(ahora).fecha;
  const manana = sumarDias(hoy, 1);

  const usuario = db.prepare('INSERT INTO usuario (usuario, clave, nombre, rol) VALUES (?, ?, ?, ?)');
  const medico = db.prepare('INSERT INTO medico (nombre, especialidad) VALUES (?, ?)');
  const horario = db.prepare('INSERT INTO horario (medico_id, fecha, hora) VALUES (?, ?, ?)');
  const cita = db.prepare(
    'INSERT INTO cita (paciente_id, horario_id, medico_id, fecha) VALUES (?, ?, ?, ?)'
  );
  const id = (resultado) => Number(resultado.lastInsertRowid);

  db.exec('BEGIN');
  try {
    const hash = bcrypt.hashSync(clave, 10);
    usuario.run('recepcion1', hash, 'María Torres', 'Recepcionista');
    const luis = id(usuario.run('paciente1', hash, 'Luis Rojas', 'Paciente'));
    const rosa = id(usuario.run('paciente2', hash, 'Rosa Díaz', 'Paciente'));

    const munoz = id(medico.run('Ana Muñoz', 'Cardiología'));
    const oconnor = id(medico.run("Juan O'Connor", 'Pediatría'));

    // Dos citas reservadas para hoy.
    for (const [paciente, hora] of [[luis, '08:00'], [rosa, '08:30']]) {
      cita.run(paciente, id(horario.run(munoz, hoy, hora)), munoz, hoy);
    }

    // Horarios libres (los de hoy solo se ofrecen mientras sean futuros).
    for (const hora of ['15:00', '17:00']) horario.run(munoz, hoy, hora);
    for (const hora of ['16:00', '18:00']) horario.run(oconnor, hoy, hora);
    for (const hora of ['10:00', '10:30']) horario.run(munoz, manana, hora);
    for (const hora of ['09:00', '09:30']) horario.run(oconnor, manana, hora);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Borra todo y vuelve a cargar la demostración con la fecha del día. */
function reiniciar(db, opciones) {
  db.exec('DELETE FROM cita; DELETE FROM horario; DELETE FROM medico; DELETE FROM usuario;');
  sembrar(db, opciones);
}

module.exports = { sembrar, reiniciar, estaVacia };
