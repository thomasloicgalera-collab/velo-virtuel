"use strict";
/* =====================================================================
   Choix du monde : vignettes, vue aérienne du tracé et arrivée animée
   ===================================================================== */
/* ---------- Virages des mondes fabriqués ----------
   Le tracé est une suite de lignes droites et d'arcs de cercle (morceaux [longueur, courbure], courbure = 1/rayon, + = à droite),
   tirés au hasard avec une graine fixe (le même tracé à chaque fois). On en tire une table du cap (direction de la route, en radians)
   mètre par mètre : route.virages, que le monde 3D suit. Dans les grandes pentes, des lacets : lignes droites reliées par des épingles. */
function aleaGraine(g) { let s = g >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function tableCap(L, morceaux) {
  const n = Math.ceil(L) + 2, k = new Float64Array(n + 1);
  let d = 0;
  for (const [l, c] of morceaux) { const a = Math.round(d), b = Math.min(n, Math.round(d + l)); for (let i = a; i < b; i++) k[i] = c; d += l; }
  // courbure adoucie sur 16 m : on entre et on sort des virages progressivement (le total de chaque virage est conservé)
  const cumul = new Float64Array(n + 2);
  for (let i = 0; i <= n; i++) cumul[i + 1] = cumul[i] + k[i];
  const cap = new Float32Array(n);
  let h = 0;
  for (let i = 0; i < n; i++) {
    cap[i] = h;
    const a = Math.max(0, i - 8), b = Math.min(n, i + 8);
    h += (cumul[b + 1] - cumul[a]) / (b - a + 1);
  }
  return cap;
}
// o : graine, droit [min, max] (m), rayon [min, max] (m), angle [min, max] (degrés), capMax (degrés : écart maximal à la direction générale),
// lacets : [[début, fin], …] zones en lacets, rayonGauche : rayon minimal des virages à gauche, calme(d) : 0 à 1 (1 = virages adoucis, en ville)
function tracerVirages(r, o) {
  const rand = aleaGraine(o.graine), m = [], PI = Math.PI, L = r.longueur, capMax = o.capMax * PI / 180, epingles = [];
  let d = 0, cap = 0;
  const droit = (l) => { if (l > 0) { m.push([l, 0]); d += l; } };
  const arc = (R, angle) => { const l = Math.abs(angle) * R; m.push([l, Math.sign(angle) / R]); d += l; cap += angle; };
  function lacets(fin) {
    const Re = 38, R = 15 + rand() * 7, tours = fin - d - 240 - PI * Re;
    if (tours < 700) { droit(fin - d); return; }
    const s = rand() < 0.5 ? 1 : -1;                 // les lacets partent à droite ou à gauche, perpendiculaires à la route
    const n = Math.max(2, Math.floor((tours + PI * R) / (330 + PI * R))), branche = (tours - (n - 1) * PI * R) / n;
    // branches de longueurs variées (même total) : des lacets moins réguliers
    const fac = []; let somme = 0;
    for (let k = 0; k < n; k++) { fac.push(0.75 + 0.5 * rand()); somme += fac[k]; }
    droit(120); arc(Re, s * PI / 2);
    for (let k = 1; k <= n; k++) {
      droit(branche * fac[k - 1] * n / somme);
      if (k < n) { epingles.push(d + PI * R / 2); arc(R, s * PI * (k % 2 ? -1 : 1)); }
    }
    arc(Re, (n % 2 ? -1 : 1) * s * PI / 2);
    droit(fin - d);
  }
  droit(220);                                         // départ en ligne droite (arche)
  const zones = (o.lacets || []).slice();
  while (d < L) {
    const z = zones[0];
    if (z && d >= z[0] - 1) { zones.shift(); lacets(z[1]); continue; }
    const limite = z ? z[0] : L + 1, calme = o.calme ? o.calme(d) : 0;
    const ls = o.droit[0] + rand() * (o.droit[1] - o.droit[0]) * (1 + calme);
    let R = (o.rayon[0] + Math.pow(rand(), 1.3) * (o.rayon[1] - o.rayon[0])) * (1 + 1.5 * calme);
    let a = (o.angle[0] + rand() * (o.angle[1] - o.angle[0])) * (1 - 0.6 * calme) * PI / 180;
    let sg = rand() < 0.5 ? -1 : 1;
    if (Math.abs(cap) > capMax * 0.4 && rand() < 0.75) sg = -Math.sign(cap);   // on revient vers la direction générale
    if (Math.abs(cap + sg * a) > capMax) a = Math.max(0, capMax - sg * cap);
    if (a < 0.08) { sg = -sg; a = Math.min(0.3, capMax + Math.abs(cap)); }
    if (sg < 0 && o.rayonGauche) R = Math.max(R, o.rayonGauche);
    if (d + ls + a * R > limite) { droit(limite - d); continue; }
    droit(ls); arc(R, sg * a);
  }
  r.virages = tableCap(L + 60, m);
  if (o.boucle) fermerBoucle(r, o.boucle);
  // épingles numérotées comme dans les grands cols : le compte à rebours finit à 1 près du sommet
  r.epingles = epingles.filter((e) => e < L).map((e, i, t) => ({ d: e, n: t.length - i }));
  return r;
}
// boucle : on ajoute exactement un tour complet (sens = 1 : à droite, sens horaire), réparti sur toute la distance, puis on corrige
// le tracé (deux ondulations très lentes, nulles au départ et à l'arrivée) pour que l'arrivée retombe exactement sur le départ
function fermerBoucle(r, sens) {
  const L = Math.round(r.longueur), t0 = r.virages, c = new Float64Array(L + 1), PI2 = 2 * Math.PI;
  for (let i = 0; i <= L; i++) c[i] = t0[i] + (PI2 * sens - t0[L]) * i / L;
  const bout = (a, b) => {
    let x = 0, z = 0;
    for (let i = 0; i < L; i++) {
      const w = PI2 * (i + 0.5) / L, h = (c[i] + c[i + 1]) / 2 + a * Math.sin(w) + b * (Math.cos(w) - 1);
      x += Math.sin(h); z -= Math.cos(h);
    }
    return [x, z];
  };
  let a = 0, b = 0;
  for (let it = 0; it < 15; it++) {                  // méthode de Newton sur (a, b) : écart d'arrivée nul
    const f = bout(a, b);
    if (Math.hypot(f[0], f[1]) < 0.3) break;
    const e = 1e-4, fa = bout(a + e, b), fb = bout(a, b + e);
    const j11 = (fa[0] - f[0]) / e, j21 = (fa[1] - f[1]) / e, j12 = (fb[0] - f[0]) / e, j22 = (fb[1] - f[1]) / e, det = j11 * j22 - j12 * j21;
    if (Math.abs(det) < 1e-9) break;
    let da = -(j22 * f[0] - j12 * f[1]) / det, db = -(-j21 * f[0] + j11 * f[1]) / det;
    const n = Math.hypot(da, db);
    if (n > 0.4) { da *= 0.4 / n; db *= 0.4 / n; }
    a += da; b += db;
  }
  const t = new Float32Array(L + 2);
  for (let i = 0; i <= L + 1; i++) { const j = Math.min(i, L), w = PI2 * j / L; t[i] = c[j] + a * Math.sin(w) + b * (Math.cos(w) - 1); }
  r.virages = t; r.tourCap = PI2 * sens;
}
// profil d'une boucle : on retouche toutes les pentes du même petit écart pour revenir à l'altitude de départ
function profilBoucle(segments) {
  let L = 0, gain = 0;
  for (const [l, p] of segments) { L += l; gain += l * p / 100; }
  return segments.map(([l, p]) => [l, p - gain / L * 100]);
}
// zones en lacets : les segments du profil assez raides et assez longs
function zonesLacets(r, penteMin, longMin) {
  const z = [];
  let x = 0;
  for (const [l, p] of r.segments) { if (Math.abs(p) >= penteMin && l >= longMin) z.push([x, x + l]); x += l; }
  return z;
}

/* Monde de montagne fabriqué : 60 km, 2 500 m de dénivelé positif, arrivée au sommet */
function routeAlpes() {
  const base = [[1000, 0.5], [2000, 1], [2000, 3],
    [3000, 5.5], [3000, 7.5], [2500, 6.5], [500, 9],
    [1500, -1], [3500, -6.5], [1000, -3],
    [2000, 3.5], [1500, -2], [2500, 4.5],
    [3000, 6], [3000, 8], [3000, 7], [2000, 9], [1000, 6.5],
    [3000, -7], [3500, -6], [2000, -4],
    [1500, 2], [1000, -1.5], [1500, 3.5],
    [2500, 7], [2500, 8.5], [2000, 9], [1500, 7.5], [1000, 10]];
  let brut = 0;
  for (const [l, p] of base) if (p > 0) brut += l * p / 100;
  const f = 2500 / brut;
  const r = construireRoute("Grand Col des Alpes", base.map(([l, p]) => [l, p > 0 ? p * f : p]), false, 650);
  r.alpes = true; r.synth = true;
  // route de montagne sinueuse, lacets dans les passages raides (montées et descentes)
  return tracerVirages(r, { graine: 7341, droit: [30, 260], rayon: [60, 340], angle: [20, 85], capMax: 75, lacets: zonesLacets(r, 6.5, 1500) });
}
/* Monde du bord de mer : boucle de 30 km quasi plate autour d’une île, cinq villes, la mer à gauche (à l’extérieur) */
function routeMer() {
  const g = [0.2, -0.1, 0.3, -0.2, 0.1, 0.4, -0.3, 0.1, -0.2, 0.2, -0.1, 0.3, -0.2, 0.2, -0.3, 0.1, 0.2, -0.2, 0.1, -0.1];
  const r = construireRoute("Corniche Bleue", profilBoucle(g.map((p) => [1500, p])), true, 4);
  r.mer = true; r.synth = true;
  r.villes = [[2600, 4300, "Port-Soleil"], [8400, 10000, "Saint-Azur"], [14300, 16200, "La Marine"], [20300, 21900, "Cap-Sable"], [26400, 28400, "Belle-Plage"]];
  // corniche : virages qui suivent la côte (plus doux vers la mer, à gauche, et dans les villes)
  return tracerVirages(r, { graine: 2207, droit: [80, 520], rayon: [130, 520], angle: [12, 55], capMax: 50, rayonGauche: 260, boucle: 1,
    calme: (d) => r.villes.some((v) => d > v[0] - 200 && d < v[1] + 200) ? 1 : 0 });
}
/* Monde du désert : boucle de 20 km de collines de sable et de pistes vallonnées */
function routeDesert() {
  const base = [[1000, 1], [1200, 4], [900, 6.5], [1100, -3], [1500, -5.5], [800, 2], [1300, 5], [1000, 7], [700, -1], [1600, -6],
    [1200, -2], [1000, 3.5], [1400, 5.5], [900, 8], [800, -4], [1700, -6.5], [1100, 2.5], [1300, 4.5], [1000, -3.5], [1400, -3]];
  let tot = 0;
  for (const [l] of base) tot += l;
  const r = construireRoute("Piste des Dunes", profilBoucle(base.map(([l, p]) => [l * 20000 / tot, p])), true, 180);
  r.desert = true; r.synth = true;
  // piste qui serpente entre les dunes
  return tracerVirages(r, { graine: 9917, droit: [40, 320], rayon: [70, 320], angle: [25, 110], capMax: 80, boucle: -1 });
}
/* Mondes Triathlon : un décor par format, inspiré d'un triathlon célèbre (XS désert de Dubaï, S Côte d'Azur de Nice, M île de Lanzarote,
   L campagne de Roth, XXL Kona à Hawaï). Boucles (la mer à gauche quand il y en a une), longues lignes droites et grandes courbes,
   faux plats et bosses, départ dans le premier village, ravitaillement tous les 5 km (route.triathlon) */
const DECORS_TRI = {
  desert: ["Al Qudra", "Bab Al Shams", "Lahbab", "Margham"],
  mer: ["Nice", "Villefranche", "Beaulieu", "Èze", "Cap-d'Ail"],
  lanzarote: ["Puerto del Carmen", "La Geria", "Yaiza", "Teguise", "Haría"],
  campagne: ["Roth", "Hilpoltstein", "Eckersmühlen", "Greding", "Büchenbach"],
  kona: ["Kailua-Kona", "Waikoloa", "Kawaihae", "Hawi", "Puakō", "Keauhou", "Kohala", "Hōlualoa", "Kapa'au"]
};
function routeTriathlon(nom, km, graine, dplus, decor) {
  decor = decor || "kona";
  const L = km * 1000, rand = aleaGraine(graine), seg = [];
  let x = 0;
  while (x < L - 1) {
    const l = Math.min(L - x, 400 + rand() * 1500);
    seg.push([l, (rand() - 0.5) * 2 * (rand() < 0.3 ? 3 : 1.5)]); x += l;
  }
  // dénivelé visé : la boucle est d'abord refermée (retour à l'altitude de départ), puis toutes les pentes sont mises à l'échelle
  let prof = profilBoucle(seg);
  for (let it = 0; it < 3; it++) {
    let gain = 0;
    for (const [l, p] of prof) if (p > 0) gain += l * p / 100;
    const f = dplus / Math.max(1, gain);
    prof = profilBoucle(prof.map(([l, p]) => [l, Math.max(-5, Math.min(5, p * f))]));
  }
  const r = construireRoute(nom, prof, true, 25);
  r.synth = true; r.triathlon = true; r.decor = decor;
  if (decor === "mer" || decor === "kona" || decor === "lanzarote") r.mer = true;
  if (decor === "desert") r.desert = true;
  const noms = DECORS_TRI[decor] || DECORS_TRI.kona, n = Math.max(1, Math.round(km / 30));
  r.villes = [[150, 1500, noms[0]]];
  for (let i = 1; i <= n; i++) { const c = L * i / (n + 1); r.villes.push([c - 600, c + 600, noms[1 + (i - 1) % (noms.length - 1)]]); }
  return tracerVirages(r, { graine, droit: [250, 1500], rayon: [350, 1100], angle: [8, 32], capMax: 45, rayonGauche: 450, boucle: 1,
    calme: (d) => r.villes.some((v) => d > v[0] - 200 && d < v[1] + 200) ? 1 : 0 });
}
/* Monde des Ardennes : boucle de 25 km en forêt, huit côtes courtes et raides (6 à 12 %) séparées par des descentes et des fonds de vallée,
   villages de pierre (route.villes) et côtes nommées (route.cotes, affichées dans le HUD) ; environ 500 m de D+ */
function routeArdennes() {
  const base = [[1300, 0.5], [900, 7], [300, 4], [1500, -4.5], [1000, 1], [1000, 6], [1200, -5], [900, 0.5], [450, 11], [400, 3], [1400, -4.5],
    [800, 1.5], [800, 8], [1300, -5], [700, 0.5], [600, 9.5], [1100, -4], [1000, 0.5], [500, 10.5], [1200, -4.5], [700, 8.5], [1100, -5.5],
    [800, 1], [400, 12], [1500, -4.5], [2150, -0.5]];
  const r = construireRoute("Boucle des Ardennes", profilBoucle(base), true, 230);
  r.synth = true; r.ardennes = true;
  r.villes = [[100, 1300, "Bouillon"], [7150, 8100, "Rochehaut"], [15600, 16650, "Vresse-sur-Semois"], [24150, 24990, "Bouillon"]];
  r.cotes = [[1300, 2500, "Côte du Château"], [5000, 6000, "Côte de Corbion"], [8100, 8950, "Mur de Rochehaut"], [11150, 11950, "Côte de Laviot"],
    [13950, 14550, "Côte d'Alle"], [16650, 17150, "Côte de Vresse"], [18350, 19050, "Côte de Membre"], [20950, 21350, "Mur de Frahan"]];
  // petite route forestière sinueuse, virages plus doux dans les villages
  return tracerVirages(r, { graine: 6113, droit: [40, 280], rayon: [55, 240], angle: [20, 95], capMax: 75, boucle: 1,
    calme: (d) => r.villes.some((v) => d > v[0] - 200 && d < v[1] + 200) ? 1 : 0 });
}
/* Monde de Toscane (« Strade Bianche ») : boucle de 40 km toujours vallonnée (environ 650 m de D+), trois secteurs de chemin blanc
   (route.secteurs : roulement plus dur, aussi pour l'IA et le home trainer ; dessinés sur la route), villages ocre (route.villes) */
function routeToscane() {
  const base = [[1500, 0.5], [900, 3.5], [700, 5], [1200, -3], [800, 1.5], [1000, 4], [600, 6.5], [1400, -4.5], [1100, -1.5],
    [900, 2.5], [700, 5.5], [1000, -3.5], [800, 3], [900, -2], [600, 4.5], [1200, -4], [1300, 1],
    [1000, 3.5], [800, 6], [900, -5], [700, 2], [1100, -2.5], [600, 4], [700, 7.5], [500, 5], [1400, -4.5],
    [1000, 1], [900, 3], [800, -3], [1200, 2], [700, 5], [1000, -4], [900, 0.5], [600, 9], [400, 6], [1300, -5],
    [1100, 2], [800, 4.5], [1300, -3.5], [1500, -1], [2200, -2.5]];
  const r = construireRoute("Strade Bianche", profilBoucle(base), true, 210);
  r.synth = true; r.toscane = true;
  r.villes = [[100, 1400, "Buonconvento"], [15300, 16500, "San Giovanni d'Asso"], [24300, 25300, "Asciano"], [38900, 39990, "Buonconvento"]];
  r.secteurs = [[9200, 11600, "Lucignano d'Asso"], [20000, 23200, "Monte Sante Marie"], [30400, 32600, "Colle Pinzuto"]];
  // routes de crête et de vallon : longues courbes, quelques virages plus serrés
  return tracerVirages(r, { graine: 4471, droit: [80, 520], rayon: [110, 460], angle: [15, 70], capMax: 65, boucle: 1,
    calme: (d) => r.villes.some((v) => d > v[0] - 200 && d < v[1] + 200) ? 1 : 0 });
}
/* Critérium de nuit en ville : circuit plat de 3 km aux virages serrés (angles de rues), fait pour la course en plusieurs tours (10 par défaut :
   toursDefaut), toujours de nuit (thème « ville ») */
function routeCriterium() {
  const r = construireRoute("Critérium de la Ville", profilBoucle([[600, 0.3], [700, -0.2], [500, 0.6], [600, -0.4], [600, 0.1]]), true, 35);
  r.synth = true; r.villeN = true;
  r.villes = [[0, 3000, "Centre-ville"]];
  // pâtés de maisons : lignes droites et virages à angle droit au rayon serré
  return tracerVirages(r, { graine: 1907, droit: [90, 280], rayon: [16, 28], angle: [75, 95], capMax: 170, boucle: 1 });
}
/* (v69 suite) Pavés du Nord : boucle plate de 31 km dans la plaine (route.amplitude : presque pas de relief autour), longues routes de campagne
   à angle droit, six secteurs pavés (route.secteurs avec « pave » : roulement plus dur, pavés dessinés sur la route, vibrations et secousses) */
function routeNord() {
  const base = [[1500, 0.2], [1700, -0.3], [2200, 0.4], [1800, -0.2], [1600, 0.3], [1800, -0.4], [1600, 0.1], [1400, 0.6], [1600, 1.8], [800, 2.6], [1600, -1.5],
    [1500, -0.6], [1800, 0.2], [1700, -0.1], [1900, 0.5], [1600, -0.4], [2000, 0.3], [1800, -0.3], [1100, 0.1]];
  const r = construireRoute("Pavés du Nord", profilBoucle(base), true, 32);
  r.synth = true; r.amplitude = 7;
  r.villes = [[100, 1200, "Roubaix"], [11300, 12400, "Orchies"], [18200, 19300, "Templeuve"], [30200, 30950, "Roubaix"]];
  r.secteurs = [[3200, 5400, "Trouée d’Arenberg", "pave"], [7400, 9200, "Wallers à Hélesmes", "pave"], [13600, 16600, "Mons-en-Pévèle", "pave"],
    [20500, 22300, "Camphin-en-Pévèle", "pave"], [24600, 26700, "Carrefour de l’Arbre", "pave"], [28400, 29700, "Gruson", "pave"]];
  // routes droites entre les champs, virages presque à angle droit aux carrefours
  return tracerVirages(r, { graine: 5931, droit: [220, 950], rayon: [20, 70], angle: [55, 95], capMax: 110, boucle: 1,
    calme: (d) => r.villes.some((v) => d > v[0] - 200 && d < v[1] + 200) ? 1 : 0 });
}
/* (v80) Col des Pyrénées en aller-retour (inspiré du Tourmalet par Luz et Barèges) : 4,5 km de vallée puis 19 km de montée à 7 %, demi-tour au sommet,
   descente jusqu'au point de départ, demi-tour, et on recommence (parcours en boucle de 47 km). La descente suit la route de la montée, décalée de 26 m
   près des deux demi-tours (deux chaussées côte à côte, que le décor sait gérer) et confondue avec elle ailleurs (on ne voit jamais les deux ensemble).
   La table des caps (route.virages) est celle de la montée, puis un demi-cercle à gauche de 41 m, la montée reprise à l'envers, un second demi-cercle. */
/* (v85) Fabrique d'un aller-retour (utilisée par le Col des Pyrénées et par le CLM des Polders) : montee = profil de l'aller (au moins 10 km), opts(L0) = options
   de tracerVirages pour l'aller ; renvoie la route en boucle avec ses demi-tours et les repères (L0, f, dep, L2) pour placer les villes. */
function routeAllerRetour(nom, alt, montee, opts) {
  const r0 = construireRoute(nom, montee, false, alt);
  const L0 = Math.round(r0.longueur), W = 26.1, NU = 41;
  tracerVirages(r0, opts(L0));
  const t = r0.virages, PI = Math.PI;
  // la montée, mètre par mètre
  const P = [[0, 0]], Nm = [];
  for (let i = 0; i < L0; i++) { const h = (t[i] + t[i + 1]) / 2; P.push([P[i][0] + Math.sin(h), P[i][1] - Math.cos(h)]); Nm.push([-Math.cos(h), -Math.sin(h)]); }
  const lisse = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const ecart = (s) => W * Math.max(1 - lisse((s - 2800) / 2200), lisse((s - (L0 - 5000)) / 2200));
  const Q = P.map((p, i) => {
    const a = Nm[Math.max(0, i - 1)], b = Nm[Math.min(L0 - 1, i)], nx = (a[0] + b[0]) / 2, nz = (a[1] + b[1]) / 2, n = Math.hypot(nx, nz) || 1, w = ecart(i);
    return [p[0] + w * nx / n, p[1] + w * nz / n];
  }).reverse();                                              // la descente : le tracé décalé, parcouru du sommet vers le départ
  const R = [Q[0]]; let cur = Q[0], reste = 1;               // points tous les mètres le long de ce tracé
  for (let j = 1; j < Q.length; j++) {
    for (;;) {
      const dx = Q[j][0] - cur[0], dz = Q[j][1] - cur[1], l = Math.hypot(dx, dz);
      if (l >= reste) { cur = [cur[0] + dx / l * reste, cur[1] + dz / l * reste]; R.push(cur); reste = 1; } else { reste -= l; cur = Q[j]; break; }
    }
  }
  const Lr = R.length - 1;
  const S = [];                                              // cap de chaque mètre de la boucle entière
  for (let i = 0; i < L0; i++) S.push((t[i] + t[i + 1]) / 2);
  const hTop = t[L0];
  for (let m = 0; m < NU; m++) S.push(hTop - PI * (m + 0.5) / NU);
  let prec = hTop - PI;
  for (let i = 0; i < Lr; i++) {
    let c = Math.atan2(R[i + 1][0] - R[i][0], -(R[i + 1][1] - R[i][1]));
    c += 2 * PI * Math.round((prec - c) / (2 * PI)); prec = c; S.push(c);
  }
  for (let m = 0; m < NU; m++) S.push(prec - PI * (m + 0.5) / NU);
  const L2 = S.length, T = new Float32Array(L2 + 62);
  T[0] = t[0];
  for (let i = 1; i < L2; i++) T[i] = (S[i - 1] + S[i]) / 2;
  T[L2] = S[L2 - 1] + (S[L2 - 1] - S[L2 - 2]) / 2;
  for (let i = L2 + 1; i < T.length; i++) T[i] = T[L2];
  // profil : montée, demi-tour plat, la montée à l'envers (pentes inversées), demi-tour plat
  const f = Lr / L0, retour = montee.slice().reverse().map(([l, p]) => [Math.round(l * f), -p]);
  retour[retour.length - 1][0] += Lr - retour.reduce((a, s) => a + s[0], 0);
  const r = construireRoute(nom, profilBoucle([...montee, [NU, 0], ...retour, [NU, 0]]), true, alt);
  r.synth = true; r.virages = T; r.tourCap = T[L2] - T[0]; r.epingles = r0.epingles;
  return { r, L0, f, dep: L0 + NU, L2 };
}
function routePyrenees() {
  const g = [5.5, 6.5, 7, 6, 7, 7.5, 5.5, 6.5, 5, 7.5, 8, 7.5, 6.5, 7.5, 8, 8.5, 7, 7.5, 9];
  const montee = [[1200, 1], [1800, 2], [1500, 3], ...g.map((p) => [1000, p])];
  // pas de lacets dans les 5 derniers km (la descente y est décalée de 26 m) : courbes larges
  const { r, L0, f, dep, L2 } = routeAllerRetour("Col des Pyrénées", 710, montee, (L0) => ({ graine: 8123, droit: [30, 240], rayon: [50, 300], angle: [20, 90], capMax: 75, lacets: [[6200, 10600], [13000, 17400]], calme: (d) => (d > L0 - 5600 ? 1 : 0) }));
  r.brebis = true;
  const sym = (a, b, nom) => [dep + (L0 - b) * f, dep + (L0 - a) * f, nom];
  r.villes = [[-300, 1000, "Luz-Saint-Sauveur"], [11300, 12300, "Barèges"], [18000, 18700, "Super-Barèges"],
    sym(18000, 18700, "Super-Barèges"), sym(11300, 12300, "Barèges"), [dep + (L0 - 1000) * f, L2 + 300, "Luz-Saint-Sauveur"]];
  r.cotes = [[4500, L0, "Montée du Tourmalet"]];
  return r;
}
/* (v85) Trois parcours de contre-la-montre (modeDefaut « clm » : le mode est choisi tout seul quand on les sélectionne ; départs toutes les 30 s).
   1. Prologue de la Ville : 7 km en ville de jour, presque plat, virages à angle droit (aller simple).
   2. CLM des Polders : 40 km aller-retour sur les digues, plat, demi-tour au milieu (boucle de 1 tour, vent selon la météo).
   3. Chrono du Col : montée sèche de 14,5 km à 7,8 % de moyenne (1 140 m de D+), lacets numérotés, passage à 10 %, replat avant les derniers km. */
function routePrologue() {
  const base = [[900, 0.3], [800, -0.4], [700, 0.5], [900, -0.2], [800, 0.4], [900, -0.5], [800, 0.3], [1200, -0.1]];
  const r = construireRoute("Prologue de la Ville", base, false, 35);
  r.synth = true; r.villeN = true;
  r.villes = [[0, r.longueur + 100, "Centre-ville"]];
  return tracerVirages(r, { graine: 3319, droit: [110, 360], rayon: [16, 30], angle: [75, 95], capMax: 170 });
}
function routePolders() {
  // aller de 20 km : digues rectilignes, gain nul sur l'aller-retour (le retour inverse les pentes)
  const g = [0.1, -0.1, 0.15, -0.05, 0.1, -0.15, 0.05, 0.1, -0.1, 0.1, -0.05, 0.15, -0.1, 0.05, -0.1, 0.1, -0.05, 0.1, -0.15, 0.1];
  const { r, L0, f, dep, L2 } = routeAllerRetour("CLM des Polders", 3, g.map((p) => [1000, p]), (L0) => ({ graine: 6607, droit: [700, 2600], rayon: [500, 1100], angle: [6, 22], capMax: 28 }));
  r.amplitude = 4;
  const sym = (a, b, nom) => [dep + (L0 - b) * f, dep + (L0 - a) * f, nom];
  r.villes = [[100, 1200, "Zierikzee"], [8800, 9800, "Brouwershaven"], sym(8800, 9800, "Brouwershaven"), [dep + (L0 - 1000) * f, L2 + 300, "Zierikzee"]];
  return r;
}
function routeChronoCol() {
  const base = [[1000, 3], [1500, 6.5], [1500, 8], [1500, 9], [1500, 10.5], [1500, 10], [1500, 8], [1000, 5], [1500, 7.5], [1500, 9], [500, 6]];
  const r = construireRoute("Chrono du Col", base, false, 700);
  r.alpes = true; r.synth = true;
  r.cotes = [[1000, r.longueur, "Montée du Col"]];
  return tracerVirages(r, { graine: 5253, droit: [30, 240], rayon: [60, 320], angle: [20, 85], capMax: 75, lacets: zonesLacets(r, 6.5, 1500) });
}
/* (v96) Constructeur de parcours à côtes nommées : etapes = [["p", longueur, pente], ["c", nom, longueur, pente moyenne, "pave"?], …].
   Une côte est faite de trois morceaux (pente un peu plus douce au pied et au sommet, plus raide au milieu) ; route.cotes = [début, fin, nom] pour l'encart du HUD,
   les côtes pavées s'ajoutent à route.secteurs (pavés dessinés sur la route, roulement plus dur). */
function etapesVersProfil(etapes) {
  const base = [], cotes = [], secteurs = [];
  let x = 0;
  for (const e of etapes) {
    if (e[0] === "p") { base.push([e[1], e[2]]); x += e[1]; continue; }
    const [, nom, l, g, pave] = e;
    base.push([l * 0.3, g * 0.85], [l * 0.4, g * 1.2], [l * 0.3, g * 0.85]);
    cotes.push([x, x + l, nom]);
    if (pave) secteurs.push([x, x + l, nom, "pave"]);
    x += l;
  }
  return { base, cotes, secteurs };
}
/* L'Alpe d'Huez : 13,9 km de Bourg-d'Oisans à la station, 8 % de moyenne (10 % au pied), environ 1 110 m de D+, 21 lacets numérotés (aller simple, CLM côte par défaut) */
function routeAlpeHuez() {
  const base = [[1100, 10.2], [1500, 9.5], [1500, 8.5], [1500, 8], [1400, 7.5], [1400, 8], [1500, 7.5], [1200, 8.5], [1200, 7], [1000, 6], [600, 5.5]];
  const r = construireRoute("L’Alpe d’Huez", base, false, 720);
  r.alpes = true; r.synth = true;
  r.villes = [[-200, 450, "Bourg-d’Oisans"], [r.longueur - 1100, r.longueur + 100, "Alpe d’Huez"]];
  r.cotes = [[1100, r.longueur, "Montée de l’Alpe d’Huez"]];
  return tracerVirages(r, { graine: 2121, droit: [30, 240], rayon: [60, 320], angle: [20, 85], capMax: 75, lacets: [[600, 9100]] });
}
/* Le Stelvio côté Prato : 24 km à 7,4 % (1 810 m de D+), départ à 915 m, 2 758 m au sommet, une cinquantaine de lacets numérotés */
function routeStelvio() {
  const g = [4, 6, 6.5, 7, 7.5, 8, 7.5, 8.5, 7, 8, 8, 7.5, 7, 8, 7.5, 8, 7, 7.5, 8.5, 7, 7.5, 8, 7, 6];
  const base = g.map((p) => [1000, p]);
  base.push([300, 3]);
  let brut = 0;
  for (const [l, p] of base) brut += l * p / 100;
  const f = 1810 / brut, r = construireRoute("Passo dello Stelvio", base.map(([l, p]) => [l, p * f]), false, 915);
  r.alpes = true; r.synth = true;
  r.villes = [[-200, 600, "Prato allo Stelvio"], [r.longueur - 600, r.longueur + 100, "Passo dello Stelvio"]];
  r.cotes = [[1000, r.longueur, "Montée du Stelvio"]];
  return tracerVirages(r, { graine: 4813, droit: [25, 200], rayon: [55, 300], angle: [20, 90], capMax: 75, lacets: [[2300, 22300]] });
}
/* Le Mur de Huy (Flèche Wallonne) : boucle de 6,8 km autour de Huy, le mur de 1,3 km à 10 % de moyenne (jusqu'à 12,5 %) */
function routeHuy() {
  const { base, cotes } = etapesVersProfil([["p", 1200, 0.4], ["c", "Mur de Huy", 1300, 10], ["p", 600, 0.5], ["p", 1700, -5], ["p", 1100, -3.5], ["p", 900, -1.5]]);
  const r = construireRoute("Mur de Huy", profilBoucle(base), true, 90);
  r.synth = true; r.ardennes = true;
  r.villes = [[0, 1200, "Huy"], [6000, 6800, "Huy"]];
  r.cotes = cotes;
  return tracerVirages(r, { graine: 3377, droit: [40, 220], rayon: [40, 180], angle: [25, 100], capMax: 90, boucle: 1,
    calme: (d) => r.villes.some((v) => d > v[0] - 100 && d < v[1] + 100) ? 1 : 0 });
}
/* Liège–Bastogne–Liège (extrait de 72 km, aller simple) : sept côtes de l'Ardenne liégeoise dont Stockeu (12,5 %), la Redoute et la Roche-aux-Faucons */
function routeLBL() {
  const { base, cotes } = etapesVersProfil([
    ["p", 4000, 0.4], ["c", "Côte de Wanne", 2800, 5.8], ["p", 2500, -2.5], ["p", 3500, 0.8], ["p", 1800, -4.5],
    ["c", "Côte de Stockeu", 1000, 12.5], ["p", 3000, -5], ["p", 3500, 0.5], ["p", 1200, -3],
    ["c", "Haute-Levée", 3600, 5.7], ["p", 3500, -4], ["p", 2500, 0.6], ["p", 2800, -3.5],
    ["c", "Côte de Rosier", 4300, 5], ["p", 4500, -3.8], ["p", 3000, 0.4], ["p", 1500, -4],
    ["c", "Côte de la Redoute", 2000, 8.9], ["p", 2500, -3.8], ["p", 3500, 0.5], ["p", 2000, -4.2],
    ["c", "Roche-aux-Faucons", 1300, 11], ["p", 2500, -4], ["p", 1800, 0.3], ["p", 1400, -3.2],
    ["c", "Côte de Saint-Nicolas", 1200, 8.6], ["p", 2000, -2.5], ["p", 2500, 0.2]]);
  const r = construireRoute("Liège–Bastogne–Liège", base, false, 470);
  r.synth = true; r.ardennes = true;
  r.villes = [[-200, 900, "Bastogne"], [18200, 19300, "Houffalize"], [43700, 44800, "Aywaille"], [r.longueur - 1100, r.longueur + 100, "Ans"]];
  r.cotes = cotes;
  return tracerVirages(r, { graine: 7019, droit: [40, 300], rayon: [50, 230], angle: [20, 95], capMax: 75,
    calme: (d) => r.villes.some((v) => d > v[0] - 200 && d < v[1] + 200) ? 1 : 0 });
}
/* Tour des Flandres (extrait de 43 km, aller simple) : neuf monts de l'Ardenne flamande, dont l'Oude Kwaremont, le Paterberg (12,9 %), le Koppenberg et le Mur de Grammont, pavés pour la plupart */
function routeFlandres() {
  const { base, cotes, secteurs } = etapesVersProfil([
    ["p", 5000, 0.2], ["c", "Molenberg", 500, 7, "pave"], ["p", 3200, -0.3], ["c", "Berendries", 940, 7], ["p", 3500, -0.5],
    ["c", "Eikenberg", 1200, 6, "pave"], ["p", 3200, 0.1], ["c", "Oude Kwaremont", 2200, 4, "pave"], ["p", 1500, -0.5], ["c", "Paterberg", 360, 12.9, "pave"], ["p", 3500, -1],
    ["c", "Koppenberg", 600, 11.6, "pave"], ["p", 3500, -0.8], ["c", "Taaienberg", 530, 6.6, "pave"], ["p", 4200, -0.4],
    ["c", "Muur de Grammont", 475, 9.3, "pave"], ["p", 3200, -0.6], ["c", "Bosberg", 980, 5.8], ["p", 4500, -0.8]]);
  const r = construireRoute("Tour des Flandres", base, false, 25);
  r.synth = true; r.amplitude = 10;
  r.villes = [[-200, 900, "Audenarde"], [14000, 15000, "Ronse"], [30500, 31500, "Kluisbergen"], [r.longueur - 1100, r.longueur + 100, "Grammont"]];
  r.cotes = cotes; r.secteurs = secteurs;
  return tracerVirages(r, { graine: 8821, droit: [120, 600], rayon: [25, 90], angle: [45, 95], capMax: 110,
    calme: (d) => r.villes.some((v) => d > v[0] - 200 && d < v[1] + 200) ? 1 : 0 });
}
/* (v88) petits circuits (moins de 6 km : Critérium, Longchamp, Villenave) : au moins 10 tours, et assez pour faire 40 km au moins (Critérium 14 tours = 42 km,
   Longchamp 12 tours = 42,4 km, Villenave 10 tours = 45 km). null = pas de règle (grands parcours, aller simple). Utilisé par la course contre l'IA et le Tour. */
/* =====================================================================
   (v114) Six parcours de plus, un décor chacun (js/pays3d.js) : deux plats, un vallonné, deux de moyenne montagne, un de haute montagne.
   route.villes : villages ; route.cotes : côtes nommées (segments chronométrés) ; route.lacs [début, fin, côté] : lacs de montagne,
   toujours posés sur un replat.
   ===================================================================== */
function routePays(nom, etapes, alt, villes, virages, extra) {
  const p = etapesVersProfil(etapes);
  const r = construireRoute(nom, profilBoucle(p.base), true, alt);
  r.synth = true; r.villes = villes; r.cotes = p.cotes.length ? p.cotes : undefined;
  Object.assign(r, extra || {});
  return tracerVirages(r, Object.assign({ boucle: 1, calme: (d) => villes.some((v) => d > v[0] - 200 && d < v[1] + 200) ? 1 : 0 }, virages));
}
// Camargue : 36 km parfaitement plats entre les étangs, longues lignes droites (le vent compte)
function routeCamargue() {
  const g = [0.1, -0.1, 0.2, -0.2, 0, 0.15, -0.15, 0.1, -0.1, 0.25, -0.25, 0.1, -0.1, 0.2, -0.2, 0.1, -0.1, 0];
  return routePays("Étangs de Camargue", g.map((p) => ["p", 2000, p]), 3,
    [[100, 1500, "Aigues-Mortes"], [12600, 13700, "Les Salins"], [23500, 25000, "Saintes-Maries-de-la-Mer"], [34500, 35990, "Aigues-Mortes"]],
    { graine: 5121, droit: [200, 900], rayon: [160, 520], angle: [10, 60], capMax: 60 }, { salins: [10600, 12500] });
}
// Hollande : 36 km plats dans les polders, virages secs au bout des champs
function routeHollande() {
  const g = [0.1, -0.1, 0.15, -0.15, 0, 0.2, -0.2, 0.1, -0.1, 0.15, -0.15, 0.1, -0.1, 0.2, -0.2, 0.1, -0.1, 0];
  return routePays("Route des Tulipes", g.map((p) => ["p", 2000, p]), 1,
    [[100, 1400, "Edam"], [11800, 13000, "Volendam"], [24200, 25400, "Zaanse Schans"], [34700, 35990, "Edam"]],
    { graine: 8017, droit: [180, 760], rayon: [35, 110], angle: [30, 90], capMax: 90 });
}
// Provence : 38 km toujours vallonnés sur le plateau de Valensole (environ 470 m de D+)
function routeProvence() {
  return routePays("Lavandes de Valensole", [
    ["p", 2200, 0.4], ["c", "Côte de Valensole", 2400, 4.6], ["p", 1800, 0.3], ["p", 2100, -3.6], ["p", 2600, 0.6],
    ["c", "Côte de Puimoisson", 1800, 5.4], ["p", 2400, -0.5], ["p", 2000, -3.8], ["p", 1500, 0.5], ["c", "Rampe des Amandiers", 900, 7],
    ["p", 1600, -3], ["p", 2400, 0.8], ["c", "Montée de Saint-Jurs", 3200, 4.2], ["p", 1500, 0], ["p", 3000, -4.4], ["p", 1800, 0.5],
    ["c", "Côte de Riez", 1300, 5.8], ["p", 2000, -3.4], ["p", 1500, -0.6]
  ], 520, [[100, 1500, "Valensole"], [11500, 12700, "Puimoisson"], [23600, 24900, "Saint-Jurs"], [36500, 37990, "Valensole"]],
    { graine: 3329, droit: [100, 560], rayon: [100, 420], angle: [15, 70], capMax: 65 });
}
// Auvergne : 42 km de moyenne montagne entre les volcans (environ 870 m de D+, quatre côtes), un lac de cratère sur un replat
function routeAuvergne() {
  return routePays("Volcans d’Auvergne", [
    ["p", 2000, 0.5], ["c", "Col de la Croix-Morand", 5500, 5.8], ["p", 1200, 0], ["p", 4200, -5.6], ["p", 2000, 0],
    ["c", "Côte de Besse", 3000, 5.4], ["p", 2400, 0], ["p", 3200, -5.2], ["p", 1800, 0.4], ["c", "Pas des Puys", 4000, 7.2],
    ["p", 1400, 0], ["p", 4600, -6], ["p", 1700, 0.3], ["c", "Mur de la Banne", 1900, 7.4], ["p", 3100, -4.6]
  ], 760, [[100, 1300, "Besse"], [13100, 14500, "Murol"], [30100, 31200, "Orcival"], [40900, 41990, "Besse"]],
    { graine: 6637, droit: [40, 300], rayon: [60, 300], angle: [20, 90], capMax: 75 },
    { lacs: [[14600, 16200, 1], [7600, 8600, -1], [25800, 26900, 1]], profil: "moyenne" });
}
// Fjord de Norvège : 34 km de moyenne montagne ; la route longe l'eau puis monte au-dessus (environ 710 m de D+)
function routeFjord() {
  const r = routePays("Route du Fjord", [
    ["p", 3000, 0.2], ["p", 2600, -0.2], ["c", "Côte du Phare", 2000, 5.5], ["p", 1900, -5.7], ["p", 1500, 0],
    ["c", "Trollveien", 8000, 7.4], ["p", 2200, 0.5], ["p", 1600, -1], ["p", 7800, -7.4], ["p", 1900, 0.3], ["p", 1500, -0.3]
  ], 6, [[100, 1500, "Aurland"], [9300, 10500, "Flåm"], [32500, 33990, "Aurland"]],
    { graine: 7753, droit: [60, 380], rayon: [70, 340], angle: [18, 80], capMax: 70, rayonGauche: 120 }, { profil: "moyenne" });
  return r;
}
// Dolomites : le tour du massif de la Sella, quatre cols en 60 km (environ 1 650 m de D+), lacets numérotés
function routeDolomites() {
  const etapes = [
    ["p", 1500, 0.4], ["c", "Passo Campolongo", 5800, 5.2], ["p", 600, 0], ["p", 3900, -6.9], ["p", 1100, 0],
    ["c", "Passo Pordoi", 9400, 6.8], ["p", 900, 0], ["p", 8000, -6.5], ["p", 1000, 0],
    ["c", "Passo Sella", 5500, 7.9], ["p", 700, 0], ["p", 4300, -6.7], ["p", 900, 0],
    ["c", "Passo Gardena", 6000, 4.4], ["p", 900, 0], ["p", 8800, -6.8], ["p", 700, 0]];
  const p = etapesVersProfil(etapes), r0 = construireRoute("x", profilBoucle(p.base), true, 1540);
  const villes = [[100, 1300, "Corvara"], [11900, 12900, "Arabba"], [31100, 32000, "Canazei"], [58900, 59990, "Corvara"]];
  return routePays("Tour de la Sella", etapes, 1540, villes.map((v) => [v[0], Math.min(v[1], r0.longueur - 10), v[2]]),
    { graine: 9461, droit: [30, 260], rayon: [60, 320], angle: [20, 85], capMax: 75, lacets: zonesLacets(r0, 6.2, 1500) },
    { lacs: [[22400, 23250, 1], [41600, 42350, -1]] });
}
/* =====================================================================
   (v115) Six parcours gravel (tracés inventés, inspirés de vraies régions). La route est un chemin ; les villages sont goudronnés.
   Secteurs : [début, fin, nom, revêtement] (js/gravel.js) ; les secteurs nommés sont chronométrés.
   ===================================================================== */
function routeGravel(nom, etapes, alt, villes, virages, secteurs, extra) {
  const p = etapesVersProfil(etapes), r0 = construireRoute("x", profilBoucle(p.base), true, alt);
  const v = villes.map((q) => [q[0], Math.min(q[1], r0.longueur - 10), q[2]]);
  const sct = secteurs.concat(v.map((q) => [Math.max(0, q[0]), q[1], "", "bitume"])).sort((a, b) => a[0] - b[0]);
  return routePays(nom, etapes, alt, v, virages, Object.assign({ gravel: true, revetement: "gravier", secteurs: sct }, extra || {}));
}
function routeLandes() {
  const g = [0.4, 0.5, -0.5, -0.4, 0.5, -0.5, 0.6, -0.6, 0.3, 0.5, -0.5, -0.3, 0.5, -0.5, 0.4, -0.4, 0.6, -0.6, 0.2, -0.2];
  return routeGravel("Pistes des Landes", g.map((p) => ["p", 2000, p]), 70,
    [[100, 1300, "Sabres"], [19500, 20700, "Luxey"], [38700, 39990, "Sabres"]],
    { graine: 4021, droit: [180, 900], rayon: [60, 300], angle: [15, 80], capMax: 70 },
    [[3800, 5400, "Sables de Commensacq", "sable"], [8800, 11000, "Grave du Platiet", "cailloux"], [11300, 11325, "", "gue"],
     [14200, 14750, "Marais de Lüe", "boue"], [17000, 18200, "Dune du Pas", "sable"], [23500, 26500, "Grande Ligne de Luxey", "gravier"],
     [29800, 30700, "Fondrière du Bos", "boue"], [33500, 34900, "Sables du Moulin", "sable"]]);
}
function routeCausses() {
  return routeGravel("Causses du Larzac", [
    ["p", 3000, 0.3], ["c", "Côte de la Couvertoirade", 2600, 4.8], ["p", 3000, 0.5], ["p", 2800, -5], ["p", 4000, 1], ["c", "Rampe du Caylar", 2200, 5.5],
    ["p", 3500, 0], ["p", 3000, -5.5], ["p", 4000, 1.2], ["c", "Montée de la Salvage", 3000, 4.2], ["p", 3000, 0.3], ["p", 3500, -5],
    ["p", 3500, 1.5], ["c", "Pas du Loup", 1500, 6.5], ["p", 4000, -1.5], ["p", 3000, -4], ["p", 4900, 0.6]
  ], 760, [[100, 1300, "Sainte-Eulalie"], [26000, 27000, "La Couvertoirade"], [53400, 54490, "Sainte-Eulalie"]],
    { graine: 1207, droit: [60, 380], rayon: [45, 220], angle: [20, 90], capMax: 80 },
    [[6200, 8200, "Chemin des Brebis", "cailloux"], [11700, 13200, "Draille des Jasses", "gravier"], [18600, 20400, "Pierrier du Rajal", "cailloux"],
     [29800, 31000, "Terres rouges", "boue"], [34200, 36400, "Lapiaz de Montredon", "cailloux"], [43800, 45600, "Draille de Saint-Michel", "gravier"], [49000, 50300, "Descente des Buis", "cailloux"]],
    { brebis: true });
}
function routeKansas() {
  const g = [1.6, 2.6, 2, 2.4, 1.8, 2.8, 2.2, 1.7, 2.5, 2.1, 1.9, 2.7, 2.3, 1.6, 2.6, 2, 2.4, 2.2, 1.8, 2.4];
  const etapes = []; for (const p of g) etapes.push(["p", 2500, p], ["p", 2500, -p]);
  return routeGravel("Grandes Plaines du Kansas", etapes, 380,
    [[100, 1400, "Emporia"], [37800, 39000, "Madison"], [70200, 71300, "Council Grove"], [98600, 99990, "Emporia"]],
    { graine: 5566, droit: [700, 1900], rayon: [18, 40], angle: [82, 92], capMax: 95 },
    [[9000, 12500, "Teter Hill", "cailloux"], [20500, 24500, "Ligne sans fin", "gravier"], [30000, 31200, "Gumbo de Madison", "boue"], [31600, 31625, "", "gue"],
     [45000, 49000, "Little Egypt", "cailloux"], [58000, 60000, "Sables de la Cottonwood", "sable"], [78000, 82500, "Flint Hills", "cailloux"], [90000, 93000, "Dernière ligne droite", "gravier"]]);
}
function routeGerone() {
  return routeGravel("Chemins de Gérone", [
    ["p", 3000, 0.4], ["c", "Coll de la Ganga", 4000, 6], ["p", 2000, 0], ["p", 4000, -5.5], ["p", 4000, 1], ["c", "Coll de Santa Pellaia", 5500, 4.2],
    ["p", 2000, 0], ["p", 5000, -4.8], ["p", 4000, 0.6], ["c", "Els Àngels", 4300, 6.8], ["p", 1500, 0.4], ["p", 4600, -6.2],
    ["p", 4000, 0.8], ["c", "Pujada de Rocacorba", 2500, 6.2], ["p", 4000, -4.6], ["p", 3000, 0], ["p", 3000, -1.5]
  ], 90, [[100, 1500, "Gérone"], [21000, 22200, "Madremanya"], [40000, 41000, "Monells"], [58900, 60390, "Gérone"]],
    { graine: 3345, droit: [40, 260], rayon: [30, 180], angle: [25, 100], capMax: 85 },
    [[4300, 6500, "Bois de Quart", "gravier"], [9200, 11000, "Descente de la Ganga", "cailloux"], [15500, 17400, "Argiles de Cassà", "boue"], [24200, 24225, "", "gue"],
     [28500, 30700, "Sauló de la Pera", "sable"], [36800, 39200, "Raidillon des Chênes", "cailloux"], [46500, 48500, "Via Verda", "gravier"], [52000, 53600, "Vignes de Corçà", "cailloux"]],
    { profil: "moyenne" });
}
function routeIslande() {
  return routeGravel("Piste d’Islande", [
    ["p", 3000, 0.3], ["c", "Skarð", 3500, 6.9], ["p", 2000, 0], ["p", 3500, -6.5], ["p", 4000, 0.8], ["c", "Montée du Cratère", 4000, 6.3],
    ["p", 2000, 0], ["p", 4000, -5.8], ["p", 3500, 0.4], ["c", "Hálsinn", 3000, 8], ["p", 2000, 0.5], ["p", 3500, -7.2], ["p", 3000, 0.6], ["p", 4000, -1.2]
  ], 40, [[100, 1100, "Vík"], [22000, 22900, "Kirkjubær"], [43900, 44990, "Vík"]],
    { graine: 7129, droit: [80, 500], rayon: [60, 300], angle: [18, 85], capMax: 75 },
    [[2400, 2430, "", "gue"], [7200, 9400, "Sables noirs", "sable"], [12700, 12730, "", "gue"], [13500, 16200, "Champ de lave", "cailloux"],
     [20000, 20030, "", "gue"], [25600, 27400, "Fond de la Markarfljót", "sable"], [27600, 27640, "", "gue"], [33500, 35600, "Boues de la solfatare", "boue"], [38000, 41000, "Piste de Fjallabak", "cailloux"]],
    { profil: "moyenne", brebis: true });
}
function routeAssietta() {
  return routeGravel("Route de l’Assietta", [
    ["p", 2000, 0.8], ["c", "Colle delle Finestre", 11000, 8.8], ["p", 1000, 0], ["p", 2500, -5], ["c", "Colle dell’Assietta", 3500, 6.5], ["p", 1500, 3],
    ["p", 2000, -4], ["p", 1800, 4.5], ["p", 1800, -3.5], ["c", "Testa dell’Assietta", 2400, 6], ["p", 2000, -2], ["p", 1500, 3.5], ["p", 12000, -8.4], ["p", 2000, -1.5], ["p", 3000, -2.2]
  ], 1250, [[100, 1500, "Meana"], [48500, 49990, "Meana"]],
    { graine: 2718, droit: [30, 240], rayon: [45, 220], angle: [25, 100], capMax: 85 },      // pas de lacets : le terrain se déchirait entre les branches
    [[5200, 8000, "Lacets des Finestre", "gravier"], [10200, 12800, "Sommet des Finestre", "cailloux"], [17000, 19500, "Crête militaire", "cailloux"],
     [23000, 24200, "Névé fondu", "boue"], [26500, 28500, "Fort Gran Serin", "gravier"], [33500, 38000, "Descente des mélèzes", "cailloux"]]);
}
/* (v114) profil d'un parcours pour les filtres de l'accueil : mètres de montée par kilomètre, et dénivelé total */
function profilParcours(r) {
  if (r.profil === "moyenne") return r.profil;   // parcours conçu comme tel (la règle des mètres par km le classerait vallonné)
  const k = r.dplus / Math.max(1, r.longueur / 1000);
  return k < 8 ? "plat" : k < 23 ? "vallonne" : r.dplus >= 1000 ? "haute" : "moyenne";
}
function toursConseilles(route) {
  if (!route || !route.boucle || !(route.longueur > 0) || route.longueur >= 6000) return null;
  return Math.max(10, Math.ceil(40000 / route.longueur));
}
const MONDES_INTEGRES = [
  { id: "longchamp", nom: "Longchamp", gpx: [[48.854169,2.237365,37.6],[48.853788,2.237253,37.6],[48.852911,2.236896,37.0],[48.852482,2.236787,36.4],[48.852167,2.236798,35.9],[48.851925,2.236866,35.5],[48.851805,2.236823,35.3],[48.851684,2.236776,35.1],[48.851572,2.236655,34.9],[48.851533,2.236589,34.9],[48.851413,2.236212,34.5],[48.851414,2.235564,33.8],[48.851451,2.234978,33.3],[48.85153,2.234335,32.6],[48.851651,2.233595,32.1],[48.851804,2.232884,31.7],[48.851985,2.23218,31.4],[48.85221,2.231472,31.0],[48.852385,2.231062,30.9],[48.852597,2.23068,30.9],[48.852858,2.23034,30.8],[48.853234,2.229932,30.7],[48.853822,2.229388,30.5],[48.854123,2.229173,30.3],[48.854573,2.22893,30.1],[48.855336,2.228661,29.8],[48.855642,2.228588,29.8],[48.856277,2.228523,29.9],[48.856728,2.228553,29.9],[48.857318,2.228672,29.8],[48.857593,2.228742,29.8],[48.858124,2.228911,29.7],[48.858909,2.22922,29.6],[48.859738,2.229562,29.8],[48.859757,2.22957,29.8],[48.860658,2.229876,30.1],[48.861218,2.230142,30.3],[48.861376,2.230219,30.4],[48.861963,2.230541,30.7],[48.862125,2.23063,30.8],[48.862564,2.230898,30.9],[48.862929,2.231313,30.9],[48.863111,2.231567,31.0],[48.863443,2.232112,31.0],[48.863625,2.232521,31.0],[48.863677,2.232661,30.9],[48.863804,2.233078,30.6],[48.863884,2.23344,30.3],[48.864,2.23432,29.8],[48.864054,2.235337,29.3],[48.864025,2.235762,29.3],[48.86394,2.236058,29.2],[48.863742,2.236719,29.2],[48.86363,2.236967,29.2],[48.863505,2.237146,29.2],[48.863143,2.237521,29.3],[48.862583,2.237967,30.0],[48.862457,2.238022,30.1],[48.862294,2.238026,30.3],[48.862212,2.23802,30.3],[48.862059,2.237987,30.5],[48.861822,2.237932,30.7],[48.860912,2.237386,30.9],[48.860437,2.237175,30.8],[48.859961,2.237014,30.8],[48.859373,2.236945,31.4],[48.858944,2.236975,31.9],[48.858869,2.236987,32.0],[48.858483,2.237072,32.4],[48.856569,2.237493,36.2],[48.856165,2.237534,36.7],[48.855377,2.237539,36.7],[48.854323,2.23741,36.7],[48.854169,2.237365,36.7]] },
  { id: "villenave", nom: "Villenave d’Ornon", gpx: [[44.756654,-0.572212,27.9],[44.756981,-0.571814,27.9],[44.757618,-0.570876,27.7],[44.758271,-0.569893,27.4],[44.758381,-0.569684,27.3],[44.758435,-0.56949,27.3],[44.758473,-0.569226,27.0],[44.758458,-0.568898,26.7],[44.758433,-0.568605,26.3],[44.758438,-0.568427,26.1],[44.758471,-0.568236,25.9],[44.758693,-0.56763,25.2],[44.75882,-0.567034,24.5],[44.758684,-0.566949,23.9],[44.758274,-0.5666,22.0],[44.75777,-0.566254,19.7],[44.757729,-0.566213,19.5],[44.756982,-0.565459,16.2],[44.756815,-0.565333,15.6],[44.756602,-0.56522,14.9],[44.755816,-0.565052,12.6],[44.75572,-0.565031,12.4],[44.75523,-0.564956,12.8],[44.75465,-0.565024,14.5],[44.753818,-0.565413,17.0],[44.753029,-0.56581,20.1],[44.752642,-0.56617,21.8],[44.752489,-0.566254,22.5],[44.752216,-0.566261,23.5],[44.751664,-0.56615,24.3],[44.751362,-0.566028,24.7],[44.75113,-0.565859,25.0],[44.750755,-0.565525,25.6],[44.750405,-0.565214,26.1],[44.750174,-0.565057,26.4],[44.749564,-0.564774,27.2],[44.74669,-0.563845,31.5],[44.746654,-0.563952,31.6],[44.746219,-0.565205,32.7],[44.746028,-0.565562,33.1],[44.745879,-0.565781,33.3],[44.745669,-0.566006,33.5],[44.745134,-0.566382,34.0],[44.744921,-0.566521,34.2],[44.744474,-0.566817,34.7],[44.744149,-0.567124,35.2],[44.74395,-0.567385,35.5],[44.743791,-0.56768,35.8],[44.743585,-0.568258,36.4],[44.743522,-0.568636,36.8],[44.743414,-0.570422,38.1],[44.743364,-0.570875,38.4],[44.743285,-0.571189,38.6],[44.743224,-0.571427,38.7],[44.744291,-0.572577,36.2],[44.745427,-0.573816,32.4],[44.745644,-0.574061,31.6],[44.746756,-0.575255,27.1],[44.747019,-0.575612,26.0],[44.747234,-0.575904,25.0],[44.747335,-0.575985,24.6],[44.747498,-0.57602,24.1],[44.748119,-0.576059,22.3],[44.748376,-0.57595,21.5],[44.74848,-0.575866,21.2],[44.748601,-0.575716,20.7],[44.74872,-0.57553,20.2],[44.748884,-0.575179,19.3],[44.749611,-0.573093,17.4],[44.749723,-0.572907,17.2],[44.749785,-0.57285,17.1],[44.750123,-0.572708,16.6],[44.750338,-0.572727,16.3],[44.751571,-0.573362,14.4],[44.751657,-0.573406,14.4],[44.751954,-0.573531,14.2],[44.752202,-0.573535,14.0],[44.752674,-0.573057,13.7],[44.753271,-0.572799,13.6],[44.753515,-0.57261,13.8],[44.753722,-0.572181,14.1],[44.754015,-0.571786,14.5],[44.754381,-0.571477,14.9],[44.754654,-0.571403,15.0],[44.755119,-0.571485,15.0],[44.75537,-0.571555,15.0],[44.75538,-0.571561,15.0],[44.755745,-0.571798,15.0],[44.755915,-0.571875,15.0],[44.756267,-0.572034,15.0],[44.756476,-0.572219,15.0],[44.756563,-0.57215,15.0],[44.756654,-0.572212,15.0]] },
  { id: "ventoux", nom: "Mont Ventoux par Bédoin", grandeMontee: "Mont Ventoux depuis Bédoin", gpx: [[44.125268,5.180729,309.9],[44.125089,5.181582,309.9],[44.125073,5.181649,309.9],[44.124967,5.182116,310.1],[44.124902,5.182392,310.4],[44.124871,5.182528,310.5],[44.124772,5.182949,310.9],[44.124552,5.183926,311.9],[44.124541,5.183979,312.0],[44.124105,5.185938,315.3],[44.124062,5.186131,315.7],[44.123955,5.186600,316.5],[44.123920,5.186754,316.9],[44.123807,5.187248,318.6],[44.123780,5.187368,319.0],[44.123485,5.188656,323.4],[44.123423,5.188852,324.1],[44.123268,5.189172,325.2],[44.122859,5.189516,326.7],[44.122657,5.189684,327.5],[44.122253,5.190052,329.0],[44.122123,5.190275,329.6],[44.121894,5.190804,330.9],[44.121537,5.191668,332.4],[44.120897,5.193871,336.7],[44.120547,5.195102,339.6],[44.120379,5.195575,340.9],[44.120246,5.195937,342.0],[44.119968,5.196658,344.1],[44.119782,5.197022,345.2],[44.119035,5.198511,350.2],[44.118754,5.199110,352.1],[44.118598,5.199564,353.5],[44.118443,5.200106,355.3],[44.118452,5.200255,355.7],[44.118542,5.200410,356.3],[44.119144,5.200775,359.1],[44.119430,5.201022,360.5],[44.119701,5.201394,362.3],[44.119824,5.201655,363.4],[44.119886,5.202045,364.8],[44.119944,5.202675,367.1],[44.119998,5.203258,369.1],[44.120151,5.205107,374.8],[44.120154,5.205634,376.4],[44.120108,5.206400,378.5],[44.119900,5.208488,384.1],[44.119884,5.208789,385.2],[44.119926,5.209296,387.2],[44.120231,5.211100,394.5],[44.120355,5.211634,397.0],[44.120525,5.212037,399.1],[44.121169,5.213273,405.9],[44.121829,5.214567,412.8],[44.122192,5.215729,419.0],[44.122211,5.215918,420.0],[44.122182,5.216232,421.7],[44.121763,5.217759,430.1],[44.121396,5.219055,437.0],[44.121196,5.219685,440.3],[44.120628,5.221194,447.2],[44.120457,5.221707,449.5],[44.120266,5.222510,452.8],[44.120269,5.222771,453.9],[44.120295,5.222957,454.6],[44.120323,5.223114,455.2],[44.120349,5.223262,455.8],[44.120383,5.223438,456.6],[44.120503,5.224069,459.1],[44.120527,5.224277,460.0],[44.120523,5.224515,460.9],[44.120497,5.224793,462.1],[44.120480,5.224924,462.7],[44.120462,5.225070,463.3],[44.120434,5.225288,464.3],[44.120245,5.226798,470.9],[44.120198,5.227379,473.9],[44.120238,5.227966,477.1],[44.120260,5.228135,478.1],[44.120383,5.228980,482.8],[44.120412,5.229180,483.9],[44.120519,5.229929,488.1],[44.120526,5.230206,489.6],[44.120461,5.230515,491.3],[44.120334,5.230741,492.9],[44.120275,5.230826,493.5],[44.119999,5.231188,496.4],[44.119604,5.231720,499.8],[44.118130,5.233716,508.5],[44.118027,5.233893,509.0],[44.117979,5.234038,509.4],[44.117874,5.234558,510.8],[44.117821,5.234707,511.2],[44.117485,5.235212,512.9],[44.117438,5.235374,513.4],[44.117440,5.235693,514.5],[44.117554,5.236587,517.4],[44.117504,5.237049,519.0],[44.117379,5.237847,521.5],[44.117292,5.238221,522.6],[44.117158,5.238471,523.4],[44.115890,5.240055,530.1],[44.115652,5.240207,531.2],[44.115372,5.240260,532.5],[44.115221,5.240273,533.2],[44.114984,5.240293,534.3],[44.114832,5.240265,534.9],[44.114722,5.240203,535.5],[44.114512,5.239996,537.0],[44.114353,5.239882,538.2],[44.114061,5.239744,540.2],[44.113663,5.239669,542.8],[44.113540,5.239709,543.6],[44.113490,5.239807,544.2],[44.113499,5.239859,544.4],[44.113548,5.239916,544.9],[44.113918,5.240124,547.5],[44.114096,5.240292,549.4],[44.115025,5.241569,561.4],[44.115276,5.241785,564.1],[44.115802,5.242148,570.3],[44.115980,5.242336,572.6],[44.116093,5.242501,574.3],[44.116123,5.242655,575.5],[44.116090,5.242802,576.7],[44.115632,5.243549,584.2],[44.115457,5.243895,587.8],[44.115433,5.244069,589.3],[44.115443,5.244192,590.3],[44.115542,5.244436,592.7],[44.115645,5.244563,594.3],[44.117857,5.247073,627.7],[44.118395,5.247433,635.2],[44.118498,5.247520,636.7],[44.118743,5.247819,640.7],[44.118850,5.247919,642.4],[44.118969,5.247967,643.9],[44.119486,5.248112,650.6],[44.119755,5.248375,654.8],[44.119997,5.248532,658.2],[44.120225,5.248640,661.3],[44.120333,5.248654,662.7],[44.120551,5.248627,665.5],[44.120728,5.248732,668.0],[44.121009,5.248763,671.4],[44.121125,5.248849,672.8],[44.121183,5.248928,673.7],[44.121313,5.249279,676.8],[44.121390,5.249367,677.8],[44.121503,5.249373,679.1],[44.121905,5.249151,683.7],[44.121982,5.249140,684.6],[44.122070,5.249149,685.5],[44.122217,5.249246,687.3],[44.124626,5.253378,726.5],[44.124670,5.253528,727.7],[44.124688,5.253691,728.9],[44.124649,5.255033,738.6],[44.124662,5.255443,741.6],[44.124760,5.256017,746.0],[44.125114,5.257517,758.4],[44.125148,5.257849,761.0],[44.125105,5.258102,763.1],[44.125053,5.258232,764.3],[44.124495,5.258999,772.2],[44.124429,5.259110,773.2],[44.124370,5.259317,774.8],[44.124296,5.260601,784.1],[44.124321,5.260804,785.6],[44.124374,5.260997,787.0],[44.124526,5.261363,790.0],[44.124561,5.261513,791.2],[44.124576,5.261633,792.0],[44.124556,5.261892,793.9],[44.124325,5.263009,802.6],[44.124255,5.263696,808.8],[44.124192,5.263970,811.4],[44.124003,5.264468,816.4],[44.123949,5.264725,818.8],[44.123959,5.264897,820.3],[44.123994,5.265035,821.7],[44.124351,5.265879,830.5],[44.124463,5.266034,832.6],[44.124578,5.266136,834.3],[44.124778,5.266389,837.7],[44.124845,5.266515,839.1],[44.125266,5.267664,850.6],[44.125674,5.268384,858.6],[44.125937,5.269175,866.1],[44.126027,5.269435,868.5],[44.126096,5.269652,870.4],[44.126200,5.270245,875.1],[44.126480,5.271003,881.8],[44.126521,5.271167,883.2],[44.126657,5.273098,898.3],[44.126619,5.273447,901.0],[44.126560,5.273641,902.6],[44.125792,5.275577,919.8],[44.125714,5.275905,922.5],[44.125709,5.276082,923.9],[44.125722,5.276260,925.3],[44.126121,5.278079,937.2],[44.126168,5.278227,938.2],[44.126231,5.278325,939.0],[44.126446,5.278546,941.3],[44.126528,5.278751,943.0],[44.126548,5.278886,944.0],[44.126569,5.280263,954.1],[44.126590,5.280485,955.7],[44.126637,5.280674,957.2],[44.127000,5.281693,964.9],[44.127049,5.281976,966.8],[44.127007,5.282506,970.3],[44.126938,5.282985,973.5],[44.126928,5.283269,975.4],[44.126945,5.283406,976.3],[44.127054,5.283606,977.3],[44.127268,5.283749,978.6],[44.127395,5.283780,979.4],[44.127515,5.283761,980.0],[44.127761,5.283657,981.5],[44.127955,5.283641,982.6],[44.128417,5.283739,985.2],[44.128634,5.283704,986.5],[44.128709,5.283720,987.2],[44.128744,5.283760,987.6],[44.128756,5.283863,988.2],[44.128732,5.283911,988.6],[44.128498,5.284065,990.9],[44.128453,5.284146,991.5],[44.128439,5.284253,992.2],[44.128451,5.284362,992.9],[44.128488,5.284445,993.5],[44.128747,5.284887,997.1],[44.128862,5.285167,999.1],[44.128913,5.285936,1004.5],[44.128974,5.286213,1006.8],[44.129326,5.286778,1012.7],[44.129557,5.287294,1017.6],[44.129588,5.287582,1019.9],[44.129564,5.287981,1023.1],[44.129590,5.288146,1024.6],[44.129720,5.288322,1026.7],[44.130419,5.288849,1036.1],[44.130594,5.289056,1038.8],[44.130712,5.289346,1041.6],[44.130937,5.290175,1049.6],[44.131011,5.290372,1051.7],[44.131527,5.291277,1062.4],[44.132152,5.292909,1079.4],[44.132837,5.294304,1095.0],[44.133331,5.295082,1104.5],[44.134338,5.297261,1127.0],[44.134405,5.297431,1128.6],[44.134512,5.297900,1132.7],[44.134724,5.300063,1148.6],[44.134754,5.300394,1151.0],[44.134835,5.300883,1154.1],[44.134923,5.301135,1155.7],[44.135754,5.302605,1166.6],[44.135872,5.302900,1168.7],[44.135898,5.303056,1169.7],[44.135877,5.303341,1171.6],[44.135521,5.305235,1184.2],[44.135475,5.305683,1187.3],[44.135486,5.305961,1189.3],[44.135542,5.306262,1191.4],[44.135680,5.306663,1194.5],[44.135957,5.307192,1199.0],[44.136248,5.307616,1203.3],[44.137393,5.309087,1219.2],[44.137561,5.309374,1222.0],[44.137673,5.309630,1224.3],[44.138139,5.310944,1235.4],[44.138161,5.311126,1236.8],[44.138129,5.311688,1241.3],[44.138155,5.311848,1242.6],[44.138357,5.312586,1248.9],[44.138497,5.313634,1257.3],[44.138608,5.313992,1259.9],[44.139010,5.314824,1266.6],[44.139642,5.315810,1275.4],[44.140514,5.316983,1286.4],[44.140846,5.317530,1291.1],[44.141083,5.317863,1294.3],[44.141247,5.318049,1296.3],[44.141494,5.318293,1299.1],[44.141719,5.318462,1301.5],[44.141881,5.318472,1303.0],[44.142248,5.318395,1306.5],[44.142325,5.318409,1307.3],[44.142594,5.318551,1310.6],[44.142761,5.318561,1312.5],[44.142954,5.318443,1315.0],[44.143513,5.317997,1322.3],[44.143909,5.317589,1327.9],[44.144000,5.317522,1329.1],[44.144204,5.317442,1331.5],[44.144716,5.317413,1337.3],[44.145564,5.317608,1347.1],[44.145785,5.317700,1348.8],[44.145893,5.317669,1349.5],[44.145908,5.317544,1350.0],[44.145880,5.317474,1350.4],[44.145646,5.317054,1352.6],[44.145470,5.316704,1354.5],[44.145445,5.316571,1355.1],[44.145480,5.316393,1355.9],[44.145590,5.316189,1357.0],[44.146036,5.315380,1362.5],[44.146121,5.315290,1363.4],[44.146278,5.315244,1364.7],[44.146488,5.315275,1366.5],[44.146887,5.315389,1370.0],[44.147022,5.315458,1371.2],[44.147140,5.315554,1372.4],[44.147339,5.315824,1374.8],[44.147496,5.315976,1376.6],[44.147782,5.316088,1379.4],[44.148040,5.316171,1382.0],[44.148327,5.316333,1384.9],[44.149102,5.316819,1392.9],[44.149922,5.317394,1401.4],[44.150726,5.317747,1408.5],[44.151116,5.318062,1411.0],[44.151727,5.318676,1415.1],[44.151891,5.318820,1416.1],[44.151970,5.318863,1416.6],[44.152034,5.318861,1416.9],[44.152129,5.318791,1417.4],[44.152202,5.318687,1417.7],[44.152226,5.318554,1418.0],[44.152223,5.318399,1418.3],[44.151911,5.317340,1420.8],[44.151566,5.316431,1423.7],[44.151184,5.315001,1433.7],[44.150955,5.314550,1437.3],[44.150907,5.314402,1438.4],[44.150896,5.314264,1439.3],[44.150921,5.314135,1440.3],[44.150978,5.314005,1441.5],[44.151084,5.313860,1443.0],[44.151367,5.313594,1446.6],[44.151539,5.313485,1448.6],[44.151630,5.313478,1449.6],[44.152277,5.313610,1456.4],[44.152477,5.313716,1458.6],[44.152583,5.313805,1459.7],[44.152974,5.314288,1464.4],[44.153214,5.314467,1466.8],[44.153792,5.314746,1472.3],[44.154772,5.315431,1478.6],[44.154844,5.315446,1479.0],[44.154936,5.315410,1479.5],[44.154981,5.315320,1479.9],[44.154975,5.315240,1480.1],[44.154835,5.314912,1481.5],[44.154781,5.314601,1482.7],[44.154793,5.313885,1485.3],[44.154859,5.312948,1488.9],[44.154910,5.312580,1490.3],[44.154997,5.312367,1491.2],[44.155115,5.312237,1492.0],[44.155240,5.312188,1492.7],[44.155450,5.312211,1494.6],[44.156057,5.312647,1500.6],[44.157115,5.313151,1509.2],[44.157479,5.313435,1510.4],[44.157550,5.313458,1510.6],[44.157693,5.313427,1511.1],[44.157798,5.313266,1511.5],[44.157817,5.313071,1512.0],[44.157783,5.312208,1513.8],[44.157528,5.311507,1517.9],[44.157429,5.311028,1520.5],[44.157401,5.310758,1522.0],[44.157435,5.310223,1524.8],[44.157559,5.309597,1528.8],[44.157720,5.309123,1533.0],[44.157835,5.308878,1535.4],[44.158135,5.308513,1539.9],[44.158309,5.308377,1542.1],[44.158679,5.308190,1546.6],[44.158860,5.308133,1548.2],[44.159223,5.308104,1550.6],[44.160080,5.308217,1556.5],[44.160203,5.308176,1557.4],[44.160271,5.308071,1558.1],[44.160264,5.307861,1559.1],[44.160233,5.307762,1559.6],[44.159999,5.307264,1562.2],[44.159843,5.306744,1564.6],[44.159653,5.305804,1568.7],[44.159613,5.305440,1570.3],[44.159644,5.305042,1572.7],[44.160021,5.303258,1583.8],[44.160381,5.302274,1590.8],[44.160584,5.301757,1594.5],[44.160724,5.301494,1596.6],[44.160894,5.301276,1598.6],[44.161288,5.300923,1603.0],[44.161635,5.300728,1606.8],[44.161819,5.300751,1608.7],[44.161973,5.300913,1610.7],[44.162672,5.302203,1620.9],[44.162905,5.302495,1622.4],[44.163044,5.302529,1623.1],[44.163244,5.302444,1624.0],[44.163689,5.302129,1626.4],[44.163897,5.301889,1627.7],[44.163998,5.301670,1628.6],[44.164498,5.300187,1635.1],[44.165046,5.298942,1643.2],[44.165138,5.298628,1645.7],[44.165338,5.297661,1652.8],[44.165444,5.297297,1655.6],[44.165511,5.297166,1656.8],[44.165765,5.296868,1660.2],[44.166976,5.296080,1673.9],[44.167470,5.295579,1678.3],[44.167628,5.295284,1680.1],[44.167675,5.295082,1681.2],[44.167638,5.294782,1682.7],[44.167192,5.293770,1689.5],[44.167132,5.293606,1690.9],[44.167078,5.293358,1692.8],[44.167054,5.293066,1695.0],[44.167079,5.292774,1697.1],[44.167155,5.292510,1699.3],[44.167219,5.292376,1700.4],[44.167375,5.292122,1702.9],[44.167626,5.291891,1706.1],[44.169306,5.291188,1725.5],[44.169401,5.291108,1726.3],[44.169441,5.291031,1726.8],[44.169448,5.290883,1727.7],[44.169390,5.290720,1728.7],[44.168887,5.290153,1733.6],[44.168751,5.289962,1735.1],[44.168668,5.289753,1736.4],[44.168618,5.289531,1737.7],[44.168598,5.289178,1739.7],[44.168679,5.288413,1744.9],[44.168753,5.288013,1747.6],[44.168871,5.287594,1750.6],[44.169020,5.287157,1753.9],[44.169255,5.286623,1758.2],[44.169448,5.286308,1761.1],[44.169641,5.286053,1763.7],[44.169911,5.285770,1767.1],[44.170486,5.285263,1773.8],[44.170701,5.285017,1776.6],[44.171007,5.284582,1781.0],[44.171246,5.284398,1783.7],[44.171534,5.284282,1786.7],[44.171732,5.284240,1788.7],[44.173689,5.283928,1811.2],[44.174006,5.283837,1814.9],[44.174164,5.283746,1816.9],[44.174229,5.283596,1818.3],[44.174244,5.283351,1820.3],[44.174181,5.282891,1824.2],[44.173768,5.280764,1842.0],[44.173663,5.280490,1844.5],[44.173111,5.279384,1854.8],[44.173019,5.279159,1856.4],[44.172964,5.278904,1858.0],[44.172968,5.278412,1860.9],[44.172981,5.278284,1861.7],[44.173008,5.278107,1862.8],[44.173023,5.278048,1863.2],[44.173300,5.277316,1868.2],[44.173353,5.277093,1869.1],[44.173386,5.277038,1869.4],[44.173455,5.277026,1869.7],[44.173498,5.277120,1870.1],[44.173508,5.277238,1870.6],[44.173498,5.278085,1873.6],[44.173502,5.278403,1874.8],[44.173516,5.278605,1875.5],[44.173605,5.278863,1876.6],[44.173629,5.278904,1876.7],[44.173928,5.279273,1877.1],[44.174231,5.279556,1876.5],[44.174315,5.279656,1876.3],[44.174401,5.279711,1876.2],[44.174765,5.280420,1875.3],[44.174834,5.280487,1875.1],[44.174933,5.280476,1875.0],[44.175028,5.280326,1874.8],[44.175132,5.279888,1872.7],[44.175218,5.279378,1870.2],[44.175247,5.279010,1868.5],[44.175177,5.278367,1865.5],[44.175108,5.278068,1864.0],[44.175042,5.277888,1863.1],[44.174788,5.277462,1859.4],[44.174261,5.276920,1853.3],[44.174125,5.276713,1851.4],[44.173694,5.275706,1843.8],[44.173547,5.275288,1840.8],[44.173509,5.274989,1838.9],[44.173532,5.273941,1832.3],[44.173467,5.272586,1827.0],[44.173509,5.272457,1826.6],[44.173674,5.272380,1825.8],[44.173772,5.272419,1825.3],[44.173858,5.272572,1824.7],[44.173864,5.272766,1824.0],[44.173803,5.273185,1822.6],[44.173818,5.274490,1817.1],[44.173863,5.274762,1815.9],[44.173911,5.274912,1815.1],[44.174055,5.275156,1813.8],[44.174549,5.275790,1807.6],[44.174695,5.275938,1805.2],[44.174899,5.276072,1802.2],[44.175372,5.276173,1795.9],[44.175810,5.276342,1789.9],[44.176103,5.276522,1786.5],[44.176385,5.276743,1784.1],[44.176597,5.277012,1782.0],[44.176693,5.277189,1780.8],[44.177098,5.278192,1774.8],[44.177252,5.278679,1771.0],[44.177415,5.279649,1763.5],[44.177411,5.279967,1761.1],[44.177369,5.280263,1758.9],[44.177414,5.280379,1757.9],[44.177453,5.280410,1757.4],[44.177546,5.280383,1756.4],[44.177581,5.280297,1755.7],[44.177580,5.279965,1752.5],[44.177668,5.279182,1744.9],[44.177751,5.277372,1728.2],[44.177698,5.276732,1723.1],[44.177539,5.275995,1717.1],[44.177330,5.275405,1711.9],[44.177178,5.275131,1710.2],[44.177021,5.274908,1708.7],[44.176922,5.274795,1707.8],[44.176703,5.274625,1706.2],[44.176265,5.274446,1703.1],[44.176124,5.274334,1702.0],[44.176079,5.274243,1701.5],[44.176072,5.274155,1701.1],[44.176112,5.274041,1700.4],[44.176459,5.273261,1694.9],[44.176563,5.273098,1693.5],[44.176737,5.272896,1691.5],[44.177095,5.272622,1687.9],[44.177201,5.272416,1686.3],[44.177247,5.272212,1685.0],[44.177322,5.271538,1680.4],[44.177500,5.270619,1674.0],[44.177631,5.269239,1664.4],[44.177677,5.268336,1657.7],[44.177691,5.266951,1647.5],[44.177598,5.265985,1640.5],[44.177756,5.265442,1636.3],[44.177830,5.264906,1632.4],[44.177850,5.264531,1629.5],[44.177867,5.263309,1619.2],[44.177820,5.262198,1609.7],[44.177884,5.261295,1603.2],[44.177899,5.260892,1600.4],[44.177873,5.259952,1593.7],[44.177845,5.259627,1591.4],[44.177727,5.259238,1588.5],[44.177699,5.258993,1586.8],[44.177855,5.258581,1583.5],[44.177954,5.258181,1580.6],[44.177996,5.257665,1577.0],[44.178004,5.257268,1574.3],[44.177960,5.256505,1571.4],[44.177929,5.256287,1570.6],[44.177879,5.256090,1569.8],[44.177692,5.255581,1567.8],[44.177670,5.255439,1567.3],[44.177686,5.255225,1566.5],[44.177813,5.254592,1564.4],[44.177739,5.253301,1561.2],[44.177627,5.251992,1557.4],[44.177581,5.251010,1553.6],[44.177510,5.250368,1551.1],[44.177393,5.249601,1547.6],[44.177289,5.249086,1544.4],[44.176842,5.247317,1533.4],[44.176776,5.247123,1532.1],[44.176600,5.246822,1529.8],[44.176597,5.246743,1529.3],[44.176637,5.246653,1528.7],[44.176702,5.246644,1528.2],[44.176766,5.246717,1527.5],[44.176830,5.246920,1526.1],[44.176924,5.247112,1524.8],[44.177393,5.247771,1519.1],[44.178271,5.249173,1504.9],[44.178578,5.249806,1499.1],[44.178933,5.250666,1492.1],[44.178984,5.250855,1490.7],[44.179007,5.251196,1488.3],[44.178989,5.251394,1486.9],[44.178894,5.251848,1483.6],[44.178898,5.251960,1482.8],[44.178930,5.252078,1481.7],[44.179065,5.252372,1478.3],[44.179122,5.252571,1476.2],[44.179282,5.253419,1467.6],[44.179340,5.253614,1465.5],[44.179493,5.253996,1461.3],[44.179727,5.254813,1453.7],[44.179810,5.254996,1451.9],[44.179906,5.255097,1450.6],[44.180435,5.255463,1444.1],[44.180629,5.255635,1441.5],[44.180720,5.255732,1440.2],[44.180825,5.255931,1438.3],[44.180888,5.256186,1437.7],[44.180903,5.256478,1437.3],[44.180885,5.257248,1436.1],[44.180904,5.258287,1434.4],[44.180924,5.258412,1434.2],[44.180982,5.258481,1434.0],[44.181017,5.258484,1433.9],[44.181089,5.258433,1433.7],[44.181117,5.258243,1433.2],[44.181137,5.257657,1432.0],[44.181118,5.256642,1429.7],[44.181087,5.255832,1428.7],[44.181074,5.255562,1428.6],[44.181097,5.255370,1428.6],[44.181117,5.255362,1428.6],[44.181157,5.255291,1428.6],[44.181152,5.255230,1428.6],[44.181142,5.255208,1428.6],[44.181113,5.255177,1428.6],[44.180998,5.255016,1428.5],[44.180888,5.254954,1428.5],[44.180440,5.254771,1428.4],[44.180316,5.254700,1428.4],[44.180205,5.254580,1428.4],[44.180090,5.254283,1428.0],[44.179847,5.253386,1427.0],[44.179834,5.253249,1426.8],[44.179824,5.252727,1426.3],[44.179845,5.252192,1425.7],[44.179944,5.251974,1424.8],[44.180213,5.251721,1423.2],[44.180336,5.251497,1422.2],[44.180388,5.251141,1420.8],[44.180434,5.250406,1418.1],[44.180534,5.249827,1416.0],[44.180543,5.249480,1414.7],[44.180494,5.249027,1413.0],[44.180395,5.248502,1411.0],[44.180289,5.248163,1409.7],[44.180058,5.247599,1407.3],[44.179911,5.247299,1405.7],[44.179440,5.246485,1401.1],[44.179205,5.246191,1399.1],[44.178728,5.245744,1395.5],[44.178568,5.245533,1394.0],[44.178472,5.245251,1392.5],[44.178450,5.244401,1388.3],[44.178367,5.243969,1386.2],[44.178071,5.243039,1381.7],[44.177783,5.242340,1378.5],[44.177658,5.242094,1377.3],[44.177378,5.241700,1375.0],[44.176472,5.240825,1365.8],[44.176420,5.240597,1364.2],[44.176429,5.240435,1363.1],[44.176562,5.239828,1359.0],[44.176888,5.238945,1350.3],[44.176898,5.238720,1348.1],[44.176875,5.238524,1346.3],[44.176743,5.238075,1341.7],[44.176411,5.237323,1333.6],[44.176206,5.236953,1330.7],[44.175613,5.236072,1323.2],[44.175472,5.235733,1320.8],[44.175452,5.235485,1319.2],[44.175469,5.235352,1318.4],[44.175643,5.234806,1312.4],[44.175691,5.234547,1309.8],[44.175669,5.233239,1296.8],[44.175330,5.231638,1281.2],[44.175002,5.230753,1272.0],[44.174398,5.229645,1259.6],[44.173910,5.228572,1248.4],[44.173731,5.228107,1243.7],[44.173518,5.227475,1237.6],[44.173415,5.227093,1234.0],[44.172901,5.224910,1215.1],[44.172334,5.223602,1203.0],[44.171870,5.222221,1191.2],[44.171562,5.221466,1184.8],[44.171266,5.220788,1179.3],[44.171255,5.220712,1178.8],[44.171288,5.220602,1178.0],[44.171360,5.220564,1177.2],[44.171411,5.220593,1176.7],[44.171743,5.221067,1172.2],[44.172086,5.221380,1167.7],[44.172447,5.221644,1162.4],[44.172765,5.221694,1158.3],[44.173231,5.221718,1152.3],[44.173297,5.221681,1151.4],[44.173371,5.221584,1150.0],[44.173422,5.221446,1148.6],[44.173463,5.221211,1146.3],[44.173462,5.221062,1144.7],[44.173430,5.220930,1143.1],[44.173239,5.220627,1138.7],[44.173131,5.220389,1135.6],[44.173113,5.220263,1134.2],[44.173143,5.219333,1123.9],[44.173233,5.218552,1115.9],[44.173341,5.218152,1112.0],[44.173803,5.217338,1102.7],[44.173856,5.217094,1100.4],[44.173834,5.216854,1098.2],[44.173779,5.216610,1095.9],[44.172961,5.213750,1065.1],[44.172638,5.212441,1051.4],[44.172572,5.212053,1047.4],[44.172536,5.211420,1041.3],[44.172473,5.210870,1036.0],[44.172322,5.210138,1028.8],[44.172054,5.208625,1014.8],[44.171696,5.207233,1002.3],[44.171411,5.206310,994.6],[44.171182,5.205687,989.3],[44.170758,5.204836,981.8],[44.170652,5.204519,979.8],[44.170620,5.204177,977.9],[44.170650,5.203828,975.9],[44.170911,5.202929,970.4],[44.170947,5.202735,969.3],[44.170965,5.202507,968.0],[44.170959,5.202300,966.9],[44.170901,5.202022,965.3],[44.170803,5.201816,964.0],[44.170681,5.201624,962.5],[44.170526,5.201471,961.1],[44.169576,5.201014,953.2],[44.169266,5.200730,949.7],[44.168979,5.200320,945.9],[44.168846,5.200069,943.8],[44.168705,5.199695,941.0],[44.168656,5.199471,939.4],[44.168606,5.199059,937.0],[44.168611,5.198906,936.2],[44.168660,5.198664,935.1],[44.168773,5.198416,933.7],[44.169109,5.197893,930.4],[44.169672,5.196937,924.8],[44.169726,5.196805,924.2],[44.169765,5.196567,923.2],[44.169759,5.196462,922.8],[44.169701,5.196275,922.0],[44.169597,5.196125,921.1],[44.169324,5.195888,919.3],[44.168925,5.195638,916.8],[44.168134,5.195301,911.8],[44.166823,5.194701,903.5],[44.166572,5.194488,901.9],[44.166508,5.194365,901.2],[44.166469,5.194253,900.7],[44.166457,5.193988,899.6],[44.166543,5.193661,898.2],[44.167024,5.192442,893.2],[44.167185,5.192157,892.1],[44.167325,5.192034,891.4],[44.167524,5.191916,890.5],[44.168489,5.191653,886.0],[44.169048,5.191386,881.8],[44.169240,5.191230,880.3],[44.169342,5.191050,879.1],[44.169370,5.190933,878.5],[44.169372,5.190859,878.1],[44.169338,5.190694,877.3],[44.169248,5.190538,876.3],[44.168915,5.190131,873.0],[44.168367,5.189536,867.5],[44.168267,5.189396,866.4],[44.168172,5.189126,864.7],[44.168173,5.188884,863.4],[44.168243,5.188656,862.0],[44.168697,5.187705,856.5],[44.168953,5.187087,853.2],[44.168970,5.186746,851.6],[44.168940,5.186593,850.9],[44.168866,5.186416,850.0],[44.168396,5.185720,846.0],[44.168238,5.185376,844.3],[44.168014,5.184303,839.7],[44.167952,5.183786,838.2],[44.167854,5.183276,837.0],[44.167719,5.182758,835.8],[44.167405,5.181963,833.8],[44.167322,5.181765,833.3],[44.166807,5.180532,827.7],[44.166769,5.180337,826.9],[44.166760,5.180132,826.1],[44.166781,5.179896,825.2],[44.167028,5.178544,816.3],[44.167110,5.178262,814.0],[44.167356,5.177712,809.2],[44.167496,5.177229,805.3],[44.167533,5.176822,802.0],[44.167532,5.176602,800.3],[44.167501,5.176389,798.5],[44.167229,5.175516,790.9],[44.167171,5.174591,783.5],[44.167156,5.173983,779.3],[44.167172,5.171406,762.7],[44.167253,5.170281,756.8],[44.167270,5.169980,755.2],[44.167268,5.169781,754.2],[44.167206,5.169380,752.3],[44.167014,5.168692,748.9],[44.166743,5.168047,745.5],[44.166413,5.167387,741.7],[44.166309,5.167106,739.9],[44.166177,5.166551,736.7],[44.166035,5.165693,731.9],[44.165856,5.164052,725.3],[44.165730,5.163494,723.4],[44.165622,5.163203,722.3],[44.165464,5.162913,721.2],[44.165199,5.162535,718.8],[44.165031,5.162237,716.9],[44.164906,5.161836,714.8],[44.164734,5.160776,709.4],[44.164510,5.160121,706.0],[44.164318,5.159752,703.9],[44.164111,5.159480,702.1],[44.164015,5.159421,701.4],[44.163784,5.159356,699.9],[44.163444,5.159314,697.7],[44.163222,5.159233,696.3],[44.162763,5.158906,693.6],[44.162534,5.158660,692.1],[44.162450,5.158277,690.6],[44.162380,5.157343,687.2],[44.162335,5.156931,685.9],[44.162269,5.156582,684.8],[44.162064,5.155934,682.6],[44.161940,5.155628,681.5],[44.161784,5.155337,680.4],[44.161689,5.155219,679.8],[44.160757,5.154405,674.8],[44.160298,5.154071,672.4],[44.159842,5.154050,669.4],[44.159458,5.153957,666.2],[44.158917,5.154070,661.8],[44.158758,5.153987,660.4],[44.158626,5.153827,658.9],[44.158424,5.153357,655.6],[44.158220,5.153055,652.8],[44.157879,5.152665,648.7],[44.157643,5.152263,645.2],[44.157565,5.152087,643.8],[44.157233,5.150966,635.0],[44.157208,5.150667,632.7],[44.157263,5.149998,627.5],[44.157186,5.149458,623.2],[44.157123,5.149227,621.3],[44.156888,5.148724,617.0],[44.156748,5.148502,614.9],[44.156632,5.148359,613.4],[44.156478,5.148226,611.6],[44.155972,5.147740,605.6],[44.155932,5.147660,604.9],[44.155937,5.147528,604.0],[44.155984,5.147437,603.2],[44.156078,5.147357,602.4],[44.156967,5.147088,597.2],[44.157279,5.147161,595.4],[44.157850,5.147417,591.7],[44.158598,5.147617,585.6],[44.158724,5.147688,584.4],[44.158940,5.147917,582.2],[44.159029,5.148113,580.9],[44.159233,5.148712,576.3],[44.159323,5.148813,574.7],[44.159712,5.149123,568.3],[44.159828,5.149163,566.6],[44.159881,5.149143,565.8],[44.159972,5.149018,564.0],[44.159999,5.148902,562.7],[44.160110,5.148055,553.9],[44.160152,5.147904,552.2],[44.160215,5.147794,551.2],[44.160373,5.147682,549.3],[44.160439,5.147574,548.2],[44.160586,5.146984,543.4],[44.160621,5.146914,542.8],[44.160675,5.146856,542.0],[44.160811,5.146845,540.6],[44.161277,5.147067,535.3],[44.161386,5.147019,534.1],[44.161454,5.146913,533.0],[44.161461,5.146738,531.4],[44.161383,5.146434,528.5],[44.161370,5.146046,524.9],[44.161316,5.145880,523.3],[44.161199,5.145685,521.0],[44.161147,5.145483,519.0],[44.161182,5.145060,515.1],[44.161172,5.144872,513.4],[44.161083,5.144681,511.4],[44.161017,5.144605,510.3],[44.160693,5.144188,504.6],[44.159934,5.143336,492.0],[44.159779,5.143059,488.7],[44.159732,5.142898,487.1],[44.159716,5.142786,486.6],[44.159747,5.142572,485.8],[44.159940,5.142118,483.8],[44.160047,5.141942,483.0],[44.160163,5.141809,482.2],[44.160356,5.141662,481.1],[44.160865,5.141384,478.2],[44.161000,5.141352,477.5],[44.161785,5.141378,473.0],[44.161908,5.141361,472.3],[44.162233,5.141214,470.3],[44.163133,5.141207,464.4],[44.163187,5.141206,464.0],[44.163322,5.141202,463.0],[44.163472,5.141225,461.9],[44.163601,5.141314,460.8],[44.163781,5.141510,459.1],[44.163993,5.141832,456.7],[44.164223,5.142140,454.3],[44.164681,5.142650,450.2],[44.164744,5.142773,449.5],[44.164880,5.143220,447.1],[44.164977,5.143419,445.9],[44.165059,5.143669,444.5],[44.165072,5.143864,443.5],[44.165005,5.144430,440.8],[44.165009,5.144542,440.2],[44.165067,5.144772,439.1],[44.165206,5.145033,437.6],[44.165511,5.145344,435.1],[44.165575,5.145519,434.2],[44.165569,5.145753,433.2],[44.165490,5.146093,431.5],[44.165473,5.146391,430.1],[44.165580,5.147186,425.4],[44.165615,5.147256,424.9],[44.165718,5.147354,423.8],[44.165982,5.147373,421.6],[44.166089,5.147426,420.7],[44.166218,5.147611,419.1],[44.166370,5.148018,416.4],[44.166517,5.148415,413.5],[44.166581,5.148533,412.5],[44.166675,5.148635,411.4],[44.166775,5.148704,410.3],[44.166994,5.148734,408.2],[44.167092,5.148709,407.3],[44.167204,5.148599,406.0],[44.167383,5.148309,403.4],[44.167509,5.147985,400.8],[44.167668,5.147441,397.2],[44.167937,5.146520,394.2],[44.168286,5.145301,390.3],[44.168403,5.144746,388.5],[44.168454,5.144392,387.4],[44.168530,5.143919,385.9],[44.168645,5.143539,384.6],[44.168807,5.143201,383.4],[44.169159,5.142571,380.4],[44.169334,5.142281,378.9],[44.169544,5.141971,377.1],[44.169836,5.141637,375.0],[44.170173,5.140998,371.7],[44.170589,5.140466,368.3],[44.170634,5.140365,367.8],[44.170818,5.139719,364.8],[44.170885,5.139613,364.2],[44.171295,5.139150,361.0],[44.171531,5.138589,357.7],[44.171653,5.138268,355.9],[44.171880,5.137945,353.5],[44.172151,5.137707,351.3],[44.172683,5.137194,347.0],[44.172849,5.136946,345.7],[44.172885,5.136803,345.1],[44.172888,5.136786,345.0],[44.172940,5.136567,344.1],[44.172950,5.136521,343.9],[44.173042,5.136086,342.1],[44.173118,5.135526,339.9],[44.173116,5.135229,338.7],[44.173096,5.135027,338.4],[44.173095,5.134990,338.4],[44.173133,5.134357,338.1],[44.173138,5.134276,338.1],[44.173176,5.133817,337.9],[44.173185,5.133699,337.9],[44.172982,5.133662,337.7],[44.172505,5.133544,337.5],[44.172295,5.133353,338.0],[44.172140,5.133165,338.5],[44.172088,5.133023,338.8],[44.171998,5.132622,339.6],[44.172039,5.132608,339.7],[44.172083,5.132611,339.8],[44.172211,5.132615,340.1],[44.172083,5.132611,340.4],[44.172039,5.132608,340.6],[44.171998,5.132622,340.7],[44.171841,5.132304,341.4],[44.171740,5.132095,341.8],[44.171697,5.131989,342.1],[44.171624,5.131972,342.4],[44.171566,5.132035,342.8],[44.171399,5.132101,343.7],[44.171120,5.131984,345.2],[44.170826,5.132910,348.9],[44.170661,5.133093,349.9],[44.170616,5.133110,350.2],[44.170407,5.133119,351.2],[44.170070,5.133272,354.4],[44.169670,5.133438,358.1],[44.169612,5.133445,358.7],[44.169078,5.133463,363.4],[44.169024,5.133450,363.9],[44.168496,5.133261,368.6],[44.168443,5.133144,369.3],[44.168395,5.133128,369.7],[44.168125,5.132939,371.9],[44.167602,5.132521,376.5],[44.167493,5.132434,377.4],[44.167023,5.132076,381.4],[44.166951,5.132022,381.9],[44.166822,5.131919,383.0],[44.166587,5.131732,384.9],[44.166218,5.131437,387.9],[44.166140,5.131375,388.5],[44.164909,5.130429,396.8],[44.164633,5.130370,398.1],[44.164234,5.130363,400.0],[44.164152,5.130366,400.4],[44.163825,5.130355,402.0],[44.163370,5.130135,403.0],[44.163306,5.130080,403.1],[44.163299,5.129842,403.5],[44.163221,5.129876,403.6],[44.163002,5.129857,404.1],[44.162743,5.129671,404.7],[44.162414,5.129369,405.4],[44.161969,5.128925,405.7],[44.161644,5.128536,405.8],[44.161521,5.128342,405.9],[44.161400,5.128036,406.0],[44.161386,5.127994,406.0],[44.161057,5.127055,405.2],[44.160842,5.126664,404.1],[44.160555,5.126343,403.1],[44.159971,5.125809,401.0],[44.159817,5.125730,400.4],[44.159745,5.125710,400.1],[44.159568,5.125727,399.4],[44.159347,5.125843,398.4],[44.159172,5.126029,397.5],[44.157715,5.127914,389.0],[44.157413,5.128261,387.3],[44.157111,5.128466,385.8],[44.155541,5.129358,381.7],[44.155180,5.129549,381.2],[44.154976,5.129595,381.1],[44.154868,5.129580,381.0],[44.154785,5.129530,381.0],[44.154724,5.129572,380.9],[44.154624,5.129704,380.9],[44.154604,5.129736,380.9],[44.154555,5.129797,380.8],[44.154417,5.129858,380.7],[44.154144,5.129860,380.6],[44.154049,5.129859,380.6],[44.153824,5.129888,380.5],[44.153683,5.129953,380.4],[44.153468,5.130118,380.1],[44.152530,5.131142,378.5],[44.151871,5.131864,380.1],[44.150641,5.133750,390.5],[44.150518,5.133917,392.0],[44.150419,5.133995,393.1],[44.150228,5.134042,394.8],[44.150102,5.134024,395.9],[44.150052,5.133976,396.5],[44.149983,5.133851,397.5],[44.149973,5.133717,398.4],[44.150010,5.133085,402.3],[44.149934,5.131578,407.1],[44.149920,5.131392,407.7],[44.149858,5.131110,408.6],[44.149490,5.130419,410.3],[44.149165,5.129945,410.8],[44.148720,5.129565,411.2],[44.148404,5.129342,411.6],[44.147954,5.129184,412.0],[44.147639,5.129136,412.2],[44.147477,5.129179,412.3],[44.147301,5.129278,412.5],[44.147104,5.129522,412.7],[44.146966,5.129781,412.9],[44.146669,5.130623,414.3],[44.146084,5.131539,417.4],[44.145963,5.131781,418.2],[44.145869,5.132082,419.0],[44.145798,5.132471,420.7],[44.145786,5.133448,426.2],[44.145732,5.133584,427.1],[44.145620,5.133638,428.0],[44.145525,5.133631,428.8],[44.145257,5.133522,431.0],[44.144947,5.133450,433.5],[44.144207,5.133538,438.3],[44.144089,5.133500,439.1],[44.143710,5.133220,441.9],[44.143627,5.133095,442.7],[44.143436,5.132583,445.4],[44.143363,5.132471,445.6],[44.143255,5.132371,445.9],[44.142893,5.132206,446.7],[44.142680,5.131797,447.4],[44.142338,5.131270,448.5],[44.142158,5.131046,449.0],[44.141835,5.130735,448.2],[44.141547,5.130321,447.0],[44.141430,5.130083,446.4],[44.141396,5.129618,445.5],[44.141357,5.129479,445.2],[44.141250,5.129420,444.9],[44.141127,5.129489,444.5],[44.141051,5.129600,444.2],[44.141003,5.129725,444.0],[44.140993,5.129847,444.0],[44.141072,5.130240,443.7],[44.141090,5.130506,443.6],[44.141006,5.131316,443.2],[44.140933,5.131735,443.0],[44.140808,5.132065,442.8],[44.140582,5.132459,441.6],[44.140555,5.132637,441.2],[44.140580,5.132721,441.0],[44.140898,5.133273,439.4],[44.140985,5.133521,438.7],[44.140992,5.133712,438.3],[44.140956,5.133900,437.8],[44.140813,5.134297,436.8],[44.140770,5.134617,435.8],[44.140788,5.134814,435.2],[44.140889,5.135122,434.1],[44.141119,5.135478,432.7],[44.141352,5.135758,431.4],[44.141544,5.135935,430.4],[44.141680,5.136025,429.8],[44.142032,5.136104,428.9],[44.142147,5.136184,428.7],[44.142181,5.136299,428.6],[44.142154,5.136485,428.4],[44.141919,5.136914,427.7],[44.141563,5.137596,426.7],[44.141478,5.137799,426.4],[44.141426,5.138021,426.0],[44.141430,5.138273,425.6],[44.141511,5.138481,425.1],[44.141616,5.138551,424.9],[44.141754,5.138540,424.5],[44.142099,5.138418,423.6],[44.142219,5.138418,423.3],[44.142311,5.138464,423.1],[44.142403,5.138577,422.7],[44.142543,5.139010,421.9],[44.142627,5.139179,421.3],[44.142897,5.139393,420.1],[44.142919,5.139489,419.8],[44.142900,5.139583,419.5],[44.142695,5.139920,418.2],[44.142630,5.140077,417.7],[44.142543,5.140361,416.8],[44.142522,5.140537,416.3],[44.142531,5.140643,416.0],[44.142592,5.140839,415.4],[44.142681,5.140968,414.8],[44.142874,5.141129,414.9],[44.142906,5.141275,415.1],[44.142867,5.141404,415.2],[44.142795,5.141463,415.3],[44.142636,5.141485,415.6],[44.142399,5.141466,415.9],[44.142322,5.141500,416.0],[44.142264,5.141584,416.1],[44.142142,5.141934,416.5],[44.142079,5.141998,416.6],[44.141985,5.142032,416.8],[44.141430,5.141970,417.7],[44.141308,5.142011,417.9],[44.140997,5.142208,418.5],[44.140894,5.142228,418.7],[44.140827,5.142202,418.8],[44.140677,5.142011,419.1],[44.140527,5.141876,419.5],[44.140413,5.141827,419.7],[44.139885,5.141717,420.6],[44.139617,5.141409,421.2],[44.139367,5.141276,421.7],[44.138995,5.141174,422.3],[44.138755,5.141154,422.7],[44.138552,5.141229,423.1],[44.138349,5.141433,423.5],[44.138264,5.141601,423.9],[44.138195,5.141830,424.3],[44.137767,5.143778,427.8],[44.137712,5.143976,428.0],[44.137654,5.144091,428.2],[44.137465,5.144246,428.4],[44.136571,5.144472,429.6],[44.135940,5.144814,429.0],[44.135534,5.145060,427.0],[44.135256,5.145230,425.7],[44.135097,5.145377,424.9],[44.135050,5.145452,424.6],[44.134969,5.145685,423.7],[44.134917,5.145982,422.8],[44.134896,5.146109,422.4],[44.134934,5.146279,421.8],[44.135022,5.146382,421.2],[44.135281,5.146420,419.9],[44.135655,5.146455,418.1],[44.136150,5.146770,415.4],[44.136650,5.146805,413.0],[44.136792,5.146918,412.1],[44.136868,5.147103,411.3],[44.137088,5.147779,408.4],[44.137222,5.148074,407.1],[44.137544,5.148550,404.6],[44.137815,5.148863,402.5],[44.138532,5.149562,396.9],[44.138743,5.149852,395.1],[44.139007,5.150307,392.4],[44.139560,5.151288,387.6],[44.139813,5.151681,385.6],[44.140072,5.151958,383.9],[44.140602,5.152371,380.4],[44.140719,5.152516,379.5],[44.140766,5.152621,379.0],[44.140854,5.152983,377.5],[44.140868,5.153278,376.2],[44.140824,5.153480,375.4],[44.140705,5.153813,373.8],[44.140674,5.153983,373.1],[44.140675,5.154222,372.1],[44.140749,5.154911,369.2],[44.140824,5.155182,368.0],[44.140930,5.155344,367.1],[44.140981,5.155410,366.7],[44.141202,5.155569,365.3],[44.141443,5.155833,363.6],[44.141643,5.156109,362.0],[44.141793,5.156308,361.2],[44.141864,5.156478,360.6],[44.141872,5.156583,360.3],[44.141845,5.156714,360.0],[44.141328,5.157703,356.5],[44.141269,5.157921,355.8],[44.141262,5.158286,355.3],[44.141318,5.158914,357.0],[44.141312,5.159582,358.7],[44.141259,5.160063,360.0],[44.140847,5.161145,363.7],[44.140743,5.161450,364.9],[44.140706,5.161679,365.7],[44.140645,5.162708,369.4],[44.140548,5.163028,370.1],[44.140308,5.163568,367.2],[44.140099,5.163952,365.0],[44.139869,5.164296,362.8],[44.139692,5.164500,361.4],[44.139208,5.164886,357.9],[44.138828,5.165025,355.7],[44.138162,5.165237,351.8],[44.137757,5.165330,349.5],[44.137434,5.165440,348.6],[44.136856,5.165838,348.6],[44.134287,5.167270,350.3],[44.134054,5.167460,349.6],[44.133809,5.167751,348.9],[44.133395,5.168487,347.3],[44.133195,5.168876,346.4],[44.132794,5.169635,345.0],[44.132573,5.169999,344.4],[44.132193,5.170520,343.4],[44.131772,5.171031,342.1],[44.131543,5.171305,341.2],[44.131479,5.171381,340.9],[44.130701,5.172340,337.6],[44.130493,5.172657,336.6],[44.130413,5.172839,336.0],[44.130336,5.173114,335.3],[44.130202,5.173895,333.3],[44.129939,5.175454,329.8],[44.129849,5.175817,329.2],[44.129749,5.176071,328.7],[44.129548,5.176427,328.1],[44.129390,5.176621,327.6],[44.129136,5.176866,327.0],[44.129032,5.176959,326.7],[44.128897,5.177067,326.3],[44.128766,5.177191,325.9],[44.128525,5.177371,325.1],[44.128351,5.177550,324.5],[44.128213,5.177651,324.1],[44.127851,5.177955,323.0],[44.127623,5.178146,322.3],[44.127212,5.178490,320.5],[44.127141,5.178550,320.1],[44.126576,5.179023,317.2],[44.126420,5.179154,316.4],[44.126338,5.179223,316.0],[44.125966,5.179532,314.1],[44.125919,5.179569,314.0],[44.125479,5.179942,314.0],[44.125353,5.180077,314.0],[44.125251,5.180175,314.0],[44.125196,5.180200,314.0],[44.125181,5.180290,314.0],[44.125213,5.180341,314.0],[44.125261,5.180346,314.0],[44.125296,5.180455,314.0],[44.125268,5.180729,314.0]] },
  { id: "ustaritz", nom: "Ustaritz", grandeMontee: "Col d’Ispéguy", gpx: [[43.33895,-1.44536,69.6],[43.33878,-1.44547,73.1],[43.33861,-1.44564,73.9],[43.33851,-1.44578,74.7],[43.33846,-1.44592,75.3],[43.33839,-1.44626,77.4],[43.3384,-1.44652,78.0],[43.33843,-1.44657,78.0],[43.33844,-1.44666,78.0],[43.33841,-1.44676,78.1],[43.33837,-1.44706,77.4],[43.33823,-1.44662,78.1],[43.33816,-1.44647,78.8],[43.3381,-1.4464,78.8],[43.3378,-1.44625,79.2],[43.33753,-1.44619,79.4],[43.33672,-1.44616,80.9],[43.33625,-1.44622,82.3],[43.33614,-1.44622,82.5],[43.33584,-1.44615,81.7],[43.33563,-1.44605,81.4],[43.33502,-1.44557,79.6],[43.33472,-1.4454,78.0],[43.3345,-1.44534,76.3],[43.33429,-1.44535,74.8],[43.33411,-1.44545,73.5],[43.33405,-1.44551,73.5],[43.33389,-1.44584,71.9],[43.33358,-1.44673,70.2],[43.33342,-1.44696,70.2],[43.33326,-1.44707,70.4],[43.33309,-1.44714,70.7],[43.332625,-1.44722,71.5],[43.33216,-1.4473,73.4],[43.33199,-1.44737,75.0],[43.33183,-1.4475,75.4],[43.3317,-1.44767,76.2],[43.3316,-1.44784,76.7],[43.33151,-1.44808,77.3],[43.33143,-1.44835,77.7],[43.33135,-1.44896,78.2],[43.33114,-1.44947,78.4],[43.33106,-1.44961,78.4],[43.33095,-1.44975,78.3],[43.33087,-1.44981,78.2],[43.33078,-1.44982,78.0],[43.33061,-1.44981,77.6],[43.33049,-1.44978,77.7],[43.32994,-1.44944,81.1],[43.32956,-1.4493,84.1],[43.32929,-1.44924,86.6],[43.32904,-1.44931,87.4],[43.32896,-1.44931,87.4],[43.32884,-1.44927,87.8],[43.32876,-1.44927,88.1],[43.32838,-1.44941,90.3],[43.32804,-1.44944,92.9],[43.3279,-1.4494,93.2],[43.32776,-1.44934,93.6],[43.32731,-1.44896,95.9],[43.32722,-1.44886,96.2],[43.32664,-1.44809,95.8],[43.32607,-1.44782,92.7],[43.326,-1.44778,92.4],[43.32595,-1.44769,91.8],[43.32591,-1.44761,91.1],[43.325705,-1.44668,86.8],[43.3255,-1.44575,87.8],[43.32542,-1.44501,90.4],[43.32532,-1.44453,92.6],[43.32519,-1.44406,95.7],[43.32499,-1.44347,99.0],[43.32497,-1.44334,99.3],[43.32508,-1.443,99.5],[43.32514,-1.44273,99.6],[43.32515,-1.44206,101.3],[43.32525,-1.44147,104.0],[43.32544,-1.4407,107.5],[43.32551,-1.44022,109.5],[43.32566,-1.4394,111.8],[43.32573,-1.43917,116.9],[43.32581,-1.439,116.9],[43.32601,-1.43873,119.5],[43.32667,-1.43816,123.5],[43.32685,-1.43792,124.9],[43.32697,-1.43765,126.5],[43.32709,-1.43721,130.1],[43.32717,-1.43707,130.8],[43.32735,-1.43686,131.6],[43.32773,-1.43646,128.9],[43.32816,-1.43612,125.8],[43.32824,-1.43598,125.8],[43.32827,-1.43572,123.7],[43.32825,-1.4354,122.7],[43.32809,-1.43473,119.7],[43.32805,-1.43442,119.3],[43.32808,-1.43412,118.2],[43.32822,-1.43334,115.5],[43.3283,-1.43268,113.9],[43.32838,-1.43202,112.3],[43.32851,-1.43164,111.8],[43.32871,-1.43121,111.3],[43.32889,-1.43096,111.0],[43.329,-1.43074,110.2],[43.329,-1.43057,110.0],[43.32893,-1.43006,109.6],[43.32893,-1.42942,108.0],[43.32897,-1.42924,107.6],[43.32903,-1.4291,107.6],[43.32944,-1.42846,106.4],[43.32985,-1.42758,100.8],[43.32995,-1.42742,99.7],[43.33005,-1.42734,98.8],[43.33026,-1.42721,98.0],[43.33047,-1.4271,97.8],[43.33056,-1.427,97.8],[43.33073,-1.42669,98.0],[43.33086,-1.42632,97.5],[43.331,-1.42561,96.4],[43.33108,-1.42541,96.5],[43.3313,-1.42498,97.3],[43.33135,-1.4248,98.0],[43.33137,-1.42425,99.5],[43.33138,-1.42313,98.6],[43.33146,-1.42249,96.7],[43.33145,-1.42202,96.0],[43.33149,-1.42152,95.1],[43.33155,-1.42124,94.3],[43.33162,-1.42103,93.2],[43.3321,-1.420235,96.8],[43.33258,-1.41944,102.3],[43.33265,-1.41924,102.8],[43.33271,-1.41876,101.4],[43.33274,-1.41819,100.3],[43.3327,-1.41786,99.8],[43.33263,-1.41775,99.6],[43.33219,-1.41732,99.2],[43.33209,-1.41717,98.7],[43.33205,-1.41705,98.2],[43.332,-1.41676,96.4],[43.332,-1.41637,93.5],[43.33204,-1.41602,90.3],[43.33218,-1.41531,83.7],[43.3322,-1.4151,82.0],[43.332235,-1.41439,80.9],[43.33227,-1.41368,83.8],[43.33235,-1.41337,85.8],[43.33243,-1.41322,88.7],[43.33272,-1.4128,91.7],[43.3328,-1.41253,93.2],[43.3328,-1.41225,93.7],[43.33271,-1.41171,93.5],[43.33265,-1.41091,92.1],[43.33265,-1.41037,88.9],[43.33262,-1.40976,87.7],[43.33262,-1.40948,87.2],[43.33268,-1.40911,86.2],[43.33279,-1.40861,84.7],[43.33278,-1.40853,84.6],[43.33267,-1.40815,83.0],[43.3326,-1.40783,82.0],[43.33254,-1.40735,81.2],[43.33247,-1.40673,80.9],[43.33242,-1.40576,80.8],[43.33232,-1.40515,81.1],[43.3323,-1.4049,81.3],[43.33234,-1.40403,82.5],[43.33233,-1.40379,82.5],[43.33229,-1.40348,82.4],[43.3321,-1.4027,81.6],[43.33207,-1.40243,80.5],[43.33209,-1.40182,76.8],[43.33214,-1.40144,69.9],[43.33214,-1.4013,69.9],[43.33204,-1.40083,66.4],[43.332,-1.40051,64.1],[43.332,-1.40023,62.7],[43.33203,-1.40012,62.7],[43.33197,-1.4,60.8],[43.33184,-1.39948,58.8],[43.33174,-1.39924,57.0],[43.33164,-1.39907,56.1],[43.33154,-1.39894,53.2],[43.33109,-1.39849,49.2],[43.330655,-1.398065,48.1],[43.33022,-1.39764,49.2],[43.3297,-1.39826,53.8],[43.32911,-1.39904,59.6],[43.3285,-1.39952,53.0],[43.32844,-1.39962,52.1],[43.32833,-1.39996,50.9],[43.32816,-1.40034,51.0],[43.32772,-1.40114,52.5],[43.32761,-1.40128,52.6],[43.32745,-1.40131,51.6],[43.3273,-1.40128,50.8],[43.32682,-1.40125,47.0],[43.32646,-1.40134,44.9],[43.32626,-1.40142,44.5],[43.32615,-1.40149,44.5],[43.32601,-1.40165,44.4],[43.32556,-1.40229,44.3],[43.32521,-1.40273,45.4],[43.32494,-1.40291,45.7],[43.32437,-1.40341,46.5],[43.32406,-1.40364,47.5],[43.32399,-1.40365,47.5],[43.32382,-1.40366,47.5],[43.32315,-1.40365,46.4],[43.32283,-1.40375,45.1],[43.32264,-1.40388,44.8],[43.32239,-1.4041,44.8],[43.3221,-1.40447,44.9],[43.32188,-1.40454,44.5],[43.32137,-1.40466,44.7],[43.32124,-1.40466,44.9],[43.3211,-1.4047,45.6],[43.32098,-1.40476,45.9],[43.32089,-1.40478,46.3],[43.32078,-1.40478,47.0],[43.3205,-1.4047,47.8],[43.32023,-1.40466,47.5],[43.31995,-1.40449,47.3],[43.31959,-1.40434,47.3],[43.31952,-1.40433,47.2],[43.31925,-1.40434,46.7],[43.318695,-1.404245,46.2],[43.31814,-1.40415,46.4],[43.31789,-1.40415,46.8],[43.3177,-1.40409,46.9],[43.31748,-1.40392,47.3],[43.317,-1.40385,47.6],[43.31691,-1.40382,48.1],[43.31638,-1.40337,51.7],[43.31631,-1.40327,52.1],[43.31613,-1.4031,51.6],[43.31593,-1.40283,49.7],[43.31565,-1.40256,49.1],[43.31516,-1.40188,49.5],[43.31479,-1.40125,51.7],[43.31464,-1.40091,52.6],[43.31446,-1.40083,53.1],[43.31441,-1.40076,53.2],[43.31438,-1.40066,53.2],[43.31422,-1.40061,53.7],[43.31392,-1.40034,53.8],[43.31386,-1.40032,53.8],[43.31367,-1.40033,53.1],[43.31361,-1.40039,53.0],[43.31351,-1.40057,52.9],[43.31348,-1.40101,52.9],[43.31342,-1.40117,53.1],[43.31338,-1.40124,53.1],[43.31335,-1.40125,53.1],[43.3132,-1.40118,53.1],[43.31315,-1.40112,53.6],[43.31298,-1.40076,58.6],[43.31281,-1.40047,60.9],[43.31277,-1.40043,63.4],[43.31273,-1.40043,63.4],[43.31254,-1.40053,65.2],[43.31242,-1.4005,66.2],[43.3123,-1.40044,67.7],[43.31214,-1.40029,69.1],[43.31175,-1.39986,75.0],[43.31176,-1.39986,74.7],[43.31171,-1.39978,75.5],[43.31168,-1.39968,76.5],[43.31155,-1.39894,78.9],[43.31149,-1.39873,78.9],[43.31119,-1.3979,83.9],[43.31111,-1.39748,90.5],[43.31101,-1.39649,97.7],[43.31099,-1.39609,98.8],[43.31103,-1.39565,99.3],[43.3111,-1.39525,99.0],[43.31123,-1.39477,98.3],[43.31123,-1.39466,98.3],[43.31109,-1.39447,98.9],[43.31102,-1.39432,99.1],[43.31082,-1.39363,97.9],[43.31057,-1.39318,94.3],[43.31037,-1.3927,91.2],[43.31024,-1.39234,88.3],[43.31015,-1.39188,84.1],[43.31007,-1.39114,79.4],[43.31014,-1.39094,77.8],[43.31014,-1.39017,70.6],[43.31011,-1.38995,69.9],[43.31,-1.38958,68.3],[43.30995,-1.38948,68.3],[43.30963,-1.38908,67.2],[43.30956,-1.38883,64.7],[43.30951,-1.38877,63.5],[43.30942,-1.38874,63.5],[43.3092,-1.38877,59.5],[43.30907,-1.38867,58.1],[43.30841,-1.38799,53.6],[43.30826,-1.38711,53.1],[43.30819,-1.385945,51.8],[43.30812,-1.38478,53.7],[43.308145,-1.38403,54.5],[43.30817,-1.38328,54.9],[43.30801,-1.3828,56.2],[43.30803,-1.38272,56.2],[43.30802,-1.38263,56.0],[43.30804,-1.38212,55.9],[43.30817,-1.38131,55.6],[43.30823,-1.38078,55.9],[43.30831,-1.38037,55.8],[43.30855,-1.38033,55.7],[43.30873,-1.38006,55.4],[43.30901,-1.37939,55.9],[43.30918,-1.3787,55.9],[43.30921,-1.3785,55.5],[43.30926,-1.37738,54.8],[43.30925,-1.37714,55.3],[43.30911,-1.37629,55.2],[43.30903,-1.37562,55.6],[43.30903,-1.37498,57.2],[43.30883,-1.3743,58.2],[43.30878,-1.37406,58.3],[43.30875,-1.37365,58.2],[43.3089,-1.37281,57.6],[43.30891,-1.37246,57.4],[43.3089,-1.37229,57.6],[43.30886,-1.37216,58.1],[43.30863,-1.37182,58.4],[43.30852,-1.37163,58.3],[43.30835,-1.37122,58.7],[43.30826,-1.3709,60.0],[43.30811,-1.37062,61.9],[43.30791,-1.37006,62.8],[43.30789,-1.36997,63.3],[43.30793,-1.36976,63.4],[43.30798,-1.36966,63.4],[43.30803,-1.36949,63.4],[43.30803,-1.36928,63.2],[43.308,-1.36918,63.1],[43.30781,-1.36881,63.2],[43.30762,-1.3686,63.6],[43.30699,-1.36819,67.5],[43.30686,-1.36813,68.1],[43.30645,-1.36804,70.0],[43.30618,-1.3679,70.0],[43.30571,-1.36752,72.1],[43.30547,-1.36736,73.5],[43.30535,-1.36732,74.2],[43.30508,-1.36728,76.7],[43.30445,-1.36697,84.3],[43.30417,-1.3669,85.6],[43.30389,-1.36689,87.7],[43.30354,-1.36685,94.1],[43.30314,-1.3667,96.9],[43.30279,-1.3667,97.5],[43.30233,-1.36697,100.8],[43.30218,-1.36704,101.4],[43.30202,-1.36707,101.9],[43.301445,-1.366955,105.3],[43.30087,-1.36684,109.2],[43.3006,-1.3667,112.1],[43.30042,-1.36665,113.6],[43.30008,-1.3666,119.2],[43.29998,-1.36655,119.2],[43.29967,-1.36624,124.9],[43.29959,-1.3662,126.6],[43.29943,-1.36617,127.9],[43.2993,-1.36617,128.4],[43.29859,-1.36646,126.9],[43.29845,-1.36646,125.9],[43.29828,-1.36633,124.2],[43.29812,-1.36604,121.9],[43.29772,-1.36563,114.4],[43.29749,-1.36565,111.3],[43.29725,-1.36572,106.1],[43.29722,-1.36565,105.2],[43.29724,-1.36553,103.7],[43.29736,-1.36524,101.6],[43.29754,-1.36507,101.9],[43.29774,-1.36497,103.0],[43.29811,-1.36494,105.3],[43.29832,-1.3649,105.6],[43.29841,-1.36485,105.6],[43.29843,-1.36477,105.6],[43.29854,-1.36458,105.3],[43.29852,-1.36423,104.0],[43.29853,-1.36409,103.4],[43.29861,-1.3639,103.0],[43.29874,-1.36379,102.1],[43.29893,-1.36369,100.3],[43.29908,-1.36365,99.2],[43.29917,-1.36368,98.8],[43.29946,-1.36372,98.3],[43.29961,-1.36368,98.5],[43.29973,-1.36358,98.8],[43.29986,-1.36331,97.7],[43.29991,-1.36305,94.3],[43.29987,-1.3627,91.8],[43.29987,-1.3623,88.5],[43.29979,-1.36209,84.6],[43.2996,-1.36173,81.5],[43.29949,-1.36145,79.5],[43.29946,-1.36126,77.3],[43.29952,-1.36097,75.7],[43.29949,-1.36063,76.5],[43.299515,-1.35975,80.3],[43.29954,-1.35887,83.2],[43.29959,-1.35847,85.4],[43.29968,-1.35813,87.4],[43.29986,-1.35777,89.9],[43.29994,-1.35752,90.9],[43.29996,-1.35728,91.9],[43.29994,-1.35708,93.9],[43.29996,-1.35696,94.3],[43.30009,-1.35684,94.6],[43.30026,-1.35654,95.9],[43.30042,-1.35597,98.3],[43.30042,-1.35586,98.3],[43.30037,-1.3557,99.3],[43.30017,-1.35542,100.7],[43.299715,-1.35488,105.6],[43.29926,-1.35434,107.1],[43.29906,-1.35404,107.3],[43.29883,-1.35373,106.9],[43.29845,-1.35342,105.6],[43.29818,-1.35314,103.3],[43.29807,-1.35311,102.8],[43.29784,-1.35311,101.7],[43.29776,-1.35305,101.4],[43.29757,-1.35257,100.5],[43.2973,-1.3523,99.4],[43.29677,-1.352,95.2],[43.29658,-1.35192,93.3],[43.29646,-1.35189,92.1],[43.29632,-1.35189,91.3],[43.29601,-1.35197,90.5],[43.29567,-1.35213,90.0],[43.29511,-1.35252,91.1],[43.29455,-1.35291,88.9],[43.293985,-1.353465,88.0],[43.29342,-1.35402,91.9],[43.29298,-1.35436,95.5],[43.29249,-1.35453,93.9],[43.2924,-1.3546,93.4],[43.29223,-1.35501,87.6],[43.29213,-1.35508,86.3],[43.29199,-1.35501,85.2],[43.29187,-1.35474,85.7],[43.29179,-1.35468,86.8],[43.29168,-1.35468,86.8],[43.29135,-1.35477,89.6],[43.29084,-1.35461,95.6],[43.29063,-1.3546,101.0],[43.29026,-1.35464,106.0],[43.29015,-1.35463,107.1],[43.28986,-1.35453,107.5],[43.28977,-1.35453,107.3],[43.28962,-1.35457,106.4],[43.28954,-1.35464,105.7],[43.28946,-1.35474,105.3],[43.28937,-1.35477,103.9],[43.28929,-1.35472,103.9],[43.28922,-1.3546,104.0],[43.28918,-1.35417,106.3],[43.28907,-1.354,106.8],[43.28894,-1.3539,107.8],[43.28841,-1.35363,112.0],[43.28808,-1.35355,112.7],[43.28738,-1.35326,108.7],[43.28693,-1.35325,106.5],[43.28676,-1.35326,105.6],[43.28664,-1.35332,105.6],[43.28653,-1.35342,104.9],[43.28644,-1.35356,104.7],[43.28617,-1.35426,103.7],[43.2859,-1.35464,101.5],[43.28571,-1.35485,99.6],[43.28563,-1.35497,97.8],[43.28553,-1.35528,93.1],[43.28543,-1.35548,90.9],[43.28536,-1.35553,89.6],[43.28503,-1.35569,85.3],[43.28483,-1.35565,83.1],[43.28451,-1.35565,78.6],[43.28396,-1.35579,73.3],[43.2836,-1.3558,72.1],[43.28296,-1.35576,71.1],[43.28231,-1.35575,72.3],[43.281855,-1.355635,73.0],[43.2814,-1.35552,73.6],[43.2809,-1.35556,74.7],[43.28049,-1.35552,74.6],[43.280045,-1.355415,74.6],[43.2796,-1.35531,75.2],[43.27943,-1.35522,75.5],[43.27927,-1.35511,75.6],[43.27887,-1.35478,76.8],[43.27874,-1.3547,78.1],[43.27816,-1.35453,82.2],[43.27794,-1.35443,84.4],[43.27769,-1.3542,88.5],[43.27727,-1.35389,91.6],[43.27705,-1.35359,92.4],[43.27692,-1.35348,92.6],[43.27639,-1.35308,93.0],[43.27599,-1.35284,92.5],[43.27547,-1.35264,92.3],[43.27515,-1.35255,90.4],[43.27498,-1.35253,88.1],[43.27458,-1.35257,85.6],[43.27437,-1.35247,85.3],[43.27383,-1.35231,87.0],[43.27373,-1.35231,87.3],[43.27352,-1.35247,88.1],[43.27344,-1.35241,88.6],[43.2732,-1.35214,90.4],[43.27244,-1.35165,95.6],[43.27216,-1.35119,99.5],[43.27192,-1.35074,104.2],[43.27187,-1.35074,104.1],[43.27184,-1.35077,104.1],[43.27178,-1.35104,103.5],[43.27167,-1.35129,103.1],[43.2715,-1.35153,102.0],[43.2712,-1.35183,100.5],[43.27109,-1.3519,98.6],[43.27087,-1.35199,96.7],[43.27066,-1.35201,94.5],[43.27047,-1.35206,91.3],[43.27023,-1.35219,87.8],[43.2701,-1.35219,86.5],[43.26998,-1.35213,85.8],[43.26951,-1.35164,85.3],[43.26949,-1.35155,85.0],[43.26966,-1.35077,84.4],[43.26963,-1.35024,84.6],[43.26948,-1.3498,84.3],[43.26941,-1.34973,84.5],[43.2691,-1.34969,84.3],[43.26913,-1.34874,82.4],[43.26924,-1.34823,82.4],[43.26924,-1.34811,82.4],[43.26922,-1.34803,82.3],[43.26913,-1.34786,82.2],[43.26881,-1.34745,83.3],[43.26877,-1.34737,83.7],[43.26871,-1.34735,83.7],[43.26859,-1.34715,83.7],[43.26815,-1.34657,83.8],[43.26773,-1.345775,86.2],[43.26731,-1.34498,87.8],[43.26707,-1.34461,88.3],[43.26701,-1.34444,88.2],[43.267,-1.34445,87.5],[43.26703,-1.34455,87.7],[43.26725,-1.34485,87.4],[43.26728,-1.34494,87.3],[43.26734,-1.34499,86.8],[43.26761,-1.34552,85.9],[43.26764,-1.34562,85.7],[43.2678,-1.34586,84.5],[43.26817,-1.34655,83.0],[43.26852,-1.34705,83.0],[43.26871,-1.34735,83.3],[43.26877,-1.34738,83.2],[43.26879,-1.34728,83.4],[43.26911,-1.346635,84.1],[43.26943,-1.34599,84.2],[43.26952,-1.34585,84.3],[43.26894,-1.345175,85.8],[43.26836,-1.3445,86.3],[43.2682,-1.34428,86.8],[43.26784,-1.34362,87.6],[43.26746,-1.34272,87.8],[43.26735,-1.34238,87.6],[43.2672,-1.341685,87.1],[43.26705,-1.34099,86.1],[43.26693,-1.3406,85.3],[43.26664,-1.33983,84.3],[43.26635,-1.33906,84.3],[43.26614,-1.3383,85.2],[43.26607,-1.33777,85.5],[43.26604,-1.33726,85.7],[43.26605,-1.33685,85.8],[43.26608,-1.33655,85.9],[43.26617,-1.33613,86.1],[43.26645,-1.33508,87.2],[43.26659,-1.33444,87.6],[43.26666,-1.33396,87.9],[43.266695,-1.33323,87.9],[43.26673,-1.3325,87.9],[43.26673,-1.33145,88.0],[43.26668,-1.33101,88.0],[43.26654,-1.33054,88.0],[43.26623,-1.32971,88.2],[43.26592,-1.32888,88.9],[43.26555,-1.3282,89.1],[43.26533,-1.3279,89.1],[43.264745,-1.32717,90.0],[43.26416,-1.32644,90.9],[43.26372,-1.32586,91.6],[43.26348,-1.32549,91.6],[43.263045,-1.324645,91.0],[43.26261,-1.3238,91.0],[43.2624,-1.32345,91.3],[43.26204,-1.32301,91.8],[43.26159,-1.322535,92.1],[43.26114,-1.32206,92.4],[43.26101,-1.32183,92.4],[43.26051,-1.32082,92.8],[43.26023,-1.32041,92.9],[43.26002,-1.3202,92.8],[43.25977,-1.32001,92.8],[43.259175,-1.319685,92.8],[43.25858,-1.31936,93.6],[43.25826,-1.31923,94.2],[43.25799,-1.31916,94.2],[43.25785,-1.31915,95.2],[43.25727,-1.31915,95.9],[43.25669,-1.31915,97.6],[43.25645,-1.31922,98.3],[43.2563,-1.3193,99.3],[43.25608,-1.31949,100.8],[43.2559,-1.31972,101.7],[43.25579,-1.31991,102.6],[43.25566,-1.3202,103.2],[43.25555,-1.32054,103.6],[43.25546,-1.32095,103.1],[43.2554,-1.32109,102.2],[43.25528,-1.32128,102.2],[43.25511,-1.32145,101.5],[43.255,-1.32152,101.4],[43.25473,-1.32155,99.7],[43.25453,-1.32152,99.7],[43.25426,-1.32138,99.0],[43.25396,-1.32111,98.6],[43.25381,-1.32094,98.6],[43.25366,-1.32071,98.4],[43.25336,-1.32013,98.0],[43.25309,-1.31972,98.1],[43.25287,-1.31949,98.6],[43.25241,-1.31914,99.8],[43.25195,-1.31879,100.6],[43.25172,-1.31864,101.5],[43.2513,-1.31847,102.6],[43.25097,-1.31838,103.3],[43.25061,-1.31833,103.9],[43.25029,-1.31834,104.6],[43.24961,-1.31851,105.6],[43.24949,-1.31852,105.6],[43.2491,-1.3185,106.3],[43.24879,-1.3184,106.6],[43.24806,-1.31796,107.7],[43.24761,-1.31766,108.1],[43.24738,-1.31746,108.3],[43.24722,-1.31729,108.3],[43.24706,-1.31705,108.3],[43.246625,-1.316205,108.0],[43.24619,-1.31536,108.0],[43.24606,-1.31501,108.1],[43.24581,-1.31403,108.5],[43.24547,-1.313105,108.6],[43.24513,-1.31218,108.8],[43.24493,-1.31172,108.9],[43.2447,-1.31113,109.5],[43.24447,-1.31054,110.7],[43.2443,-1.30996,111.4],[43.24415,-1.30932,111.7],[43.24402,-1.3085,112.7],[43.244,-1.30827,113.3],[43.24404,-1.307115,114.9],[43.24408,-1.30596,117.2],[43.24413,-1.304995,119.2],[43.24418,-1.30403,120.9],[43.24414,-1.30335,122.2],[43.24405,-1.30284,122.8],[43.24392,-1.3023,122.9],[43.24377,-1.30186,122.5],[43.243445,-1.301065,121.7],[43.24312,-1.30027,120.3],[43.24286,-1.2998,118.6],[43.24269,-1.29956,117.8],[43.24226,-1.299095,117.0],[43.24183,-1.29863,116.2],[43.241353,-1.298127,115.2],[43.240877,-1.297623,114.0],[43.2404,-1.29712,112.5],[43.24017,-1.29695,111.4],[43.2398,-1.29674,110.5],[43.239385,-1.29647,108.3],[43.23897,-1.2962,105.2],[43.23869,-1.2961,104.9],[43.23855,-1.29607,105.0],[43.23825,-1.29603,105.3],[43.23801,-1.29606,105.4],[43.23764,-1.29614,105.3],[43.23732,-1.29627,104.7],[43.2371,-1.29633,104.6],[43.23623,-1.296435,105.0],[43.23536,-1.29654,106.0],[43.23515,-1.29661,106.2],[43.23495,-1.29671,106.2],[43.23445,-1.297155,106.4],[43.23395,-1.2976,106.8],[43.23394,-1.2976,106.8],[43.23338,-1.298127,107.2],[43.23282,-1.298653,107.4],[43.23226,-1.29918,107.6],[43.231785,-1.299615,108.5],[43.23131,-1.30005,108.9],[43.23059,-1.30074,110.0],[43.23046,-1.30084,110.2],[43.23022,-1.30091,110.6],[43.23024,-1.30186,111.5],[43.2302,-1.30196,111.5],[43.2301,-1.30207,111.6],[43.22955,-1.30217,114.0],[43.22933,-1.30223,115.4],[43.22886,-1.30246,119.6],[43.22866,-1.30261,120.5],[43.22846,-1.30281,121.0],[43.22825,-1.30308,121.0],[43.22808,-1.30349,120.1],[43.22804,-1.30366,119.3],[43.22802,-1.3039,117.8],[43.22802,-1.30464,112.7],[43.228,-1.30484,111.5],[43.22787,-1.30563,108.7],[43.227735,-1.306305,108.0],[43.2276,-1.30698,108.6],[43.22746,-1.30738,109.9],[43.22722,-1.30796,112.1],[43.22706,-1.3084,113.2],[43.22689,-1.30912,114.0],[43.22673,-1.31016,114.8],[43.22657,-1.31074,115.7],[43.22641,-1.31132,117.2],[43.22608,-1.312385,120.4],[43.22575,-1.31345,122.2],[43.2256,-1.31372,122.8],[43.22542,-1.31393,123.5],[43.22521,-1.31407,124.2],[43.22472,-1.3143,126.6],[43.22445,-1.31433,127.3],[43.22417,-1.3143,128.5],[43.22404,-1.31423,128.9],[43.2238,-1.314,129.5],[43.22338,-1.31349,130.4],[43.22316,-1.31335,130.5],[43.22297,-1.31329,130.7],[43.22284,-1.31328,130.7],[43.22251,-1.31329,131.3],[43.22238,-1.31333,131.3],[43.22229,-1.31339,131.2],[43.22215,-1.31353,130.8],[43.22203,-1.3137,130.1],[43.22162,-1.31442,127.4],[43.22151,-1.31457,126.9],[43.22132,-1.31475,126.2],[43.22118,-1.31485,125.7],[43.221,-1.31494,125.4],[43.22076,-1.31503,125.4],[43.22024,-1.31512,126.9],[43.21967,-1.31515,128.9],[43.2191,-1.31518,129.8],[43.21862,-1.31522,130.2],[43.21841,-1.31528,130.6],[43.21809,-1.31542,131.1],[43.21777,-1.31567,131.3],[43.21711,-1.31645,130.3],[43.21669,-1.31685,127.1],[43.21625,-1.31718,124.8],[43.21563,-1.31752,123.6],[43.21518,-1.31771,123.3],[43.21473,-1.3179,122.7],[43.21451,-1.31803,122.6],[43.214095,-1.31832,122.9],[43.21368,-1.31861,123.8],[43.21343,-1.31886,124.7],[43.21319,-1.31918,125.4],[43.21269,-1.31999,126.0],[43.2122,-1.32062,125.2],[43.21197,-1.32098,125.1],[43.211695,-1.321575,125.0],[43.21142,-1.32217,125.9],[43.21133,-1.32233,126.7],[43.21078,-1.32296,128.5],[43.2104,-1.32355,130.2],[43.21025,-1.32372,131.4],[43.21007,-1.32386,132.2],[43.20987,-1.32397,133.8],[43.20968,-1.32404,134.9],[43.20895,-1.32421,140.2],[43.20876,-1.32423,140.9],[43.20829,-1.32425,142.6],[43.20782,-1.32427,143.5],[43.20771,-1.32428,143.5],[43.2076,-1.32437,143.5],[43.20753,-1.3245,143.5],[43.20745,-1.32471,143.2],[43.20738,-1.32495,142.8],[43.20736,-1.32522,142.8],[43.20735,-1.32583,140.9],[43.20728,-1.32621,140.3],[43.20713,-1.32654,139.7],[43.20704,-1.32664,139.5],[43.2068,-1.32677,139.2],[43.20631,-1.32691,139.1],[43.20582,-1.32705,139.0],[43.20561,-1.32713,139.0],[43.20528,-1.32735,138.6],[43.20503,-1.32755,138.3],[43.20467,-1.32789,137.6],[43.20442,-1.32816,137.4],[43.20392,-1.32882,137.3],[43.2037,-1.32916,137.2],[43.20349,-1.32955,137.2],[43.20322,-1.330195,137.3],[43.20295,-1.33084,137.3],[43.20267,-1.331385,137.2],[43.20239,-1.33193,137.3],[43.20198,-1.33247,137.5],[43.2017,-1.33274,137.9],[43.20155,-1.33284,138.0],[43.20117,-1.33305,138.3],[43.20096,-1.33314,138.5],[43.200455,-1.33327,138.7],[43.19995,-1.3334,139.3],[43.20003,-1.3335,139.3],[43.20082,-1.33393,141.0],[43.20097,-1.33399,140.8],[43.20115,-1.33399,140.8],[43.20195,-1.33393,140.5],[43.2023,-1.33376,141.8],[43.20265,-1.33345,145.5],[43.20284,-1.33335,146.9],[43.20296,-1.33321,151.1],[43.20323,-1.33271,155.1],[43.20347,-1.33257,156.8],[43.20356,-1.33254,157.6],[43.2037,-1.33258,158.4],[43.2037,-1.33257,158.9],[43.20356,-1.33254,157.7],[43.20347,-1.33257,157.7],[43.20323,-1.33271,154.5],[43.20296,-1.33321,149.4],[43.20284,-1.33335,146.6],[43.20265,-1.33345,144.7],[43.2023,-1.33376,142.1],[43.20195,-1.33393,141.5],[43.20147,-1.33395,141.4],[43.20099,-1.33397,141.7],[43.20075,-1.33387,141.4],[43.20005,-1.33349,139.7],[43.19995,-1.33338,139.6],[43.19936,-1.333655,140.1],[43.19877,-1.33393,140.8],[43.198025,-1.333665,139.8],[43.19728,-1.3334,141.8],[43.19686,-1.33323,144.1],[43.1966,-1.3333,145.3],[43.19622,-1.33359,146.7],[43.19613,-1.33363,147.1],[43.1956,-1.33362,148.3],[43.19541,-1.33365,148.6],[43.19503,-1.33386,150.3],[43.19468,-1.33421,150.7],[43.1942,-1.33462,149.7],[43.19412,-1.33474,149.7],[43.19398,-1.33511,150.1],[43.19387,-1.33552,151.4],[43.1938,-1.33566,151.5],[43.19371,-1.33574,151.8],[43.19362,-1.33579,151.7],[43.1935,-1.3358,151.4],[43.19293,-1.33579,147.8],[43.19238,-1.33566,147.6],[43.19221,-1.33569,148.0],[43.19185,-1.3358,149.1],[43.19172,-1.33582,149.1],[43.19127,-1.3358,151.2],[43.19083,-1.33576,152.5],[43.19065,-1.33569,152.6],[43.19052,-1.33562,152.5],[43.19019,-1.33538,151.0],[43.19008,-1.33535,150.6],[43.18997,-1.33536,150.4],[43.18983,-1.3354,150.2],[43.18934,-1.33562,150.7],[43.18907,-1.33562,151.6],[43.18878,-1.33553,151.8],[43.188125,-1.33527,153.4],[43.18747,-1.33501,155.5],[43.1872,-1.33495,156.8],[43.18698,-1.33494,156.8],[43.18651,-1.33499,158.1],[43.18601,-1.33507,159.0],[43.18566,-1.33522,159.6],[43.1855,-1.33533,159.8],[43.18542,-1.33545,159.9],[43.18539,-1.33557,159.9],[43.18539,-1.33569,159.9],[43.18552,-1.33614,159.6],[43.18553,-1.33624,159.6],[43.18552,-1.33648,158.9],[43.18543,-1.33701,155.5],[43.18535,-1.3372,155.5],[43.1853,-1.33731,154.6],[43.18512,-1.33741,154.0],[43.18484,-1.33752,152.6],[43.18455,-1.33756,151.2],[43.18429,-1.33749,150.1],[43.18413,-1.33742,149.7],[43.1835,-1.33687,150.4],[43.18323,-1.33677,151.3],[43.18305,-1.33675,151.7],[43.18271,-1.33681,153.2],[43.1822,-1.33706,153.3],[43.18203,-1.33719,153.1],[43.18156,-1.33763,152.9],[43.18128,-1.33793,153.5],[43.1811,-1.3382,153.3],[43.18103,-1.33834,153.3],[43.1808,-1.33894,153.2],[43.1807,-1.33904,153.2],[43.18024,-1.33931,154.3],[43.17999,-1.33959,155.1],[43.17941,-1.34005,156.4],[43.17906,-1.34037,156.8],[43.1785,-1.34102,157.3],[43.17813,-1.34147,158.0],[43.17776,-1.34192,158.2],[43.17759,-1.34199,158.5],[43.17695,-1.34187,158.4],[43.17681,-1.3419,158.5],[43.1767,-1.34197,158.6],[43.17664,-1.34204,158.6],[43.17665,-1.34203,158.6],[43.176415,-1.342755,158.8],[43.17618,-1.34348,159.1],[43.17614,-1.3438,159.6],[43.17609,-1.34489,160.8],[43.17604,-1.34518,160.8],[43.17597,-1.34542,161.1],[43.17583,-1.34575,161.7],[43.17578,-1.34581,161.9],[43.17562,-1.34628,162.5],[43.17547,-1.34667,162.8],[43.17533,-1.34692,163.2],[43.17511,-1.34725,163.5],[43.17512,-1.34738,163.5],[43.17523,-1.34749,163.6],[43.17572,-1.34805,163.6],[43.17584,-1.34827,164.4],[43.17586,-1.34836,164.4],[43.17586,-1.34847,165.1],[43.17577,-1.34881,166.8],[43.17567,-1.34901,166.8],[43.17555,-1.3492,168.8],[43.17512,-1.34975,172.1],[43.17511,-1.34989,174.6],[43.17513,-1.34999,174.6],[43.17516,-1.35003,175.3],[43.17527,-1.35009,175.9],[43.17534,-1.35009,176.4],[43.17581,-1.34955,179.5],[43.17613,-1.34938,182.4],[43.17637,-1.34926,184.5],[43.17648,-1.34926,186.3],[43.17656,-1.34928,186.3],[43.17668,-1.34938,187.4],[43.17679,-1.34958,188.4],[43.17691,-1.34989,190.2],[43.17702,-1.35026,192.4],[43.17708,-1.35034,193.0],[43.17717,-1.35036,193.8],[43.17734,-1.35031,194.7],[43.17744,-1.3503,195.2],[43.17755,-1.35036,195.5],[43.17765,-1.35047,196.5],[43.17774,-1.35064,198.2],[43.1778,-1.3508,198.9],[43.17781,-1.35094,199.7],[43.17776,-1.35105,199.7],[43.17769,-1.35114,201.3],[43.1776,-1.35118,201.3],[43.17748,-1.35114,202.2],[43.17697,-1.3507,206.3],[43.17688,-1.35065,206.3],[43.1768,-1.35067,207.6],[43.17671,-1.35072,207.6],[43.17641,-1.35094,209.0],[43.17613,-1.35121,212.8],[43.17606,-1.35132,212.8],[43.17596,-1.35155,215.6],[43.17588,-1.35183,215.6],[43.17584,-1.35204,219.4],[43.175855,-1.35273,220.7],[43.17587,-1.35342,225.2],[43.17584,-1.35353,226.2],[43.1758,-1.35362,226.2],[43.17573,-1.35369,226.7],[43.17567,-1.35372,227.2],[43.17512,-1.35386,230.7],[43.175,-1.35393,232.4],[43.17485,-1.3541,232.4],[43.17475,-1.35424,234.4],[43.17467,-1.3544,234.4],[43.17449,-1.35514,239.3],[43.174295,-1.355805,243.7],[43.1741,-1.35647,246.6],[43.17384,-1.35695,249.4],[43.1738,-1.35715,250.8],[43.17379,-1.35732,250.8],[43.17382,-1.35765,253.3],[43.17386,-1.35785,254.5],[43.17393,-1.35804,256.3],[43.17399,-1.35813,256.3],[43.17406,-1.35819,256.3],[43.17417,-1.3582,256.9],[43.17445,-1.35819,260.5],[43.17486,-1.35814,261.7],[43.17522,-1.35817,264.3],[43.17542,-1.35816,265.4],[43.17586,-1.35823,268.0],[43.17602,-1.3583,270.5],[43.17633,-1.35844,273.4],[43.17684,-1.35897,277.5],[43.17705,-1.35935,279.4],[43.17711,-1.35952,280.0],[43.17715,-1.35982,281.6],[43.17726,-1.36034,285.7],[43.17738,-1.3607,286.3],[43.17738,-1.36087,287.1],[43.17734,-1.36119,288.0],[43.17734,-1.36138,288.9],[43.17739,-1.36159,290.1],[43.17748,-1.36185,291.5],[43.17751,-1.362,291.5],[43.17751,-1.36216,291.5],[43.17746,-1.36236,294.5],[43.17734,-1.36257,294.5],[43.17729,-1.36276,298.2],[43.17716,-1.36352,300.6],[43.17713,-1.36362,301.2],[43.17699,-1.3638,302.3],[43.17691,-1.36402,303.8],[43.17693,-1.36413,303.8],[43.17697,-1.36421,304.5],[43.17713,-1.36434,305.4],[43.1779,-1.36464,310.2],[43.17798,-1.36474,310.2],[43.17802,-1.36488,314.3],[43.17801,-1.36518,314.3],[43.17783,-1.36579,318.0],[43.17777,-1.36592,318.0],[43.17767,-1.36606,320.2],[43.17759,-1.36626,321.1],[43.1774,-1.36658,324.3],[43.17733,-1.36675,324.3],[43.17729,-1.36697,325.7],[43.17727,-1.36741,327.9],[43.17729,-1.36819,331.7],[43.17741,-1.36907,336.1],[43.17724,-1.36982,340.1],[43.17723,-1.36995,341.7],[43.17726,-1.37006,341.7],[43.17731,-1.37012,342.5],[43.17741,-1.37016,342.5],[43.17766,-1.37009,345.0],[43.17779,-1.37007,345.9],[43.17807,-1.37013,347.6],[43.17836,-1.3701,349.9],[43.17898,-1.3702,354.7],[43.1795,-1.37033,358.9],[43.17971,-1.37041,359.5],[43.18006,-1.37063,362.7],[43.18022,-1.37081,364.1],[43.18037,-1.37104,364.7],[43.18053,-1.37142,367.9],[43.18055,-1.37158,369.1],[43.18056,-1.37203,370.3],[43.18052,-1.37264,373.1],[43.18053,-1.37294,375.1],[43.18059,-1.37328,377.1],[43.18064,-1.37338,377.1],[43.18072,-1.37349,377.1],[43.18088,-1.37359,380.1],[43.18112,-1.37369,381.5],[43.18125,-1.37382,382.3],[43.18132,-1.374,383.7],[43.18133,-1.37412,383.7],[43.18131,-1.37427,384.8],[43.18132,-1.37436,384.8],[43.18137,-1.37443,384.8],[43.18144,-1.37447,386.6],[43.18198,-1.37464,389.1],[43.18232,-1.37487,392.0],[43.1827,-1.37524,395.5],[43.18285,-1.37542,397.9],[43.18293,-1.37549,398.7],[43.18301,-1.37552,398.7],[43.18331,-1.37555,401.9],[43.18338,-1.37558,402.5],[43.18342,-1.37565,402.7],[43.18342,-1.37573,402.8],[43.18343,-1.37573,402.8],[43.18341,-1.37582,403.1],[43.18331,-1.37595,403.3],[43.18309,-1.37607,403.6],[43.1828,-1.3762,403.8],[43.18268,-1.37623,404.0],[43.18248,-1.3762,404.7],[43.1822,-1.37613,406.4],[43.18199,-1.37606,407.1],[43.18187,-1.37603,409.4],[43.18173,-1.37606,409.4],[43.18137,-1.37626,412.5],[43.1809,-1.3765,416.4],[43.1807,-1.37653,420.4],[43.18058,-1.3765,420.4],[43.18028,-1.37636,422.5],[43.17971,-1.37619,426.2],[43.17921,-1.37578,429.4],[43.17901,-1.37555,433.4],[43.17891,-1.37548,433.8],[43.17881,-1.37534,434.3],[43.17873,-1.37531,435.4],[43.17867,-1.37531,435.9],[43.17839,-1.37558,437.8],[43.17809,-1.37573,439.2],[43.17802,-1.37582,440.1],[43.17798,-1.37592,440.7],[43.17796,-1.37616,442.8],[43.178,-1.3765,444.7],[43.17817,-1.37738,448.7],[43.17823,-1.37758,450.4],[43.17833,-1.3778,451.1],[43.17843,-1.37797,453.1],[43.17856,-1.37806,453.8],[43.17872,-1.37812,455.5],[43.1793,-1.37816,458.9],[43.17951,-1.37823,459.9],[43.1798,-1.3784,460.5],[43.17998,-1.37858,463.9],[43.18024,-1.3788,467.2],[43.18075,-1.37901,469.9],[43.18091,-1.37911,471.2],[43.18131,-1.37953,474.6],[43.18192,-1.38036,481.1],[43.18201,-1.38054,481.7],[43.18206,-1.3807,483.7],[43.18208,-1.38088,483.7],[43.18206,-1.38104,483.7],[43.18188,-1.3813,486.1],[43.1817,-1.38148,487.0],[43.18157,-1.38158,488.7],[43.18136,-1.38166,490.5],[43.18111,-1.38173,492.8],[43.18105,-1.38178,492.8],[43.1808,-1.38229,495.3],[43.18029,-1.38301,500.4],[43.18012,-1.38318,502.4],[43.17995,-1.38328,504.3],[43.17982,-1.38341,505.0],[43.17966,-1.38351,506.1],[43.17958,-1.38359,507.0],[43.17949,-1.38375,507.0],[43.17939,-1.38389,508.7],[43.17923,-1.38405,509.6],[43.17906,-1.38416,510.6],[43.17901,-1.38427,511.8],[43.179,-1.38439,511.8],[43.1791,-1.38519,518.2],[43.17912,-1.38555,519.1],[43.1791,-1.3858,520.2],[43.17906,-1.38596,520.8],[43.17893,-1.38622,521.7],[43.1789,-1.38636,524.7],[43.17891,-1.38646,524.7],[43.17896,-1.3866,524.7],[43.17903,-1.38667,526.4],[43.17912,-1.38673,526.4],[43.17927,-1.38677,527.4],[43.17962,-1.38677,529.3],[43.18011,-1.386565,534.8],[43.1806,-1.38636,537.8],[43.18072,-1.38633,539.2],[43.18079,-1.38633,540.2],[43.18089,-1.38636,540.2],[43.18099,-1.38643,541.2],[43.18113,-1.38657,543.0],[43.18124,-1.38683,544.5],[43.18131,-1.38694,544.5],[43.18138,-1.38701,544.5],[43.18152,-1.38711,546.7],[43.18166,-1.38715,546.7],[43.18232,-1.38732,552.4],[43.18314,-1.38749,558.6],[43.18322,-1.38755,559.6],[43.18325,-1.38763,559.8],[43.18324,-1.38778,562.9],[43.18301,-1.38817,563.7],[43.18275,-1.38873,566.5],[43.18261,-1.38907,569.4],[43.18255,-1.38915,569.4],[43.18225,-1.38944,572.1],[43.18206,-1.38969,575.5],[43.18203,-1.38985,575.5],[43.18204,-1.38996,575.5],[43.18223,-1.39029,578.6],[43.18227,-1.39051,579.6],[43.18227,-1.39064,579.6],[43.18223,-1.39094,581.6],[43.18226,-1.39148,584.3],[43.18223,-1.39163,585.3],[43.18215,-1.39178,586.1],[43.18195,-1.39192,587.8],[43.18182,-1.39199,588.3],[43.18153,-1.39205,589.7],[43.18145,-1.39212,591.4],[43.18141,-1.39223,591.7],[43.18139,-1.39244,593.1],[43.1814,-1.39304,596.8],[43.18136,-1.39352,599.4],[43.18139,-1.39392,600.4],[43.18131,-1.39422,601.8],[43.18119,-1.39443,603.2],[43.18105,-1.3946,604.6],[43.18079,-1.39473,607.3],[43.18042,-1.39521,610.2],[43.18035,-1.39535,611.9],[43.18024,-1.39578,614.4],[43.18011,-1.39599,615.0],[43.17989,-1.39613,617.3],[43.17937,-1.39623,619.8],[43.17897,-1.39649,625.3],[43.17864,-1.39663,627.3],[43.17845,-1.39663,628.9],[43.17834,-1.39664,629.4],[43.17825,-1.3967,630.0],[43.17804,-1.39718,634.1],[43.17784,-1.39779,636.7],[43.17764,-1.3984,639.6],[43.17741,-1.39893,644.2],[43.17722,-1.39931,647.5],[43.176925,-1.400155,652.8],[43.17663,-1.401,657.5],[43.17641,-1.40124,659.9],[43.17594,-1.40154,663.7],[43.17578,-1.40168,667.3],[43.17572,-1.40188,667.3],[43.17569,-1.40209,667.5],[43.17568,-1.4021,667.5],[43.17568,-1.4024,667.0],[43.17578,-1.40287,661.8],[43.17621,-1.40369,658.3],[43.176625,-1.40442,651.1],[43.17704,-1.40515,647.2],[43.17722,-1.40561,644.5],[43.17727,-1.40581,643.7],[43.17733,-1.40634,641.7],[43.17736,-1.40643,641.1],[43.17741,-1.40646,640.7],[43.17763,-1.40643,638.3],[43.17843,-1.40626,632.9],[43.17903,-1.40629,629.8],[43.17916,-1.40632,629.0],[43.179595,-1.406525,625.8],[43.18003,-1.40673,624.5],[43.18028,-1.4067,624.1],[43.18032,-1.4067,624.0],[43.18037,-1.40677,623.8],[43.18035,-1.40684,622.6],[43.18032,-1.40688,622.6],[43.18025,-1.4069,621.9],[43.18,-1.4069,620.6],[43.17973,-1.40678,620.2],[43.17938,-1.4067,617.6],[43.17899,-1.40673,616.6],[43.17851,-1.4068,614.4],[43.17818,-1.40695,612.7],[43.17785,-1.40725,610.6],[43.17725,-1.40815,606.6],[43.17709,-1.40832,605.5],[43.17703,-1.40833,605.2],[43.17697,-1.40832,604.7],[43.17691,-1.40826,604.7],[43.17687,-1.40817,604.2],[43.17678,-1.40749,601.3],[43.17667,-1.40704,599.2],[43.17636,-1.40615,597.7],[43.17629,-1.40609,597.5],[43.17626,-1.40611,597.5],[43.17623,-1.40613,597.5],[43.17622,-1.40617,596.1],[43.17641,-1.40666,593.3],[43.17647,-1.40691,591.9],[43.17653,-1.40759,587.7],[43.17659,-1.40827,584.5],[43.17659,-1.40888,582.5],[43.17662,-1.40904,581.7],[43.17668,-1.40914,580.6],[43.17684,-1.40924,579.8],[43.17703,-1.40921,578.2],[43.17731,-1.40908,575.3],[43.17752,-1.40897,574.3],[43.17769,-1.40883,572.4],[43.17801,-1.40846,569.0],[43.17819,-1.40832,569.0],[43.17849,-1.4082,566.0],[43.17888,-1.40826,564.1],[43.17899,-1.40832,564.1],[43.1791,-1.40846,563.6],[43.17935,-1.40897,560.0],[43.17946,-1.4091,560.0],[43.17995,-1.40948,557.1],[43.18008,-1.40952,556.6],[43.1803,-1.40954,554.2],[43.18077,-1.40944,551.3],[43.18124,-1.40934,549.1],[43.18143,-1.40932,548.1],[43.18157,-1.40934,547.5],[43.18194,-1.40958,547.3],[43.18208,-1.40959,547.5],[43.18228,-1.40959,548.2],[43.18234,-1.40965,548.2],[43.18235,-1.40968,548.2],[43.18232,-1.40975,548.2],[43.18228,-1.40978,547.2],[43.18186,-1.40975,544.4],[43.18154,-1.40966,542.7],[43.18141,-1.40968,542.7],[43.18121,-1.40978,540.1],[43.18067,-1.41012,536.0],[43.18045,-1.41022,534.6],[43.18014,-1.41029,531.9],[43.18002,-1.41027,531.9],[43.17919,-1.41003,528.9],[43.17903,-1.40996,525.2],[43.17891,-1.40988,525.2],[43.1787,-1.40955,523.8],[43.1786,-1.40951,523.2],[43.17849,-1.40951,522.6],[43.17834,-1.40965,522.0],[43.17815,-1.40992,518.4],[43.17787,-1.41039,516.3],[43.17768,-1.41066,514.3],[43.17745,-1.41088,513.5],[43.17697,-1.41148,510.7],[43.17682,-1.41158,509.9],[43.17663,-1.41168,509.3],[43.17658,-1.41175,509.3],[43.17656,-1.41183,509.0],[43.17656,-1.41184,509.0],[43.1766,-1.41189,509.0],[43.17666,-1.41189,508.4],[43.17704,-1.41168,506.3],[43.17731,-1.41135,504.6],[43.17772,-1.41097,501.9],[43.17813,-1.41059,500.4],[43.17823,-1.41032,499.4],[43.17831,-1.41026,499.4],[43.17839,-1.41022,498.9],[43.17847,-1.41023,498.4],[43.17861,-1.4105,495.6],[43.17867,-1.4107,495.6],[43.17877,-1.41131,493.2],[43.17889,-1.41169,490.0],[43.17902,-1.41196,488.6],[43.17931,-1.41232,485.8],[43.17956,-1.41257,484.2],[43.17965,-1.41263,483.2],[43.17977,-1.41264,482.7],[43.17998,-1.41259,482.3],[43.18044,-1.41226,479.5],[43.18065,-1.41215,479.5],[43.1809,-1.41212,478.4],[43.18111,-1.41212,476.9],[43.18118,-1.41219,476.9],[43.18122,-1.41228,476.2],[43.18123,-1.41236,476.2],[43.18117,-1.4128,472.3],[43.181,-1.41332,470.6],[43.1808,-1.41375,467.6],[43.18025,-1.41466,461.1],[43.18022,-1.41475,461.1],[43.18023,-1.41491,461.1],[43.18031,-1.41504,458.9],[43.18046,-1.41514,458.2],[43.18073,-1.41517,456.8],[43.18125,-1.41512,454.1],[43.18177,-1.41507,451.9],[43.18195,-1.41514,451.1],[43.18202,-1.4152,451.1],[43.18209,-1.41536,450.5],[43.18209,-1.41547,450.1],[43.18192,-1.41571,449.5],[43.18166,-1.41598,448.2],[43.18152,-1.41619,445.8],[43.18148,-1.41642,445.3],[43.18136,-1.41671,443.3],[43.18108,-1.41694,442.3],[43.18096,-1.41711,441.0],[43.18087,-1.41741,440.0],[43.18083,-1.41742,440.0],[43.18078,-1.41738,439.4],[43.18076,-1.41731,439.1],[43.18076,-1.41721,439.1],[43.1808,-1.41705,437.6],[43.18104,-1.4167,434.9],[43.18115,-1.41657,434.4],[43.18126,-1.41626,432.9],[43.18136,-1.41608,432.8],[43.18139,-1.41588,432.1],[43.18132,-1.41579,431.6],[43.18121,-1.41578,430.7],[43.1807,-1.41612,426.9],[43.17996,-1.41674,421.2],[43.17982,-1.4168,420.4],[43.17943,-1.41677,419.1],[43.1794,-1.4168,418.6],[43.17941,-1.41693,418.6],[43.17944,-1.41697,417.2],[43.17951,-1.417,417.2],[43.1796,-1.41701,416.5],[43.17979,-1.417,415.2],[43.18003,-1.41697,414.0],[43.18026,-1.41688,412.1],[43.18035,-1.41691,411.2],[43.18039,-1.41697,411.2],[43.1804,-1.417,410.6],[43.18037,-1.41707,410.6],[43.18031,-1.41714,409.3],[43.17999,-1.41738,408.0],[43.17992,-1.41749,404.9],[43.17989,-1.41758,404.9],[43.17989,-1.41768,404.9],[43.18008,-1.41855,400.7],[43.18004,-1.4191,398.7],[43.18007,-1.41992,393.2],[43.18018,-1.42073,388.4],[43.18028,-1.42118,386.5],[43.18069,-1.42205,382.1],[43.18125,-1.423,378.1],[43.18126,-1.4231,377.6],[43.18123,-1.42315,377.2],[43.18119,-1.42317,376.9],[43.18114,-1.42314,376.9],[43.18074,-1.42249,372.8],[43.18066,-1.42246,371.2],[43.18062,-1.42247,371.2],[43.1806,-1.42252,371.2],[43.1806,-1.4226,370.2],[43.18065,-1.42273,370.2],[43.18108,-1.423553,363.8],[43.18151,-1.424377,360.2],[43.18194,-1.4252,357.7],[43.18217,-1.42565,356.7],[43.18268,-1.42657,352.4],[43.18282,-1.42696,351.2],[43.18283,-1.42696,351.2],[43.18277,-1.4273,349.6],[43.18265,-1.42774,349.2],[43.18226,-1.42829,347.4],[43.18165,-1.42886,346.0],[43.18129,-1.42931,344.8],[43.18115,-1.42958,344.0],[43.1811,-1.42988,343.5],[43.18106,-1.43046,341.9],[43.1811,-1.4309,341.7],[43.18116,-1.43121,340.2],[43.18146,-1.43222,338.4],[43.1815,-1.43263,336.8],[43.18149,-1.43322,335.5],[43.18146,-1.43414,332.0],[43.18143,-1.43506,329.5],[43.1814,-1.43598,327.9],[43.181285,-1.43675,327.2],[43.18117,-1.43752,326.5],[43.18114,-1.43873,324.2],[43.1812,-1.43904,323.8],[43.18139,-1.43951,322.5],[43.18176,-1.44025,320.1],[43.18182,-1.44069,319.7],[43.18175,-1.44134,319.5],[43.18171,-1.44209,320.0],[43.18164,-1.44276,319.9],[43.18157,-1.44343,319.3],[43.18149,-1.44367,318.7],[43.18121,-1.44409,317.1],[43.18097,-1.44439,315.3],[43.18073,-1.44474,313.0],[43.18028,-1.44551,310.5],[43.1802,-1.44574,309.5],[43.18019,-1.44592,309.2],[43.18025,-1.44628,308.4],[43.18048,-1.44697,307.1],[43.18067,-1.447845,306.1],[43.18086,-1.44872,304.9],[43.180885,-1.449535,302.0],[43.18091,-1.45035,299.9],[43.18091,-1.45086,299.3],[43.18089,-1.45123,298.7],[43.18085,-1.45145,298.7],[43.18074,-1.45208,297.9],[43.180515,-1.45295,295.7],[43.18029,-1.45382,294.3],[43.18029,-1.45394,294.3],[43.18043,-1.45445,293.7],[43.18051,-1.45463,293.4],[43.18056,-1.45487,292.7],[43.18052,-1.45531,292.2],[43.18021,-1.45635,290.8],[43.18031,-1.45639,290.6],[43.18042,-1.45637,290.6],[43.18082,-1.45618,290.6],[43.18096,-1.45605,290.8],[43.18108,-1.45632,290.0],[43.18125,-1.45657,289.7],[43.18153,-1.45702,288.7],[43.18177,-1.45754,288.1],[43.182,-1.45784,287.0],[43.18244,-1.45811,286.6],[43.18254,-1.45814,286.5],[43.18272,-1.45825,286.0],[43.18321,-1.45877,284.6],[43.18344,-1.45904,284.6],[43.18352,-1.45918,284.1],[43.18358,-1.45942,284.1],[43.183595,-1.46006,283.1],[43.18361,-1.4607,282.4],[43.18371,-1.4614,282.1],[43.18394,-1.46256,280.9],[43.18394,-1.46287,280.5],[43.18386,-1.4634,280.1],[43.18386,-1.46375,280.0],[43.184,-1.464595,281.6],[43.18414,-1.46544,283.9],[43.18421,-1.46596,285.6],[43.18421,-1.46624,285.9],[43.18416,-1.46662,286.5],[43.18407,-1.46704,285.7],[43.1839,-1.46758,283.9],[43.18356,-1.46849,277.9],[43.18322,-1.4694,273.6],[43.18285,-1.47015,272.9],[43.18254,-1.47092,272.8],[43.18218,-1.47161,269.9],[43.18179,-1.47255,267.3],[43.181478,-1.47344,266.0],[43.181165,-1.47433,264.7],[43.180853,-1.47522,263.7],[43.18054,-1.47611,262.6],[43.1802,-1.47678,261.6],[43.18007,-1.4773,261.3],[43.17984,-1.47753,259.8],[43.17975,-1.47777,259.8],[43.17965,-1.47812,259.5],[43.17959,-1.47866,259.0],[43.17962,-1.47889,258.5],[43.17985,-1.4794,258.0],[43.17998,-1.47974,257.7],[43.18013,-1.48042,257.2],[43.180315,-1.481455,255.7],[43.1805,-1.48249,254.2],[43.180485,-1.4833,253.4],[43.18047,-1.48411,251.3],[43.18043,-1.48448,251.1],[43.18031,-1.48513,250.3],[43.18019,-1.48561,250.2],[43.17998,-1.48635,249.6],[43.17999,-1.48666,249.2],[43.1801,-1.48758,248.3],[43.18027,-1.48871,246.2],[43.18044,-1.48984,244.7],[43.18053,-1.49016,244.6],[43.18061,-1.49032,244.7],[43.18066,-1.49034,244.7],[43.18078,-1.49032,244.6],[43.18118,-1.49014,244.9],[43.18133,-1.49011,245.2],[43.182,-1.489775,246.8],[43.18267,-1.48944,251.7],[43.18286,-1.48933,251.7],[43.18313,-1.48909,253.8],[43.18335,-1.48879,255.6],[43.18378,-1.48781,261.2],[43.18406,-1.4873,263.6],[43.18418,-1.48713,264.6],[43.18433,-1.48696,265.3],[43.18466,-1.4867,265.6],[43.18483,-1.4866,265.5],[43.18507,-1.4865,265.3],[43.18561,-1.48638,264.9],[43.18649,-1.48631,264.4],[43.18733,-1.48638,265.4],[43.188115,-1.486457,266.7],[43.1889,-1.486535,267.8],[43.189685,-1.486612,268.2],[43.19047,-1.48669,268.1],[43.19078,-1.48669,268.4],[43.19108,-1.48665,268.6],[43.191865,-1.48645,269.3],[43.19265,-1.48625,269.7],[43.19277,-1.48619,270.1],[43.193,-1.48604,270.4],[43.19309,-1.48594,270.4],[43.19334,-1.48558,271.2],[43.193655,-1.484935,273.5],[43.19397,-1.48429,277.4],[43.19407,-1.48412,277.4],[43.19428,-1.48387,278.6],[43.19441,-1.48378,279.0],[43.19464,-1.48368,279.5],[43.19487,-1.48364,279.8],[43.195577,-1.48367,281.1],[43.196283,-1.4837,283.0],[43.19699,-1.48373,287.2],[43.1975,-1.48381,289.6],[43.19803,-1.48394,295.9],[43.19831,-1.48404,296.1],[43.19868,-1.48425,298.7],[43.19924,-1.48462,299.1],[43.19947,-1.48475,299.3],[43.20032,-1.48506,299.7],[43.20058,-1.48509,299.8],[43.20139,-1.48509,301.9],[43.2019,-1.48513,303.4],[43.202585,-1.485355,305.9],[43.20327,-1.48558,307.9],[43.20375,-1.485725,310.6],[43.20423,-1.48587,314.7],[43.20462,-1.48602,317.2],[43.20515,-1.48644,320.4],[43.20541,-1.4866,321.6],[43.205875,-1.486845,326.0],[43.20634,-1.48709,332.2],[43.20668,-1.48727,332.2],[43.20703,-1.4875,335.3],[43.2076,-1.48796,338.5],[43.20817,-1.48842,342.1],[43.20874,-1.48888,343.8],[43.20923,-1.48929,345.8],[43.20972,-1.4897,347.2],[43.21032,-1.489825,351.0],[43.21092,-1.48995,354.5],[43.211657,-1.49005,360.1],[43.212393,-1.49015,365.0],[43.21313,-1.49025,371.3],[43.21328,-1.49029,371.9],[43.21381,-1.49052,374.6],[43.21434,-1.4906,377.9],[43.21519,-1.4909,384.2],[43.21586,-1.49097,388.9],[43.2161,-1.49106,390.3],[43.21622,-1.49113,391.0],[43.216865,-1.49174,391.6],[43.21751,-1.49235,391.5],[43.21767,-1.49244,390.2],[43.21789,-1.49252,391.3],[43.21809,-1.49248,391.6],[43.21831,-1.49236,393.2],[43.21848,-1.49216,394.1],[43.21882,-1.49151,398.9],[43.21896,-1.4913,401.2],[43.21905,-1.49121,401.2],[43.21919,-1.49113,403.3],[43.21973,-1.49096,407.1],[43.21989,-1.49087,407.1],[43.22021,-1.49065,408.9],[43.22043,-1.49043,410.2],[43.22052,-1.49029,411.7],[43.2207,-1.48993,414.1],[43.22092,-1.4891,417.7],[43.22104,-1.48887,419.1],[43.22119,-1.48872,421.6],[43.22134,-1.48862,422.4],[43.22149,-1.48855,424.1],[43.22163,-1.48852,424.1],[43.22178,-1.48853,425.7],[43.22193,-1.4886,427.4],[43.22205,-1.4887,428.5],[43.2222,-1.4889,430.9],[43.22228,-1.48906,430.9],[43.22234,-1.48924,432.0],[43.2224,-1.49008,436.2],[43.22243,-1.49028,438.2],[43.2225,-1.49049,439.2],[43.22259,-1.49066,440.3],[43.2227,-1.49079,440.3],[43.22293,-1.49089,443.4],[43.22373,-1.49102,448.8],[43.22422,-1.491075,453.3],[43.22471,-1.49113,456.6],[43.22495,-1.49123,459.7],[43.22511,-1.49133,460.9],[43.2253,-1.49158,462.9],[43.225515,-1.492185,466.5],[43.22573,-1.49279,470.6],[43.22578,-1.49309,472.7],[43.22576,-1.49336,473.6],[43.225665,-1.49401,474.7],[43.22557,-1.49466,475.4],[43.225505,-1.4953,476.6],[43.22544,-1.49594,478.4],[43.22533,-1.496585,479.3],[43.22522,-1.49723,480.6],[43.2252,-1.49746,481.2],[43.22524,-1.49768,482.2],[43.22532,-1.49788,483.4],[43.22544,-1.49804,484.8],[43.225885,-1.498415,489.0],[43.22633,-1.49879,492.1],[43.22649,-1.49885,493.3],[43.22663,-1.49889,494.6],[43.227495,-1.49891,501.2],[43.22836,-1.49893,507.1],[43.22851,-1.49893,507.1],[43.22852,-1.49892,507.1],[43.22862,-1.49889,507.1],[43.22878,-1.49875,509.4],[43.22895,-1.49852,509.4],[43.22932,-1.49746,515.4],[43.22944,-1.49727,519.7],[43.22956,-1.49716,519.7],[43.22977,-1.49706,520.9],[43.23009,-1.49706,521.8],[43.23073,-1.49709,526.7],[43.23104,-1.49713,528.8],[43.23136,-1.49723,531.2],[43.23173,-1.49746,534.7],[43.23222,-1.49791,538.7],[43.23254,-1.49811,540.3],[43.23265,-1.49814,542.5],[43.2329,-1.49814,543.3],[43.23313,-1.49812,544.5],[43.23357,-1.49797,547.4],[43.23415,-1.49784,550.2],[43.23473,-1.49767,553.2],[43.23491,-1.49758,554.4],[43.2352,-1.49737,555.3],[43.23538,-1.49709,556.1],[43.23548,-1.49685,557.7],[43.23553,-1.49652,558.6],[43.23559,-1.4957,562.5],[43.2358,-1.4948,565.6],[43.23591,-1.49452,566.4],[43.23607,-1.49432,566.9],[43.23623,-1.49422,567.0],[43.23632,-1.49419,567.1],[43.23638,-1.49418,566.9],[43.23672,-1.49421,565.0],[43.23695,-1.49418,564.0],[43.23706,-1.49409,561.8],[43.2372,-1.49391,560.4],[43.23724,-1.4938,560.4],[43.23728,-1.4936,558.6],[43.23733,-1.49286,555.9],[43.23736,-1.4927,554.9],[43.23757,-1.49208,553.1],[43.23758,-1.49174,552.4],[43.2375,-1.49116,551.2],[43.2375,-1.49082,550.9],[43.23746,-1.49021,549.1],[43.23753,-1.49002,548.6],[43.23758,-1.48995,547.6],[43.23766,-1.48988,547.3],[43.23797,-1.48971,545.3],[43.23816,-1.48957,542.9],[43.23842,-1.48926,540.7],[43.23848,-1.48909,540.7],[43.23851,-1.48896,538.7],[43.2385,-1.4888,538.7],[43.2384,-1.48838,537.1],[43.23838,-1.48821,536.2],[43.23839,-1.48804,536.2],[43.23851,-1.48728,533.7],[43.23863,-1.48652,531.5],[43.23868,-1.48631,531.0],[43.23874,-1.48618,531.0],[43.23881,-1.48609,529.7],[43.23909,-1.48581,528.7],[43.23912,-1.4857,528.2],[43.23914,-1.48547,526.8],[43.23902,-1.48506,525.5],[43.239,-1.48492,525.2],[43.23907,-1.48462,524.1],[43.2392,-1.48426,523.3],[43.23939,-1.48401,521.6],[43.23983,-1.48367,519.5],[43.23999,-1.48368,518.2],[43.24009,-1.48374,517.4],[43.2405,-1.48388,515.1],[43.24073,-1.48394,512.3],[43.24093,-1.48394,512.3],[43.24118,-1.48391,508.9],[43.2413,-1.48384,508.2],[43.24146,-1.48367,506.7],[43.24157,-1.4835,505.4],[43.24167,-1.48326,504.8],[43.24171,-1.48272,502.4],[43.24169,-1.48235,501.8],[43.24171,-1.48208,501.4],[43.24173,-1.48198,501.2],[43.24183,-1.48177,500.9],[43.24188,-1.48171,500.5],[43.24201,-1.48168,499.9],[43.24245,-1.48181,497.0],[43.24289,-1.48194,494.6],[43.243,-1.48192,494.1],[43.2432,-1.48181,492.6],[43.24335,-1.48164,491.1],[43.24346,-1.48131,489.9],[43.24354,-1.48049,488.3],[43.24361,-1.48031,487.8],[43.24373,-1.48021,487.4],[43.24382,-1.4802,486.9],[43.24382,-1.48019,486.9],[43.24398,-1.48021,485.5],[43.24405,-1.48025,485.5],[43.24412,-1.48031,484.0],[43.24421,-1.48045,482.9],[43.24447,-1.481025,480.3],[43.24473,-1.4816,478.0],[43.24493,-1.48191,476.4],[43.24508,-1.48204,475.6],[43.24526,-1.48214,474.6],[43.24577,-1.48236,471.2],[43.246625,-1.48264,465.3],[43.24748,-1.48292,458.1],[43.24833,-1.48326,452.5],[43.24881,-1.4834,450.6],[43.24898,-1.48341,449.7],[43.24911,-1.4834,449.2],[43.24924,-1.4833,447.6],[43.2496,-1.4829,445.1],[43.24968,-1.48287,445.1],[43.24978,-1.48286,444.6],[43.24988,-1.48287,443.7],[43.25002,-1.48292,443.7],[43.25067,-1.48337,438.3],[43.25105,-1.4835,436.3],[43.25131,-1.48351,434.6],[43.25146,-1.48348,433.5],[43.2522,-1.4832,429.0],[43.25252,-1.48314,425.7],[43.25279,-1.48315,424.7],[43.253,-1.48321,422.8],[43.25321,-1.48334,421.9],[43.25355,-1.48368,418.5],[43.25378,-1.48387,416.2],[43.25394,-1.48394,416.2],[43.25452,-1.48411,410.1],[43.2551,-1.48428,406.5],[43.25568,-1.48462,401.4],[43.25626,-1.48496,398.3],[43.25647,-1.48514,397.0],[43.25687,-1.48557,392.2],[43.25711,-1.48578,390.8],[43.25735,-1.48592,388.4],[43.25783,-1.48611,383.8],[43.25852,-1.48625,379.5],[43.2587,-1.48629,379.5],[43.25881,-1.48635,377.6],[43.25893,-1.48645,376.7],[43.25904,-1.48662,376.7],[43.25923,-1.48753,370.9],[43.25944,-1.48821,367.2],[43.25959,-1.48848,366.2],[43.25966,-1.48855,366.2],[43.25984,-1.48869,363.3],[43.2601,-1.48872,361.0],[43.26063,-1.488705,358.1],[43.26116,-1.48869,354.5],[43.26185,-1.48869,347.5],[43.26204,-1.48875,346.0],[43.26221,-1.48887,343.7],[43.26286,-1.4895,337.8],[43.26306,-1.4896,336.8],[43.26324,-1.48961,336.1],[43.2634,-1.48957,332.8],[43.26357,-1.48943,332.1],[43.26365,-1.48933,330.7],[43.26385,-1.48896,329.2],[43.2639,-1.48879,328.7],[43.26394,-1.48863,328.5],[43.26403,-1.48808,327.7],[43.26411,-1.48798,327.0],[43.2642,-1.48798,326.2],[43.26421,-1.48799,326.2],[43.26427,-1.48808,326.2],[43.26429,-1.48814,323.2],[43.26429,-1.48825,323.2],[43.264215,-1.48888,318.0],[43.26414,-1.48951,315.6],[43.26413,-1.48971,314.2],[43.26416,-1.49011,312.1],[43.26429,-1.49079,308.4],[43.2643,-1.49096,307.7],[43.26429,-1.49109,306.6],[43.26422,-1.49134,305.0],[43.26415,-1.49147,303.5],[43.26404,-1.49162,302.4],[43.26379,-1.49185,300.0],[43.26366,-1.49192,299.2],[43.2633,-1.49201,297.8],[43.26297,-1.49191,296.8],[43.2629,-1.49191,296.4],[43.26281,-1.49197,296.0],[43.26278,-1.49204,295.5],[43.26279,-1.49215,295.1],[43.26286,-1.49225,294.3],[43.26361,-1.49239,287.3],[43.2644,-1.49265,281.6],[43.26453,-1.49272,280.8],[43.26473,-1.49289,279.7],[43.26481,-1.493,279.1],[43.26517,-1.49367,276.4],[43.26537,-1.49397,275.3],[43.26587,-1.49445,270.9],[43.26605,-1.49457,269.5],[43.26636,-1.49469,268.3],[43.26685,-1.49485,265.1],[43.26742,-1.49506,259.7],[43.26807,-1.49524,256.9],[43.26822,-1.49541,255.6],[43.26825,-1.49551,254.8],[43.26825,-1.49574,253.3],[43.26815,-1.49604,248.5],[43.26794,-1.49638,246.3],[43.26758,-1.49689,240.4],[43.26699,-1.49746,236.0],[43.26683,-1.4975,236.0],[43.26652,-1.49737,234.8],[43.2664,-1.4974,234.7],[43.26635,-1.4975,234.2],[43.26635,-1.49757,233.9],[43.26639,-1.4977,232.1],[43.26681,-1.49791,226.1],[43.26694,-1.49791,222.9],[43.26708,-1.49791,221.1],[43.26747,-1.49777,215.6],[43.26824,-1.49767,208.9],[43.26833,-1.49763,205.7],[43.26841,-1.49757,205.7],[43.26847,-1.49747,204.7],[43.26863,-1.49709,202.9],[43.26878,-1.49693,200.0],[43.26913,-1.49673,197.0],[43.26926,-1.49662,197.0],[43.26936,-1.49648,189.9],[43.26954,-1.49617,189.9],[43.26982,-1.49563,185.1],[43.26989,-1.49527,182.4],[43.26994,-1.49462,177.4],[43.26997,-1.49445,174.7],[43.27009,-1.49418,171.8],[43.27019,-1.49404,171.8],[43.2704,-1.49387,168.8],[43.27069,-1.49377,167.7],[43.27098,-1.49381,166.9],[43.27152,-1.49396,165.3],[43.2718,-1.49405,164.9],[43.27191,-1.49411,165.0],[43.27206,-1.49428,165.6],[43.27258,-1.49506,169.2],[43.2727,-1.49519,171.9],[43.27286,-1.4953,173.3],[43.27318,-1.49546,175.3],[43.2738,-1.495975,178.4],[43.27442,-1.49649,174.8],[43.27456,-1.49663,174.4],[43.27466,-1.49679,174.0],[43.27474,-1.49697,173.7],[43.27494,-1.49795,170.7],[43.27494,-1.49811,170.2],[43.27491,-1.49828,170.2],[43.27475,-1.49885,166.6],[43.27436,-1.49954,162.8],[43.27425,-1.49978,160.2],[43.27403,-1.50042,156.5],[43.27398,-1.50065,155.5],[43.27397,-1.50085,154.1],[43.27399,-1.50113,152.9],[43.27402,-1.50126,150.4],[43.27422,-1.50177,147.3],[43.27427,-1.50204,146.3],[43.27427,-1.50222,144.6],[43.27421,-1.50259,142.9],[43.2742,-1.50292,141.1],[43.27427,-1.50327,139.9],[43.27437,-1.50367,136.7],[43.27445,-1.50388,136.7],[43.27462,-1.50418,133.2],[43.27489,-1.50441,131.8],[43.27505,-1.5045,130.6],[43.27504,-1.50449,130.6],[43.27519,-1.50452,129.2],[43.27537,-1.50453,127.6],[43.27557,-1.50451,127.1],[43.27602,-1.50435,124.1],[43.27623,-1.50425,123.0],[43.27636,-1.50414,120.8],[43.27681,-1.50367,118.0],[43.27693,-1.50358,117.2],[43.27704,-1.50353,116.3],[43.27718,-1.50351,116.3],[43.27753,-1.50351,114.2],[43.27797,-1.50347,112.3],[43.27812,-1.5035,111.8],[43.27854,-1.50367,107.4],[43.27934,-1.50381,101.4],[43.27995,-1.50418,101.6],[43.28057,-1.5046,104.0],[43.28119,-1.50502,105.6],[43.28159,-1.5052,104.7],[43.28182,-1.50527,104.0],[43.28252,-1.50538,101.6],[43.28322,-1.50549,98.7],[43.28392,-1.5056,95.9],[43.28462,-1.50571,94.8],[43.28464,-1.50563,95.5],[43.2847,-1.50558,95.5],[43.28477,-1.50558,95.4],[43.28482,-1.50565,95.1],[43.28484,-1.50575,94.3],[43.28546,-1.50588,92.4],[43.28571,-1.50594,91.6],[43.28614,-1.50596,89.8],[43.28674,-1.50592,87.3],[43.28689,-1.50583,87.9],[43.28697,-1.50574,87.9],[43.28704,-1.50575,87.9],[43.2871,-1.5058,88.0],[43.28712,-1.50585,88.0],[43.28731,-1.50595,85.2],[43.287885,-1.50593,82.6],[43.28846,-1.50591,81.5],[43.28874,-1.50587,80.7],[43.28937,-1.50576,78.9],[43.28957,-1.50561,78.7],[43.28961,-1.50553,79.0],[43.28969,-1.50549,79.0],[43.28998,-1.50565,76.8],[43.29044,-1.50562,74.6],[43.2909,-1.50559,73.4],[43.29106,-1.5055,73.9],[43.29109,-1.50547,74.0],[43.29117,-1.50545,74.0],[43.29124,-1.5055,73.9],[43.29145,-1.50559,71.7],[43.29227,-1.5055,70.5],[43.29232,-1.50551,70.5],[43.29277,-1.50543,69.7],[43.29299,-1.50531,69.6],[43.29303,-1.50527,69.6],[43.29311,-1.5051,69.7],[43.29316,-1.50506,69.7],[43.29332,-1.50498,69.6],[43.29343,-1.5048,69.9],[43.29349,-1.50458,70.4],[43.29351,-1.50432,70.6],[43.2935,-1.50406,70.8],[43.29343,-1.50333,73.7],[43.29343,-1.50313,73.7],[43.29362,-1.50213,77.1],[43.2938,-1.5013,80.5],[43.29412,-1.50058,84.3],[43.29417,-1.50045,84.3],[43.2942,-1.50028,85.6],[43.29423,-1.49996,86.7],[43.2942,-1.4994,89.2],[43.294135,-1.498725,91.9],[43.29407,-1.49805,93.3],[43.29404,-1.49753,95.5],[43.29407,-1.49713,98.0],[43.2942,-1.49673,99.2],[43.29428,-1.49659,100.8],[43.29456,-1.49621,103.1],[43.29485,-1.49597,105.9],[43.29533,-1.49574,107.5],[43.29554,-1.4956,109.3],[43.29567,-1.49546,111.1],[43.29584,-1.49514,112.1],[43.29606,-1.49449,115.1],[43.29613,-1.49435,116.3],[43.29653,-1.49374,119.0],[43.29691,-1.49333,121.7],[43.29712,-1.49316,122.8],[43.29736,-1.49302,124.7],[43.29765,-1.49293,126.5],[43.29798,-1.49296,129.3],[43.29821,-1.49304,130.7],[43.29845,-1.4932,131.8],[43.29891,-1.49371,132.0],[43.29917,-1.49397,131.2],[43.29939,-1.49414,130.2],[43.2996,-1.49425,129.0],[43.30002,-1.49439,127.5],[43.30021,-1.49441,126.6],[43.30054,-1.49441,125.4],[43.30073,-1.49438,124.7],[43.30104,-1.49428,124.3],[43.30163,-1.49391,123.1],[43.30222,-1.49354,122.8],[43.3025,-1.49347,122.4],[43.30259,-1.4935,122.4],[43.30267,-1.49357,122.4],[43.30274,-1.49364,122.2],[43.3028,-1.49377,122.2],[43.303025,-1.494615,121.9],[43.30325,-1.49546,121.5],[43.30335,-1.49568,121.2],[43.30355,-1.49591,120.4],[43.30381,-1.49605,119.2],[43.30405,-1.49627,118.4],[43.30424,-1.49652,118.4],[43.3044,-1.49685,115.5],[43.304575,-1.49743,114.7],[43.30475,-1.49801,115.8],[43.30489,-1.49837,117.0],[43.30527,-1.49747,118.8],[43.30537,-1.49737,119.5],[43.30581,-1.49723,119.4],[43.30625,-1.49709,117.6],[43.30641,-1.49707,116.9],[43.3066,-1.4971,116.2],[43.30676,-1.49695,115.7],[43.30681,-1.49701,115.7],[43.30677,-1.49725,116.1],[43.30684,-1.4973,116.5],[43.30687,-1.49738,116.5],[43.30686,-1.49793,118.6],[43.30679,-1.49877,120.1],[43.30723,-1.49897,117.1],[43.30751,-1.49901,115.9],[43.30812,-1.49905,112.9],[43.30873,-1.499045,112.3],[43.30934,-1.49904,111.5],[43.30981,-1.499,110.4],[43.31,-1.49892,110.4],[43.31006,-1.49892,110.2],[43.31008,-1.49902,110.1],[43.31007,-1.49906,110.1],[43.31009,-1.49927,106.6],[43.31048,-1.50028,101.3],[43.31059,-1.50046,100.8],[43.31073,-1.50055,100.4],[43.31087,-1.50058,100.4],[43.31115,-1.50053,100.6],[43.31135,-1.50044,100.3],[43.31127,-1.49997,100.1],[43.31128,-1.49925,99.3],[43.31129,-1.49853,97.7],[43.31134,-1.49819,95.7],[43.31145,-1.49792,93.6],[43.31157,-1.4977,91.5],[43.31167,-1.49757,91.5],[43.31215,-1.49713,84.7],[43.31261,-1.496535,83.6],[43.31307,-1.49594,87.2],[43.31319,-1.49581,88.9],[43.31354,-1.49553,91.7],[43.3139,-1.495125,93.6],[43.31426,-1.49472,97.0],[43.31449,-1.49445,98.3],[43.314915,-1.493745,100.6],[43.31534,-1.49304,102.0],[43.31554,-1.49262,102.6],[43.31588,-1.49174,104.3],[43.31622,-1.49086,106.2],[43.31656,-1.48998,108.3],[43.31674,-1.48975,108.9],[43.31724,-1.48934,109.9],[43.31738,-1.4892,110.1],[43.31758,-1.48896,110.2],[43.31802,-1.48835,111.2],[43.31849,-1.48753,113.3],[43.31865,-1.4873,115.2],[43.31887,-1.48709,115.5],[43.31938,-1.486735,117.8],[43.31989,-1.48638,120.1],[43.32011,-1.48614,121.2],[43.32029,-1.48591,122.1],[43.32086,-1.48499,125.2],[43.32112,-1.48445,126.6],[43.32138,-1.48391,129.9],[43.32154,-1.4836,132.5],[43.32175,-1.48316,134.2],[43.32202,-1.48228,136.9],[43.32208,-1.48214,137.1],[43.32221,-1.48194,137.3],[43.322555,-1.4815,138.0],[43.3229,-1.48106,141.4],[43.32331,-1.480725,144.5],[43.32372,-1.48039,148.3],[43.32381,-1.48029,148.7],[43.32392,-1.48012,149.2],[43.32439,-1.47916,150.9],[43.32486,-1.4782,153.7],[43.32533,-1.47724,157.5],[43.32549,-1.47699,158.5],[43.32583,-1.47662,160.3],[43.32602,-1.47638,162.4],[43.326505,-1.475515,165.6],[43.32699,-1.47465,170.6],[43.32707,-1.47455,171.5],[43.32719,-1.47445,171.5],[43.3273,-1.47439,174.1],[43.32772,-1.47425,175.1],[43.32784,-1.47416,174.9],[43.32809,-1.47389,174.9],[43.32834,-1.47357,168.2],[43.3285,-1.47327,167.2],[43.32866,-1.4729,165.3],[43.3287,-1.47276,164.6],[43.3287,-1.47259,163.5],[43.3286,-1.47204,159.0],[43.32859,-1.47191,159.0],[43.32862,-1.47177,159.0],[43.32877,-1.4714,155.2],[43.32881,-1.47093,151.9],[43.32886,-1.47082,151.0],[43.32893,-1.47073,151.0],[43.32901,-1.4707,148.9],[43.32953,-1.47062,144.2],[43.32974,-1.47053,143.5],[43.32987,-1.47042,142.8],[43.32997,-1.47025,140.4],[43.33002,-1.46992,138.6],[43.33002,-1.46961,137.4],[43.33001,-1.46948,136.0],[43.32994,-1.46913,134.2],[43.32992,-1.4689,133.1],[43.32996,-1.46865,131.6],[43.33005,-1.46849,129.4],[43.33016,-1.46835,129.4],[43.33047,-1.46811,127.3],[43.33055,-1.46801,124.1],[43.33059,-1.46792,124.1],[43.33062,-1.46774,124.1],[43.33062,-1.46737,120.7],[43.33064,-1.46721,120.7],[43.33073,-1.46706,118.2],[43.33094,-1.46683,116.7],[43.33102,-1.4666,115.6],[43.33102,-1.46635,114.5],[43.33098,-1.46591,111.9],[43.33099,-1.46574,110.4],[43.33103,-1.46564,109.6],[43.33111,-1.46555,109.6],[43.33149,-1.46543,105.8],[43.33168,-1.46533,104.6],[43.3319,-1.46517,102.0],[43.3322,-1.4649,98.1],[43.33234,-1.46472,97.4],[43.3324,-1.46459,96.7],[43.33244,-1.46442,95.5],[43.33248,-1.46401,92.3],[43.33251,-1.46389,92.3],[43.33257,-1.46378,90.0],[43.33264,-1.46371,90.0],[43.33302,-1.46355,87.0],[43.33315,-1.46348,85.4],[43.33335,-1.46334,84.0],[43.33381,-1.46296,79.8],[43.33391,-1.46286,78.5],[43.33402,-1.46269,78.5],[43.33415,-1.46238,73.7],[43.3342,-1.46219,73.7],[43.3342,-1.46172,71.0],[43.33417,-1.46127,70.4],[43.33419,-1.461,68.0],[43.33422,-1.4609,68.0],[43.3344,-1.46055,65.9],[43.33458,-1.46028,64.6],[43.33521,-1.4594,59.4],[43.33539,-1.45923,58.8],[43.33549,-1.45924,58.3],[43.33557,-1.45894,58.8],[43.33573,-1.45862,58.8],[43.336263,-1.45784,59.3],[43.336797,-1.45706,59.4],[43.33733,-1.45628,59.1],[43.33767,-1.45574,58.9],[43.33792,-1.45523,58.6],[43.33826,-1.45432,58.7],[43.33838,-1.45406,59.1],[43.33858,-1.45379,59.3],[43.33876,-1.45358,59.9],[43.33917,-1.453175,61.2],[43.33958,-1.45277,61.4],[43.33973,-1.45255,61.2],[43.33983,-1.45232,61.1],[43.33989,-1.45195,61.4],[43.33992,-1.45167,61.5],[43.33989,-1.45157,61.7],[43.3399,-1.45147,61.7],[43.33984,-1.45123,62.0],[43.339447,-1.450547,64.3],[43.339053,-1.449863,65.8],[43.33866,-1.44918,68.8],[43.33848,-1.44879,70.3],[43.33842,-1.44857,71.4],[43.33839,-1.44839,73.2],[43.33838,-1.447725,75.8],[43.33837,-1.44706,77.4],[43.33823,-1.44662,78.6],[43.33825,-1.44656,78.6],[43.33831,-1.44649,78.6],[43.33839,-1.44626,76.6],[43.33846,-1.44592,75.3],[43.33851,-1.44578,74.7],[43.33861,-1.44564,73.1],[43.33878,-1.44547,72.2],[43.3391,-1.44527,67.9]] }
];
const MONDES = [
  { id: "camargue", nom: "Étangs de Camargue", desc: "Plat : 36 km entre étangs et marais salants, flamants roses, chevaux blancs", theme: "camargue", route: routeCamargue(), synth: true, sansDecor: true, integre: true },
  { id: "tulipes", nom: "Route des Tulipes", desc: "Plat : 36 km dans les polders de Hollande, champs de tulipes, canaux et moulins", theme: "hollande", route: routeHollande(), synth: true, sansDecor: true, integre: true },
  { id: "valensole", nom: "Lavandes de Valensole", desc: "Vallonné : boucle sur le plateau de Provence, lavande, tournesols et village perché", theme: "provence", route: routeProvence(), synth: true, sansDecor: true, integre: true },
  { id: "volcans", nom: "Volcans d’Auvergne", desc: "Moyenne montagne : quatre côtes entre les puys, villages de pierre noire, lacs", theme: "auvergne", route: routeAuvergne(), synth: true, sansDecor: true, integre: true },
  { id: "fjord", nom: "Route du Fjord", desc: "Moyenne montagne : le long du fjord puis 8 km de montée au-dessus de l’eau, cascades", theme: "fjord", route: routeFjord(), synth: true, sansDecor: true, integre: true },
  { id: "sella", nom: "Tour de la Sella", desc: "Haute montagne : quatre cols des Dolomites, lacets, parois de roche et lacs turquoise", theme: "dolomites", route: routeDolomites(), synth: true, sansDecor: true, integre: true },
  { id: "landes", nom: "Pistes des Landes", desc: "Gravel plat : 40 km de pistes entre les pins, sable, boue et un gué", theme: "landes", route: routeLandes(), synth: true, sansDecor: true, integre: true },
  { id: "causses", nom: "Causses du Larzac", desc: "Gravel vallonné : 55 km de drailles de pierre blanche au milieu des brebis", theme: "causses", route: routeCausses(), synth: true, sansDecor: true, integre: true },
  { id: "kansas", nom: "Grandes Plaines du Kansas", desc: "Gravel au long cours : 100 km de pistes sans fin dans la prairie", theme: "kansas", route: routeKansas(), synth: true, sansDecor: true, integre: true },
  { id: "gerone", nom: "Chemins de Gérone", desc: "Gravel de moyenne montagne : 60 km de forêts, de terre ocre et de villages de pierre", theme: "gerone", route: routeGerone(), synth: true, sansDecor: true, integre: true },
  { id: "islande", nom: "Piste d’Islande", desc: "Gravel de moyenne montagne : 45 km de sable noir, de lave et de gués", theme: "islande", route: routeIslande(), synth: true, sansDecor: true, integre: true },
  { id: "assietta", nom: "Route de l’Assietta", desc: "Gravel de haute montagne : 50 km, une piste militaire en crête dans les Alpes", theme: "assietta", route: routeAssietta(), synth: true, sansDecor: true, integre: true },
  { id: "alpes", nom: "Grand Col des Alpes", desc: "Montagne, 60 km, 2 500 m de D+", theme: "montagne", route: routeAlpes(), synth: true, sansDecor: true, integre: true },
  { id: "mer", nom: "Corniche Bleue", desc: "Bord de mer, boucle de 30 km, plat", theme: "mer", route: routeMer(), synth: true, sansDecor: true, integre: true },
  { id: "ardennes", nom: "Boucle des Ardennes", desc: "Forêt des Ardennes, boucle de 25 km, 8 côtes courtes et raides", theme: "ardennes", route: routeArdennes(), synth: true, sansDecor: true, integre: true },
  { id: "toscane", nom: "Strade Bianche", desc: "Collines de Toscane, boucle de 40 km avec 3 secteurs de chemin blanc", theme: "toscane", route: routeToscane(), synth: true, sansDecor: true, integre: true },
  { id: "nord", nom: "Pavés du Nord", desc: "Plaine du Nord, boucle de 31 km avec 6 secteurs pavés", theme: "campagne", route: routeNord(), synth: true, sansDecor: true, integre: true },
  { id: "pyrenees", nom: "Col des Pyrénées", desc: "Montagne, 47 km aller-retour : montée de 19 km à 7 %, demi-tour au sommet, descente, demi-tour", theme: "montagne", route: routePyrenees(), toursDefaut: 1, synth: true, sansDecor: true, integre: true },
  { id: "criterium", nom: "Critérium de la Ville", desc: "Ville de nuit, circuit plat de 3 km aux virages serrés", theme: "ville", route: routeCriterium(), synth: true, sansDecor: true, integre: true },
  { id: "prologue", nom: "Prologue de la Ville", desc: "Contre-la-montre : 7 km en ville de jour, presque plat, virages à angle droit, départ en rampe", theme: "villej", route: routePrologue(), synth: true, sansDecor: true, integre: true, modeDefaut: "clm" },
  { id: "polders", nom: "CLM des Polders", desc: "Contre-la-montre : 40 km aller-retour sur les digues, plat, demi-tour au milieu, le vent décide de la course", theme: "campagne", route: routePolders(), toursDefaut: 1, synth: true, sansDecor: true, integre: true, modeDefaut: "clm" },
  { id: "chronocol", nom: "Chrono du Col", desc: "Contre-la-montre en montagne : 14,5 km de montée à 7,8 %, 1 140 m de D+, lacets numérotés, arrivée au sommet", theme: "montagne", route: routeChronoCol(), synth: true, sansDecor: true, integre: true, modeDefaut: "clm" },
  { id: "alpehuez", nom: "L’Alpe d’Huez", desc: "Montagne : 13,9 km de montée à 8 %, 1 110 m de D+, 21 lacets numérotés, arrivée à la station (CLM côte par défaut)", theme: "montagne", route: routeAlpeHuez(), synth: true, sansDecor: true, integre: true, modeDefaut: "clm" },
  { id: "stelvio", nom: "Passo dello Stelvio", desc: "Montagne : 24 km de montée à 7,4 %, 1 810 m de D+, une cinquantaine de lacets, 2 758 m au sommet", theme: "montagne", route: routeStelvio(), synth: true, sansDecor: true, integre: true },
  { id: "huy", nom: "Mur de Huy", desc: "Flèche Wallonne : boucle de 6,8 km, le mur de 1,3 km à 10 % de moyenne", theme: "ardennes", route: routeHuy(), synth: true, sansDecor: true, integre: true },
  { id: "lbl", nom: "Liège–Bastogne–Liège", desc: "Classique : 72 km, sept côtes de l’Ardenne liégeoise (Stockeu, la Redoute, la Roche-aux-Faucons…)", theme: "ardennes", route: routeLBL(), synth: true, sansDecor: true, integre: true },
  { id: "flandres", nom: "Tour des Flandres", desc: "Classique : 43 km, neuf monts pavés (Oude Kwaremont, Paterberg, Koppenberg, Mur de Grammont…)", theme: "campagne", route: routeFlandres(), synth: true, sansDecor: true, integre: true },
  { id: "desert", nom: "Piste des Dunes", desc: "Désert, boucle de 20 km vallonnée", theme: "desert", route: routeDesert(), synth: true, sansDecor: true, integre: true },
  { id: "triXS", nom: "Triathlon XS", desc: "Désert de Dubaï, boucle de 10 km", theme: "desert", route: routeTriathlon("Triathlon XS", 10, 1101, 60, "desert"), synth: true, sansDecor: true, integre: true },
  { id: "triS", nom: "Triathlon S", desc: "Côte d'Azur (Nice), boucle de 20 km", theme: "mer", route: routeTriathlon("Triathlon S", 20, 2203, 120, "mer"), synth: true, sansDecor: true, integre: true },
  { id: "triM", nom: "Triathlon M", desc: "Île de Lanzarote, boucle de 40 km", theme: "lanzarote", route: routeTriathlon("Triathlon M", 40, 3307, 280, "lanzarote"), synth: true, sansDecor: true, integre: true },
  { id: "triL", nom: "Triathlon L", desc: "Campagne de Roth (Bavière), boucle de 90 km", theme: "campagne", route: routeTriathlon("Triathlon L", 90, 4409, 700, "campagne"), synth: true, sansDecor: true, integre: true },
  { id: "triXXL", nom: "Triathlon XXL", desc: "Île volcanique de Kona (Hawaï), boucle de 180 km", theme: "kona", route: routeTriathlon("Triathlon XXL", 180, 5501, 1400, "kona"), synth: true, sansDecor: true, integre: true }
];
let routeAvantMonde = null, mondeActifId = "";   // (le monde « Test » a été retiré en v68)

/* ---------- Géographie : GPS vers mètres locaux (nord = -z) ---------- */
function enGeo(lat, lon, g) { return [(lon - g.lon0) * 111320 * g.cosl, -(lat - g.lat0) * 110540]; }
function deGeo(x, z, g) { return [g.lat0 - z / 110540, g.lon0 + x / (111320 * g.cosl)]; }

/* Construit un parcours « réel » : tracé lissé passant par les points GPS, échantillonné tous les ~1 m */
function routeGeoDepuisPoints(points, nom) {
  const geo = { lat0: points[0][0], lon0: points[0][1], cosl: Math.cos(points[0][0] * Math.PI / 180) };
  const P = [];
  for (const q of points) {
    const c = enGeo(q[0], q[1], geo);
    if (P.length && Math.hypot(c[0] - P[P.length - 1][0], c[1] - P[P.length - 1][1]) < 0.5) continue;
    P.push([c[0], c[1], isFinite(q[2]) ? q[2] : 0]);
  }
  if (P.length < 3) throw new Error("tracé trop court.");
  const ecart = Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]);
  const boucle = ecart < 80;
  if (boucle) {          // altitudes d'une boucle : l'écart entre le dernier et le premier point est réparti sur tout le tracé
    const ch = [0];
    for (let i = 1; i < P.length; i++) ch.push(ch[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const res = P[P.length - 1][2] - P[0][2];
    if (ecart < 3 && ch[ch.length - 1] > 0) for (let i = 0; i < P.length; i++) P[i][2] -= res * ch[i] / ch[ch.length - 1];
  }
  if (boucle && ecart < 3) P.pop();
  const n = P.length, nseg = boucle ? n : n - 1;
  const getP = (i) => {
    if (boucle) return P[((i % n) + n) % n];
    if (i < 0) return [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]];
    if (i > n - 1) return [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]];
    return P[i];
  };
  const dx = [], dz = [], de = [];
  for (let i = 0; i < nseg; i++) {
    const p0 = getP(i - 1), p1 = getP(i), p2 = getP(i + 1), p3 = getP(i + 2);
    const e1 = P[((i % n) + n) % n][2], e2 = P[(i + 1) % n][2];
    const t1 = Math.sqrt(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])) || 1e-3;
    const t2 = t1 + (Math.sqrt(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) || 1e-3);
    const t3 = t2 + (Math.sqrt(Math.hypot(p3[0] - p2[0], p3[1] - p2[1])) || 1e-3);
    const corde = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const pas = Math.max(2, Math.ceil(corde / 0.5));
    for (let s = 0; s < pas; s++) {
      const t = t1 + (t2 - t1) * s / pas;
      const comp = (k) => {
        const A1 = ((t1 - t) * p0[k] + t * p1[k]) / t1;
        const A2 = ((t2 - t) * p1[k] + (t - t1) * p2[k]) / (t2 - t1);
        const A3 = ((t3 - t) * p2[k] + (t - t2) * p3[k]) / (t3 - t2);
        const B1 = ((t2 - t) * A1 + (t - 0) * A2) / t2;
        const B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
        return ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
      };
      dx.push(comp(0)); dz.push(comp(1)); de.push(e1 + (e2 - e1) * s / pas);
    }
  }
  const fin = boucle ? P[0] : P[n - 1];
  dx.push(fin[0]); dz.push(fin[1]); de.push(fin[2]);
  const cum = [0];
  for (let i = 1; i < dx.length; i++) cum.push(cum[i - 1] + Math.hypot(dx[i] - dx[i - 1], dz[i] - dz[i - 1]));
  const L = cum[cum.length - 1];
  if (L < 500) throw new Error("le tracé fait moins de 500 m.");
  const N = Math.max(2, Math.round(L) + 1), sp = L / (N - 1);
  const xs = new Float32Array(N), zs = new Float32Array(N), el = new Float64Array(N);
  let j = 0;
  for (let i = 0; i < N; i++) {
    const d = i * sp;
    while (j < cum.length - 2 && cum[j + 1] < d) j++;
    const et = cum[j + 1] - cum[j], f = et > 0 ? borner((d - cum[j]) / et, 0, 1) : 0;
    xs[i] = dx[j] + (dx[j + 1] - dx[j]) * f; zs[i] = dz[j] + (dz[j + 1] - dz[j]) * f; el[i] = de[j] + (de[j + 1] - de[j]) * f;
  }
  // profil d'altitude : grille de 20 m, lissée, puis segments de 40 m
  const m = Math.floor(L / 20), gd = [], ga = [];
  for (let k = 0; k <= m; k++) { gd.push(k * 20); ga.push(el[Math.min(N - 1, Math.round(k * 20 / sp))]); }
  if (L - m * 20 > 1) { gd.push(L); ga.push(el[N - 1]); }
  const gl = ga.map((_, k) => { let s = 0, c = 0; for (let q = k - 3; q <= k + 3; q++) if (q >= 0 && q < ga.length) { s += ga[q]; c++; } return s / c; });
  if (boucle) gl[gl.length - 1] = gl[0];
  const altA = (d) => {
    let a = 0; while (a < gd.length - 2 && gd[a + 1] < d) a++;
    const et = gd[a + 1] - gd[a], f = et > 0 ? borner((d - gd[a]) / et, 0, 1) : 0;
    return gl[a] + (gl[a + 1] - gl[a]) * f;
  };
  const segments = [];
  for (let d = 0; d < L - 0.5; d += 40) {
    const d2 = Math.min(L, d + 40), l = d2 - d;
    if (l < 1) break;
    segments.push([l, borner((altA(d2) - altA(d)) / l * 100, -20, 20)]);
  }
  const r = construireRoute(nom, segments, boucle, gl[0]);
  let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
  for (let i = 0; i < N; i++) { mnx = Math.min(mnx, xs[i]); mxx = Math.max(mxx, xs[i]); mnz = Math.min(mnz, zs[i]); mxz = Math.max(mxz, zs[i]); }
  r.geo = Object.assign(geo, { xs, zs, sp: r.longueur / (N - 1), n: N, minx: mnx, maxx: mxx, minz: mnz, maxz: mxz });
  return r;
}

