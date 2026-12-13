'use strict';

const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { enLima, fechaValida, horaValida, esFuturo } = require('./fecha');

const PACIENTE = 'Paciente';
const RECEPCION = 'Recepcionista';
const NO_DISPONIBLE = 'El horario ya no está disponible.';

class ErrorHttp extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

/** Deja pasar solo a usuarios con sesión y uno de los roles indicados. */
const soloRol = (...roles) => (req, res, next) => {
  if (!req.session.usuario) throw new ErrorHttp(401, 'Debes iniciar sesión.');
  if (!roles.includes(req.session.usuario.rol)) {
    throw new ErrorHttp(403, 'Tu rol no permite esta acción.');
  }
  next();
};

const texto = (valor, campo) => {
  const limpio = typeof valor === 'string' ? valor.trim() : '';
  if (!limpio) throw new ErrorHttp(400, `El campo "${campo}" es obligatorio.`);
  if (limpio.length > 100) throw new ErrorHttp(400, `El campo "${campo}" admite hasta 100 caracteres.`);
  return limpio;
};

const entero = (valor, campo) => {
  const n = Number(valor);
  if (!Number.isSafeInteger(n) || n < 1) throw new ErrorHttp(400, `Selecciona un valor válido para "${campo}".`);
  return n;
};

const esDuplicado = (error) => /UNIQUE constraint failed/.test(error.message);

