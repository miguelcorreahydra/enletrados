# Seguimiento de la campaña de prueba (Meta → Enletrados)

Campaña: Colombia, México, Chile y Argentina; 20.000 COP diarios; optimiza por «Cliente potencial» (nivel 3).
Inicio: 27 nov 2026. Decisiones: lectura el día 3; decisión el día 7 (criterios en CLAUDE.md: regreso al día
siguiente ≥ 25 % seguir, 15–25 % ajustar, < 15 % parar).

Cada día el usuario envía capturas de **ayer, día completo**: Meta (vista «Enletrados» + desglose por país), Groone
(Enletrados por bloque) y, desde el día 2, GA4 (jugadores, niveles por jugador, regreso). Los números van a
`datos_diarios.csv`; aquí, la lectura de cada día.

## Alarmas (pausar y avisar)
- CTR de un bloque de Groone muy por encima de lo normal con volumen suficiente (viñeta > ~10 % con 200+ impresiones).
- Descuentos por tráfico inválido.
- Cualquier aviso de Groone, Google o Meta.

## Día 1 — 27 nov 2026 (parcial, leído el mismo día)
- Meta: 311 impresiones, CTR de enlace 4,5 %, 10 visitas, 7 llegaron al nivel 3 (~369 COP c/u). Muy buen embudo.
- Groone: 37 impresiones, relleno 57 % (normal en un sitio nuevo), eCPM 1,35 USD, ingreso 0,05 USD (se completa
  con atraso). Viñeta: 3 clics en 9 impresiones; el usuario hizo clics de prueba, así que no se lee todavía.
- Decisión: ninguna. Dejar correr.

## Día 1 completo — 27 nov 2026 (leído el 28 nov)
- **Meta:** 12.524 COP; 1.850 impresiones; CTR de enlace 4,22 %; 55 visitas; **22 llegaron al nivel 3, a 569 COP c/u**.
  Por anuncio: 3 = 12 resultados (538 COP), 1 = 7 (317 COP, el más barato), 4 = 3 (1.150 COP, el peor), 2 = casi sin entrega.
- **Groone:** 319 impresiones, relleno 49 %, eCPM 0,88 USD, **ingreso 0,28 USD (840 COP) = 6,7 % del gasto**.
  Viñeta 143 imp, eCPM 1,54, CTR 4,2 % (con clics de prueba del usuario): normal. Display de nivel completado eCPM 0,35.
  Rewards: 3 impresiones.
- **GA4:** ~54 jugadores reales (CO 21, MX 21, AR 10, CL 1); los demás son revisores de Meta (EE. UU., Irlanda, Suecia,
  ~10 s). Sesión media: México 11 min, Argentina 5, Colombia 4. De los que abren el nivel 1, ~55 % pasa al 2; del 3 al 4
  se va el 36 % (coincide con la primera viñeta); 9 llegaron al nivel 10 y 4 al 20.
- **Regalo de Tilde:** 63 ofrecidos, 1 aceptado (1,6 %). +30 monedas no atrae. Cofre doble: 3 de 4 pedidos sin anuncio.
- Decisión: ninguna en la campaña (día 3). Para conversar: premio del regalo, caída del nivel 1 y viñeta en el paso 3→4.

## Día 3 — lectura del 28–29 nov (30 nov)
- **Meta (28–29):** 43.017 COP; 8.353 impresiones; CTR 3,04 % (bajó desde 4,22 %); frecuencia 1,57; 201 visitas;
  **74 al nivel 3, a 581 COP c/u** (estable).
- **GA4:** 162 jugadores reales; **9,3 min por jugador**; 2.030 niveles completados por 123 jugadores (~16 por
  jugador); 43 llegaron al nivel 10 y 23 al 30.
- **Regreso al día siguiente:** 27 nov = **20,8 %** (cohorte GA4: 11 de 53); 28 nov ≈ **22,8 %** (estimado con
  enl_regreso, 18 de 79). Zona «ajustar» del plan (15–25 %).
- **Groone (28–29):** 1.419 impresiones, relleno 55 %, **eCPM 0,62 USD** (bajó), ingreso **0,88 USD**. Viñeta eCPM 1,23,
  CTR 4,5 %. Anchor arriba: eCPM 0,40, relleno 71 %, **CTR 0,48 %** (sin clics accidentales). Rewards eCPM 2,86.