function pointsDepuisGpx(texte) {
  const doc = new DOMParser().parseFromString(texte, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("le fichier n’est pas un GPX valide.");
  let pts = Array.from(doc.querySelectorAll("trkpt"));
  if (pts.length < 2) pts = Array.from(doc.querySelectorAll("rtept"));
  if (pts.length < 3) throw new Error("aucun tracé trouvé dans ce fichier.");
  const out = [];
  for (const p of pts) {
    const e = p.querySelector("ele");
    const v = e ? parseFloat(e.textContent) : NaN;
    out.push([parseFloat(p.getAttribute("lat")), parseFloat(p.getAttribute("lon")), v]);
  }
  const prem = out.find((q) => !isNaN(q[2]));
  for (let i = 0; i < out.length; i++) if (isNaN(out[i][2])) out[i][2] = i > 0 ? out[i - 1][2] : (prem ? prem[2] : 0);
  return out.filter((q) => isFinite(q[0]) && isFinite(q[1]));
}

/* ---------- Données OpenStreetMap (Overpass) ---------- */
// trois serveurs distincts (overpass.kumi.systems, ancien nom de private.coffee, est la même machine)
const SERVEURS_OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
let serveurOverpass = 0;   // dernier serveur qui a répondu : on commence par lui
async function avecDelai(url, options, ms) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, Object.assign({}, options || {}, { signal: ctl.signal })); } finally { clearTimeout(to); }
}
// une seule requête par carreau : bâtiments, routes et objets, végétation et sols
function requeteOsm(b) {
  const bb = "(" + b.join(",") + ")";
  return "[out:json][timeout:55];(" +
    'way["building"]' + bb + ";" +
    'way["highway"]' + bb + ";" + 'way["railway"~"^(rail|light_rail|tram)$"]' + bb + ";" + 'way["waterway"~"^(river|stream|canal|ditch|riverbank)$"]' + bb + ";" +
    'node["highway"="street_lamp"]' + bb + ";" + 'node["amenity"="bench"]' + bb + ";" + 'way["barrier"~"^(hedge|fence|wall)$"]' + bb + ";" +
    'way["natural"~"^(wood|water|scrub|grassland|beach|sand|tree_row|wetland)$"]' + bb + ";" +
    'way["landuse"~"^(forest|grass|meadow|farmland|residential|commercial|retail|industrial|cemetery|recreation_ground|village_green|orchard|vineyard|allotments|construction|brownfield)$"]' + bb + ";" +
    'way["leisure"~"^(park|garden|pitch|track|racetrack|playground|golf_course|nature_reserve|sports_centre|stadium|common)$"]' + bb + ";" +
    'way["sport"="horse_racing"]' + bb + ";" +
    'relation["natural"~"^(wood|water)$"]' + bb + ";" +
    'relation["landuse"~"^(forest|grass|meadow|farmland|residential|recreation_ground|cemetery)$"]' + bb + ";" +
    'relation["leisure"~"^(park|garden|golf_course|nature_reserve|common)$"]' + bb + ";" +
    'node["natural"="tree"]' + bb + ";" +
    ");out geom;";
}
async function demanderOverpass(requete, rapport) {
  let derniere = null, attenteMax = 0;
  for (let k = 0; k < SERVEURS_OVERPASS.length; k++) {
    if (!navigator.onLine) throw new Error("pas de connexion Internet");
    const i = (serveurOverpass + k) % SERVEURS_OVERPASS.length;
    try {
      rapport(k ? "serveur de secours " + k : "");
      // envoi en GET (?data=…) : accepté par tous les serveurs Overpass, contrairement au POST
      const rep = await avecDelai(SERVEURS_OVERPASS[i] + "?data=" + encodeURIComponent(requete), null, 60000);
      if ([429, 502, 503, 504].includes(rep.status)) {
        // (v69 suite) « trop de demandes » : on note l'attente demandée par le serveur (en-tête Retry-After) pour la respecter
        const e = new Error("serveurs saturés"), ra = parseFloat(rep.headers.get("Retry-After"));
        e.attente = rep.status === 429 ? (Number.isFinite(ra) ? Math.min(300, ra) : 60) : 0;
        throw e;
      }
      if (!rep.ok) throw new Error("serveur " + rep.status);
      const j = await rep.json();
      if (!j || !Array.isArray(j.elements)) throw new Error("réponse inattendue");
      // un serveur à court de temps ou de mémoire répond « 200 » avec une remarque et un décor tronqué : on le refuse
      if (j.remark && /error|timed out|out of memory/i.test(j.remark)) throw new Error("réponse incomplète");
      serveurOverpass = i;
      return j;
    } catch (e) { derniere = e; attenteMax = Math.max(attenteMax, e.attente || 0); }
  }
  const err = new Error(derniere && derniere.name === "AbortError" ? "délai dépassé" : (derniere ? derniere.message : "aucun serveur"));
  err.attente = attenteMax;
  throw err;
}
function assemblerAnneaux(segs) {
  const egal = (a, b) => a[0] === b[0] && a[1] === b[1];
  const rest = segs.map((s) => s.slice()).filter((s) => s.length > 1), anneaux = [];
  while (rest.length) {
    let cur = rest.pop(), garde = 0;
    while (!egal(cur[0], cur[cur.length - 1]) && garde++ < 5000) {
      const fin = cur[cur.length - 1];
      let trouve = -1, inv = false;
      for (let i = 0; i < rest.length; i++) {
        const s = rest[i];
        if (egal(s[0], fin)) { trouve = i; break; }
        if (egal(s[s.length - 1], fin)) { trouve = i; inv = true; break; }
      }
      if (trouve < 0) break;
      let s = rest.splice(trouve, 1)[0];
      if (inv) s = s.reverse();
      cur = cur.concat(s.slice(1));
    }
    if (cur.length >= 4 && egal(cur[0], cur[cur.length - 1])) anneaux.push(cur);
  }
  return anneaux;
}
function convertirOsm(j, geo) {
  const P = (la, lo) => { const q = enGeo(la, lo, geo); return [Math.round(q[0] * 2) / 2, Math.round(q[1] * 2) / 2]; };
  const out = { zones: [], routes: [], batiments: [], arbres: [], objets: [], barrieres: [] };
  const zoneDe = (t) => {
    if (t.natural === "water" || t.waterway === "riverbank" || t.landuse === "reservoir" || t.landuse === "basin") return "eau";
    if (t.natural === "wood" || t.landuse === "forest") return "foret";
    if (t.natural === "scrub" || t.natural === "grassland" || t.natural === "wetland" || t.natural === "heath") return "herbe";
    if (/^(scree|bare_rock|shingle|stone|rock)$/.test(t.natural)) return "roche";      // (v69) éboulis et roche nue (sommet du Ventoux)
    if (t.natural === "beach" || t.natural === "sand") return "sable";
    if (t.landuse) {
      if (/^(grass|meadow|village_green|recreation_ground|cemetery)$/.test(t.landuse)) return "herbe";
      if (/^(farmland|orchard|vineyard|allotments)$/.test(t.landuse)) return "champ";
      if (/^(residential|commercial|retail|industrial|construction|brownfield)$/.test(t.landuse)) return "urbain";
      if (t.landuse === "quarry") return "roche";
    }
    if (t.leisure) {
      if (/^(park|garden|common|nature_reserve|golf_course)$/.test(t.leisure)) return "parc";
      if (/^(pitch|playground|sports_centre|stadium)$/.test(t.leisure)) return "sport";
    }
    return null;
  };
  const routeDe = (t) => {
    const h = t.highway;
    if (/^(motorway|trunk|primary|motorway_link|trunk_link|primary_link)$/.test(h)) return "principale";
    if (/^(secondary|tertiary|secondary_link|tertiary_link)$/.test(h)) return "secondaire";
    if (/^(residential|unclassified|living_street|road)$/.test(h)) return "locale";
    if (h === "service") return "service";
    if (/^(track|footway|path|cycleway|bridleway|pedestrian|steps|corridor)$/.test(h)) return "chemin";
    return null;
  };
  const hauteur = (t, id) => {
    const h = parseFloat(t.height);
    if (h > 0) return h;
    const n = parseFloat(t["building:levels"]);
    if (n > 0) return n * 3.1 + 1;
    return 6 + 4 * ((id * 2654435761 % 1000) / 1000);
  };
  for (const e of j.elements) {
    const t = e.tags || {};
    if (e.type === "node") {
      if (!isFinite(e.lat)) continue;
      if (t.natural === "tree") out.arbres.push(P(e.lat, e.lon));
      else if (t.highway === "street_lamp") out.objets.push({ k: "lampe", p: P(e.lat, e.lon) });
      else if (t.amenity === "bench") out.objets.push({ k: "banc", p: P(e.lat, e.lon) });
      continue;
    }
    if (e.type === "way" && e.geometry && e.geometry.length >= 2) {
      const g = e.geometry, pts = g.map((q) => P(q.lat, q.lon));
      const ferme = g.length >= 4 && g[0].lat === g[g.length - 1].lat && g[0].lon === g[g.length - 1].lon;
      if (t.building) { if (ferme) out.batiments.push({ p: pts, h: hauteur(t, e.id) }); continue; }
      if (t.highway) { const k = routeDe(t); if (k) out.routes.push({ k, p: pts }); continue; }
      if (t.barrier && /^(hedge|fence|wall)$/.test(t.barrier)) { out.barrieres.push({ k: t.barrier, p: pts }); continue; }
      if (t.railway) { out.routes.push({ k: "fer", p: pts }); continue; }
      if (t.waterway && t.waterway !== "riverbank") { out.routes.push({ k: "cours", p: pts }); continue; }
      if (t.natural === "tree_row") {
        let reste = 0;
        for (let i = 1; i < pts.length; i++) {
          const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          for (let d = reste; d < l; d += 7) out.arbres.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * d / l, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * d / l]);
          reste = ((reste - l) % 7 + 7) % 7;
        }
        continue;
      }
      if ((t.leisure === "track" || t.leisure === "racetrack" || t.sport === "horse_racing") && t.area !== "yes") { out.routes.push({ k: "piste", p: pts }); continue; }
      if (ferme) { const k = zoneDe(t); if (k) out.zones.push({ k, r: [pts] }); }
    } else if (e.type === "relation" && e.members) {
      const k = zoneDe(t); if (!k) continue;
      const ext = [], int = [];
      for (const m of e.members) if (m.type === "way" && m.geometry && m.geometry.length > 1) (m.role === "inner" ? int : ext).push(m.geometry.map((q) => [q.lat, q.lon]));
      const ro = assemblerAnneaux(ext), ri = assemblerAnneaux(int);
      if (ro.length) out.zones.push({ k, r: ro.concat(ri).map((r) => r.map((q) => P(q[0], q[1]))) });
    }
  }
  return limiterOsm(out, geo);
}
// plafonds du décor (les plus proches de la route sont gardés) : appliqués à chaque carreau puis après assemblage
function limiterOsm(out, geo) {
  const ech = [];
  for (let i = 0; i < geo.xs.length; i += 20) ech.push([geo.xs[i], geo.zs[i]]);
  const dist = (x, z) => { let m = 1e12; for (const q of ech) { const d = (q[0] - x) * (q[0] - x) + (q[1] - z) * (q[1] - z); if (d < m) m = d; } return m; };
  const garder = (liste, n, point) => {
    if (liste.length <= n) return liste;
    const k = liste.map((o) => [dist(point(o)[0], point(o)[1]), o]); k.sort((a, b) => a[0] - b[0]);
    return k.slice(0, n).map((q) => q[1]);
  };
  out.batiments = garder(out.batiments, 3000, (b) => b.p[0]);
  out.arbres = garder(out.arbres, 20000, (a) => a);
  out.objets = garder(out.objets, 3000, (o) => o.p);
  out.barrieres = garder(out.barrieres, 8000, (b) => b.p[0]);
  return out;
}
function fusionnerOsm(a, b) {
  const o = {};
  for (const k of Object.keys(a)) o[k] = Array.isArray(a[k]) && Array.isArray(b[k]) ? a[k].concat(b[k]) : a[k];
  for (const k of Object.keys(b)) if (!(k in o)) o[k] = b[k];
  return o;
}
/* Le décor est découpé en carreaux de 1,5 km qui suivent la route (couloir de 720 m de chaque côté) :
   des requêtes plus petites que les serveurs acceptent mieux, et une reprise carreau par carreau. */