function crearApp({ db, ahora = () => new Date(), secreto = crypto.randomBytes(32).toString('hex') }) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'");
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use(express.json({ limit: '10kb' }));
  app.use(session({
    name: 'essalud.sid',
    secret: secreto,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 },
  }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // ---------- Sesión (HU-00) ----------
  app.post('/api/login', (req, res, next) => {
    const { usuario, clave } = req.body ?? {};
    const fila = typeof usuario === 'string'
      ? db.prepare('SELECT * FROM usuario WHERE usuario = ?').get(usuario.trim())
      : undefined;
    if (!fila || typeof clave !== 'string' || !bcrypt.compareSync(clave, fila.clave)) {
      throw new ErrorHttp(401, 'Usuario o contraseña incorrectos.');
    }
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.usuario = { id: fila.id, nombre: fila.nombre, rol: fila.rol };
      res.json({ nombre: fila.nombre, rol: fila.rol });
    });
  });

  app.post('/api/logout', (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie('essalud.sid');
      res.json({ mensaje: 'Sesión cerrada.' });
    });
  });

  app.get('/api/yo', soloRol(PACIENTE, RECEPCION), (req, res) => {
    const { nombre, rol } = req.session.usuario;
    res.json({ nombre, rol });
  });

  // ---------- Médicos y horarios (HU-01) ----------
  app.get('/api/medicos', soloRol(PACIENTE, RECEPCION), (req, res) => {
    res.json(db.prepare('SELECT id, nombre, especialidad FROM medico ORDER BY nombre').all());
  });

  app.post('/api/medicos', soloRol(RECEPCION), (req, res) => {
    const nombre = texto(req.body?.nombre, 'nombre');
    const especialidad = texto(req.body?.especialidad, 'especialidad');
    const { lastInsertRowid } = db
      .prepare('INSERT INTO medico (nombre, especialidad) VALUES (?, ?)')
      .run(nombre, especialidad);
    res.status(201).json({ id: Number(lastInsertRowid), mensaje: 'Médico registrado.' });
  });

  app.post('/api/horarios', soloRol(RECEPCION), (req, res) => {
    const medicoId = entero(req.body?.medicoId, 'médico');
    const { fecha, hora } = req.body;
    if (!fechaValida(fecha) || !horaValida(hora)) throw new ErrorHttp(400, 'Indica una fecha y hora válidas.');
    if (!db.prepare('SELECT 1 FROM medico WHERE id = ?').get(medicoId)) {
      throw new ErrorHttp(400, 'El médico no existe.');
    }
    if (!esFuturo({ fecha, hora }, ahora())) throw new ErrorHttp(400, 'No se puede registrar un horario pasado.');
    try {
      const { lastInsertRowid } = db
        .prepare('INSERT INTO horario (medico_id, fecha, hora) VALUES (?, ?, ?)')
        .run(medicoId, fecha, hora);
      res.status(201).json({ id: Number(lastInsertRowid), mensaje: 'Horario registrado.' });
    } catch (error) {
      if (esDuplicado(error)) throw new ErrorHttp(409, 'Ese médico ya tiene registrado ese horario.');
      throw error;
    }
  });

  // ---------- Reserva (HU-02) ----------
  app.get('/api/horarios/libres', soloRol(PACIENTE), (req, res) => {
    const medicoId = entero(req.query.medicoId, 'médico');
    const libres = db.prepare(`
      SELECT h.id, h.fecha, h.hora
      FROM horario h LEFT JOIN cita c ON c.horario_id = h.id
      WHERE h.medico_id = ? AND c.id IS NULL
      ORDER BY h.fecha, h.hora
    `).all(medicoId);
    const instante = ahora();
    res.json(libres.filter((h) => esFuturo(h, instante)));
  });

  app.post('/api/citas', soloRol(PACIENTE), (req, res) => {
    const horarioId = entero(req.body?.horarioId, 'horario');
    const horario = db.prepare('SELECT * FROM horario WHERE id = ?').get(horarioId);
    if (!horario) throw new ErrorHttp(400, 'El horario no existe.');
    if (!esFuturo(horario, ahora())) throw new ErrorHttp(409, NO_DISPONIBLE);
    try {
      // El paciente sale de la sesión, nunca de la petición.
      db.prepare('INSERT INTO cita (paciente_id, horario_id, medico_id, fecha) VALUES (?, ?, ?, ?)')
        .run(req.session.usuario.id, horario.id, horario.medico_id, horario.fecha);
    } catch (error) {
      if (esDuplicado(error)) throw new ErrorHttp(409, NO_DISPONIBLE);
      throw error;
    }
    res.status(201).json({ mensaje: 'Cita reservada.' });
  });

  app.get('/api/citas/mias', soloRol(PACIENTE), (req, res) => {
    res.json(db.prepare(`
      SELECT c.id, m.nombre AS medico, m.especialidad, h.fecha, h.hora, c.estado, c.turno
      FROM cita c
      JOIN horario h ON h.id = c.horario_id
      JOIN medico m ON m.id = c.medico_id
      WHERE c.paciente_id = ?
      ORDER BY h.fecha, h.hora
    `).all(req.session.usuario.id));
  });

  // ---------- Atención por turnos (HU-03) ----------
  app.get('/api/citas/hoy', soloRol(RECEPCION), (req, res) => {
    const medicoId = req.query.medicoId ? entero(req.query.medicoId, 'médico') : null;
    res.json(db.prepare(`
      SELECT c.id, u.nombre AS paciente, m.nombre AS medico, h.hora, c.estado, c.turno
      FROM cita c
      JOIN horario h ON h.id = c.horario_id
      JOIN medico m ON m.id = c.medico_id
      JOIN usuario u ON u.id = c.paciente_id
      WHERE c.fecha = ?1 AND (?2 IS NULL OR c.medico_id = ?2)
      ORDER BY m.nombre, c.turno, h.hora
    `).all(enLima(ahora()).fecha, medicoId));
  });

  const buscarCita = (req) => {
    const cita = db.prepare('SELECT * FROM cita WHERE id = ?').get(entero(req.params.id, 'cita'));
    if (!cita) throw new ErrorHttp(404, 'La cita no existe.');
    return cita;
  };

  // node:sqlite es síncrono: leer el último turno y guardar el nuevo no se intercala
  // con otra petición; la restricción UNIQUE de la base lo respalda.
  app.post('/api/citas/:id/turno', soloRol(RECEPCION), (req, res) => {
    const cita = buscarCita(req);
    if (cita.fecha !== enLima(ahora()).fecha) {
      throw new ErrorHttp(409, 'Solo se asignan turnos a las citas de hoy.');
    }
    if (cita.estado !== 'Reservada') throw new ErrorHttp(409, 'La cita ya tiene turno asignado.');
    const { turno } = db
      .prepare('SELECT COALESCE(MAX(turno), 0) + 1 AS turno FROM cita WHERE medico_id = ? AND fecha = ?')
      .get(cita.medico_id, cita.fecha);
    db.prepare("UPDATE cita SET estado = 'En espera', turno = ? WHERE id = ?").run(turno, cita.id);
    res.json({ turno, mensaje: `Turno ${turno} asignado.` });
  });

  app.post('/api/citas/:id/atender', soloRol(RECEPCION), (req, res) => {
    const cita = buscarCita(req);
    if (cita.estado !== 'En espera') {
      throw new ErrorHttp(409, 'Solo se puede atender una cita que está en espera.');
    }
    db.prepare("UPDATE cita SET estado = 'Atendida' WHERE id = ?").run(cita.id);
    res.json({ mensaje: 'Cita marcada como atendida.' });
  });

  // ---------- Errores ----------
  app.use('/api', () => {
    throw new ErrorHttp(404, 'Ruta no encontrada.');
  });
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof ErrorHttp) return res.status(error.status).json({ error: error.message });
    if (error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({ error: 'La petición no es válida.' });
    }
    console.error(error);
    res.status(500).json({ error: 'Ocurrió un error. Inténtalo de nuevo.' });
  });

  return app;
}

module.exports = { crearApp };
