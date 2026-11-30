// Tres variantes del video «dinámico» (el anuncio 2 de Meta, el más barato por resultado: 347 COP el 28–29 nov 2026).
// Mismo estilo (partida REAL, rápida, gancho de 3 golpes, pasos, el pueblo que se enciende y tarjeta final) con un gancho
// distinto en cada una, para que Meta compare:
//   reto:   «¿Cuántas palabras ves?» y se resuelven las 5 de un nivel; se enciende el puerto.
//   diario: «Un crucigrama nuevo cada día»: el Diario del Pueblo, el resultado para compartir y la racha.
//   calma:  «Relájate. Piensa. ¡Acierta!»: un ritmo más pausado, la pista y las mismas letras con varias palabras.
// Reglas: lo que se ve es lo que se encuentra al entrar; sin premios en dinero, sin cifras inventadas, sin botones falsos
// y sin mostrar anuncios ni ofertas de anuncios. Uso: con npm run dev encendido,
//   node herramientas/videos/variantes.js [reto|diario|calma|todas] [carpeta de salida]
"use strict";
const path = require("path");
const { espera, ir, formar, palabrasDe, partida, grabar } = require("./comun");
const QUE = process.argv[2] || "todas", SALIDA = process.argv[3] || path.join(__dirname, "../demos/salida/videos");
const progreso = (p, d) => p.evaluate(d => localStorage.setItem("enl_progreso", JSON.stringify(d)), d);
const GRITOS = ["¡Bien!", "¡Genial!", "¡Increíble!", "¡Imparable!", "¡Perfecto!"];
const hasta = n => Array.from({ length: n }, (_, i) => i + 1);
const vistos = n => Array.from({ length: n }, (_, i) => i + 1 + "e");
// el pueblo a pantalla completa, con un acercamiento lento
async function pueblo(p, desde, hastaZ, ms) {
  return p.evaluate((desde, hastaZ, ms) => {
    const e = document.querySelector(".escenario"), sv = e.querySelector(".pueblo");
    Object.assign(e.style, { position: "fixed", inset: "0", zIndex: 9000, margin: "0", display: "flex", alignItems: "center", justifyContent: "center" });
    sv.style.transformOrigin = "50% 55%";
    sv.animate([{ transform: `scale(${desde})` }, { transform: `scale(${hastaZ})` }], { duration: ms, easing: "ease-in-out", fill: "forwards" });
    return sv.querySelector(".base").getAttribute("href");
  }, desde, hastaZ, ms);
}
const contar = (p, i, n) => p.evaluate((i, n) => window.__texto("grito" + (i === n ? " oro" : ""), i === n ? "¡Las " + n + "!" : i + " de " + n, 520), i, n);

// ---------- reto: ¿cuántas palabras ves? ----------
const reto = {
  async preparar(p) {
    await p.evaluate(() => localStorage.clear());
    await progreso(p, { hechos: hasta(120), monedas: 340, llegada: "2026-11-01", regreso: true, lugaresVistos: vistos(3), cartero: { ultimo: Date.now(), hoy: 3 } });
    await ir(p, "/nivel/102/"); await espera(900);
  },
  async grabar(p, marca) {
    await espera(200);
    await p.evaluate(() => window.__texto("titulo", "¿Cuántas palabras ves en <b>E R N O T</b>?")); marca("golpe"); await espera(1500);
    await p.evaluate(() => window.__limpiar());
    const ws = ["tren", "reto", "reno", "norte", "tenor"];
    for (const [i, w] of ws.entries()) { await formar(p, w, i === 0); marca("palabra"); await espera(180); await contar(p, i + 1, ws.length); await espera(i === ws.length - 1 ? 700 : 330); }
    marca("completo"); await espera(900);
    // la pista
    marca("corte"); await ir(p, "/nivel/98/"); await p.evaluate(() => window.__destello());
    await p.evaluate(() => { window.__texto("paso", "<i>✦</i>Cada palabra tiene su pista");
      document.querySelector(".pista").animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 700, iterations: 2 }); });
    marca("paso"); await espera(900);
    let g = 0; for (const w of ["perla", "pera"]) { await formar(p, w); marca("palabra"); await espera(200); await p.evaluate(t => window.__texto("grito", t, 560), GRITOS[g++]); await espera(380); }
    // el puerto se enciende
    marca("corte"); await ir(p, "/"); await p.evaluate(() => window.__destello());
    const url = await pueblo(p, 1.2, 1.45, 2800);
    await p.evaluate(() => window.__texto("titulo", "¡Y enciende <b>el puerto</b>!")); marca("lugar"); await espera(2700);
    await p.evaluate(u => { window.__limpiar(); window.__final(u, "¿Cuántas encuentras tú?<br>300 niveles con pistas"); }, url); marca("final"); await espera(2400);
  }
};