const TUILE_OSM = 1500, COULOIR_OSM = 720;
const estCleTuile = (k) => /^t-?\d+_-?\d+$/.test(k);
function tuilesOsm(g) {
  const ech = [];
  for (let i = 0; i < g.n; i += Math.max(1, Math.round(25 / g.sp))) ech.push([g.xs[i], g.zs[i]]);
  const x0 = g.minx - COULOIR_OSM, z0 = g.minz - COULOIR_OSM;
  const nx = Math.ceil((g.maxx + COULOIR_OSM - x0) / TUILE_OSM), nz = Math.ceil((g.maxz + COULOIR_OSM - z0) / TUILE_OSM);
  const tuiles = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const ax = x0 + i * TUILE_OSM, az = z0 + j * TUILE_OSM, bx = ax + TUILE_OSM, bz = az + TUILE_OSM;
    // carreau gardé seulement s'il passe à moins de 720 m de la route
    const proche = ech.some((q) => Math.hypot(Math.max(ax - q[0], 0, q[0] - bx), Math.max(az - q[1], 0, q[1] - bz)) <= COULOIR_OSM);
    if (!proche) continue;
    const p = deGeo(ax, bz, g), q = deGeo(bx, az, g);   // z vers le sud : bz est le bord sud
    tuiles.push({ cle: "t" + i + "_" + j, s: Math.min(p[0], q[0]), o: Math.min(p[1], q[1]), n: Math.max(p[0], q[0]), e: Math.max(p[1], q[1]), x0: ax, z0: az, x1: bx, z1: bz });
  }
  return tuiles;
}
// emprise (sud, ouest, nord, est) d'un objet OpenStreetMap
function empriseOsm(e) {
  if (e.type === "node") return [e.lat, e.lon, e.lat, e.lon];
  if (e.bounds) return [e.bounds.minlat, e.bounds.minlon, e.bounds.maxlat, e.bounds.maxlon];
  let s = 90, o = 180, n = -90, est = -180;
  const voir = (pts) => { for (const q of pts || []) { s = Math.min(s, q.lat); n = Math.max(n, q.lat); o = Math.min(o, q.lon); est = Math.max(est, q.lon); } };
  voir(e.geometry); for (const m of e.members || []) voir(m.geometry);
  return [s, o, n, est];
}
async function chargerOsm(route, rapport, ancien, etape) {
  const g = route.geo, tuiles = tuilesOsm(g);
  // reprise seulement si l'ancien décor a été fait par carreaux (les anciennes versions découpaient par type d'objet)
  const repr = ancien && ancien.manques && ancien.manques.length && ancien.manques.every(estCleTuile) ? ancien : null;
  let osm = repr || { zones: [], routes: [], batiments: [], arbres: [], objets: [], barrieres: [] };
  let manques = repr ? repr.manques.slice() : tuiles.map((t) => t.cle);
  const aFaire = tuiles.filter((t) => manques.includes(t.cle));
  // chaque objet appartient au premier carreau qu'il touche : pas de doublon entre carreaux, même d'une séance à l'autre
  const proprietaire = (e) => {
    const [s, o, n, est] = empriseOsm(e);
    return tuiles.find((t) => s <= t.n && n >= t.s && o <= t.e && est >= t.o);
  };
  // (v69 suite) plus patient avec les serveurs saturés : 3 essais par morceau, attentes de plus en plus longues (15 s, 45 s),
  // attente demandée par le serveur respectée, et pause de 2 min après 3 morceaux ratés de suite (au lieu d'enchaîner les refus)
  let reussis = 0, derniere = null, ratesDeSuite = 0;
  const pause = async (s, txt) => { for (let k = Math.round(s); k > 0; k--) { rapport(txt + " · nouvel essai dans " + k + " s…"); await new Promise((r) => setTimeout(r, 1000)); } };
  for (let i = 0; i < aFaire.length; i++) {
    const t = aFaire[i], etiquette = "Décor (OpenStreetMap) : morceau " + (i + 1) + "/" + aFaire.length;
    let j = null;
    for (let essai = 0; essai < 3 && !j; essai++) {                   // 3 tours de tous les serveurs par carreau ; sinon il est repris plus tard
      try { j = await demanderOverpass(requeteOsm([t.s.toFixed(5), t.o.toFixed(5), t.n.toFixed(5), t.e.toFixed(5)]), (txt) => rapport(etiquette + (essai ? " · essai " + (essai + 1) + "/3" : "") + (txt ? " · " + txt : "") + "…")); }
      catch (e) { derniere = e; if (e.message === "pas de connexion Internet") break; if (essai < 2) await pause(Math.max(e.attente || 0, essai ? 45 : 15), etiquette + " · " + e.message); }
    }
    ratesDeSuite = j ? 0 : ratesDeSuite + 1;
    if (ratesDeSuite >= 3 && i < aFaire.length - 1 && !(derniere && derniere.message === "pas de connexion Internet")) { ratesDeSuite = 0; await pause(120, "Serveurs OpenStreetMap saturés"); }
    if (j) {
      const siens = j.elements.filter((e) => proprietaire(e) === t);
      osm = limiterOsm(fusionnerOsm(osm, convertirOsm({ elements: siens }, g)), g);
      manques = manques.filter((k) => k !== t.cle);
      osm.manques = manques;
      reussis++;
      if (etape) await etape(osm);                                   // sauvegarde après chaque carreau réussi
    }
    if (derniere && derniere.message === "pas de connexion Internet") break;
    if (i < aFaire.length - 1) await new Promise((r) => setTimeout(r, 1200));
  }
  if (!reussis && aFaire.length) throw new Error(derniere ? derniere.message : "serveurs OpenStreetMap injoignables");
  osm.manques = manques;
  return osm;
}

