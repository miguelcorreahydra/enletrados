// Arma los datos del tablero de la campaña (informes/campana/tablero/datos.json): GA4 leído en vivo con la cuenta
// robot, más Meta y Groone transcritos de las capturas en informes/campana/manual.json. Solo cuenta jugadores de los
// países de la campaña (Colombia, México, Chile, Argentina): las visitas de EE. UU., Irlanda o Suecia son revisores de Meta.
// Uso: node herramientas/medicion/tablero.js
"use strict";
const fs = require("fs"), path = require("path"), { api } = require("./google");
const RAIZ = path.join(__dirname, "../.."), MAN = JSON.parse(fs.readFileSync(path.join(RAIZ, "informes/campana/manual.json"), "utf8"));
const PAISES = ["Colombia", "Mexico", "Chile", "Argentina"], NOMBRE = { Colombia: "Colombia", Mexico: "México", Chile: "Chile", Argentina: "Argentina" };
// una clave de manual.json es un día («2026-11-27») o un período («2026-11-28..2026-11-29», cuando las capturas vienen sumadas)
const rango = k => { const [a, b] = k.split(".."); return { startDate: a, endDate: b || a }; };
const q = (fecha, b) => api(["ga_leer"], "https://analyticsdata.googleapis.com/v1beta/properties/566075014:runReport", { method: "POST",
  body: JSON.stringify(Object.assign({ dateRanges: [rango(fecha)], dimensionFilter: { filter: { fieldName: "country", inListFilter: { values: PAISES } } } }, b)) });
const filas = r => (r.rows || []).map(x => ({ d: (x.dimensionValues || []).map(v => v.value), m: x.metricValues.map(v => +v.value) }));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

