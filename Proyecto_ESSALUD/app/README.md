# ESSALUD: Citas y Turnos

Aplicación de demostración según `../historias_de_usuario_citas_turnos_v2.md`.
Requiere Node.js 24 o superior.

## Ejecutar

Desde esta carpeta:

```powershell
npm install
```

Copiar `.env.example` como `.env` (contiene la clave de los usuarios de demostración).

```powershell
npm start
```

Abrir <http://localhost:3000>.

| Usuario | Rol |
|---|---|
| `recepcion1` | Recepcionista |
| `paciente1` (Luis Rojas) | Paciente |
| `paciente2` (Rosa Díaz) | Paciente |

La clave de los tres es el valor de `CLAVE_DEMO`.

## Antes de una presentación

Los datos se guardan en `data/essalud.db` y las citas "de hoy" son las del día en que se cargaron.
Para recrearlos con la fecha actual:

```powershell
npm run reiniciar
```

Si cambias `CLAVE_DEMO`, ejecuta también ese comando. Los horarios libres de hoy (15:00 a 18:00)
solo se ofrecen mientras no hayan pasado; los de mañana siempre están.

## Demostración

1. `recepcion1` registra un médico y un horario.
2. `paciente1` reserva ese horario y lo ve en "Mis citas".
3. `recepcion1` asigna turno a una cita de hoy.
4. `recepcion1` la marca como atendida.

## Pruebas

```powershell
npm test
```

Cubren los casos TC-001 a TC-017 de `../resultados_qa/fase2_criterios_casos.md` sobre la API,
con una base en memoria y un reloj fijo.

## Integración continua

En cada `push` a `main` y en cada pull request, GitHub Actions (`.github/workflows/pruebas.yml`) ejecuta:

| Trabajo | Qué revisa |
|---|---|
| `pruebas` | `npm test` |
| `secretos` | Claves o tokens en el historial (gitleaks) |
| `dependencias` | Vulnerabilidades altas o críticas (`npm audit`) |
| `imagenes` | Construye la imagen de Docker, comprueba que arranca y la analiza |

## Probar desde un celular

Por defecto el servidor solo responde en este equipo. Para abrirlo a la red local, agrega
`HOST=0.0.0.0` en `.env` y entra desde el celular a `http://IP-DE-TU-PC:3000`.
La conexión no va cifrada: úsalo solo en una red de confianza.