/* ---------- Altitudes du terrain : IGN (France, LiDAR HD / RGE ALTI) puis Open-Meteo ---------- */
async function chargerAltitudes(route, rapport) {
  const g = route.geo, M = 650;
  const rect = { minx: g.minx - M, maxx: g.maxx + M, minz: g.minz - M, maxz: g.maxz + M };
  const W = rect.maxx - rect.minx, H = rect.maxz - rect.minz;
  if (Math.max(W, H) > 30000) return null;
  let pas = 60;
  while ((W / pas + 1) * (H / pas + 1) > 2200) pas *= 1.25;
  const nx = Math.floor(W / pas) + 1, nz = Math.floor(H / pas) + 1;
  const lats = [], lons = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const ll = deGeo(rect.minx + i * pas, rect.minz + j * pas, g);
    lats.push(ll[0].toFixed(5)); lons.push(ll[1].toFixed(5));
  }
  const total = lats.length;
  const lire = async (source) => {
    const vals = new Array(total).fill(NaN);
    const taille = source === "ign" ? 120 : 100;
    for (let s = 0; s < total; s += taille) {
      rapport("Relief du terrain (" + (source === "ign" ? "IGN" : "Open-Meteo") + ") " + Math.round(100 * s / total) + " %");
      const la = lats.slice(s, s + taille), lo = lons.slice(s, s + taille);
      const url = source === "ign"
        ? "https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?lon=" + lo.join("|") + "&lat=" + la.join("|") + "&resource=ign_rge_alti_wld&zonly=true"
        : "https://api.open-meteo.com/v1/elevation?latitude=" + la.join(",") + "&longitude=" + lo.join(",");
      const rep = await avecDelai(url, null, 15000);
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const j = await rep.json();
      const arr = source === "ign" ? j.elevations : j.elevation;
      if (!Array.isArray(arr)) throw new Error("réponse inattendue");
      arr.forEach((v, k) => { const z = typeof v === "object" && v ? v.z : v; if (typeof z === "number" && isFinite(z) && z > -200 && z < 5000) vals[s + k] = z; });
      if (source === "ign") await new Promise((r) => setTimeout(r, 230));
    }
    const bons = vals.filter((v) => !isNaN(v));
    if (bons.length < total * 0.9) throw new Error("trop de valeurs manquantes");
    const moy = bons.reduce((a, b) => a + b, 0) / bons.length;
    return Float32Array.from(vals.map((v) => (isNaN(v) ? moy : v)));
  };
  let h = null, source = "";
  for (const s of ["ign", "openmeteo"]) {
    try { h = await lire(s); source = s; break; } catch (e) { h = null; }
  }
  if (!h) throw new Error("relief indisponible");   // panne réseau : à retenter (contrairement aux « null » ci-dessus et ci-dessous, voulus)
  const rel = { x0: rect.minx, z0: rect.minz, dx: pas, dz: pas, nx, nz, h, source };
  return reliefCoherent(route, rel) ? rel : null;
}
// contrôle de cohérence avec l'altitude du GPX (écart moyen de moins de 30 m)
function reliefCoherent(route, rel) {
  const g = route.geo;
  let ecartMoy = 0, nc = 0;
  for (let d = 0; d < route.longueur; d += route.longueur / 24) {
    const i = Math.round((d / g.sp)), x = g.xs[Math.min(i, g.n - 1)], z = g.zs[Math.min(i, g.n - 1)];
    const u = borner((x - rel.x0) / rel.dx, 0, rel.nx - 1.001), v = borner((z - rel.z0) / rel.dz, 0, rel.nz - 1.001);
    ecartMoy += Math.abs(rel.h[Math.floor(v) * rel.nx + Math.floor(u)] - altitudeRoute(route, d)); nc++;
  }
  return !(nc && ecartMoy / nc > 30);
}