- **Retorno de la primera visita:** ~6–9 % del gasto (según la tasa de cambio). Lejos del 30 %.
- **Regalo de Tilde:** 379 ofrecidos, 17 aceptados (4,5 %; subió desde 1,6 %).
- Decisión: seguir hasta el día 7 sin subir presupuesto. Pendiente: desglose por anuncio y por país (Meta y Groone).
- Por anuncio, acumulado 27–29 nov: Anuncio 2 = 386 COP por nivel 3 (10), Anuncio 1 = 485 (10), Anuncio 3 = 583 (69; Meta le da el 78 % del gasto), **Anuncio 4 = 944 (7), el peor**. Recomendación: apagar el 4.

## Desglose por país, 28–29 nov (Meta + GA4; Groone no da país)
| País | Inversión | Jugadores GA4 | Costo/jugador | Nivel 3 (Meta) | Costo N3 | Niveles completos | Niveles/jugador | Min/jugador | Costo por nivel jugado | CPM | Ingreso estimado* | Ingreso ÷ inversión* |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| México | 21.213 | 84 | 253 | 42 | 505 | 902 | 10,7 | 7,6 | 23,5 | 5.278 | ~1.890 | ~8,9 % |
| Argentina | 10.548 | 41 | 257 | 18 | 586 | 628 | 15,3 | 10,0 | 16,8 | 4.814 | ~1.240 | ~11,8 % |
| Colombia | 9.709 | 30 | 324 | 13 | 747 | 397 | 13,2 | 14,5 | 24,5 | 5.110 | ~750 | ~7,7 % |
| Chile | 1.547 | 7 | 221 | 1 | 1.547 | 73 | 10,4 | 3,0 | 21,2 | 6.366 | ~160 | ~10,6 % |
\* Reparte los 4.050 COP de Groone según páginas vistas de cada país, suponiendo el mismo eCPM en todos (no lo sabemos).

## Groone por país, 27–29 nov (captura del usuario, 30 nov) cruzado con Meta y GA4
| País | Solicitudes | Impresiones | Relleno | Ingreso USD | eCPM | Viñeta eCPM | Jugadores GA4 | Imp./jugador | Ingreso/jugador (COP) | Inversión est.* | Costo/jugador | Ingreso ÷ inversión |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| México | 1.664 | 954 | 57 % | 0,67 | 0,70 | 1,47 | 99 | 9,6 | 28,5 | 27.385 | 277 | 10,3 % |
| Argentina | 662 | 288 | 44 % | 0,29 | 1,01 | 1,93 | 46 | 6,3 | 26,6 | 13.617 | 296 | 9,0 % |
| Colombia | 883 | 483 | 55 % | 0,18 | 0,37 | 0,50 | 50 | 9,7 | 15,2 | 12.534 | 251 | 6,1 % |
| Chile | 12 | 9 | — | 0,00 | 0,00 | — | 7 | 1,3 | 0 | 1.997 | 285 | 0 % |
\* El 27 Meta no tiene desglose por país: se reparte con la proporción del 28–29. Tasa de Groone: 4.216 COP por dólar.
Canadá: 1 impresión de viñeta a 20 USD de eCPM (0,02 USD). CTR de la viñeta en México: 5,49 %.

## Creativos para el día 7 (preparados el 30 nov, sin subir)
Anuncio 2 de Meta = video «dinámico» (el más barato por resultado); 1 y 3 = versiones de 10 y 20 s (nivel 90); 4 = «historia» (apagado).
Variantes del dinámico en `herramientas/demos/salida/videos/` (`node herramientas/videos/variantes.js`):
- `anuncio-reto.mp4` (17 s): «¿Cuántas palabras ves en E R N O T?», resuelve las 5, la pista y el puerto que se enciende.
- `anuncio-diario.mp4` (16,5 s): «Nuevo cada ¡día!», el Diario del Pueblo, compartir sin revelar, «vuelve mañana». Muestra la fecha del día en que se grabó: regrabar el día que se suba.
- `anuncio-calma.mp4` (20 s): «Relájate. Piensa. ¡Acierta!», ritmo pausado, pista, calor/claro/coral y el kiosco.