(async () => {
  const dias = [], paises = [], embudo = [], anuncios = [], bloques = [], recompensas = [];
  for (const [clave, man] of Object.entries(MAN.dias).sort()) {
    const fecha = rango(clave).endDate, periodo = man.periodo || null; const fq = clave;
    const p = filas(await q(fq, { dimensions: [{ name: "country" }], metrics: ["totalUsers", "sessions", "userEngagementDuration"].map(name => ({ name })) }));
    let jug = 0, tiempo = 0;
    for (const x of p) { jug += x.m[0]; tiempo += x.m[2]; paises.push({ fecha, pais: NOMBRE[x.d[0]] || x.d[0], jugadores: x.m[0], sesiones: x.m[1], minutos_por_jugador: r1(x.m[2] / 60 / Math.max(1, x.m[0])) }); }
    const pg = filas(await q(fq, { dimensions: [{ name: "pagePath" }], metrics: [{ name: "totalUsers" }], limit: 400 }));
    for (const x of pg) { const m = x.d[0].match(/^\/nivel\/(\d+)\/$/); if (m && +m[1] <= 30) embudo.push({ fecha, nivel: +m[1], jugadores: x.m[0] }); }
    const rc = filas(await api(["ga_leer"], "https://analyticsdata.googleapis.com/v1beta/properties/566075014:runReport", { method: "POST", body: JSON.stringify({ dateRanges: [rango(fq)],
      dimensions: [{ name: "customEvent:tipo" }, { name: "customEvent:estado" }], metrics: [{ name: "eventCount" }], dimensionFilter: { filter: { fieldName: "eventName", stringFilter: { value: "enl_recompensa" } } } }) }));
    const TIPO = { regalo: "Regalo de Tilde (+30 monedas)", regalo_letras: "Regalo de Tilde (2 letras)", diario_atrasado: "Edición anterior del Diario", frasco: "Frasco doble", cofre: "Cofre doble", letras: "Pista con anuncio (2 letras)", carta: "Otra carta" };
    const porTipo = {}; for (const x of rc) { const t = TIPO[x.d[0]] || x.d[0]; porTipo[t] = porTipo[t] || { fecha, oferta: t, ofrecidos: 0, aceptados: 0, vistos: 0, sin_anuncio: 0 };
      const k = { ofrecido: "ofrecidos", pedido: "aceptados", visto: "vistos", sin_anuncio: "sin_anuncio" }[x.d[1]]; if (k) porTipo[t][k] += x.m[0]; }
    recompensas.push(...Object.values(porTipo));
    const g = man.groone, me = man.meta, ingreso_cop = Math.round(g.ingreso_usd * MAN.cop_por_usd);
    dias.push({ fecha, gasto_cop: me.gasto_cop, impresiones_meta: me.impresiones, clics: me.clics, ctr_meta_pct: me.ctr_pct, visitas: me.visitas,
      jugadores_n3: me.resultados_n3, costo_n3_cop: me.costo_resultado_cop, jugadores: jug, minutos_por_jugador: r1(tiempo / 60 / Math.max(1, jug)),
      impresiones_groone: g.impresiones, relleno_pct: g.relleno_pct, ctr_groone_pct: g.ctr_pct, ecpm_usd: g.ecpm_usd, ingreso_usd: g.ingreso_usd, ingreso_cop,
      retorno_pct: r1(ingreso_cop / me.gasto_cop * 100), regreso_d1_pct: (MAN.regreso || {})[clave] ?? null, periodo });
    for (const a of me.anuncios) anuncios.push(Object.assign({ fecha }, a));
    for (const b of g.bloques) bloques.push(Object.assign({ fecha }, b));
  }
  // ---- lo publicado el 30 nov 2026, día por día desde GA4 (no depende de las capturas) ----
  const ga = b => api(["ga_leer"], "https://analyticsdata.googleapis.com/v1beta/properties/566075014:runReport", { method: "POST", body: JSON.stringify(b) });
  const desde = "2026-11-30", hastaHoy = new Date().toISOString().slice(0, 10), deFecha = s => s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6);
  const enPaises = extra => ({ andGroup: { expressions: [{ filter: { fieldName: "country", inListFilter: { values: PAISES } } }, extra] } });
  const ev = n => ({ filter: { fieldName: "eventName", stringFilter: { value: n } } });
  // salida de «nivel completado»: ¿alcanzó a cargar el anuncio antes de que el jugador se fuera?
  const sal = filas(await ga({ dateRanges: [{ startDate: desde, endDate: hastaHoy }], dimensions: [{ name: "date" }, { name: "customEvent:estado" }, { name: "customEvent:tipo" }],
    metrics: [{ name: "eventCount" }], dimensionFilter: enPaises(ev("enl_salida_completado")), limit: 500 }));
  const TRAMOS = ["0-2 s", "2-5 s", "5-10 s", "10-30 s", "30 s o más"], porTramo = {};
  for (const x of sal) { const f = deFecha(x.d[0]), k = f + "|" + x.d[1], o = porTramo[k] = porTramo[k] || { fecha: f, tramo: x.d[1], orden: TRAMOS.indexOf(x.d[1]), salidas: 0, cargado: 0, sin_cargar: 0 };
    o.salidas += x.m[0]; if (x.d[2] === "anuncio_cargado") o.cargado += x.m[0]; if (x.d[2] === "anuncio_sin_cargar") o.sin_cargar += x.m[0]; }
  const salidaFilas = Object.values(porTramo).map(o => Object.assign(o, { pct_cargado: o.cargado + o.sin_cargar ? r1(o.cargado / (o.cargado + o.sin_cargar) * 100) : null }));
  // tarjetas de regreso: invitación al Diario y «Mañana en el pueblo»
  const inv = filas(await ga({ dateRanges: [{ startDate: desde, endDate: hastaHoy }], dimensions: [{ name: "date" }, { name: "customEvent:tipo" }, { name: "customEvent:estado" }],
    metrics: [{ name: "eventCount" }, { name: "totalUsers" }], dimensionFilter: enPaises(ev("enl_invitacion")), limit: 500 }));
  const NOMBRE_INV = { diario: "Invitación al Diario", manana: "Mañana en el pueblo" }, invitaciones = {};
  for (const x of inv) { const f = deFecha(x.d[0]), k = f + "|" + x.d[1], o = invitaciones[k] = invitaciones[k] || { fecha: f, tarjeta: NOMBRE_INV[x.d[1]] || x.d[1], mostradas: 0, abiertas: 0, jugadores: 0 };
    if (x.d[2] === "ofrecido") { o.mostradas += x.m[0]; o.jugadores = x.m[1]; } if (x.d[2] === "abrir") o.abiertas += x.m[0]; }
  const invFilas = Object.values(invitaciones).map(o => Object.assign(o, { pct_abiertas: o.mostradas ? r1(o.abiertas / o.mostradas * 100) : null }));
  // Search Console: páginas indexadas y búsquedas (va unos 2 días atrasado)
  const SC = "https://searchconsole.googleapis.com", SITIO = "https://enletrados.cosmovil.com.mx/", S = encodeURIComponent(SITIO), busqueda = [];
  try {
    const urls = [...fs.readFileSync(path.join(RAIZ, "dist/sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    let indexadas = 0; for (const u of urls) { const r = (await api(["sc_leer"], `${SC}/v1/urlInspection/index:inspect`, { method: "POST", body: JSON.stringify({ inspectionUrl: u, siteUrl: SITIO }) })).inspectionResult.indexStatusResult; if (r.verdict === "PASS") indexadas++; }
    const fin = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
    const t = ((await api(["sc_leer"], `${SC}/webmasters/v3/sites/${S}/searchAnalytics/query`, { method: "POST", body: JSON.stringify({ startDate: "2026-11-27", endDate: fin }) })).rows || [])[0] || {};
    busqueda.push({ fecha: hastaHoy, indexadas, paginas: urls.length, impresiones: t.impressions || 0, clics: t.clicks || 0, posicion: t.position ? r1(t.position) : null });
  } catch (e) { console.error("Search Console:", e.message.slice(0, 120)); }
  // de dónde llegan las visitas, día por día y en todos los países (2 dic 2026): para ver cuándo empieza el tráfico orgánico
  const CANAL = { "Paid Social": "Campaña de Meta", "Organic Search": "Buscadores", "Organic Social": "Redes sin campaña", "Direct": "Directo" };
  const org = filas(await ga({ dateRanges: [{ startDate: "2026-11-27", endDate: hastaHoy }], dimensions: [{ name: "date" }, { name: "sessionDefaultChannelGroup" }],
    metrics: [{ name: "sessions" }, { name: "totalUsers" }], limit: 500 })), porOrigen = {};
  for (const x of org) { const f = deFecha(x.d[0]), c = CANAL[x.d[1]] || "Otros", k = f + "|" + c, o = porOrigen[k] = porOrigen[k] || { fecha: f, origen: c, sesiones: 0, usuarios: 0 };
    o.sesiones += x.m[0]; o.usuarios += x.m[1]; }
  const origen = Object.values(porOrigen).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
  const datos = { generado: new Date().toISOString(), cop_por_usd: MAN.cop_por_usd, dias, paises, embudo, anuncios, bloques, recompensas, salida: salidaFilas, invitaciones: invFilas, busqueda, origen };
  const salida = path.join(RAIZ, "informes/campana/tablero/datos.json"); fs.writeFileSync(salida, JSON.stringify(datos));
  console.log("datos.json:", (fs.statSync(salida).size / 1024).toFixed(1), "KB ·", dias.length, "día(s)");
  console.log(JSON.stringify(dias, null, 0)); console.log("embudo:", embudo.sort((a, b) => a.nivel - b.nivel).map(e => e.nivel + ":" + e.jugadores).join(" ")); console.log("recompensas:", JSON.stringify(recompensas));
  console.log("salida:", JSON.stringify(salidaFilas)); console.log("invitaciones:", JSON.stringify(invFilas)); console.log("búsqueda:", JSON.stringify(busqueda)); console.log("origen:", JSON.stringify(origen));
})().catch(e => { console.error("✗", e.message); process.exit(1); });