/* ---------- Données IGN haute définition (France) : relief LiDAR HD, bâtiments BD TOPO, arbres LiDAR HD ----------
   Relief : modèle numérique de terrain LiDAR HD (une grille de 10 m environ, en une seule requête).
   Bâtiments : BD TOPO (vraie hauteur, usage : maison, commerce, industrie, église…), à la place de ceux d'OpenStreetMap.
   Arbres : modèle de hauteur LiDAR HD (hauteur au-dessus du sol) : chaque sommet d'arbre devient un arbre, à sa vraie hauteur.
   Même découpage en carreaux que le décor OpenStreetMap, sauvegarde après chaque carreau et reprise automatique.
   Hors de France (ou hors zone couverte), le monde garde le décor OpenStreetMap et le relief habituel. */
const GEOPF = "https://data.geopf.fr";
const HD_VERSION = 1;
const enFrance = (g) => g.lat0 > 41 && g.lat0 < 51.6 && g.lon0 > -5.6 && g.lon0 < 9.8;
const lidarValide = (v) => v > -100 && v < 5000;   // -9999 = pas de donnée
// grille LiDAR HD (MNT = sol, MNH = hauteur au-dessus du sol) : le pixel (i, j) est centré sur (x0 + i·pas, z0 + j·pas), ligne 0 au nord
const grilleLidar = (couche, x0, z0, pas, nx, nz, g) => grilleIgn("IGNF_LIDAR-HD_" + couche + "_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G", x0, z0, pas, nx, nz, g);
// (v115) hors de France le LiDAR HD ne donne rien (-9999) : ces cases sont remplies par le relief mondial SRTM (90 m environ).
// Rend un masque des cases remplies ainsi (1 = pas de donnée IGN à cet endroit), ou null s’il n’y en a pas
async function completerRelief(h, x0, z0, pas, nx, nz, g) {
  if (h.every(lidarValide)) return null;
  const monde = await grilleIgn("ELEVATION.ELEVATIONGRIDCOVERAGE.SRTM3", x0, z0, pas, nx, nz, g);
  const hors = new Uint8Array(h.length);
  for (let k = 0; k < h.length; k++) if (!lidarValide(h[k])) { hors[k] = 1; h[k] = monde[k]; }
  return hors;
}
// l’endroit (x, z) est-il en dehors des données IGN (étranger, zone non couverte) ?
function horsLidar(ign, x, z) {
  if (!ign || !ign.hors) return false;
  const i = Math.round((x - ign.x0) / ign.dx), j = Math.round((z - ign.z0) / ign.dz);
  return i >= 0 && j >= 0 && i < ign.nx && j < ign.nz && ign.hors[j * ign.nx + i] === 1;
}
async function grilleIgn(nomCouche, x0, z0, pas, nx, nz, g) {
  const no = deGeo(x0 - pas / 2, z0 - pas / 2, g), se = deGeo(x0 + (nx - 0.5) * pas, z0 + (nz - 0.5) * pas, g);
  const url = GEOPF + "/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=" + nomCouche +
    "&STYLES=&CRS=EPSG:4326&BBOX=" + [se[0], no[1], no[0], se[1]].map((v) => v.toFixed(7)).join(",") + "&WIDTH=" + nx + "&HEIGHT=" + nz + "&FORMAT=image/x-bil;bits=32";
  if (!navigator.onLine) throw new Error("pas de connexion Internet");
  const rep = await avecDelai(url, null, 30000);
  if (!rep.ok) throw new Error("IGN " + rep.status);
  if (!/bil/.test(rep.headers.get("content-type") || "")) throw new Error("réponse IGN inattendue");   // une erreur arrive en XML
  const buf = await rep.arrayBuffer();
  if (buf.byteLength !== nx * nz * 4) throw new Error("réponse IGN incomplète");
  return new Float32Array(buf);
}
async function chargerReliefLidar(route, rapport) {
  const g = route.geo, M = 650;
  const rect = { minx: g.minx - M, maxx: g.maxx + M, minz: g.minz - M, maxz: g.maxz + M };
  const W = rect.maxx - rect.minx, H = rect.maxz - rect.minz;
  const pas = Math.max(10, Math.max(W, H) / 1700);   // (v69) ~10 m même pour un monde de 17 km
  const nx = Math.floor(W / pas) + 1, nz = Math.floor(H / pas) + 1;
  rapport("Relief du terrain (LiDAR HD IGN)…");
  const h = await grilleLidar("MNT", rect.minx, rect.minz, pas, nx, nz, g);
  let bons = 0, somme = 0;
  for (const v of h) if (lidarValide(v)) { bons++; somme += v; }
  if (bons < h.length * 0.3) return null;          // zone pas (encore) couverte par le LiDAR HD
  const hors = await completerRelief(h, rect.minx, rect.minz, pas, nx, nz, g);
  const moy = somme / bons;
  for (let k = 0; k < h.length; k++) if (!lidarValide(h[k])) h[k] = moy;
  const rel = { x0: rect.minx, z0: rect.minz, dx: pas, dz: pas, nx, nz, h, source: "lidar" };
  if (hors) rel.hors = hors;
  return reliefCoherent(route, rel) ? rel : null;
}
// (v69) relief et forêts autour du monde, à grande échelle, pour la vue lointaine : grille de 40 m (ou plus) jusqu'à 2,2 km du tracé,
// sol (MNT) et hauteur de la végétation (MNH, forêt au-dessus de 4 m) ; rangés dans `m.ign.loin`, utilisés par `construireSolLoin`
const MARGE_LOIN = 2200;
async function chargerLoin(route) {
  const g = route.geo, M = MARGE_LOIN;
  const x0 = g.minx - M, z0 = g.minz - M, W = g.maxx - g.minx + 2 * M, H = g.maxz - g.minz + 2 * M;
  const pas = Math.max(40, Math.max(W, H) / 900), nx = Math.floor(W / pas) + 1, nz = Math.floor(H / pas) + 1;
  const h = await grilleLidar("MNT", x0, z0, pas, nx, nz, g);
  let bons = 0;
  for (const v of h) if (lidarValide(v)) bons++;
  if (bons < h.length * 0.3) return { absent: true };
  const f = new Uint8Array(h.length);
  try { const v = await grilleLidar("MNH", x0, z0, pas, nx, nz, g); for (let k = 0; k < v.length; k++) f[k] = lidarValide(v[k]) && v[k] > 4 ? 1 : 0; } catch (e) { /* sans forêts */ }
  await completerRelief(h, x0, z0, pas, nx, nz, g);
  return { x0, z0, dx: pas, nx, nz, h, f };
}
const besoinLoin = (m) => !!(m.route && m.route.geo && !m.sansDecor && enFrance(m.route.geo) && m.ign && !m.ign.loin && m.osm && !(m.osm.manques && m.osm.manques.length));
// bâtiment BD TOPO → format du décor { p: contour, h: hauteur, u: usage, s: source }
function batimentBdtopo(f, g) {
  const geom = f.geometry, pr = f.properties || {};
  if (!geom || !geom.coordinates) return null;
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.type === "MultiPolygon" ? geom.coordinates : [];
  let ext = null;
  for (const poly of polys) if (poly[0] && (!ext || poly[0].length > ext.length)) ext = poly[0];
  if (!ext || ext.length < 4) return null;
  const p = ext.map((c) => { const q = enGeo(c[1], c[0], g); return [Math.round(q[0] * 2) / 2, Math.round(q[1] * 2) / 2]; });
  const nature = pr.nature || "", usage = pr.usage_1 || "";
  let h = parseFloat(pr.hauteur);
  if (!(h > 0)) h = pr.nombre_d_etages > 0 ? pr.nombre_d_etages * 3.1 + 1 : 0;
  const u = /Église|Chapelle/.test(nature) ? "e" : /Château|Tour, donjon|Fort|Arc de triomphe|Monument/.test(nature) ? "m" :
    /Industriel|Silo|Serre/.test(nature) || /Industriel|Agricole/.test(usage) ? "i" : /Commercial/.test(usage) ? "c" :
    usage === "Annexe" ? "a" : usage === "Résidentiel" ? "r" : "";
  const b = { p, h: h > 0 ? Math.round(h * 10) / 10 : 0, s: "ign" };
  if (u) b.u = u;
  if (!b.h) b.h = u === "a" ? 3.2 : u === "i" ? 7 : 6 + 4 * Math.abs(Math.sin(p[0][0] * 12.9898 + p[0][1] * 78.233));
  return b;
}
async function batimentsBdtopo(t, g) {
  const out = [];
  for (let debut = 0; debut < 30000; debut += 1000) {
    const url = GEOPF + "/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:batiment&outputFormat=application/json" +
      "&COUNT=1000&STARTINDEX=" + debut + "&SORTBY=cleabs&PROPERTYNAME=geometrie,hauteur,nombre_d_etages,usage_1,nature" +
      "&BBOX=" + [t.s, t.o, t.n, t.e].map((v) => v.toFixed(6)).join(",") + ",urn:ogc:def:crs:EPSG::4326";
    if (!navigator.onLine) throw new Error("pas de connexion Internet");
    const rep = await avecDelai(url, null, 45000);
    if (!rep.ok) throw new Error("IGN " + rep.status);
    const j = await rep.json();
    if (!j || !Array.isArray(j.features)) throw new Error("réponse IGN inattendue");
    for (const f of j.features) { const b = batimentBdtopo(f, g); if (b) out.push(b); }
    if (j.features.length < 1000) break;
  }
  return out;
}
const centreBat = (b) => { let x = 0, z = 0; const n = b.p.length; for (const q of b.p) { x += q[0]; z += q[1]; } return [x / n, z / n]; };
function dansPoly(p, x, z) {
  let dedans = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) dedans = !dedans;
  }
  return dedans;
}
// arbres d'un carreau, trouvés dans le modèle de hauteur LiDAR HD : blocs de 300 m à moins de 200 m de la route, pixels de 2 m
const ARBRES_COULOIR = 200, BLOC_ARBRES = 300, PIX_ARBRES = 2;
async function arbresLidar(t, g, bats, procheRoute) {
  const arbres = [], blocs = [];
  for (let bz = t.z0; bz < t.z1; bz += BLOC_ARBRES) for (let bx = t.x0; bx < t.x1; bx += BLOC_ARBRES) {
    if (procheRoute(bx + BLOC_ARBRES / 2, bz + BLOC_ARBRES / 2) <= ARBRES_COULOIR + BLOC_ARBRES * 0.71) blocs.push([bx, bz]);
  }
  const n = BLOC_ARBRES / PIX_ARBRES;
  const unBloc = async ([bx, bz]) => {
    const x0 = bx + PIX_ARBRES / 2, z0 = bz + PIX_ARBRES / 2;
    const h = await grilleLidar("MNH", x0, z0, PIX_ARBRES, n, n, g);
    // les bâtiments sont aussi « hauts » dans ce modèle : on les retire (avec 2 m de marge)
    const masque = new Uint8Array(n * n);
    for (const b of bats) {
      let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
      for (const q of b.p) { if (q[0] < mnx) mnx = q[0]; if (q[0] > mxx) mxx = q[0]; if (q[1] < mnz) mnz = q[1]; if (q[1] > mxz) mxz = q[1]; }
      const i0 = Math.max(0, Math.floor((mnx - x0) / PIX_ARBRES) - 1), i1 = Math.min(n - 1, Math.ceil((mxx - x0) / PIX_ARBRES) + 1);
      const j0 = Math.max(0, Math.floor((mnz - z0) / PIX_ARBRES) - 1), j1 = Math.min(n - 1, Math.ceil((mxz - z0) / PIX_ARBRES) + 1);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (masque[j * n + i]) continue;
        if (dansPoly(b.p, x0 + i * PIX_ARBRES, z0 + j * PIX_ARBRES)) {
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const ii = i + di, jj = j + dj;
            if (ii >= 0 && jj >= 0 && ii < n && jj < n) masque[jj * n + ii] = 1;
          }
        }
      }
    }
    // un arbre = un sommet local (le point le plus haut dans un rayon de 4 à 6 m), d'au moins 3 m
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, v = h[k];
      if (!(v >= 3 && v <= 45) || masque[k]) continue;
      const r = v > 12 ? 3 : 2;
      let sommet = true;
      for (let dj = -r; dj <= r && sommet; dj++) for (let di = -r; di <= r; di++) {
        if (!di && !dj) continue;
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue;
        const w = h[jj * n + ii];
        if (w > v || (w === v && (dj < 0 || (dj === 0 && di < 0)))) { sommet = false; break; }
      }
      if (!sommet) continue;
      const x = x0 + i * PIX_ARBRES, z = z0 + j * PIX_ARBRES;
      if (procheRoute(x, z) > ARBRES_COULOIR) continue;
      arbres.push([Math.round(x * 2) / 2, Math.round(z * 2) / 2, Math.round(v * 2) / 2]);
    }
  };
  for (let i = 0; i < blocs.length; i += 4) await Promise.all(blocs.slice(i, i + 4).map(unBloc));   // 4 requêtes à la fois
  return arbres;
}
// distance (m) à la route, rapide : échantillons tous les ~10 m rangés dans une grille de 50 m
function distanceRouteRapide(g) {
  const C = 50, grille = new Map();
  for (let i = 0; i < g.n; i += Math.max(1, Math.round(10 / g.sp))) {
    const k = Math.floor(g.xs[i] / C) + "," + Math.floor(g.zs[i] / C);
    let a = grille.get(k); if (!a) grille.set(k, a = []); a.push(g.xs[i], g.zs[i]);
  }
  return (x, z) => {
    const cx = Math.floor(x / C), cz = Math.floor(z / C);
    let best = Infinity;
    for (let r = 0; r <= 12; r++) {                 // anneaux de cellules de plus en plus larges
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const l = grille.get((cx + a) + "," + (cz + b));
        if (l) for (let q = 0; q < l.length; q += 2) { const d = Math.hypot(l[q] - x, l[q + 1] - z); if (d < best) best = d; }
      }
      if (best <= r * C) break;
    }
    return best;
  };
}
// le monde a-t-il besoin des données IGN haute définition (nouveau monde, ancien monde à mettre à niveau, ou reprise) ?
const besoinHD = (m) => !!(m.route && m.route.geo && !m.sansDecor && enFrance(m.route.geo) && m.osm && !(m.osm.manques && m.osm.manques.length) &&
  (!m.hd || m.hd.v !== HD_VERSION || m.hd.relief === null || m.hd.manques.length));
