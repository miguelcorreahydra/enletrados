// Prueba de las razones para volver (30 nov 2026), con npm run dev encendido (anuncios simulados, nada externo):
//  1. Niveles 1–4: sin tarjeta. Desde el nivel 5, en «nivel completado»: invitación al Diario (enlace a /diario/, sin viñeta).
//  2. Hasta 3 invitaciones al día; la siguiente vez sale una sola vez «Mañana en el pueblo»; después, nada.
//  3. Con el Diario de hoy ya jugado: directo «Mañana en el pueblo».
//  4. Eventos enl_invitacion (ofrecido) y enl_salida_completado; la tarjeta queda antes de los botones.
// Uso: npm run prueba:regreso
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
  p.on("request", r => (r.url().startsWith(BASE) || r.url().startsWith("data:") ? r.continue() : r.abort())); // regla 8: nada externo
  const hoy = () => p.evaluate(() => { const d = new Date(), z = n => (n < 10 ? "0" : "") + n; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); });
  await p.goto(BASE + "/", { waitUntil: "load" });
  const HOY = await hoy();
  const progreso = (n, extra) => p.evaluate((n, extra) => {
    const datos = Object.assign({ hechos: Array.from({ length: n - 1 }, (_, i) => i + 1), monedas: 100, llegada: "2026-11-01" }, extra || {});
    localStorage.setItem("enl_progreso", JSON.stringify(datos)); localStorage.setItem("enl_varregalo", '"monedas"');
  }, n, extra);
  // completa el nivel n y devuelve qué tarjeta salió
  const jugar = async (n, extra) => {
    await progreso(n, extra); await p.goto(BASE + `/nivel/${n}/`, { waitUntil: "load" }); await espera(1500);
    for (const w of await p.evaluate(() => JSON.parse(document.getElementById("datos-nivel").textContent).palabras.map(x => x.p))) { await formar(p, w); await espera(1100); }
    await espera(2500);
    const r = await p.evaluate(() => {
      const t = document.querySelector(".hoja .tarjeta-regreso"), b = document.querySelector(".hoja .botones");
      const ev = (window.dataLayer || []).filter(x => x.event === "enl_invitacion");
      return { tarjeta: t ? (t.classList.contains("manana") ? "manana" : "diario") : null, href: t && t.getAttribute("href"), vineta: t && t.dataset.googleInterstitial,
        antesBotones: t && b ? t.getBoundingClientRect().bottom <= b.getBoundingClientRect().top : null, eventos: ev.map(x => x.tipo + ":" + x.estado) };
    });
    if (await p.$("#regalo-tilde")) { await p.click('[data-accion="regalo-no"]'); await espera(400); }
    return r;
  };

  await p.evaluate(() => localStorage.clear());
  const n4 = await jugar(4);
  if (!n4.tarjeta) ok("nivel 4: sin tarjeta (empieza en el nivel 5)"); else mal("nivel 4: " + JSON.stringify(n4));
  const inv = [];
  for (const n of [5, 6, 7]) inv.push(await jugar(n));
  if (inv.every(x => x.tarjeta === "diario" && x.href === "/diario/" && x.vineta === "false" && x.antesBotones && x.eventos.includes("diario:ofrecido")))
    ok("niveles 5, 6 y 7: invitación al Diario (enlace a /diario/, sin viñeta, antes de los botones, evento ofrecido)"); else mal("invitaciones: " + JSON.stringify(inv));
  const m = await jugar(8), nada = await jugar(9);
  if (m.tarjeta === "manana" && m.eventos.includes("manana:ofrecido")) ok("después de 3 invitaciones: «Mañana en el pueblo» una vez"); else mal("mañana: " + JSON.stringify(m));
  if (!nada.tarjeta) ok("después, ninguna tarjeta más ese día"); else mal("tarjeta de más: " + JSON.stringify(nada));
  await p.evaluate(() => localStorage.removeItem("enl_invdiario"));
  const hecho = await jugar(10, { diario: { [HOY]: { e: 3, c: "🟧🟧🟧", x: 0 } }, dias: [HOY], racha: { n: 2, mejor: 2, ultimo: HOY } });
  const texto = await p.evaluate(() => { const t = document.querySelector(".hoja .tarjeta-regreso"); return t && t.textContent; });
  if (hecho.tarjeta === "manana" && /racha va en 2 días/.test(texto || "")) ok("con el Diario de hoy jugado: directo «Mañana en el pueblo», con la racha"); else mal("diario hecho: " + JSON.stringify({ hecho, texto }));
  await p.screenshot({ path: path.join(__dirname, "capturas/regreso-manana.png") });
  await p.evaluate(() => localStorage.removeItem("enl_invdiario"));
  await jugar(5); await p.evaluate(() => document.querySelector(".hoja .tarjeta-regreso").scrollIntoView({ block: "center" })); await espera(300);
  fs.mkdirSync(path.join(__dirname, "capturas"), { recursive: true });
  await p.screenshot({ path: path.join(__dirname, "capturas/regreso-diario.png") });
  const sal = await p.evaluate(() => { dispatchEvent(new Event("pagehide")); return (window.dataLayer || []).filter(x => x.event === "enl_salida_completado"); });
  if (sal.length === 1 && sal[0].tipo === "sin_anuncios") ok("salida de «nivel completado» medida (" + sal[0].estado + ")"); else mal("salida: " + JSON.stringify(sal));
  if (errores.length) mal("errores de JavaScript: " + errores.join(" | ")); else ok("sin errores de JavaScript");
  await nav.close();
  console.log(fallas.length ? `\n${fallas.length} problema(s)` : "\nRazones para volver en orden."); process.exit(fallas.length ? 1 : 0);
})();
