// Informe de la campaña de prueba (27–29 nov 2026) en PDF, para hablar con Groone.
// Fuentes: informes/campana/informe-ga4.json (GA4, leído con informe_datos.js) y informes/campana/manual.json (Meta y
// Groone, transcritos de las capturas). Uso: node herramientas/medicion/informe_pdf.js
"use strict";
const fs = require("fs"), path = require("path"), puppeteer = require("../pruebas/node_modules/puppeteer-core");
const R = path.join(__dirname, "../.."), G = require(path.join(R, "informes/campana/informe-ga4.json")), MAN = require(path.join(R, "informes/campana/manual.json"));
const SALIDA = path.join(R, "informes/campana/Informe-Enletrados-campana-27-29-nov-2026.pdf");
const b64 = f => fs.readFileSync(path.join(R, "fuente", f)).toString("base64");

// ---------- formato ----------
const n0 = v => v == null ? "—" : Math.round(v).toLocaleString("es-CO");
const n1 = v => v == null ? "—" : (+v).toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const n2 = v => v == null ? "—" : (+v).toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (a, b) => b ? n1(a / b * 100) + " %" : "—";
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const usd = v => "US$ " + n2(v), usd3 = v => "US$ " + (+v).toLocaleString("es-CO", { minimumFractionDigits: 3, maximumFractionDigits: 3 }), cop = v => n0(v) + " COP";

// ---------- datos ----------
const D = G.dias, T = G.total, E = o => k => (o.eventos[k] || {});
const dias = ["2026-11-27", "2026-11-28", "2026-11-29"];
const nombreDia = { "2026-11-27": "Vie 27 nov", "2026-11-28": "Sáb 28 nov", "2026-11-29": "Dom 29 nov" };
const m27 = MAN.dias["2026-11-27"], m2829 = MAN.dias["2026-11-28..2026-11-29"];
const meta = { gasto: m27.meta.gasto_cop + m2829.meta.gasto_cop, imp: m27.meta.impresiones + m2829.meta.impresiones, clics: m27.meta.clics + m2829.meta.clics,
  visitas: m27.meta.visitas + m2829.meta.visitas, n3: m27.meta.resultados_n3 + m2829.meta.resultados_n3 };
const gro = { sol: m27.groone.solicitudes + m2829.groone.solicitudes, imp: m27.groone.impresiones + m2829.groone.impresiones, clics: m27.groone.clics + m2829.groone.clics,
  usd: m27.groone.ingreso_usd + m2829.groone.ingreso_usd };
gro.ecpm = gro.usd / gro.imp * 1000; gro.relleno = gro.imp / gro.sol * 100;
// ingreso en pesos tal como lo muestra el panel de Groone (su propia conversión): 840 COP el 27 y 4.050 COP el 28–29
const ingresoCopPanel = 840 + 4050;
// bloques acumulados
const bloques = {};
for (const per of [m27, m2829]) for (const b of per.groone.bloques) { const k = b.bloque.replace("Anchor (arriba)", "Anchor"); const x = bloques[k] = bloques[k] || { sol: 0, imp: 0, clics: 0, usd: 0 };
  x.sol += b.solicitudes; x.imp += b.impresiones; x.clics += b.clics; x.usd += b.ingreso_usd; }
const anuncios = {};
for (const per of [m27, m2829]) for (const a of per.meta.anuncios) { const x = anuncios[a.anuncio] = anuncios[a.anuncio] || { gasto: 0, imp: 0, clics: 0, visitas: 0, n3: 0 };
  x.gasto += a.gasto_cop; x.imp += a.impresiones; x.clics += a.clics; x.visitas += a.visitas; x.n3 += a.resultados_n3; }
const rec = {}; for (const x of T.recompensas) { (rec[x.tipo] = rec[x.tipo] || {})[x.estado] = (rec[x.tipo][x.estado] || 0) + x.veces; }
const recV = t => rec[t] || {};
const niv = k => ((T.niveles.find(x => x.nivel === k) || {}).usuarios || 0);
const mas30 = T.niveles.filter(x => x.nivel > 30).reduce((a, b) => Math.max(a, b.usuarios), 0);
const jug = T.totalUsers, ses = T.sessions;