async function chargerHD(m, rapport, sauver) {
  const g = m.route.geo, tuiles = tuilesOsm(g);
  if (!m.hd || m.hd.v !== HD_VERSION) m.hd = { v: HD_VERSION, relief: null, manques: tuiles.map((t) => t.cle) };
  const hd = m.hd;
  let derniere = null;
  if (hd.relief === null) {
    try {
      const rel = await chargerReliefLidar(m.route, rapport);
      if (rel) { m.ign = rel; m.reliefManque = false; hd.relief = "lidar"; } else hd.relief = "absent";
      await sauver();
    } catch (e) { derniere = e; }                    // panne réseau : retenté plus tard
  }
  const procheRoute = distanceRouteRapide(g);
  const aFaire = tuiles.filter((t) => hd.manques.includes(t.cle));
  for (let i = 0; i < aFaire.length; i++) {
    const t = aFaire[i];
    if (derniere && derniere.message === "pas de connexion Internet") break;
    try {
      rapport("Bâtiments (BD TOPO) et arbres (LiDAR HD) : morceau " + (i + 1) + "/" + aFaire.length + "…");
      const bats = await batimentsBdtopo(t, g);
      const arbres = await arbresLidar(t, g, bats, procheRoute);
      const dans = (q) => q[0] >= t.x0 && q[0] < t.x1 && q[1] >= t.z0 && q[1] < t.z1 && !horsLidar(m.ign, q[0], q[1]);     // (v115) à l’étranger : on garde OpenStreetMap
      // dans ce carreau, les bâtiments et les arbres IGN remplacent ceux d'OpenStreetMap (chaque objet appartient au carreau de son centre)
      const o = m.osm;
      o.batiments = o.batiments.filter((b) => !dans(centreBat(b))).concat(bats.filter((b) => dans(centreBat(b))));
      o.arbres = o.arbres.filter((a) => !dans(a)).concat(arbres.filter(dans));
      m.osm = limiterOsm(o, g);
      hd.manques = hd.manques.filter((k) => k !== t.cle);
      if (!hd.manques.length) m.osm.arbresLidar = true;
      await sauver();
    } catch (e) { derniere = e; }
  }
  if (derniere && hd.manques.length === aFaire.length && aFaire.length) throw derniere;
}
/* ---------- Sauvegarde des mondes numérisés ---------- */
function sauverMonde(m) {
  if (!base || !m.gpx) return Promise.resolve();
  return transaction(["mondes"], "readwrite", (t) => {
    t.objectStore("mondes").put({ id: m.id, nom: m.nom, theme: m.theme, gpx: m.gpx, osm: m.osm || null, ign: m.ign || null, integre: !!m.integre, sansDecor: !!m.sansDecor, reliefManque: !!m.reliefManque, hd: m.hd || null });
  }).catch(() => { log("Sauvegarde du monde impossible (stockage du navigateur indisponible)."); });
}
function supprimerMonde(m) {
  const i = MONDES.indexOf(m);
  if (i >= 0) MONDES.splice(i, 1);
  if (base) transaction(["mondes"], "readwrite", (t) => { t.objectStore("mondes").delete(m.id); }).catch(() => {});
}
function ajouterMondeGeo(rec) {
  const r = routeGeoDepuisPoints(rec.gpx, rec.nom);
  const m = { id: rec.id, nom: rec.nom, desc: "Monde numérisé · " + (r.boucle ? "boucle" : "aller simple"), theme: rec.theme || "campagne",
    route: r, gpx: rec.gpx, osm: rec.osm || null, ign: rec.ign || null, integre: !!rec.integre, sansDecor: !!rec.sansDecor, reliefManque: !!rec.reliefManque, hd: rec.hd || null,
    statut: rec.osm ? (rec.osm.manques && rec.osm.manques.length ? "partiel" : "ok") : "attente", msg: "" };
  r.monde = { osm: m.osm, ign: m.ign };
  const mi = MONDES_INTEGRES.find((x) => x.id === rec.id);
  if (mi && mi.grandeMontee) r.grandeMontee = mi.grandeMontee;          // nom de la plus grande montée (segment chronométré)
  // (v69) tracé jugé trop étendu avant la v69 (plus de 9 km) : on retente le vrai décor
  if (m.sansDecor && !m.osm && Math.hypot(r.geo.maxx - r.geo.minx, r.geo.maxz - r.geo.minz) <= LIMITE_DECOR) { m.sansDecor = false; m.statut = "attente"; }
  MONDES.push(m);
  return m;
}
async function chargerMondes() {
  let recs = [];
  if (base) {
    try { recs = (await transaction(["mondes"], "readonly", (t, set) => { const q = t.objectStore("mondes").getAll(); q.onsuccess = () => set(q.result); })) || []; } catch (e) { recs = []; }
  }
  const dejaIds = recs.map((r) => r.id);
  MONDES_INTEGRES.forEach((mi, i) => {
    if (!dejaIds.includes(mi.id)) recs.splice(i, 0, { id: mi.id, nom: mi.nom, theme: "campagne", gpx: mi.gpx, osm: null, ign: null, integre: true });
  });
  for (const r of recs) { try { ajouterMondeGeo(r); } catch (e) { log("Monde « " + r.nom + " » illisible : " + e.message); } }
  rendreTuilesMondes();
  for (const m of MONDES) await reliefRapide(m);              // (v69) d'abord le relief de tous les mondes (rapide)
  for (const m of MONDES) if (aCompleter(m)) await numeriserMonde(m);
}
// (v69) au-delà de cette étendue (diagonale du tracé, en m), décor générique ; avant la v69 la limite était de 9 km
const LIMITE_DECOR = 30000;     // (v115) 30 km au lieu de 25 : la boucle d’Ustaritz mesure 25,02 km de diagonale
// décor absent ou incomplet, ou relief qui n'a pas pu être téléchargé : on reprend automatiquement
const aCompleter = (m) => m.route && !m.sansDecor && (!m.osm || (m.osm.manques && m.osm.manques.length) || m.reliefManque || besoinHD(m) || besoinLoin(m));
// (v69) France : le relief LiDAR (une seule requête, rapide) avant le décor OpenStreetMap (parfois très long), pour que le monde
// ait tout de suite son vrai relief (sinon, en montagne, le sol provisoire est faux) ; chargerHD le reprendra ensuite normalement
async function reliefRapide(m, rapport) {
  if (m.ign || m.sansDecor || !m.route || !m.route.geo || !enFrance(m.route.geo) || !navigator.onLine) return;
  try {
    if (rapport) rapport("Relief du terrain (LiDAR HD IGN)…");
    const rel = await chargerReliefLidar(m.route, rapport || (() => {}));
    if (!rel) return;
    try { rel.loin = await chargerLoin(m.route); } catch (e) { /* retenté plus tard */ }
    m.ign = rel; m.route.monde = { osm: m.osm, ign: m.ign };
    await sauverMonde(m);
    if (monde3d && mondeActifId === m.id && route === m.route) monde3d.rafraichirMonde();
  } catch (e) { /* panne réseau : chargerHD réessaiera */ }
}
async function numeriserMonde(m) {
  if (m.occupe) return;
  m.occupe = true; m.statut = "chargement"; m.prog = 0;
  const rapport = (txt) => { m.msg = txt; m.prog = avancement(txt, m.prog); majTuileMonde(m); };
  try {
    const g = m.route.geo;
    if (Math.hypot(g.maxx - g.minx, g.maxz - g.minz) > LIMITE_DECOR) {
      m.sansDecor = true; m.statut = "partiel"; m.msg = "Tracé très étendu : route fidèle, décor générique.";
    } else {
      if (!navigator.onLine) throw new Error("pas de connexion Internet");
      await reliefRapide(m, rapport);
      const reprise =!!(m.osm && m.osm.manques && m.osm.manques.length);
      if (!m.osm || reprise) {
        rapport(reprise ? "Reprise du décor là où il s’était arrêté…" : "Téléchargement du décor (OpenStreetMap)…");
        // sauvegarde après chaque morceau : rien n'est perdu si la page est fermée en cours de route
        const etape = (o) => { m.osm = o; m.route.monde = { osm: o, ign: m.ign }; return sauverMonde(m); };
        m.osm = await chargerOsm(m.route, rapport, reprise ? m.osm : null, etape);
      }
      // France : relief LiDAR HD, bâtiments BD TOPO et arbres LiDAR (aussi pour mettre à niveau les mondes créés avant)
      let erreurHD = null;
      if (besoinHD(m)) {
        const sauver = () => { m.route.monde = { osm: m.osm, ign: m.ign }; return sauverMonde(m); };
        try { await chargerHD(m, rapport, sauver); } catch (e) { erreurHD = e; }
      }
      if (!m.ign) {
        try { m.ign = await chargerAltitudes(m.route, rapport); m.reliefManque = false; }
        catch (e) { m.reliefManque = true; }
      }
      if (besoinLoin(m)) { try { rapport("Relief lointain (IGN)…"); m.ign.loin = await chargerLoin(m.route); } catch (e) { /* retenté au prochain chargement */ } }
      const manque = (m.osm.manques || []).length, manqueHD = m.hd ? m.hd.manques.length + (m.hd.relief === null ? 1 : 0) : 0;
      m.statut = manque || m.reliefManque || manqueHD ? "partiel" : "ok";
      const nbIgn = m.osm.batiments.filter((b) => b.s === "ign").length;
      m.msg = (manque ? "Décor incomplet (" + manque + " morceau" + (manque > 1 ? "x" : "") + " manquant" + (manque > 1 ? "s" : "") + ") — reprise automatique, ou ⟳. " : "") +
        (m.reliefManque ? "Relief non téléchargé — reprise automatique, ou ⟳. " : "") +
        (manqueHD ? "Données IGN incomplètes" + (erreurHD ? " (" + erreurHD.message + ")" : "") + " — reprise automatique, ou ⟳. " : "") +
        m.osm.batiments.length + " bâtiments" + (nbIgn ? " (BD TOPO)" : "") + ", " + m.osm.routes.length + " routes et chemins" +
        (m.osm.arbresLidar ? ", " + m.osm.arbres.length + " arbres (LiDAR HD)" : "") +
        (m.ign ? ", relief " + ({ lidar: "LiDAR HD", ign: "IGN" }[m.ign.source] || "Open-Meteo") : ", relief du GPX");
      log("Monde « " + m.nom + " » numérisé : " + m.msg + ".");
    }
    m.route.monde = { osm: m.osm, ign: m.ign };
    await sauverMonde(m);
    if (monde3d && mondeActifId === m.id && route === m.route) monde3d.rafraichirMonde();
  } catch (e) {
    m.statut = "erreur";
    m.msg = "Décor non téléchargé (" + e.message + "). " + (e.message === "pas de connexion Internet" ? "Reprise automatique au retour de la connexion." : "Clique sur ⟳ pour réessayer.");
    log("Numérisation de « " + m.nom + " » impossible : " + e.message);
    if (m.osm) { m.route.monde = { osm: m.osm, ign: m.ign }; if (monde3d && mondeActifId === m.id && route === m.route) monde3d.rafraichirMonde(); }
  }
  m.occupe = false;
  majTuileMonde(m);
  // (v69 suite) décor encore incomplet (serveurs saturés) : nouvel essai tout seul 15 minutes plus tard, tant que la page est ouverte
  if (((m.osm && m.osm.manques && m.osm.manques.length) || m.reliefManque) && !m.sansDecor) planifierReprise(m, 15);
}
// (v69 suite) avancement du téléchargement (0 à 1) d'après l'étape annoncée : relief 0–10 %, décor OpenStreetMap 10–70 %, IGN 70–95 %, relief lointain
function avancement(txt, p) {
  const x = /(\d+)\s*\/\s*(\d+)/.exec(txt), f = x ? (parseInt(x[1], 10) - 1) / Math.max(1, parseInt(x[2], 10)) : 0;
  if (/^Relief du terrain/.test(txt)) { const q = /(\d+)\s*%/.exec(txt); return Math.max(p || 0, 0.02 + 0.08 * (q ? q[1] / 100 : 0)); }
  if (/OpenStreetMap|Reprise du décor/.test(txt)) return Math.max(p || 0, 0.1 + 0.6 * f);
  if (/^Bâtiments/.test(txt)) return Math.max(p || 0, 0.7 + 0.25 * f);
  if (/^Relief lointain/.test(txt)) return Math.max(p || 0, 0.96);
  return p || 0;
}
// un seul téléchargement à la fois : si un autre monde est en cours, la reprise est repoussée de 5 minutes
function planifierReprise(m, minutes) {
  if (m.repriseT) return;
  m.repriseT = setTimeout(() => {
    m.repriseT = null;
    if (!aCompleter(m) || m.occupe || !navigator.onLine) return;
    if (MONDES.some((x) => x.occupe)) { planifierReprise(m, 5); return; }
    numeriserMonde(m);
  }, minutes * 60000);
}
// retour de la connexion : on reprend les mondes restés incomplets
window.addEventListener("online", async () => {
  for (const m of MONDES) if (aCompleter(m) && !m.occupe) await numeriserMonde(m);
});

