// Anuncios de Google Ad Manager con Groone. Este archivo solo se publica cuando fuente/contenido/anuncios.json dice
// «activo: true», y app.js lo pide cuando la página ya cargó (nunca antes de la primera partida).
// Reglas (CLAUDE.md): ningún anuncio durante la partida; anchor solo fuera de los niveles; viñeta solo al pasar de nivel
// desde el nivel 3; la recompensa siempre la pide el jugador; el muro de ofertas está apagado.
(function () {
  "use strict";
  var CONF = __CONF__; // { groone: { network, date, domain, subdomain, title, anchor }, recompensa } (lo pone construir.js)
  var cuerpo = document.body, pagina = cuerpo.dataset.pagina;
  var nivel = +((location.pathname.match(/^\/nivel\/(\d+)\//) || [])[1] || 0);
  var enPartida = pagina === "nivel" || pagina === "diario";

  // Muro de ofertas (Offerwall) apagado en todo el sitio. Tiene que estar definido antes de que cargue el tag de Google.
  window.googlefc = window.googlefc || {};
  window.googlefc.controlledMessagingFunction = function (mensaje) { mensaje.proceed(false); };
  window.googletag = window.googletag || { cmd: [] };

  // groone.js (Groone): llena los <div groone="ContentN">, y pone el anchor y la viñeta solo donde se le pide.
  // Busca los espacios una sola vez, al cargar: por eso en niveles y diario se carga cuando aparece la pantalla de
  // completado (ya con su espacio adentro). Así no hay nada de anuncios mientras se juega.
  var cargado = false;
  function cargarGroone() {
    if (cargado) return; cargado = true;
    var g = CONF.groone, s = document.createElement("script");
    s.id = "grooneads"; s.async = true; s.src = "https://genius.groone.com/groone.js";
    ["network", "date", "domain", "subdomain", "title"].forEach(function (k) { s.setAttribute("data-" + k, g[k]); });
    if (pagina === "nivel" && nivel >= 3) s.setAttribute("data-interstitial", "true"); // sale al tocar «Siguiente nivel»
    if (!enPartida && g.anchor && cuerpo.classList.contains("con-anchor")) s.setAttribute("data-anchor", g.anchor);
    document.head.appendChild(s);
  }
  if (!enPartida) cargarGroone();
  else if (document.querySelector("[groone]")) cargarGroone();
  else new MutationObserver(function (c, o) { if (document.querySelector("[groone]")) { o.disconnect(); cargarGroone(); } }).observe(cuerpo, { childList: true, subtree: true });

  function cargarGpt() {
    if (document.querySelector('script[src*="securepubads.g.doubleclick.net/tag/js/gpt.js"]')) return;
    var s = document.createElement("script"); s.async = true; s.src = "https://securepubads.g.doubleclick.net/tag/js/gpt.js";
    s.onerror = function () { window.enlAnuncios = null; }; // bloqueador de anuncios: el juego sigue igual, sin ofertas
    document.head.appendChild(s);
  }

  // ---- precarga (1 dic 2026) ----
  // El 30 nov, el 37 % de las veces el jugador salió de «nivel completado» antes de que cargara el anuncio (casi todos a
  // los 2–5 s). Para ganar ese tiempo, unos segundos después de abrir el nivel o el diario se descargan groone.js y el
  // GPT de Google. groone.js solo se descarga (no se ejecuta) y nadie define espacios ni pide anuncios: mientras se juega
  // no aparece nada. Al completar, groone.js sale de la memoria del navegador y el GPT ya está listo.
  function precargar() {
    if (cargado) return;
    var l = document.createElement("link"); l.rel = "preload"; l.as = "script"; l.href = "https://genius.groone.com/groone.js";
    document.head.appendChild(l);
    ["https://genius.groone.com", "https://pagead2.googlesyndication.com", "https://tpc.googlesyndication.com"].forEach(function (u) {
      var c = document.createElement("link"); c.rel = "preconnect"; c.href = u; c.crossOrigin = ""; document.head.appendChild(c);
    });
    cargarGpt();
  }
  if (enPartida && !cargado) setTimeout(function () { (window.requestIdleCallback || function (f) { f(); })(precargar); }, 3000);

  // ---- anchor arriba durante el juego (28 nov 2026), solo en niveles de crucigrama chico ----
  // Por decisión del usuario sale normal, encima del juego, y el juego no se mueve: si alguien necesita ver lo que tapa,
  // lo oculta con la flecha del propio anuncio. Vigilar su CTR en Groone (clics accidentales sobre la cabecera).
  // Desde el 2 dic 2026 tiene su franja reservada (estilos.css, --anchor-reserva) y solo sale en pantallas de 700 px de alto
  // o más: en las más bajas, reservar el espacio achica demasiado el crucigrama.
  if (pagina === "nivel" && CONF.anchorJuego && document.documentElement.dataset.anchorJuego === "1" && matchMedia("(min-height: 700px)").matches) {
    // Algunos anchors de Google corren la página para no taparla (margen arriba, un espacio en blanco o el anuncio dentro
    // de la página). Aquí no: si pasa, se deshace y el anuncio queda encima, fijo arriba. El juego no se mueve nunca.
    var raiz = document.documentElement, cuerpoJ = document.body, cab = document.querySelector(".cabecera");
    var propios = new Set([].slice.call(cuerpoJ.children)), PROP = ["padding-top", "margin-top", "top", "border-top-width"];
    var base = [raiz, cuerpoJ].map(function (el) { var cs = getComputedStyle(el); return PROP.map(function (p) { return cs.getPropertyValue(p); }); });
    var sujetar = function () {
      [raiz, cuerpoJ].forEach(function (el, i) {
        var cs = getComputedStyle(el);
        PROP.forEach(function (p, k) { if (cs.getPropertyValue(p) !== base[i][k]) el.style.setProperty(p, base[i][k], "important"); });
        if (cs.transform !== "none") el.style.setProperty("transform", "none", "important");
      });
      if (!cab) return;
      [].forEach.call(cuerpoJ.children, function (x) {
        if (propios.has(x) || x.dataset.enlSujeto) return;
        var pos = getComputedStyle(x).position;
        if (pos === "fixed" || pos === "absolute") return; // ya va encima: así debe ser
        if (!(x.compareDocumentPosition(cab) & Node.DOCUMENT_POSITION_FOLLOWING)) return; // solo lo que queda antes del juego
        x.dataset.enlSujeto = "1";
        if (x.querySelector("iframe")) ["position:fixed", "top:0", "left:0", "right:0", "z-index:2147483000"].forEach(function (d) { var kv = d.split(":"); x.style.setProperty(kv[0], kv[1], "important"); });
        else x.style.setProperty("display", "none", "important"); // un espacio en blanco para empujar: fuera
      });
    };
    // Franja a la medida (2 dic 2026): Google sirve anchors de distinto alto (en un iPhone se vieron de 82 y de 115 px). Si
    // el que llega es más alto que la franja, la franja crece hasta su borde + 12 px. Solo crece (el juego no sube y baja)
    // y nunca a la mitad de un gesto: si el jugador tiene el dedo en la pantalla, espera a que lo levante.
    var altoAnchor = 84, tocando = false, pendiente = 0;
    var crecer = function (h) {
      if (tocando) { pendiente = Math.max(pendiente, h); return; }
      pendiente = 0; if (h <= altoAnchor) return; altoAnchor = h;
      cuerpoJ.style.removeProperty("padding-top");
      raiz.style.setProperty("--anchor-alto", h + "px");
      base[1][0] = getComputedStyle(cuerpoJ).getPropertyValue("padding-top"); // la nueva franja es la base que se cuida
    };
    var medir = function () {
      var tope = innerHeight * 0.3, abajo = 0;
      [].forEach.call(cuerpoJ.children, function (x) {
        if (propios.has(x) || !x.querySelector("iframe")) return;
        [x].concat([].slice.call(x.querySelectorAll("*"))).forEach(function (el) {
          var r = el.getBoundingClientRect(); // solo el cuerpo del anuncio (casi todo el ancho), no la pestañita de la flecha
          if (r.height > 0 && r.width > innerWidth * 0.5 && r.top < tope && r.bottom < tope) abajo = Math.max(abajo, r.bottom);
        });
      });
      if (abajo > 20) crecer(Math.ceil(abajo));
    };
    var soltar = function () { tocando = false; if (pendiente) crecer(pendiente); };
    addEventListener("pointerdown", function () { tocando = true; }, true);
    addEventListener("pointerup", soltar, true); addEventListener("pointercancel", soltar, true);
    new MutationObserver(sujetar).observe(raiz, { attributes: true, attributeFilter: ["style", "class"] });
    new MutationObserver(sujetar).observe(cuerpoJ, { attributes: true, attributeFilter: ["style", "class"], childList: true });
    setInterval(function () { sujetar(); medir(); }, 500);
    cargarGpt();
    window.googletag.cmd.push(function () {
      var g = window.googletag, s = g.defineOutOfPageSlot(CONF.anchorJuego, g.enums.OutOfPageFormat.TOP_ANCHOR);
      if (!s) return; // el navegador o la página no admiten anchor
      s.addService(g.pubads()); g.enableServices(); g.display(s);
    });
  }

  // ---- límite de la viñeta (3 dic 2026): se anota cuándo Google la mostró de verdad (app.js decide la próxima) ----
  if (pagina === "nivel") window.googletag.cmd.push(function () {
    window.googletag.pubads().addEventListener("impressionViewable", function (e) {
      if (/Interstitial/i.test(e.slot.getAdUnitPath())) try { localStorage.setItem("enl_vineta", JSON.stringify({ t: Date.now(), n: 0 })); } catch (x) {}
    });
  });

  // ---- recompensa: la pide el jugador desde la tarjeta «Anuncio» del juego ----
  // app.js llama a recompensa(listo) y espera «visto», «cerrado» o «sin-anuncio».
  if (!CONF.recompensa) return; // sin unidad de recompensa, el juego no ofrece anuncios con recompensa
  var oyentes = false, actual = null;
  function escuchar() {
    if (oyentes) return; oyentes = true;
    var pub = window.googletag.pubads();
    pub.addEventListener("slotRenderEnded", function (e) { if (actual && e.slot === actual.slot && e.isEmpty) actual.fin("sin-anuncio"); });
    // el jugador ya aceptó la oferta en el juego, así que el anuncio se muestra apenas está listo
    // al estar listo se apaga el temporizador de «sin anuncio»: el jugador puede tardar lo que dure el video y recibe su premio
    pub.addEventListener("rewardedSlotReady", function (e) { if (actual && e.slot === actual.slot) { clearTimeout(actual.espera); e.makeRewardedVisible(); } });
    pub.addEventListener("rewardedSlotGranted", function (e) { if (actual && e.slot === actual.slot) actual.ganado = true; });
    pub.addEventListener("rewardedSlotClosed", function (e) { if (actual && e.slot === actual.slot) actual.fin(actual.ganado ? "visto" : "cerrado"); });
  }
  window.enlAnuncios = {
    recompensa: function (listo) {
      if (actual) return listo("sin-anuncio");
      // si en 8 s no llega ningún anuncio, el juego regala igual (sin-anuncio); el temporizador se apaga cuando llega
      var r = actual = { ganado: false, slot: null };
      r.espera = setTimeout(function () { r.fin("sin-anuncio"); }, 8000);
      r.fin = function (estado) {
        if (r.hecho) return; r.hecho = true; clearTimeout(r.espera); actual = null;
        if (r.slot) window.googletag.cmd.push(function () { window.googletag.destroySlots([r.slot]); });
        listo(estado);
      };
      cargarGpt();
      window.googletag.cmd.push(function () {
        escuchar();
        r.slot = window.googletag.defineOutOfPageSlot(CONF.recompensa, window.googletag.enums.OutOfPageFormat.REWARDED);
        if (!r.slot) return r.fin("sin-anuncio"); // el navegador o la página no admiten recompensa
        r.slot.addService(window.googletag.pubads()); window.googletag.enableServices(); window.googletag.display(r.slot);
      });
    }
  };
})();
