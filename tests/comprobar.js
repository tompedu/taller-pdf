// Utilidad común de las pruebas: cada comprobación imprime «ok» o «FALLO» y, al final, la prueba
// termina con código 1 si alguna ha fallado (así `npm test` y la publicación se detienen).
let fails = 0;
function check(name, ok, extra) {
  console.log((ok ? '  ok   ' : '  FALLO ') + name + (extra !== undefined ? ' → ' + JSON.stringify(extra) : ''));
  if (!ok) fails++;
}
function fin(nombre) {
  console.log(fails ? '\n' + nombre + ': ' + fails + ' comprobaciones han fallado.' : '\n' + nombre + ': todas las comprobaciones han pasado.');
  process.exit(fails ? 1 : 0);
}
// si la prueba se interrumpe (un selector que no aparece, un error de Playwright…), también cuenta como fallo
function ejecutar(nombre, fn) {
  fn().then(() => fin(nombre), e => { console.error('  FALLO ' + nombre + ' se ha interrumpido: ' + (e && e.message || e)); process.exit(1); });
}
module.exports = { check, fin, ejecutar };