/* ---------- Vignettes ---------- */
function dessinerTuileSynth(canvas, m) {
  const sauve = route;
  route = m.route;
  try { dessinerTuileTest(canvas, m); } finally { route = sauve; }
}
function dessinerTuileMonde(canvas, m) {
  const sauve = route;
  if (!m.route) route = routeTest();
  try { dessinerTuileTest(canvas, m); } finally { route = sauve; }
}
function routeTest() { return (route.geo || route.synth) ? (routeAvantMonde || routePlate) : route; }
function dessinerTuileTest(canvas, m) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const x = canvas.getContext("2d");
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const th = Monde3D.themes[m.theme] || Monde3D.themes.campagne;
  const hex = (n) => "#" + n.toString(16).padStart(6, "0");
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, hex(th.herbe1)); g.addColorStop(1, hex(th.herbe2));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = "rgba(255,255,255,.07)"; x.lineWidth = 1;
  for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(i * w / 6, 0); x.lineTo(i * w / 6, h); x.stroke(); x.beginPath(); x.moveTo(0, i * h / 6); x.lineTo(w, i * h / 6); x.stroke(); }
  const L = Math.min(route.longueur, route.synth ? 200000 : 25000), pas = Math.max(15, L / 400);
  const pts = [];
  for (let d = 0; d <= L + 0.1; d += pas) { const p = Monde3D.pos(d); pts.push({ d, x: p[0], z: p[1] }); }
  if (route.boucle && (route.synth || route.longueur <= 25000)) { const p = Monde3D.pos(route.longueur); pts.push({ d: route.longueur - 0.01, x: p[0], z: p[1] }); }
  traceTuile(x, w, h, pts, (d) => penteA(d));
}
function traceTuile(x, w, h, pts, penteDe) {
  let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
  for (const p of pts) { mnx = Math.min(mnx, p.x); mxx = Math.max(mxx, p.x); mnz = Math.min(mnz, p.z); mxz = Math.max(mxz, p.z); }
  const pad = 0.16 * Math.min(w, h);
  const s = Math.min((w - 2 * pad) / Math.max(60, mxx - mnx), (h - 2 * pad) / Math.max(60, mxz - mnz));
  const cx = (mnx + mxx) / 2, cz = (mnz + mxz) / 2;
  const X = (v) => w / 2 + (v - cx) * s, Y = (v) => h / 2 + (v - cz) * s;
  x.lineCap = "round"; x.lineJoin = "round";
  x.strokeStyle = "rgba(255,255,255,.92)"; x.lineWidth = 7; x.beginPath();
  pts.forEach((p, i) => { if (i) x.lineTo(X(p.x), Y(p.z)); else x.moveTo(X(p.x), Y(p.z)); }); x.stroke();
  x.lineWidth = 4;
  for (let i = 1; i < pts.length; i++) {
    x.strokeStyle = couleurPente(penteDe(pts[i].d));
    x.beginPath(); x.moveTo(X(pts[i - 1].x), Y(pts[i - 1].z)); x.lineTo(X(pts[i].x), Y(pts[i].z)); x.stroke();
  }
  x.fillStyle = "#fff"; x.strokeStyle = "#1b2430"; x.lineWidth = 3;
  x.beginPath(); x.arc(X(pts[0].x), Y(pts[0].z), 7, 0, 6.2832); x.fill(); x.stroke();
  x.fillStyle = "#1b2430"; x.font = "bold 9px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText("D", X(pts[0].x), Y(pts[0].z) + 0.5);
}
function dessinerTuileGeo(canvas, m) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const x = canvas.getContext("2d");
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = m.route.geo, th = Monde3D.themes[m.theme] || Monde3D.themes.campagne;
  const pad = 0.14 * Math.min(w, h);
  const s = Math.min((w - 2 * pad) / Math.max(60, g.maxx - g.minx), (h - 2 * pad) / Math.max(60, g.maxz - g.minz));
  const cx = (g.minx + g.maxx) / 2, cz = (g.minz + g.maxz) / 2;
  const rect = { minx: cx - w / 2 / s, maxx: cx + w / 2 / s, minz: cz - h / 2 / s, maxz: cz + h / 2 / s };
  Monde3D.peindreCarte(x, w, h, rect, m.osm, { base: "#" + th.herbe1.toString(16).padStart(6, "0") });
  const L = m.route.longueur, pas = Math.max(8, L / 500), pts = [];
  for (let d = 0; d <= L + 0.1; d += pas) {
    const i = Math.min(g.n - 1, Math.round(d / g.sp));
    pts.push({ d, x: g.xs[i], z: g.zs[i] });
  }
  if (m.route.boucle) pts.push({ d: L - 0.01, x: g.xs[0], z: g.zs[0] });
  traceTuile(x, w, h, pts, (d) => penteRoute(m.route, d));
}
function majEtatDecor() {
  const m = MONDES.find((x) => x.id === mondeActifId), el = $("etat-decor");
  if (!m || !m.route) { el.textContent = ""; return; }
  el.textContent = m.statut === "chargement" ? "Décor : téléchargement en cours… " + Math.round((m.prog || 0) * 100) + " %" : m.statut === "erreur" ? "Décor non chargé (retour au choix des mondes, puis ⟳)" :
    m.statut === "partiel" ? "Décor incomplet" + (m.osm && m.osm.manques && m.osm.manques.length ? " (manque : " + m.osm.manques.join(", ") + ") — ⟳ dans « Changer de monde »" : "") : m.statut === "attente" ? "Décor en attente…" : "";
}
// (v118) la liste des parcours n'est reconstruite qu'une fois par seconde au plus, et jamais pendant qu'on la fait défiler (elle remontait toute seule)
let tuilesDerniere = 0, tuilesTimer = null, defileDernier = 0;
document.addEventListener("scroll", () => { defileDernier = Date.now(); }, true);
document.addEventListener("wheel", () => { defileDernier = Date.now(); }, { capture: true, passive: true });
function majTuileMonde(m) {
  majEtatDecor();
  if ($("world-choix").hidden || tuilesTimer) return;
  const t = Date.now();
  tuilesTimer = setTimeout(() => {
    tuilesTimer = null;
    if (Date.now() - defileDernier < 500) { majTuileMonde(); return; }
    tuilesDerniere = Date.now();
    if (!$("world-choix").hidden) rendreTuilesMondes();
  }, Math.max(0, tuilesDerniere + 1000 - t, defileDernier + 500 - t));
}
let mondeChoisiId = null;   // monde sélectionné sur la page d'accueil (lancé par « C'est parti »)
/* (v96) difficulté d'un parcours : D+ (1 point par 100 m) et distance (1 point par 10 km) ; tri des tuiles par CSS (order) selon la liste #ac-tri */
function difficulteRoute(r) {
  const pts = r.dplus / 100 + r.longueur / 10000;
  return { pts, label: pts < 3 ? "facile" : pts < 8 ? "modéré" : pts < 16 ? "difficile" : pts < 26 ? "très difficile" : "extrême" };
}
function ordreTuile(m, r) {
  const t = $("ac-tri") ? $("ac-tri").value : "defaut", i = MONDES.indexOf(m);
  return t === "distance" ? Math.round(r.longueur / 100) : t === "denivele" ? 100000 - Math.round(r.dplus) : t === "difficulte" ? Math.round(difficulteRoute(r).pts * 10) : i;
}
function rendreTuilesMondes() {
  const cont = $("tuiles-mondes");
  // (v118) la liste est reconstruite à chaque avancée d'un téléchargement : on garde la hauteur et la position de défilement, sinon elle remontait en haut pendant qu'on la faisait défiler
  const defiles = [];
  for (let el = cont; el; el = el.parentElement) if (el.scrollTop > 0) defiles.push([el, el.scrollTop]);
  cont.style.minHeight = cont.offsetHeight + "px";
  cont.innerHTML = "";
  for (const m of MONDES) {
    const r = m.route || routeTest();
    const t = document.createElement("div");
    t.className = "tuile-monde"; t.tabIndex = 0; t.setAttribute("role", "button"); t.setAttribute("aria-label", "Choisir le monde " + m.nom);
    t.dataset.id = m.id; t.classList.toggle("choisi", m.id === mondeChoisiId);
    t.innerHTML = '<canvas></canvas><div class="txt"><div class="nom"></div><div class="resume"></div><div class="detail"></div></div>';
    t.querySelector(".nom").textContent = m.nom;
    t.querySelector(".resume").textContent = fr1(r.longueur / 1000) + " km · D+ " + Math.round(r.dplus) + " m · " + difficulteRoute(r).label;
    t.style.order = ordreTuile(m, r);
    const det = t.querySelector(".detail");
    if (m.route && !m.synth) {
      det.textContent = m.statut === "chargement" || m.statut === "erreur" || m.statut === "partiel" ? m.msg : (m.statut === "attente" ? "Décor en attente…" : (r.boucle ? "Boucle" : "Aller simple") + " · " + (m.msg || "décor numérisé"));
      if (m.statut === "erreur") det.classList.add("erreur");
      if (m.statut === "chargement") { const pb = document.createElement("div"); pb.className = "tuile-prog"; pb.innerHTML = "<i style=\"width:" + Math.round((m.prog || 0) * 100) + "%\"></i><span>" + Math.round((m.prog || 0) * 100) + " %</span>"; t.querySelector(".txt").append(pb); }   // (v69 suite)
      const barre = document.createElement("div"); barre.className = "tuile-act";
      // ⟳ : décor complet, tout est retéléchargé ; décor incomplet, on complète seulement
      const bR = document.createElement("button"); bR.textContent = "⟳"; bR.title = "Télécharger / actualiser le décor"; bR.setAttribute("aria-label", "Actualiser le décor");
      bR.addEventListener("click", (e) => { e.stopPropagation(); if (!(m.osm && m.osm.manques && m.osm.manques.length) && !m.reliefManque && !(m.hd && m.hd.manques.length)) { m.osm = null; m.ign = null; m.hd = null; } m.sansDecor = false; numeriserMonde(m); });
      barre.append(bR);
      if (!m.integre) {
        const bS = document.createElement("button"); bS.textContent = "✕"; bS.title = "Supprimer ce monde"; bS.setAttribute("aria-label", "Supprimer ce monde");
        bS.addEventListener("click", (e) => { e.stopPropagation(); if (confirm("Supprimer le monde « " + m.nom + " » ?")) { supprimerMonde(m); rendreTuilesMondes(); } });
        barre.append(bS);
      }
      t.append(barre);
    } else {
      det.textContent = (m.generee ? "Parcours créé par toi · " : "") + (r.boucle ? "Boucle" : "Aller simple") + (m.generee ? "" : " · " + r.nom);
      if (m.generee) {
        const barre = document.createElement("div"); barre.className = "tuile-act";
        const bS = document.createElement("button"); bS.textContent = "✕"; bS.title = "Supprimer ce parcours"; bS.setAttribute("aria-label", "Supprimer ce parcours");
        bS.addEventListener("click", (e) => { e.stopPropagation(); if (confirm("Supprimer le parcours « " + m.nom + " » ?")) { supprimerMondeGenere(m); rendreTuilesMondes(); } });
        barre.append(bS); t.append(barre);
      }
    }
    // un clic choisit le monde, un double-clic (ou Entrée sur le monde déjà choisi) le lance directement
    t.addEventListener("click", () => choisirMonde(m.id));
    // (v74) même départ que le bouton « C'est parti » : échauffement, séance ERG choisie, étape du Tour
    const partir = () => { choisirMonde(m.id); $("btn-cest-parti").click(); };
    t.addEventListener("dblclick", partir);
    t.addEventListener("keydown", (e) => {
      if (e.target !== t || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      if (m.id === mondeChoisiId) partir(); else choisirMonde(m.id);
    });
    cont.append(t);
    if (m.synth) dessinerTuileSynth(t.querySelector("canvas"), m); else if (m.route) dessinerTuileGeo(t.querySelector("canvas"), m); else dessinerTuileMonde(t.querySelector("canvas"), m);
  }
  if (typeof majResumeChoix === "function") majResumeChoix();   // page d'accueil (js/accueil.js)
  const remettre = () => defiles.forEach((d) => { d[0].scrollTop = d[1]; });
  remettre();
  setTimeout(() => { cont.style.minHeight = ""; remettre(); }, 0);   // après le filtre de catégories (observateur de js/accueil.js)
}
function relancer(el, classe) { el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe); }
function entrerMonde(id, tuile) {
  const m = MONDES.find((x) => x.id === id);
  if (!m) return;
  if (!session.samples.length && typeof tirerAmbiance === "function") tirerAmbiance(true);   // (v72) nouvelle sortie : nouvelle ambiance
  if (!session.samples.length && typeof Photos !== "undefined") Photos.nouvelleEntree();
  if (m.route) {
    if (route !== m.route && session.samples.length > 0) { $("msg-monde").textContent = "Termine ou abandonne d’abord la séance en cours avant de changer de monde."; return; }
    if (route !== m.route) {
      if (!route.geo && !route.synth) routeAvantMonde = route;
      route = m.route;
      route.monde = { osm: m.osm, ign: m.ign };
      balade.distance = 0; balade.vitesse = 0; balade.altitude = route.alt0;
      majInfoParcours();
    }
  } else if (route.geo || route.synth) {
    if (session.samples.length > 0) { $("msg-monde").textContent = "Termine ou abandonne d’abord la séance en cours avant de changer de monde."; return; }
    route = routeAvantMonde || routePlate;
    balade.distance = 0; balade.vitesse = 0; balade.altitude = route.alt0;
    majInfoParcours();
  }
  $("msg-monde").textContent = "";
  mondeActifId = m.id;
  // (v69 suite) point de départ choisi sur la page d'accueil (seulement si aucune sortie n'est commencée)
  if (!session.samples.length && !balade.enCours) {
    const dep = $("depart-km").dataset.monde === m.id ? parseFloat($("depart-km").value) || 0 : 0;
    balade.d0 = dep > 0 && dep < route.longueur - 500 ? dep : 0;
    balade.distance = balade.d0; balade.temps = 0; balade.vitesse = 0; seance.t0 = 0; seance.texteI = 0;
    balade.altitude = balade.d0 ? altitudeA(balade.d0) : route.alt0;
    if (typeof Progression !== "undefined") Progression.oublierSortie();   // le saut jusqu'au départ n'est ni roulé ni chronométré
  }
  tuile.classList.add("ouvre");
  setTimeout(() => {
    tuile.classList.remove("ouvre");
    $("monde").value = m.theme;
    if (monde3d) monde3d.definirTheme(m.theme);
    sauverReglages();
    $("world-choix").hidden = true; $("world-jeu").hidden = false;
    $("nom-monde-actif").textContent = m.nom; majEtatDecor();
    $("intro-nom").textContent = m.nom;
    $("intro-sous").textContent = fr1(route.longueur / 1000) + " km · D+ " + Math.round(route.dplus) + " m";
    relancer($("world-intro"), "joue"); relancer($("hud-zone"), "entree");
    if (monde3d) monde3d.definirIntro();
    // (v69 suite) sortie mise en pause par « ← Mondes » : elle reprend dès qu'on repédale (comme la pause automatique)
    if (balade.sortiMonde) { balade.sortiMonde = false; if (!balade.enCours && balade.temps > 0) { balade.auto = true; balade.immobile = 0; } }
    // (v74) sortie déjà commencée (retour après « ← Mondes ») : la course continue avec les mêmes coureurs, au même chrono
    if (session.samples.length) { envoyerPeloton3D(); majHudPeloton(); } else lancerPeloton();
    log("Arrivée dans le monde « " + m.nom + " »" + (Peloton.actif() ? " avec " + Peloton.coureurs().length + " autres cyclistes (" + ($("peloton-mode").value === "course" ? "course" : "sortie Z2") + ")" : "") + ".");
  }, 320);
}

