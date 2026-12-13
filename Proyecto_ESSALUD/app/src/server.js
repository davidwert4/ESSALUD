'use strict';

const { abrirBase } = require('./db');
const { sembrar, estaVacia } = require('./seed');
const { crearApp } = require('./app');

const db = abrirBase();
if (estaVacia(db)) sembrar(db, { clave: process.env.CLAVE_DEMO });

const puerto = Number(process.env.PORT) || 3000;
// Solo este equipo. Para probar desde un celular en la misma red: HOST=0.0.0.0
const host = process.env.HOST || '127.0.0.1';

crearApp({ db, secreto: process.env.SESSION_SECRET || undefined }).listen(puerto, host, (error) => {
  if (error) throw error;
  console.log(`ESSALUD Citas y Turnos en http://localhost:${puerto}`);
});