// ---------- gráficos SVG ----------
function barras(datos, { ancho = 640, alto = 170, color = "#A9502D", fmt = n0, rotulo = d => d.e } = {}) {
  const m = { t: 18, r: 6, b: 24, l: 6 }, max = Math.max(...datos.map(d => d.v)) || 1, w = (ancho - m.l - m.r) / datos.length;
  return `<svg viewBox="0 0 ${ancho} ${alto}" width="100%" role="img">` + datos.map((d, i) => {
    const h = (alto - m.t - m.b) * d.v / max, x = m.l + i * w + w * 0.15, y = alto - m.b - h;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(w * 0.7).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${d.c || color}"/>` +
      `<text x="${(x + w * 0.35).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" class="v">${fmt(d.v)}</text>` +
      `<text x="${(x + w * 0.35).toFixed(1)}" y="${alto - 8}" text-anchor="middle" class="e">${rotulo(d)}</text>`;
  }).join("") + "</svg>";
}
const embudo = barras([1, 2, 3, 4, 5, 10, 15, 20, 25, 30].map(k => ({ e: "N" + k, v: niv(k) })).concat([{ e: ">30", v: mas30, c: "#C9973B" }]));
const usuariosDia = barras(dias.map(d => ({ e: nombreDia[d], v: D[d].totalUsers })), { ancho: 300, alto: 150 });
const minutosDia = barras(dias.map(d => ({ e: nombreDia[d], v: D[d].userEngagementDuration / 60 / D[d].totalUsers })), { ancho: 300, alto: 150, fmt: n1, color: "#6E8B57" });