/* ---------- Nouveau monde à partir d'un fichier GPX ---------- */
$("btn-nouveau-monde").addEventListener("click", () => $("fichier-monde-gpx").click());
async function importerMondeGpx(fichier) {
  if (!fichier) return;
  try {
    const texte = await fichier.text();
    const pts = pointsDepuisGpx(texte);
    let nom = (new DOMParser().parseFromString(texte, "application/xml").querySelector("trk > name") || {}).textContent;
    const nomFichier = fichier.name.replace(/\.gpx$/i, "").replace(/[_]+/g, " ").trim();
    if (!nom || /^(v[ée]lo|route|track|trace)/i.test(nom.trim())) nom = nomFichier;
    nom = nom.trim().slice(0, 40) || "Nouveau monde";
    let n2 = nom, k = 2;
    while (MONDES.some((m) => m.nom === n2)) n2 = nom + " " + (k++);
    const rec = { id: "m" + Date.now().toString(36), nom: n2, theme: "campagne", gpx: pts.map((q) => [+q[0].toFixed(6), +q[1].toFixed(6), +q[2].toFixed(1)]), osm: null, ign: null };
    const m = ajouterMondeGeo(rec);
    await sauverMonde(m);
    $("msg-monde").textContent = "Monde « " + m.nom + " » créé (" + fr1(m.route.longueur / 1000) + " km, D+ " + Math.round(m.route.dplus) + " m) et choisi : tu peux déjà cliquer sur « C’est parti », le décor arrive pendant que tu roules.";
    rendreTuilesMondes();
    choisirMonde(m.id);                                                  // (v69 suite) le nouveau monde est choisi tout de suite
    const tu = document.querySelector('#tuiles-mondes .tuile-monde[data-id="' + CSS.escape(m.id) + '"]');
    if (tu) tu.scrollIntoView({ behavior: "smooth", block: "nearest" });
    numeriserMonde(m);
  } catch (err) {
    $("msg-monde").textContent = "Import impossible : " + err.message;
  }
}
$("fichier-monde-gpx").addEventListener("change", async (e) => {
  const f = Array.from(e.target.files); e.target.value = "";
  for (const x of f) await importerMondeGpx(x);
});
// glisser-déposer : on lâche un ou plusieurs fichiers .gpx sur la page « Monde » pour créer des mondes
(function () {
  const zone = $("world-choix");
  const gpx = (ev) => ev.dataTransfer && Array.from(ev.dataTransfer.types || []).includes("Files");
  zone.addEventListener("dragover", (ev) => { if (gpx(ev)) { ev.preventDefault(); zone.classList.add("depot"); } });
  zone.addEventListener("dragleave", () => zone.classList.remove("depot"));
  zone.addEventListener("drop", async (ev) => {
    zone.classList.remove("depot");
    if (!gpx(ev)) return;
    ev.preventDefault();
    const f = Array.from(ev.dataTransfer.files).filter((x) => /\.gpx$/i.test(x.name));
    if (!f.length) { $("msg-monde").textContent = "Dépose un fichier .gpx pour créer un monde."; return; }
    for (const x of f) await importerMondeGpx(x);
  });
})();

$("btn-changer-monde").addEventListener("click", async () => {
  if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch (e) { /* ignoré */ } }
  if (balade.enCours || balade.auto) { balade.enCours = false; balade.auto = false; balade.sortiMonde = true; majBoutonBalade(); }
  // (v69 suite) moins d'une seconde roulée (aucun échantillon) : on repart de zéro, sinon le départ automatique ne revenait plus
  if (balade.temps > 0 && !session.samples.length) reinitialiserSeance();
  if (!session.samples.length) annulerEchauffement();          // (v74) échauffement jamais commencé : oublié
  $("world-jeu").hidden = true; $("world-choix").hidden = false;
  rendreTuilesMondes();
});
window.addEventListener("resize", () => { if (!$("onglet-world").hidden && !$("world-choix").hidden) rendreTuilesMondes(); });


/* =====================================================================
   (v96) Générateur de parcours : distance, dénivelé, boucle ou aller simple, décor ; tracé tiré au hasard (graine gardée), enregistré dans le navigateur
   ===================================================================== */
const CLE_GEN = "velo_mondes_gen_v1";
const VILLES_GEN = ["Saint-Aubin", "Montclair", "Valmont", "La Roche", "Beaulieu", "Les Granges", "Vieilleville", "Courtenay", "Roquefort", "Bellevue", "Sainte-Croix", "Pont-d’Or"];
function routeGeneree(p) {
  const rand = aleaGraine(p.graine), L = p.km * 1000, base = [];
  let tot = 0;
  while (tot < L) {
    const l = Math.min(L - tot, 450 + rand() * 1100), u = rand();
    const g = u < 0.38 ? 1.5 + 6.5 * Math.pow(rand(), 1.2) : u < 0.76 ? -(1.2 + 5.5 * rand()) : (rand() - 0.5) * 1.2;
    base.push([l, g]); tot += l;
  }
  let pos = 0, neg = 0;
  for (const [l, g] of base) { if (g > 0) pos += l * g / 100; else neg += -l * g / 100; }
  const f = pos > 0 ? p.dplus / pos : 1;
  for (const s of base) if (s[1] > 0) s[1] = Math.min(18, s[1] * f);
  pos = 0; for (const [l, g] of base) if (g > 0) pos += l * g / 100;
  const net = p.boucle ? 0 : pos * (p.decor === "montagne" ? 0.6 : 0.15), fn = neg > 0 ? (pos - net) / neg : 1;
  for (const s of base) if (s[1] < 0) s[1] = Math.max(-18, s[1] * fn);
  const alt0 = { montagne: 700, mer: 4, desert: 180, ardennes: 230, toscane: 210, campagne: 90 }[p.decor] || 90;
  const r = construireRoute(p.nom, p.boucle ? profilBoucle(base) : base, !!p.boucle, alt0);
  r.synth = true; r.genere = true;
  if (p.decor === "montagne") r.alpes = true; else if (p.decor === "mer") r.mer = true; else if (p.decor === "desert") r.desert = true; else if (p.decor === "ardennes") r.ardennes = true; else if (p.decor === "toscane") r.toscane = true;
  const nv = Math.max(2, Math.min(5, Math.round(p.km / 12))), villes = [];
  for (let k = 0; k < nv; k++) {
    const c = k === 0 ? 650 : (k === nv - 1 && p.boucle) ? r.longueur - 450 : r.longueur * (k + 0.3 + 0.4 * rand()) / nv;
    villes.push([Math.max(100, c - 600), Math.min(r.longueur - 50, c + 600), VILLES_GEN[Math.floor(rand() * VILLES_GEN.length)]]);
  }
  r.villes = villes;
  const o = {
    montagne: { droit: [30, 260], rayon: [60, 340], angle: [20, 85], capMax: 75, lacets: zonesLacets(r, 6.5, 1500) },
    mer: { droit: [80, 520], rayon: [130, 520], angle: [12, 55], capMax: 50, rayonGauche: 260 },
    desert: { droit: [40, 320], rayon: [70, 320], angle: [25, 110], capMax: 80 },
    ardennes: { droit: [40, 280], rayon: [55, 240], angle: [20, 95], capMax: 75 },
    toscane: { droit: [80, 520], rayon: [110, 460], angle: [15, 70], capMax: 65 },
    campagne: { droit: [150, 700], rayon: [60, 300], angle: [15, 80], capMax: 90 }
  }[p.decor] || { droit: [150, 700], rayon: [60, 300], angle: [15, 80], capMax: 90 };
  return tracerVirages(r, Object.assign({ graine: p.graine + 17, boucle: p.boucle ? (p.decor === "desert" ? -1 : 1) : undefined, calme: (d) => villes.some((v) => d > v[0] - 200 && d < v[1] + 200) ? 1 : 0 }, o));
}
function lireGeneres() { try { const l = JSON.parse(localStorage.getItem(CLE_GEN)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function ecrireGeneres(l) { try { localStorage.setItem(CLE_GEN, JSON.stringify(l.slice(-12))); } catch (e) { /* stockage indisponible */ } }
function ajouterMondeGenere(p) {
  const r = routeGeneree(p);
  const m = { id: p.id, nom: p.nom, desc: "Parcours créé par toi : " + p.km + " km, " + Math.round(r.dplus) + " m de D+", theme: p.decor, route: r, synth: true, sansDecor: true, generee: true, params: p };
  MONDES.push(m);
  return m;
}
function supprimerMondeGenere(m) {
  const i = MONDES.indexOf(m);
  if (i >= 0) MONDES.splice(i, 1);
  ecrireGeneres(lireGeneres().filter((p) => p.id !== m.id));
  if (mondeChoisiId === m.id) choisirMonde(MONDES[0].id);
}
for (const p of lireGeneres()) { try { ajouterMondeGenere(p); } catch (e) { /* paramètres illisibles : ignorés */ } }
(function () {
  const btn = $("gen-creer");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const km = Math.max(5, Math.min(150, parseFloat($("gen-km").value) || 40)), dplus = Math.max(0, Math.min(4000, parseFloat($("gen-dplus").value) || 0));
    const decor = $("gen-decor").value, boucle = $("gen-type").value === "boucle";
    const graine = Math.floor(Math.random() * 1e9), nb = lireGeneres().length + 1;
    const nom = ($("gen-nom").value || "").trim().slice(0, 30) || "Parcours " + nb + " · " + Math.round(km) + " km";
    const p = { id: "gen-" + Date.now(), nom, km: Math.round(km * 10) / 10, dplus: Math.round(dplus), boucle, decor, graine };
    let m;
    try { m = ajouterMondeGenere(p); } catch (e) { $("gen-msg").textContent = "Création impossible : " + e.message; return; }
    const l = lireGeneres(); l.push(p); ecrireGeneres(l);
    const r = m.route, d = difficulteRoute(r);
    $("gen-msg").textContent = "« " + nom + " » créé : " + fr1(r.longueur / 1000) + " km, D+ " + Math.round(r.dplus) + " m, " + (boucle ? "boucle" : "aller simple") + ", " + d.label + ".";
    $("gen-nom").value = "";
    rendreTuilesMondes();
    choisirMonde(m.id);
    const tu = document.querySelector('#tuiles-mondes .tuile-monde[data-id="' + CSS.escape(m.id) + '"]');
    if (tu) tu.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  if ($("ac-tri")) $("ac-tri").addEventListener("change", () => rendreTuilesMondes());
})();
