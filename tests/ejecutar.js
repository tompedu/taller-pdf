// npm test: compila, arranca el servidor local (127.0.0.1:8765, con la misma CSP que producción),
// ejecuta todas las pruebas una tras otra, para el servidor y termina con código 1 si alguna ha fallado.
const { spawn, spawnSync } = require('child_process'); const path = require('path'); const fs = require('fs'); const http = require('http');
const RAIZ = path.join(__dirname, '..'), URL = 'http://127.0.0.1:8765/';
const PY = process.platform === 'win32' ? 'python' : 'python3';
const PRUEBAS = ['visor.js', 'accesos-directos.js', 'pwa-sin-conexion.js', 'imagenes-ipad-android.js', 'hoja-compartir.js', 'compartir-escritorio.js'];

const responde = () => new Promise(ok => { const r = http.get(URL, res => { res.resume(); ok(res.statusCode === 200); }); r.on('error', () => ok(false)); r.setTimeout(1000, () => { r.destroy(); ok(false); }); });
const espera = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  if (await responde()) { console.error('Ya hay un servidor en ' + URL + '. Páralo antes de ejecutar npm test (las pruebas necesitan la versión recién compilada).'); process.exit(1); }
  console.log('# Compilando dist/taller-pdf');
  const build = spawnSync(PY, ['build/build_ionos.py'], { cwd: RAIZ, stdio: 'inherit' });
  if (build.status !== 0) { console.error('El build ha fallado.'); process.exit(1); }
  fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });

  const srv = spawn(PY, ['build/serve.py', 'dist/taller-pdf'], { cwd: RAIZ, stdio: 'ignore' });
  let listo = false; for (let i = 0; i < 30 && !listo; i++) { await espera(500); listo = await responde(); }
  if (!listo) { srv.kill(); console.error('El servidor local no ha arrancado.'); process.exit(1); }

  const fallos = [];
  for (const p of PRUEBAS) {
    console.log('\n# ' + p);
    const r = spawnSync(process.execPath, [path.join(__dirname, p)], { cwd: RAIZ, stdio: 'inherit' });
    if (r.status !== 0) fallos.push(p);
  }
  srv.kill();
  console.log('\n' + (fallos.length ? 'Han fallado: ' + fallos.join(', ') : 'Todas las pruebas han pasado (' + PRUEBAS.length + ').'));
  process.exit(fallos.length ? 1 : 0);
})();