// ---------- diario: un crucigrama nuevo cada día ----------
const diario = {
  async preparar(p) {
    await p.evaluate(() => localStorage.clear());
    const ayer = await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 1); const z = n => (n < 10 ? "0" : "") + n; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); });
    await progreso(p, { hechos: hasta(40), monedas: 260, llegada: "2026-11-01", regreso: true, lugaresVistos: vistos(2), dias: [ayer], racha: { n: 4, mejor: 4, ultimo: ayer }, cartero: { ultimo: Date.now(), hoy: 3 } });
    await ir(p, "/diario/"); await espera(1800);
    return p.evaluate(async () => {
      const cfg = JSON.parse(document.getElementById("datos-diario").textContent), d = new Date(), hoy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const ini = new Date(...cfg.inicio.split("-").map((x, i) => (i === 1 ? x - 1 : +x))), idx = ((Math.round((hoy - ini) / 864e5) % cfg.dias) + cfg.dias) % cfg.dias + 1;
      return (await (await fetch(`/diario/dia/${idx}.json`)).json()).palabras.map(x => x.p);
    });
  },
  async grabar(p, marca, ws) {
    await espera(200); await p.evaluate(() => window.__golpe(["Nuevo", "cada", "¡día!"], 360));
    for (let i = 0; i < 3; i++) { marca("golpe"); await espera(360); }
    await espera(700); await p.evaluate(() => window.__limpiar());
    await p.evaluate(() => window.__texto("paso", "<i>1</i>Un crucigrama nuevo, el mismo para todos")); marca("paso");
    let g = 0;
    for (const [i, w] of ws.entries()) { await formar(p, w, i === 0); marca("palabra"); await espera(170); if (i < ws.length - 1) { await p.evaluate(t => window.__texto("grito", t, 520), GRITOS[Math.min(g++, 4)]); await espera(300); } }
    await p.evaluate(() => window.__dedo(0, 0, false, false)); marca("completo"); await espera(1200);
    await p.evaluate(() => { window.__limpiar(); window.__texto("titulo al-pie", "Comparte tu resultado <b>sin revelar las palabras</b>"); }); marca("paso"); await espera(2600);
    marca("corte"); await ir(p, "/"); await p.evaluate(() => window.__destello());
    const url = await pueblo(p, 1.2, 1.4, 2400);
    await p.evaluate(() => window.__texto("titulo", "Vuelve mañana: <b>hay uno nuevo</b>")); marca("lugar"); await espera(2300);
    await p.evaluate(u => { window.__limpiar(); window.__final(u, "Un crucigrama nuevo cada día<br>y 300 niveles con pistas"); }, url); marca("final"); await espera(2400);
  }
};

// ---------- calma: relájate, piensa, acierta ----------
const calma = {
  async preparar(p) {
    await p.evaluate(() => localStorage.clear());
    await progreso(p, { hechos: hasta(210), monedas: 480, llegada: "2026-11-01", regreso: true, lugaresVistos: vistos(6), cartero: { ultimo: Date.now(), hoy: 3 } });
    await partida(p, 185, ["tiro", "rito"]);
    await ir(p, "/nivel/185/"); await espera(900);
  },
  async grabar(p, marca) {
    await espera(200); await p.evaluate(() => window.__golpe(["Relájate.", "Piensa.", "¡Acierta!"], 420));
    for (let i = 0; i < 3; i++) { marca("golpe"); await espera(420); }
    await espera(700); await p.evaluate(() => window.__limpiar());
    await p.evaluate(() => { window.__texto("paso", "<i>1</i>Lee la pista y busca la palabra");
      document.querySelector(".pista").animate([{ transform: "scale(1)" }, { transform: "scale(1.05)" }, { transform: "scale(1)" }], { duration: 900, iterations: 2 }); });
    marca("paso"); await espera(1500);
    let g = 0; for (const w of ["ritmo", "mito", "trio"]) { await formar(p, w, true); marca("palabra"); await espera(260); await p.evaluate(t => window.__texto("grito", t, 640), GRITOS[g++]); await espera(520); }
    marca("completo"); await espera(700);
    marca("corte"); await ir(p, "/nivel/215/"); await p.evaluate(() => window.__destello());
    await p.evaluate(() => window.__texto("paso", "<i>2</i>Las mismas letras, muchas palabras")); marca("paso"); await espera(800);
    for (const w of ["calor", "claro", "coral"]) { await formar(p, w); marca("palabra"); await espera(220); await p.evaluate(t => window.__texto("grito", t, 560), w.toUpperCase()); await espera(420); }
    marca("corte"); await ir(p, "/"); await p.evaluate(() => window.__destello());
    const url = await pueblo(p, 1.2, 1.42, 2600);
    await p.evaluate(() => window.__texto("titulo", "Un ratito de palabras <b>que ilumina el pueblo</b>")); marca("lugar"); await espera(2500);
    await p.evaluate(u => { window.__limpiar(); window.__final(u, "Crucigramas con pistas, a tu ritmo"); }, url); marca("final"); await espera(2400);
  }
};

(async () => {
  for (const [nombre, guion] of Object.entries({ reto, diario, calma })) if (QUE === nombre || QUE === "todas") await grabar("anuncio-" + nombre, SALIDA, guion, "dinamico");
})();
