// Junta todos los datos de GA4 para el informe de la campaña (27–29 nov 2026), solo países de la campaña.
"use strict";
const fs = require("fs"), path = require("path"), { api } = require("./google");
const P = ["Colombia", "Mexico", "Chile", "Argentina"], DIAS = ["2026-11-27", "2026-11-28", "2026-11-29"];
const filtroPaises = { filter: { fieldName: "country", inListFilter: { values: P } } };
const run = b => api(["ga_leer"], "https://analyticsdata.googleapis.com/v1beta/properties/566075014:runReport", { method: "POST", body: JSON.stringify(b) });
const y = (f, extra) => (extra ? { andGroup: { expressions: [filtroPaises, extra] } } : filtroPaises);
const ev = n => ({ filter: { fieldName: "eventName", stringFilter: { value: n } } });
const filas = r => (r.rows || []).map(x => ({ d: (x.dimensionValues || []).map(v => v.value), m: x.metricValues.map(v => +v.value) }));
(async () => {
  const out = { dias: {}, total: {} };
  const M = ["totalUsers", "newUsers", "sessions", "engagedSessions", "averageSessionDuration", "userEngagementDuration", "screenPageViews"];
  for (const rango of [...DIAS.map(d => [d, d]), ["2026-11-27", "2026-11-29"]]) {
    const clave = rango[0] === rango[1] ? rango[0] : "total", o = {};
    const r = filas(await run({ dateRanges: [{ startDate: rango[0], endDate: rango[1] }], metrics: M.map(name => ({ name })), dimensionFilter: y() }))[0];
    M.forEach((m, i) => (o[m] = r ? r.m[i] : 0));
    const e = filas(await run({ dateRanges: [{ startDate: rango[0], endDate: rango[1] }], dimensions: [{ name: "eventName" }], metrics: [{ name: "eventCount" }, { name: "totalUsers" }], dimensionFilter: y(), limit: 100 }));
    o.eventos = Object.fromEntries(e.map(x => [x.d[0], { veces: x.m[0], usuarios: x.m[1] }]));
    const pa = filas(await run({ dateRanges: [{ startDate: rango[0], endDate: rango[1] }], dimensions: [{ name: "country" }], metrics: ["totalUsers", "sessions", "userEngagementDuration", "averageSessionDuration"].map(name => ({ name })), dimensionFilter: y() }));
    o.paises = pa.map(x => ({ pais: x.d[0], usuarios: x.m[0], sesiones: x.m[1], min_por_usuario: +(x.m[2] / 60 / x.m[0]).toFixed(1), seg_por_sesion: Math.round(x.m[3]) }));
    const fu = filas(await run({ dateRanges: [{ startDate: rango[0], endDate: rango[1] }], dimensions: [{ name: "sessionSourceMedium" }], metrics: [{ name: "totalUsers" }, { name: "sessions" }], dimensionFilter: y(), limit: 20 }));
    o.fuentes = fu.map(x => ({ fuente: x.d[0], usuarios: x.m[0], sesiones: x.m[1] }));
    const dv = filas(await run({ dateRanges: [{ startDate: rango[0], endDate: rango[1] }], dimensions: [{ name: "deviceCategory" }], metrics: [{ name: "totalUsers" }], dimensionFilter: y() }));
    o.dispositivos = dv.map(x => ({ tipo: x.d[0], usuarios: x.m[0] }));
    const rc = filas(await run({ dateRanges: [{ startDate: rango[0], endDate: rango[1] }], dimensions: [{ name: "customEvent:tipo" }, { name: "customEvent:estado" }], metrics: [{ name: "eventCount" }], dimensionFilter: y(null, ev("enl_recompensa")) }));
    o.recompensas = rc.map(x => ({ tipo: x.d[0], estado: x.d[1], veces: x.m[0] }));
    const pg = filas(await run({ dateRanges: [{ startDate: rango[0], endDate: rango[1] }], dimensions: [{ name: "pagePath" }], metrics: [{ name: "totalUsers" }, { name: "screenPageViews" }], dimensionFilter: y(), limit: 500 }));
    o.niveles = pg.map(x => ({ m: x.d[0].match(/^\/nivel\/(\d+)\/$/), u: x.m[0], v: x.m[1] })).filter(x => x.m).map(x => ({ nivel: +x.m[1], usuarios: x.u, vistas: x.v })).sort((a, b) => a.nivel - b.nivel);
    o.nivel_max = o.niveles.length ? Math.max(...o.niveles.map(x => x.nivel)) : 0;
    out[clave === "total" ? "total" : "dias"][clave === "total" ? "x" : clave] = o;
  }
  out.total = out.total.x;
  // regreso: cohortes y evento del juego
  const c = filas(await run({ dimensions: [{ name: "cohort" }, { name: "cohortNthDay" }], metrics: [{ name: "cohortActiveUsers" }],
    cohortSpec: { cohorts: DIAS.map(d => ({ name: d, dimension: "firstSessionDate", dateRange: { startDate: d, endDate: d } })), cohortsRange: { granularity: "DAILY", startOffset: 0, endOffset: 2 } }, dimensionFilter: filtroPaises }));
  out.cohortes = c.map(x => ({ cohorte: x.d[0], dia: +x.d[1], usuarios: x.m[0] }));
  const rg = filas(await run({ dateRanges: [{ startDate: DIAS[0], endDate: DIAS[2] }], dimensions: [{ name: "date" }, { name: "eventName" }], metrics: [{ name: "totalUsers" }],
    dimensionFilter: y(null, { filter: { fieldName: "eventName", inListFilter: { values: ["enl_regreso", "first_visit"] } } }) }));
  out.regreso_evento = rg.map(x => ({ fecha: x.d[0], evento: x.d[1], usuarios: x.m[0] }));
  fs.writeFileSync(path.join(__dirname, "../../informes/campana/informe-ga4.json"), JSON.stringify(out, null, 1));
  const T = out.total; console.log("TOTAL 27–29:", JSON.stringify({ usuarios: T.totalUsers, nuevos: T.newUsers, sesiones: T.sessions, seg_sesion: Math.round(T.averageSessionDuration), min_usuario: +(T.userEngagementDuration / 60 / T.totalUsers).toFixed(1), paginas: T.screenPageViews, nivel_max: T.nivel_max }));
  for (const [d, o] of Object.entries(out.dias)) console.log(d, JSON.stringify({ usuarios: o.totalUsers, nuevos: o.newUsers, sesiones: o.sessions, seg_sesion: Math.round(o.averageSessionDuration), min_usuario: +(o.userEngagementDuration / 60 / o.totalUsers).toFixed(1), niveles_completados: (o.eventos.enl_nivel_completo || {}).veces, jugadores_que_completan: (o.eventos.enl_nivel_completo || {}).usuarios, n1: (o.eventos.enl_nivel_1 || {}).usuarios, n3: (o.eventos.enl_nivel_3 || {}).usuarios, n5: (o.eventos.enl_nivel_5 || {}).usuarios, n10: (o.eventos.enl_nivel_10 || {}).usuarios, regreso: (o.eventos.enl_regreso || {}).usuarios, tienda: (o.eventos.enl_tienda || {}).veces, diario: (o.eventos.enl_diario || {}).usuarios, nivel_max: o.nivel_max }));
  console.log("dispositivos:", JSON.stringify(T.dispositivos), "fuentes:", JSON.stringify(T.fuentes.slice(0, 6)));
  console.log("cohortes:", JSON.stringify(out.cohortes)); console.log("regreso evento:", JSON.stringify(out.regreso_evento));
})().catch(e => { console.error("✗", e.message); process.exit(1); });
