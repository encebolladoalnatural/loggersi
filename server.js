require('dotenv').config();
const express = require('express');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Guardamos en memoria (temporal). Para persistencia usa una DB.
const visits = [];

// Obtener IP real (funciona detrás de proxies como los de Render/Glitch/Replit)
function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (xff) {
    return xff.split(',')[0].trim();
  }
  // Puede venir como ::ffff:127.0.0.1, normalizamos
  const remote = req.socket && req.socket.remoteAddress ? req.socket.remoteAddress : '';
  return remote.replace(/^::ffff:/, '');
}

// Ruta pública: registra la visita
app.get('/', (req, res) => {
  const ip = getClientIp(req);
  const ua = req.headers['user-agent'] || '';
  const time = new Date().toISOString();

  visits.push({ ip, ua, time });

  res.send(`
    <h1>Bienvenido</h1>
    <p>Tu IP ha sido registrada (demo).</p>
    <p>Si eres el administrador visita <a href="/admin">/admin</a> (necesitas la clave).</p>
    <p>Prueba JSON en <a href="/whoami">/whoami</a>.</p>
  `);
});

// Devuelve info JSON del visitante (útil para pruebas)
app.get('/whoami', (req, res) => {
  res.json({
    ip: getClientIp(req),
    ua: req.headers['user-agent'] || ''
  });
});

// Panel admin (protegido por query ?key=)
app.get('/admin', (req, res) => {
  const key = req.query.key || '';
  const ADMIN_KEY = process.env.ADMIN_KEY || 'changeme';
  if (key !== ADMIN_KEY) {
    return res.status(401).send(`
      <h2>Acceso denegado</h2>
      <p>Proporciona la clave correcta en la query string: <code>?key=TU_CLAVE</code></p>
    `);
  }

  const rows = visits.slice().reverse().map(v => `
    <tr>
      <td>${v.time}</td>
      <td>${v.ip}</td>
      <td>${v.ua.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</td>
    </tr>
  `).join('');

  res.send(`
    <h1>Registros de visitas</h1>
    <p>Total: ${visits.length}</p>
    <table border="1" cellpadding="6" cellspacing="0">
      <thead><tr><th>Fecha (ISO)</th><th>IP</th><th>User-Agent</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p>Ver JSON: <code>/ips?key=TU_CLAVE</code></p>
  `);
});

// JSON protegido
app.get('/ips', (req, res) => {
  const key = req.query.key || '';
  const ADMIN_KEY = process.env.ADMIN_KEY || 'changeme';
  if (key !== ADMIN_KEY) return res.status(401).json({ error: 'no autorizado' });
  res.json({ count: visits.length, visits: visits.slice().reverse() });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor escuchando en puerto ${PORT}`);
});
