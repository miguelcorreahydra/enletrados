// Lectura de Google Search Console (solo lectura, como la cuenta robot enletrados-claude; permiso «Restringido» dado por
// el usuario el 30 nov 2026). Muestra: estado de indexación de las páginas del sitemap, búsquedas y páginas con más
// impresiones de los últimos 28 días. Uso: node herramientas/medicion/search_console.js [días]
"use strict";
const fs = require("fs"), path = require("path"), { api } = require("./google");
const SITIO = "https://enletrados.cosmovil.com.mx/", S = encodeURIComponent(SITIO), SC = "https://searchconsole.googleapis.com";
const dias = +process.argv[2] || 28, f = d => d.toISOString().slice(0, 10);
const fin = new Date(Date.now() - 2 * 864e5), ini = new Date(fin - (dias - 1) * 864e5); // Search Console va ~2 días atrasado
const consulta = cuerpo => api(["sc_leer"], `${SC}/webmasters/v3/sites/${S}/searchAnalytics/query`, { method: "POST", body: JSON.stringify(cuerpo) });

(async () => {
  console.log(`Search Console · ${SITIO} · ${f(ini)} a ${f(fin)}\n`);
  // 1) indexación de cada página del sitemap
  const xml = fs.readFileSync(path.join(__dirname, "../../dist/sitemap.xml"), "utf8"), urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  console.log("Indexación:");
  for (const u of urls) {
    try {
      const r = (await api(["sc_leer"], `${SC}/v1/urlInspection/index:inspect`, { method: "POST", body: JSON.stringify({ inspectionUrl: u, siteUrl: SITIO, languageCode: "es" }) })).inspectionResult.indexStatusResult;
      console.log(`  ${r.verdict === "PASS" ? "✓" : "·"} ${u.replace(SITIO, "/")} — ${r.coverageState}${r.lastCrawlTime ? " (rastreo " + r.lastCrawlTime.slice(0, 10) + ")" : ""}`);
    } catch (e) { console.log(`  ? ${u} — ${e.message.slice(0, 80)}`); }
  }
  // 2) totales, búsquedas y páginas
  const tot = (await consulta({ startDate: f(ini), endDate: f(fin) })).rows || [];
  const t = tot[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 };
  console.log(`\nTotal: ${t.impressions} impresiones · ${t.clicks} clics · CTR ${(t.ctr * 100).toFixed(1)} % · posición media ${t.position ? t.position.toFixed(1) : "—"}`);
  for (const [dim, titulo] of [["query", "Búsquedas"], ["page", "Páginas"], ["country", "Países"]]) {
    const filas = (await consulta({ startDate: f(ini), endDate: f(fin), dimensions: [dim], rowLimit: 15 })).rows || [];
    console.log(`\n${titulo}:` + (filas.length ? "" : " todavía sin datos"));
    for (const r of filas) console.log(`  ${String(r.impressions).padStart(5)} imp · ${String(r.clicks).padStart(3)} clics · pos ${r.position.toFixed(1).padStart(5)} · ${r.keys[0].replace(SITIO, "/")}`);
  }
})().catch(e => { console.error("Error:", e.message.slice(0, 300)); process.exit(1); });
