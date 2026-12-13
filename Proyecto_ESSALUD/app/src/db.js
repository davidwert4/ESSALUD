'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const RUTA_PREDETERMINADA = path.join(__dirname, '..', 'data', 'essalud.db');

const ESQUEMA = `
  CREATE TABLE IF NOT EXISTS usuario (
    id      INTEGER PRIMARY KEY,
    usuario TEXT NOT NULL UNIQUE,
    clave   TEXT NOT NULL,
    nombre  TEXT NOT NULL,
    rol     TEXT NOT NULL CHECK (rol IN ('Paciente', 'Recepcionista'))
  );
  CREATE TABLE IF NOT EXISTS medico (
    id           INTEGER PRIMARY KEY,
    nombre       TEXT NOT NULL,
    especialidad TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS horario (
    id        INTEGER PRIMARY KEY,
    medico_id INTEGER NOT NULL REFERENCES medico(id),
    fecha     TEXT NOT NULL,
    hora      TEXT NOT NULL,
    UNIQUE (medico_id, fecha, hora)
  );
  -- medico_id y fecha se repiten aquí para que la base impida turnos duplicados (RN-02).
  CREATE TABLE IF NOT EXISTS cita (
    id          INTEGER PRIMARY KEY,
    paciente_id INTEGER NOT NULL REFERENCES usuario(id),
    horario_id  INTEGER NOT NULL UNIQUE REFERENCES horario(id),
    medico_id   INTEGER NOT NULL REFERENCES medico(id),
    fecha       TEXT NOT NULL,
    estado      TEXT NOT NULL DEFAULT 'Reservada'
                CHECK (estado IN ('Reservada', 'En espera', 'Atendida')),
    turno       INTEGER,
    UNIQUE (medico_id, fecha, turno)
  );
`;

function abrirBase(ruta = RUTA_PREDETERMINADA) {
  if (ruta !== ':memory:') fs.mkdirSync(path.dirname(ruta), { recursive: true });
  const db = new DatabaseSync(ruta);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec(ESQUEMA);
  return db;
}

module.exports = { abrirBase };