// ---------- HTML ----------
const fila = c => `<tr>${c.map(x => `<td>${x}</td>`).join("")}</tr>`;
const tabla = (cab, filas, cls = "") => `<table class="${cls}"><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map(fila).join("")}</tbody></table>`;
const tile = (t, v, s) => `<div class="tile"><span>${t}</span><b>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;

const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Enletrados · Resultados de la campaña de prueba (27–29 nov 2026)</title><style>
@font-face{font-family:Fraunces;font-weight:600;src:url(data:font/woff2;base64,${b64("letras/fraunces-600.woff2")})}
@font-face{font-family:Nunito;font-weight:800;src:url(data:font/woff2;base64,${b64("letras/nunito-800.woff2")})}
@page{size:A4;margin:16mm 15mm 18mm}
:root{--t:#2E241B;--t2:#6B5D4F;--ter:#A9502D;--oro:#C9973B;--lin:#E3D6C2;--pap:#FBF6EC;--ok:#4F7A3A;--mal:#A9452F}
body{font:10.5pt/1.45 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:var(--t);margin:0}
h1,h2,h3{font-family:Fraunces,Georgia,serif;font-weight:600;margin:0}
h1{font-size:24pt;line-height:1.1} h2{font-size:15pt;margin:18pt 0 6pt;color:var(--ter);break-after:avoid} h3{font-size:11.5pt;margin:12pt 0 4pt;break-after:avoid}
p{margin:4pt 0} .sub{color:var(--t2)} .nota{font-size:8.8pt;color:var(--t2)}
.portada{border-bottom:2px solid var(--ter);padding-bottom:10pt;margin-bottom:10pt;display:flex;justify-content:space-between;align-items:flex-end;gap:12pt}
.marca{font-family:Fraunces,serif;font-size:13pt}.marca span{color:var(--ter)}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:6pt;margin:8pt 0}
.tile{border:1px solid var(--lin);border-radius:6pt;padding:6pt 8pt;background:var(--pap);break-inside:avoid}
.tile span{display:block;font-size:8pt;color:var(--t2);text-transform:uppercase;letter-spacing:.04em}
.tile b{display:block;font-family:Fraunces,serif;font-weight:600;font-size:15pt;margin-top:2pt}
.tile small{display:block;font-size:8pt;color:var(--t2)}
table{width:100%;border-collapse:collapse;margin:4pt 0 6pt;font-size:9.2pt;break-inside:avoid;font-variant-numeric:tabular-nums}
th{text-align:right;font-size:8pt;color:var(--t2);font-weight:600;border-bottom:1.5px solid var(--t);padding:3pt 4pt;text-transform:uppercase;letter-spacing:.03em}
td{text-align:right;white-space:nowrap;padding:3pt 4pt;border-bottom:1px solid var(--lin)} th:first-child,td:first-child{text-align:left;white-space:normal}
tr.total td{font-weight:700;border-top:1.5px solid var(--t)}
.dos{display:grid;grid-template-columns:1fr 1fr;gap:12pt} .caja{border:1px solid var(--lin);border-radius:6pt;padding:8pt 10pt;break-inside:avoid}
.clave{background:#F7EADF;border-left:4px solid var(--ter);padding:8pt 10pt;border-radius:4pt;break-inside:avoid}
ul{margin:4pt 0;padding-left:14pt} li{margin:2pt 0}
svg text.v{font:600 8pt -apple-system,Helvetica,sans-serif;fill:var(--t)} svg text.e{font:7.5pt -apple-system,Helvetica,sans-serif;fill:var(--t2)}
.salto{break-before:page}
</style><body>

<div class="portada"><div><div class="marca">En<span>letrados</span> · enletrados.cosmovil.com.mx</div>
<h1>Resultados de la campaña de prueba</h1><p class="sub">Del viernes 27 al domingo 29 de noviembre de 2026 · Cosmo Digital S.A.S.</p></div>
<p class="nota" style="text-align:right">Preparado el 30 nov 2026<br>Datos: GA4, Meta Ads Manager y Groone (Ad Manager)</p></div>

<div class="clave"><b>En una frase:</b> los jugadores que llegan desde Meta se quedan en promedio <b>${mmss(T.averageSessionDuration)} minutos por sesión</b>, juegan <b>${n0(T.eventos.enl_nivel_completo.veces / T.eventos.enl_nivel_completo.usuarios)} niveles</b> cada uno y vuelven al día siguiente en un <b>21 %</b>, pero los anuncios pagaron un <b>eCPM de ${usd(gro.ecpm)}</b> con un <b>relleno del ${n1(gro.relleno)} %</b>: el ingreso cubrió el <b>${n1(ingresoCopPanel / meta.gasto * 100)} %</b> de la inversión.</div>

<div class="tiles">
${tile("Inversión en Meta", cop(meta.gasto), "3 días")}
${tile("Jugadores", n0(jug), "Colombia, México, Chile, Argentina")}
${tile("Sesiones", n0(ses), n1(ses / jug) + " por jugador")}
${tile("Duración media de sesión", mmss(T.averageSessionDuration) + " min", n1(T.userEngagementDuration / 60 / jug) + " min activos por jugador")}
${tile("Páginas vistas", n0(T.screenPageViews), n1(T.screenPageViews / ses) + " por sesión")}
${tile("Niveles completados", n0(T.eventos.enl_nivel_completo.veces), n0(T.eventos.enl_nivel_completo.usuarios) + " jugadores")}
${tile("Impresiones de anuncios", n0(gro.imp), n1(gro.imp / jug) + " por jugador")}
${tile("Ingreso de anuncios", usd(gro.usd), "eCPM " + usd(gro.ecpm) + " · relleno " + n1(gro.relleno) + " %")}
</div>

<h2>1. Día por día (GA4)</h2>
<div class="dos"><div class="caja"><h3>Jugadores por día</h3>${usuariosDia}</div><div class="caja"><h3>Minutos activos por jugador</h3>${minutosDia}</div></div>
${tabla(["", ...dias.map(d => nombreDia[d]), "Total 27–29"], [
  ["Jugadores (usuarios activos)", ...dias.map(d => n0(D[d].totalUsers)), n0(jug)],
  ["Jugadores nuevos", ...dias.map(d => n0(D[d].newUsers)), n0(T.newUsers)],
  ["Sesiones", ...dias.map(d => n0(D[d].sessions)), n0(ses)],
  ["Sesiones con interacción", ...dias.map(d => n0(D[d].engagedSessions)), n0(T.engagedSessions)],
  ["Duración media de sesión (min:seg)", ...dias.map(d => mmss(D[d].averageSessionDuration)), mmss(T.averageSessionDuration)],
  ["Minutos activos por jugador", ...dias.map(d => n1(D[d].userEngagementDuration / 60 / D[d].totalUsers)), n1(T.userEngagementDuration / 60 / jug)],
  ["Páginas vistas", ...dias.map(d => n0(D[d].screenPageViews)), n0(T.screenPageViews)],
  ["Niveles completados*", ...dias.map(d => n0(E(D[d])("enl_nivel_completo").veces)), n0(T.eventos.enl_nivel_completo.veces)],
  ["Palabras encontradas*", ...dias.map(d => n0(E(D[d])("enl_palabra").veces)), n0(T.eventos.enl_palabra.veces)],
  ["Completaron el nivel 1*", ...dias.map(d => n0(E(D[d])("enl_nivel_1").usuarios)), n0(T.eventos.enl_nivel_1.usuarios)],
  ["Completaron el nivel 3*", ...dias.map(d => n0(E(D[d])("enl_nivel_3").usuarios)), n0(T.eventos.enl_nivel_3.usuarios)],
  ["Completaron el nivel 5*", ...dias.map(d => n0(E(D[d])("enl_nivel_5").usuarios)), n0(T.eventos.enl_nivel_5.usuarios)],
  ["Completaron el nivel 10*", ...dias.map(d => n0(E(D[d])("enl_nivel_10").usuarios)), n0(T.eventos.enl_nivel_10.usuarios)],
  ["Nivel más alto alcanzado", ...dias.map(d => n0(D[d].nivel_max)), n0(T.nivel_max)],
  ["Volvieron otro día (primera vuelta)", ...dias.map(d => n0(E(D[d])("enl_regreso").usuarios || 0)), n0(T.eventos.enl_regreso.usuarios)],
  ["Jugaron el Diario del Pueblo", ...dias.map(d => n0(E(D[d])("enl_diario_inicio").usuarios || 0)), n0(T.eventos.enl_diario_inicio.usuarios)],
])}
<p class="nota">* Los eventos del juego llegan a GA4 desde el 27 nov a las 14:35 (cuando se publicó Tag Manager); ese día están incompletos. Jugadores y sesiones sí cubren el día entero.</p>

<h2>2. ¿Vuelven a jugar?</h2>
${tabla(["Llegaron por primera vez", "Jugadores", "Volvieron al día siguiente", "%"], [
  ["Vie 27 nov", "53", "11", "20,8 %"],
  ["Sáb 28 nov", "79", "hasta 18 (estimado)", "hasta 22,8 %"],
  ["Dom 29 nov", "70", "se mide el 30 nov", "—"],
])}
<p>En total, <b>${n0(T.eventos.enl_regreso.usuarios)} de ${n0(jug)} jugadores (${pct(T.eventos.enl_regreso.usuarios, jug)})</b> ya volvieron otro día en solo tres días de campaña.
<span class="nota">El 27 sale de la cohorte de GA4. El 28 se estima con el evento del juego «enl_regreso» del 29 (18 personas), una cota alta porque algunas pueden ser del 27; GA4 todavía no procesa esa cohorte. Quien vuelve desde otro navegador (por ejemplo, entró por Facebook y vuelve por Chrome) cuenta como jugador nuevo, así que el regreso real es algo mayor.</span></p>

<h2>3. Hasta dónde juegan</h2>
<p>Jugadores que abrieron cada nivel durante los 3 días (los niveles 1 a 30 son el primer lugar del pueblo).</p>
<div class="caja">${embudo}</div>
<p><b>${n0(niv(10))} jugadores llegaron al nivel 10, ${n0(niv(30))} al nivel 30 y ${n0(mas30)} siguieron más allá</b> (el más avanzado llegó al nivel ${n0(T.nivel_max)}). El nivel 1 lo abrieron ${n0(niv(1))} y el nivel 2, ${n0(niv(2))}.</p>

<div class="salto"></div>
<h2>4. Países y dispositivos</h2>
${tabla(["País", "Jugadores", "Sesiones", "Min. activos por jugador", "Duración media de sesión"],
  T.paises.map(p => [p.pais.replace("Mexico", "México"), n0(p.usuarios), n0(p.sesiones), n1(p.min_por_usuario), mmss(p.seg_por_sesion)]))}
<p>Dispositivos: <b>${n0((T.dispositivos.find(x => x.tipo === "mobile") || {}).usuarios)} celulares</b>, ${n0((T.dispositivos.find(x => x.tipo === "desktop") || {}).usuarios || 0)} computadores y ${n0((T.dispositivos.find(x => x.tipo === "tablet") || {}).usuarios || 0)} tabletas. Fuente: <b>${n0((T.fuentes.find(x => x.fuente === "facebook / paid") || {}).usuarios)} llegaron desde los anuncios de Meta</b> (facebook / paid).</p>

<h2>5. Inversión en Meta</h2>
${tabla(["Período", "Inversión", "Impresiones", "Clics al enlace", "CTR", "Visitas", "Llegaron al nivel 3", "Costo por jugador nivel 3"], [
  ["Vie 27 nov", cop(m27.meta.gasto_cop), n0(m27.meta.impresiones), n0(m27.meta.clics), n2(m27.meta.ctr_pct) + " %", n0(m27.meta.visitas), n0(m27.meta.resultados_n3), cop(m27.meta.costo_resultado_cop)],
  ["Sáb 28 – Dom 29 nov", cop(m2829.meta.gasto_cop), n0(m2829.meta.impresiones), n0(m2829.meta.clics), n2(m2829.meta.ctr_pct) + " %", n0(m2829.meta.visitas), n0(m2829.meta.resultados_n3), cop(m2829.meta.costo_resultado_cop)],
  ["Total", cop(meta.gasto), n0(meta.imp), n0(meta.clics), pct(meta.clics, meta.imp), n0(meta.visitas), n0(meta.n3), cop(meta.gasto / meta.n3)],
], "conTotal").replace(/<tr><td>Total/, '<tr class="total"><td>Total')}
${tabla(["Anuncio (27–29)", "Inversión", "Impresiones", "CTR", "Visitas", "Nivel 3", "Costo c/u"],
  Object.entries(anuncios).map(([k, a]) => [k, cop(a.gasto), n0(a.imp), pct(a.clics, a.imp), n0(a.visitas), n0(a.n3), a.n3 ? cop(a.gasto / a.n3) : "—"]))}
<p class="nota">Campaña de Clientes potenciales en Meta: Colombia, México, Chile y Argentina, 35 a 65+ años, solo celulares, Feed, Stories y Reels de Facebook e Instagram; optimiza por «Cliente potencial», que el juego envía al completar el nivel 3. El anuncio 4 se apagó el 30 nov por ser el más caro.</p>

<h2>6. Anuncios del juego (Groone · Ad Manager)</h2>
${tabla(["Período", "Solicitudes", "Impresiones", "Relleno", "Clics", "CTR", "eCPM", "Ingreso"], [
  ["Vie 27 nov", n0(m27.groone.solicitudes), n0(m27.groone.impresiones), n1(m27.groone.relleno_pct) + " %", n0(m27.groone.clics), n2(m27.groone.ctr_pct) + " %", usd(m27.groone.ecpm_usd), usd(m27.groone.ingreso_usd)],
  ["Sáb 28 – Dom 29 nov", n0(m2829.groone.solicitudes), n0(m2829.groone.impresiones), n1(m2829.groone.relleno_pct) + " %", n0(m2829.groone.clics), n2(m2829.groone.ctr_pct) + " %", usd(m2829.groone.ecpm_usd), usd(m2829.groone.ingreso_usd)],
  ["Total", n0(gro.sol), n0(gro.imp), n1(gro.relleno) + " %", n0(gro.clics), pct(gro.clics, gro.imp), usd(gro.ecpm), usd(gro.usd)],
]).replace(/<tr><td>Total/, '<tr class="total"><td>Total')}
${tabla(["Bloque (27–29)", "Dónde aparece", "Solicitudes", "Impresiones", "Relleno", "CTR", "eCPM", "Ingreso"], [
  ["Viñeta (Interstitial)", "Al pasar al siguiente nivel, desde el 3", ...["Viñeta (Interstitial)"].map(k => bloques[k]).map(b => [n0(b.sol), n0(b.imp), pct(b.imp, b.sol), pct(b.clics, b.imp), usd(b.usd / b.imp * 1000), usd(b.usd)])[0]],
  ["Anchor", "Arriba (portada; niveles chicos desde el 28)", n0(bloques.Anchor.sol), n0(bloques.Anchor.imp), pct(bloques.Anchor.imp, bloques.Anchor.sol), pct(bloques.Anchor.clics, bloques.Anchor.imp), usd(bloques.Anchor.usd / bloques.Anchor.imp * 1000), usd(bloques.Anchor.usd)],
  ["Nivel completado (Content3)", "Al terminar cada nivel", ...[bloques["Nivel completado (Content3)"]].map(b => [n0(b.sol), n0(b.imp), pct(b.imp, b.sol), pct(b.clics, b.imp), usd(b.usd / b.imp * 1000), usd(b.usd)])[0]],
  ["Recompensa (Rewards)", "Solo si el jugador la pide", ...[bloques["Recompensa (Rewards)"]].map(b => [n0(b.sol), n0(b.imp), pct(b.imp, b.sol), pct(b.clics, b.imp), usd(b.usd / b.imp * 1000), usd(b.usd)])[0]],
  ["Portada (Content1)", "Portada", ...[bloques["Portada (Content1)"]].map(b => [n0(b.sol), n0(b.imp), pct(b.imp, b.sol), pct(b.clics, b.imp), "—", usd(b.usd)])[0]],
  ["Diario completado (Content4)", "Al terminar el Diario", ...[bloques["Diario completado (Content4)"]].map(b => [n0(b.sol), n0(b.imp), pct(b.imp, b.sol), pct(b.clics, b.imp), "—", usd(b.usd)])[0]],
])}
<div class="tiles">
${tile("Impresiones por jugador", n1(gro.imp / jug))}
${tile("Impresiones por sesión", n1(gro.imp / ses))}
${tile("Ingreso por 1.000 sesiones", usd(gro.usd / ses * 1000))}
${tile("Solicitudes sin anuncio", n0(gro.sol - gro.imp), pct(gro.sol - gro.imp, gro.sol) + " de lo pedido")}
</div>

<h3>Anuncios con recompensa (GA4)</h3>
${tabla(["Oferta en el juego", "Ofrecida", "Aceptada (pidió el anuncio)", "Vista completa (premio entregado)", "Sin anuncio disponible"], [
  ["Regalo de Tilde (+30 monedas, sale sola en algunos niveles)", n0(recV("regalo").ofrecido || 0), n0(recV("regalo").pedido || 0), n0(recV("regalo").visto || 0), n0(recV("regalo").sin_anuncio || 0)],
  ["Cofre doble (cada 5 niveles)", "—", n0(recV("cofre").pedido || 0), n0(recV("cofre").visto || 0), n0(recV("cofre").sin_anuncio || 0)],
  ["Pista sin monedas (2 letras)", "—", n0(recV("letras").pedido || 0), n0(recV("letras").visto || 0), n0(recV("letras").sin_anuncio || 0)],
])}

<div class="salto"></div>
<h2>7. Inversión frente a ingreso</h2>
${tabla(["", "Vie 27 nov", "Sáb 28 – Dom 29 nov", "Total"], [
  ["Inversión en Meta", cop(m27.meta.gasto_cop), cop(m2829.meta.gasto_cop), cop(meta.gasto)],
  ["Ingreso de anuncios (USD)", usd(m27.groone.ingreso_usd), usd(m2829.groone.ingreso_usd), usd(gro.usd)],
  ["Ingreso según el panel de Groone (COP)", cop(840), cop(4050), cop(ingresoCopPanel)],
  ["Ingreso ÷ inversión", pct(840, m27.meta.gasto_cop), pct(4050, m2829.meta.gasto_cop), pct(ingresoCopPanel, meta.gasto)],
  ["Costo por jugador", cop(m27.meta.gasto_cop / D["2026-11-27"].totalUsers), cop(m2829.meta.gasto_cop / (D["2026-11-28"].totalUsers + D["2026-11-29"].totalUsers)) + "**", cop(meta.gasto / jug)],
  ["Ingreso por jugador", usd3(m27.groone.ingreso_usd / D["2026-11-27"].totalUsers), usd3(m2829.groone.ingreso_usd / (D["2026-11-28"].totalUsers + D["2026-11-29"].totalUsers)) + "**", usd3(gro.usd / jug)],
]).replace(/<tr><td>Ingreso ÷ inversión/, '<tr class="total"><td>Ingreso ÷ inversión')}
<p class="nota">** Suma de jugadores de cada día (un jugador que vino los dos días cuenta dos veces). El ingreso en COP es el que muestra el panel de Groone con su propia conversión.</p>

<h2>8. Datos clave</h2>
<div class="caja"><ul>
<li><b>El tráfico es de calidad y muy enganchado:</b> ${mmss(T.averageSessionDuration)} minutos por sesión, ${n1(T.screenPageViews / ses)} páginas por sesión, ${n0(T.eventos.enl_nivel_completo.veces / T.eventos.enl_nivel_completo.usuarios)} niveles por jugador y un 21 % que vuelve al día siguiente. Casi todo es celular (${pct((T.dispositivos.find(x => x.tipo === "mobile") || {}).usuarios, jug)}) desde Colombia, México, Chile y Argentina.</li>
<li><b>Clics:</b> CTR total ${pct(gro.clics, gro.imp)}; anchor ${pct(bloques.Anchor.clics, bloques.Anchor.imp)} y display al terminar el nivel ${pct(bloques["Nivel completado (Content3)"].clics, bloques["Nivel completado (Content3)"].imp)}. La viñeta tiene ${pct(bloques["Viñeta (Interstitial)"].clics, bloques["Viñeta (Interstitial)"].imp)} (${n0(bloques["Viñeta (Interstitial)"].clics)} clics), la más alta, y la estamos vigilando. Los anuncios nunca están junto a la rueda de letras, y el de recompensa solo se muestra si el jugador lo pide.</li>
<li><b>El relleno es bajo:</b> se pidieron ${n0(gro.sol)} anuncios y llegaron ${n0(gro.imp)} (${n1(gro.relleno)} %). Casi la mitad del inventario se queda sin anuncio.</li>
<li><b>El eCPM es bajo:</b> ${usd(gro.ecpm)} en promedio (viñeta ${usd(bloques["Viñeta (Interstitial)"].usd / bloques["Viñeta (Interstitial)"].imp * 1000)}, display ${usd(bloques["Nivel completado (Content3)"].usd / bloques["Nivel completado (Content3)"].imp * 1000)}, anchor ${usd(bloques.Anchor.usd / bloques.Anchor.imp * 1000)}). El anuncio con recompensa es el que mejor paga (${usd(bloques["Recompensa (Rewards)"].usd / bloques["Recompensa (Rewards)"].imp * 1000)}), pero tuvo pocas impresiones: el regalo de Tilde se ofreció ${n0(recV("regalo").ofrecido || 0)} veces y se aceptó ${n0(recV("regalo").pedido || 0)}.</li>
</ul></div>

<h2>9. Preguntas</h2>
<h3>1. Subir el relleno</h3>
<ul>
<li>Pedimos ${n0(gro.sol)} anuncios y llegaron ${n0(gro.imp)}: <b>${n0(gro.sol - gro.imp)} espacios (${pct(gro.sol - gro.imp, gro.sol)}) quedaron sin vender</b>. ¿Pueden sumar más compradores a este sitio (Open Bidding, Prebid u otras redes) para llenarlos?</li>
<li>¿Hay precios mínimos en nuestras unidades que estén dejando anuncios sin vender? ¿Convendría ajustarlos para llenar más?</li>
</ul>
<h3>2. Subir el eCPM</h3>
<ul>
<li>Hoy el promedio es ${usd(gro.ecpm)} (viñeta ${usd(bloques["Viñeta (Interstitial)"].usd / bloques["Viñeta (Interstitial)"].imp * 1000)}, display ${usd(bloques["Nivel completado (Content3)"].usd / bloques["Nivel completado (Content3)"].imp * 1000)}, anchor ${usd(bloques.Anchor.usd / bloques.Anchor.imp * 1000)}). ¿Qué hace falta para acercarnos a lo que pagan otros sitios de la cuenta (US$ 1,60–2,60 en display)?</li>
<li>Nuestro tráfico tiene sesiones de ${mmss(T.averageSessionDuration)} minutos y ${n0(T.eventos.enl_nivel_completo.veces / T.eventos.enl_nivel_completo.usuarios)} niveles por jugador. ¿Pueden ofrecerlo a los anunciantes como tráfico de alta atención?</li>
<li>¿Hay compradores de videojuegos y apps que paguen más por un público que juega?</li>
</ul>
<h3>3. Anuncio con recompensa, el que mejor paga</h3>
<ul>
<li>Paga <b>${usd(bloques["Recompensa (Rewards)"].usd / bloques["Recompensa (Rewards)"].imp * 1000)} de eCPM, ${n1((bloques["Recompensa (Rewards)"].usd / bloques["Recompensa (Rewards)"].imp) / (gro.usd / gro.imp))} veces el promedio</b>, pero solo llenó ${n0(bloques["Recompensa (Rewards)"].imp)} de ${n0(bloques["Recompensa (Rewards)"].sol)} pedidos. ¿Pueden darle más demanda de video o prioridad para que se llene siempre?</li>
<li>¿Hay video con recompensa de mayor precio que se pueda activar?</li>
</ul>
<h3>4. Formatos que paguen más</h3>
<ul>
<li>¿Tienen acceso al <b>intersticial para juegos de Google</b> (GAME_MANUAL_INTERSTITIAL)? La viñeta ya es nuestro formato normal mejor pagado, y con él se podría mostrar en el momento justo del juego.</li>
<li>¿Conviene <b>video en lugar de display</b> en la pantalla de «nivel completado»? Hoy paga ${usd(bloques["Nivel completado (Content3)"].usd / bloques["Nivel completado (Content3)"].imp * 1000)} y se pidió ${n0(bloques["Nivel completado (Content3)"].sol)} veces.</li>
<li>¿Qué otros formatos o ubicaciones recomiendan para un juego, sin provocar clics accidentales?</li>
</ul>

<h2>10. Cómo se midió</h2>
<ul class="nota">
<li><b>Período:</b> viernes 27 a domingo 29 de noviembre de 2026, hora de Bogotá. El sitio y las mediciones están activos desde el 27.</li>
<li><b>Jugadores:</b> usuarios de GA4 en Colombia, México, Chile y Argentina, los países de la campaña. Se excluyen las visitas de EE. UU., Irlanda y Suecia, que son revisores automáticos de Meta (unos 10 segundos por visita).</li>
<li><b>Meta y Groone:</b> transcritos de las capturas de sus paneles. El 28 y el 29 vienen sumados en esos paneles, por eso aparecen como un solo período.</li>
<li><b>Eventos del juego</b> (niveles, palabras, recompensas, regreso): enviados por el juego a GA4 a través de Tag Manager, desde el 27 nov a las 14:35.</li>
<li>Son tres días de una prueba de 7 y los números son chicos; sirven para conversar, no como promedio definitivo.</li>
</ul>
</body></html>`;

(async () => {
  const tmp = path.join(R, "informes/campana/informe.html"); fs.writeFileSync(tmp, html);
  const nav = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
  const p = await nav.newPage(); await p.goto("file://" + tmp, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: SALIDA, format: "A4", printBackground: true, displayHeaderFooter: true, headerTemplate: "<span></span>",
    footerTemplate: '<div style="font:8px Helvetica;color:#6B5D4F;width:100%;padding:0 15mm;display:flex;justify-content:space-between"><span>Enletrados · Resultados de la campaña de prueba · 27–29 nov 2026</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>',
    margin: { top: "16mm", bottom: "18mm", left: "15mm", right: "15mm" } });
  await nav.close(); console.log("PDF:", SALIDA, (fs.statSync(SALIDA).size / 1024).toFixed(0) + " KB");
})();
