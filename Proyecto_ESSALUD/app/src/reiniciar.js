'use strict';

const { abrirBase } = require('./db');
const { reiniciar } = require('./seed');

reiniciar(abrirBase(), { clave: process.env.CLAVE_DEMO });
console.log('Datos de demostración recreados con la fecha de hoy.');
