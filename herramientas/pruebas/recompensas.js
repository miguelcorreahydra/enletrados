// Prueba de las recompensas nuevas (30 nov 2026), con npm run dev encendido (anuncios simulados, nada externo):
//  1. Pista: la oferta «Mira un anuncio: 2 letras» sale siempre, también con monedas; al verla se revelan 2 letras.
//  2. Frasco: si se llenó en el nivel, «Duplica tu frasco» en nivel completado (+1 letra gratis); tiene prioridad sobre el
//     regalo de Tilde y el cofre sobre él (una oferta por pantalla).
//  3. Diario: con el de hoy jugado se ofrece la edición de ayer con anuncio; al verla se abre /diario/?dia=…, se juega y da
//     +10 monedas sin tocar la racha. Una fecha inventada o sin abrir en ?dia= muestra el tablero de hoy.
// Uso: npm run prueba:recompensas
"use strict";
const puppeteer = require("puppeteer-core"), path = require("path"), fs = require("fs");
const BASE = "http://localhost:8080";
const espera = ms => new Promise(r => setTimeout(r, ms));
const fallas = [], ok = m => console.log("✓ " + m), mal = m => { fallas.push(m); console.log("✗ " + m); };

async function formar(p, palabra) {
  const pts = await p.evaluate(w => { const f = [...document.querySelectorAll(".letra")], u = new Set(); return w.split("").map(l => { const i = f.findIndex((x, j) => !u.has(j) && x.textContent === l); u.add(i); const r = f[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); }, palabra);
  await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down(); for (const [x, y] of pts.slice(1)) await p.mouse.move(x, y, { steps: 6 }); await p.mouse.up();
}

(async () => {
  const nav = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
  const p = await nav.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  const errores = []; p.on("pageerror", e => errores.push(e.message));
  await p.setRequestInterception(true);
  p.on("request", r => (r.url().startsWith(BASE) || r.url().startsWith("data:") ? r.continue() : r.abort())); // regla 8
  await p.goto(BASE + "/", { waitUntil: "load" });
  const [HOY, AYER] = await p.evaluate(() => [0, 1].map(k => { const d = new Date(); d.setDate(d.getDate() - k); const z = n => (n < 10 ? "0" : "") + n; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); }));
  const prog = () => p.evaluate(() => JSON.parse(localStorage.getItem("enl_progreso")));
  const poner = (n, extra, estado) => p.evaluate((n, extra, estado) => {
    localStorage.clear();
    localStorage.setItem("enl_progreso", JSON.stringify(Object.assign({ hechos: Array.from({ length: n - 1 }, (_, i) => i + 1), monedas: 100, llegada: "2026-11-01" }, extra || {})));
    localStorage.setItem("enl_varregalo", '"monedas"');
    if (estado) localStorage.setItem("enl_partida_" + n, JSON.stringify(estado));
  }, n, extra, estado);
  const palabrasNivel = () => p.evaluate(() => JSON.parse(document.getElementById("datos-nivel").textContent).palabras.map(x => x.p));
  const completar = async ws => { for (const w of ws) { await formar(p, w); await espera(1100); } await espera(2600); };

  // 1) pista con anuncio, teniendo monedas
  await poner(2, { gratis: 0 }); await p.goto(BASE + "/nivel/2/", { waitUntil: "load" }); await espera(1500);
  await p.click("#b-letra"); await espera(600);
  const hay = await p.$('.hoja [data-accion="ver-letra"]');
  const antes = await p.evaluate(() => document.querySelectorAll(".celda.on .l, .celda.revelada").length);
  if (hay) { await p.click('.hoja [data-accion="ver-letra"]'); await espera(4500); }
  const st2 = await p.evaluate(() => JSON.parse(localStorage.getItem("enl_partida_2") || "{}"));
  if (hay && (st2.r || []).length === 2) ok("pista: con 100 monedas también se ofrece el anuncio, y al verlo se revelan 2 letras"); else mal("pista: " + JSON.stringify({ hay: !!hay, r: st2.r, antes }));

  // 2) frasco
  await poner(6, null, { f: 1 }); await p.goto(BASE + "/nivel/6/", { waitUntil: "load" }); await espera(1500); await completar(await palabrasNivel());
  const f6 = await p.$('.hoja [data-accion="doble-frasco"]'), g0 = (await prog()).gratis || 0;
  if (f6) { await p.click('.hoja [data-accion="doble-frasco"]'); await espera(4500); }
  const g1 = (await prog()).gratis || 0;
  if (f6 && g1 === g0 + 1) ok("frasco lleno en el nivel: «Duplica tu frasco» en nivel completado, +1 letra gratis al ver el anuncio"); else mal("frasco: " + JSON.stringify({ oferta: !!f6, g0, g1 }));
  await poner(7, null, { f: 1 }); await p.goto(BASE + "/nivel/7/", { waitUntil: "load" }); await espera(1500); await completar(await palabrasNivel());
  const f7 = { frasco: !!(await p.$('.hoja [data-accion="doble-frasco"]')), regalo: !!(await p.$("#regalo-tilde")) };
  if (f7.frasco && !f7.regalo) ok("nivel 7 con frasco: sale el frasco y no el regalo de Tilde (una oferta por pantalla)"); else mal("nivel 7: " + JSON.stringify(f7));
  await poner(10, null, { f: 1 }); await p.goto(BASE + "/nivel/10/", { waitUntil: "load" }); await espera(1500); await completar(await palabrasNivel());
  const f10 = { cofre: !!(await p.$('.hoja [data-accion="doble-cofre"]')), frasco: !!(await p.$('.hoja [data-accion="doble-frasco"]')) };
  if (f10.cofre && !f10.frasco) ok("nivel 10 (cofre) con frasco: solo la oferta del cofre"); else mal("nivel 10: " + JSON.stringify(f10));
  await poner(8); await p.goto(BASE + "/nivel/8/", { waitUntil: "load" }); await espera(1500); await completar(await palabrasNivel());
  if (!(await p.$('.hoja [data-accion="doble-frasco"]'))) ok("sin frasco lleno, no hay oferta de frasco"); else mal("oferta de frasco sin frasco lleno");

  // 3) ediciones anteriores del Diario
  const palabrasDia = dia => p.evaluate(async dia => {
    const cfg = JSON.parse(document.getElementById("datos-diario").textContent), a = s => new Date(...s.split("-").map((x, i) => (i === 1 ? x - 1 : +x)));
    const idx = ((Math.round((a(dia) - a(cfg.inicio)) / 864e5) % cfg.dias) + cfg.dias) % cfg.dias + 1;
    return (await (await fetch(`/diario/dia/${idx}.json`)).json()).palabras.map(x => x.p);
  }, dia);
  await poner(1, { dias: [HOY], racha: { n: 3, mejor: 3, ultimo: HOY } });
  await p.goto(BASE + "/diario/", { waitUntil: "load" }); await espera(2000); await completar(await palabrasDia(HOY)); await espera(1000);
  const of = await p.evaluate(() => { const b = document.querySelector('.hoja [data-accion="abrir-dia"]'); return b && { dia: b.dataset.dia, texto: b.textContent }; });
  if (of && of.dia === AYER && /Anuncio/.test(of.texto)) ok("Diario de hoy jugado: se ofrece la edición de ayer con anuncio (" + of.texto.replace(/\s+/g, " ").trim() + ")"); else mal("oferta de edición: " + JSON.stringify(of));
  fs.mkdirSync(path.join(__dirname, "capturas"), { recursive: true });
  await p.evaluate(() => { const e = document.querySelector(".hoja .ediciones"); e && e.scrollIntoView({ block: "center" }); }); await espera(300);
  await p.screenshot({ path: path.join(__dirname, "capturas/diario-ediciones.png") });
  if (of) {
    await Promise.all([p.waitForNavigation({ timeout: 15000 }).catch(() => null), p.click('.hoja [data-accion="abrir-dia"]')]);
    await espera(2500);
    const titulo = await p.$eval("#diario-fecha", e => e.textContent), url = p.url();
    const ws = await palabrasDia(AYER);
    const m0 = (await prog()).monedas;
    await completar(ws);
    const pr = await prog();
    if (/^Edición del/.test(titulo) && !/\?dia=/.test(url) && pr.diario[AYER] && pr.monedas - m0 === 10 && pr.racha.n === 3)
      ok(`edición de ayer: se abre («${titulo}»), se juega, da +10 monedas y la racha sigue en ${pr.racha.n}`);
    else mal("edición de ayer: " + JSON.stringify({ titulo, url, jugado: !!pr.diario[AYER], ganadas: pr.monedas - m0, racha: pr.racha }));
  }
  await poner(1); await p.goto(BASE + "/diario/?dia=2020-01-01", { waitUntil: "load" }); await espera(1500);
  const t1 = await p.$eval("#diario-fecha", e => e.textContent);
  await p.goto(BASE + "/diario/?dia=" + AYER, { waitUntil: "load" }); await espera(1500);
  const t2 = await p.$eval("#diario-fecha", e => e.textContent);
  if (!/Edición/.test(t1) && !/Edición/.test(t2)) ok("?dia= con fecha inventada o sin abrir: muestra el tablero de hoy"); else mal("fechas no válidas: " + JSON.stringify({ t1, t2 }));

  if (errores.length) mal("errores de JavaScript: " + errores.join(" | ")); else ok("sin errores de JavaScript");
  await nav.close();
  console.log(fallas.length ? `\n${fallas.length} problema(s)` : "\nRecompensas en orden."); process.exit(fallas.length ? 1 : 0);
})();
