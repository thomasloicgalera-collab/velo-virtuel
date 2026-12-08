"use strict";
/* =====================================================================
   (v115) Gravel : revêtements, pneus, vélos gravel, descentes prudentes, choix de la trace,
   boue, annonces du terrain. Un parcours gravel : route.gravel = true, route.revetement = "gravier",
   route.secteurs = [début, fin, nom, revêtement]. Un secteur avec un nom (hors asphalte et gué) est chronométré.
   La dureté des terrains (CRR, dans js/parcours-physique.js) est une estimation, pas encore réglée sur un home trainer.
   ===================================================================== */
const Gravel = (function () {
  const SURFACES = {
    bitume: { nom: "Asphalte", code: 6, coul: "#7d8794" },
    gravier: { nom: "Chemin compact", code: 0, coul: "#e3d3a8", vmax: 15, ligne: true, poussiere: 1 },
    cailloux: { nom: "Cailloux", code: 2, coul: "#b08a58", vmax: 10.5, ligne: true, poussiere: 1.2 },
    sable: { nom: "Sable", code: 3, coul: "#f0c23c", vmax: 8.5, ligne: true, poussiere: 2 },
    boue: { nom: "Boue", code: 4, coul: "#8a5426", vmax: 8, ligne: true },
    gue: { nom: "Gué", code: 5, coul: "#3aa0e8", vmax: 4.5 },
    pave: { nom: "Pavés", code: 1, coul: "#8d8478" }
  };
  // effet des pneus sur la résistance au roulement de chaque terrain (1 = pneus mixtes)
  const PNEUS = {
    lisses: { nom: "Lisses 38 mm", f: { bitume: 0.92, gravier: 0.98, cailloux: 1.18, sable: 1.18, boue: 1.3 }, crevaison: 1.6 },
    mixtes: { nom: "Mixtes 42 mm", f: { bitume: 1.06 }, crevaison: 1 },
    crampons: { nom: "À crampons 45 mm", f: { bitume: 1.28, gravier: 1.06, cailloux: 0.88, sable: 0.9, boue: 0.76 }, crevaison: 0.7 }
  };
  // vélos gravel : deux modélisés d'après photos (cadre propre dans js/velos.js, aucun logo), puis trois cadres de route repeints (base)
  const VELOS = {
    astr: { nom: "Ridley Astr RS" },
    kanzo: { nom: "Ridley Kanzo Fast 2.0" },
    gr_dune: { nom: "Gravel Dune", base: "addict", couleur: 0xb98a4e },
    gr_foret: { nom: "Gravel Forêt", base: "mystero", couleur: 0x2f5a3c },
    gr_ardoise: { nom: "Gravel Ardoise", base: "melee", couleur: 0x4a545e }
  };
  const CLE = "velo_gravel_v1";
  const reg = { pneus: "mixtes", crevaisons: false, trace: true, velo: "gr_dune", aventureKm: "80000" };
  try {
    const j = JSON.parse(localStorage.getItem(CLE) || "{}");
    if (PNEUS[j.pneus]) reg.pneus = j.pneus;
    if (VELOS[j.velo]) reg.velo = j.velo;
    if (typeof j.crevaisons === "boolean") reg.crevaisons = j.crevaisons;
    if (typeof j.trace === "boolean") reg.trace = j.trace;
    if (["80000", "120000", "160000"].includes(j.aventureKm)) reg.aventureKm = j.aventureKm;
  } catch (e) { /* réglage illisible : valeurs de départ */ }
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(reg)); } catch (e) { /* stockage indisponible */ } };

  const etat = { ligne: 0, lat: 0, boue: 0, annonce: "", surface: "bitume", crevaison: 0, fringale: false, watts: 0 };
  const actif = () => !!(typeof route !== "undefined" && route && route.gravel);
  const surTour = (d) => (route.boucle ? ((d % route.longueur) + route.longueur) % route.longueur : d);
  const secteurA = (d) => { const l = route.secteurs; if (!l) return null; const x = surTour(d); return l.find((q) => x >= q[0] && x <= q[1]) || null; };
  const surfaceA = (d) => revetementA(d);
  const chrono = (q) => !!(q && q[2] && q[3] !== "bitume" && q[3] !== "gue");

  // ---------- Physique ----------
  const gravelVelo = () => !!(PERF_VELOS[$("avatar-velo").value] || {}).gravel;
  const pneu = (p, s) => (PNEUS[p].f[s] === undefined ? 1 : PNEUS[p].f[s]);
  // facteur sur la résistance au roulement de l'utilisateur à la distance d (pneus, vélo de route, trace choisie)
  function facteur(d) {
    if (!actif()) return 1;
    const s = surfaceA(d);
    let f = gravelVelo() ? pneu(reg.pneus, s) : s === "bitume" ? 1 : 1.22;      // vélo de route sur la terre : nettement pénalisé
    if (reg.trace && SURFACES[s] && SURFACES[s].ligne) { const e = Math.abs(etat.ligne - bonneLigne(d)); f *= e === 0 ? 0.88 : e === 1 ? 1 : 1.1; }
    return f;
  }
  const facteurIA = (d) => (actif() ? pneu("mixtes", surfaceA(d)) * 0.96 : 1);   // les autres coureurs suivent à peu près la bonne trace
  const abriK = (d) => (actif() && surfaceA(d) !== "bitume" ? 0.55 : 1);          // sur la terre, on profite moins bien des roues
  // vitesse que l'on ne dépasse pas sur ce terrain (m/s) : descentes prudentes, gués au pas
  function vmax(d, v) {
    if (!actif()) return Infinity;
    let m = Infinity;
    for (let k = 0; k <= 2; k++) {                       // on anticipe : freinage avant d'arriver sur le terrain
      const dist = k * Math.max(6, (v || 8) * 1.2), s = SURFACES[surfaceA(d + dist)];
      if (s && s.vmax) m = Math.min(m, Math.sqrt(s.vmax * s.vmax + 2 * 2.5 * dist));
    }
    return m;
  }

  // ---------- Choix de la trace (flèches gauche et droite) ----------
  const hasard = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const bonneLigne = (d) => Math.floor(hasard(Math.floor(surTour(d) / 140)) * 3) - 1;
  const traceVisible = () => actif() && reg.trace && !!(SURFACES[etat.surface] || {}).ligne;
  function choisir(sens) { if (!actif() || !reg.trace) return false; etat.ligne = Math.max(-1, Math.min(1, etat.ligne + sens)); majTrace(); return true; }

  // ---------- Affichage ----------
  function texte(d) {
    const q = secteurA(d), s = surfaceA(d);
    const longueur = q ? " · " + fr1((q[1] - q[0]) / 1000) + " km" : "";
    if (s === "pave") return "▦ Pavés · " + (q ? q[2] : "") + longueur;
    if (!actif()) return q ? "⚪ Chemin blanc · " + q[2] + longueur : "";
    const nom = SURFACES[s] ? SURFACES[s].nom : "";
    if (chrono(q)) return "⚪ " + q[2] + " · " + nom.toLowerCase() + " · " + fr1((q[1] - surTour(d)) / 1000) + " km";
    return s === "bitume" || s === "gravier" ? "" : "⚪ " + nom;
  }
  function majTrace() {
    const e = $("hz-trace");
    if (!e) return;
    const voir = traceVisible() && !$("world-jeu").hidden;
    if (e.hidden === voir) e.hidden = !voir;
    if (!voir) return;
    const b = bonneLigne(balade.distance + 25);
    e.querySelectorAll("i").forEach((x, k) => { x.classList.toggle("bonne", k - 1 === b); x.classList.toggle("moi", k - 1 === etat.ligne); });
  }
  function profil(x, deb, fin, W, H) {          // bande des terrains au pied du profil
    if (!actif()) return;
    const n = 240, pas = (fin - deb) / n;
    for (let i = 0; i < n; i++) {
      x.fillStyle = SURFACES[surfaceA(deb + (i + 0.5) * pas)].coul;
      x.fillRect(i * W / n, H - 10, Math.ceil(W / n) + 0.5, 10);
    }
  }

  // ---------- Suivi pendant la sortie (appelé à chaque pas de la boucle principale) ----------
  function tick(dt) {
    etat.surface = actif() ? surfaceA(balade.distance) : "bitume";
    const roule = balade.enCours && balade.vitesse > 0.8;
    if (balade.enCours && etat.crevaison > 0) etat.crevaison = Math.max(0, etat.crevaison - dt);
    if (!actif()) { etat.boue = 0; etat.ligne = 0; majTrace(); return; }
    if (roule) {
      if (etat.surface === "boue") etat.boue = Math.min(1, etat.boue + dt / 40);
      else if (etat.surface === "gue") etat.boue = Math.max(0, etat.boue - dt / 8);     // le gué lave un peu
      else etat.boue = Math.max(0, etat.boue - dt / 1800);
      // annonce 200 m avant un terrain difficile ou un secteur chronométré
      const devant = secteurA(balade.distance + 200);
      const cle = devant && devant[3] !== "bitume" ? devant[0] + "" : "";
      if (cle && cle !== etat.annonce && secteurA(balade.distance) !== devant && $("hz-annonce").hidden && !$("world-jeu").hidden) {
        etat.annonce = cle;
        const s = SURFACES[devant[3] || "gravier"];
        annoncer(s.nom + " dans 200 m", devant[2] ? devant[2] + " · " + fr1((devant[1] - devant[0]) / 1000) + " km" : devant[3] === "gue" ? "ralentis, ça éclabousse" : "garde de l’élan", "", 4);
      }
    }
    majTrace();
  }
  const boue = () => etat.boue;
  const lat = (dt) => { etat.lat += ((traceVisible() ? etat.ligne * 1.1 : 0) - etat.lat) * Math.min(1, dt * 3); return etat.lat; };
  const surface = () => etat.surface;
  const oublier = () => { etat.boue = 0; etat.ligne = 0; etat.lat = 0; etat.annonce = ""; etat.crevaison = 0; etat.fringale = false; etat.surface = "bitume"; majTrace(); };

  // ---------- Vélo ----------
  // sur un parcours gravel on prend un vélo gravel (ton vélo revient ensuite, comme après un contre-la-montre)
  function ajusterVelo() {
    const sel = $("avatar-velo");
    if (!actif() || gravelVelo()) return;
    if (!veloAvantClm) veloAvantClm = sel.value;
    if (!Deblocage.ouvert("avatar-velo", reg.velo)) reg.velo = "gr_dune";
    sel.value = reg.velo; appliquerAvatar(); majMateriel();
    log("Parcours gravel : " + VELOS[reg.velo].nom + " sélectionné (ton vélo reviendra sur la route).");
  }

  // ---------- Page d'accueil ----------
  function majAccueil() {
    const boite = $("choix-gravel");
    if (!boite) return;
    const m = typeof MONDES !== "undefined" ? MONDES.find((x) => x.id === mondeChoisiId) : null;
    const surGravel = !!(m && m.route && m.route.gravel);
    const fmt = $("peloton-mode").value === "course" ? $("course-format").value : "";
    boite.hidden = !surGravel && fmt !== "gravel" && fmt !== "aventure";
    $("choix-pneus").hidden = !surGravel;
    $("choix-trace").hidden = !surGravel;
    $("choix-crevaisons").hidden = fmt !== "gravel" && fmt !== "aventure";
    $("choix-aventure").hidden = fmt !== "aventure";
  }
  function brancher() {                       // appelé au démarrage (js/demarrage.js)
    $("gravel-pneus").value = reg.pneus; $("gravel-crevaisons").checked = reg.crevaisons; $("gravel-trace").checked = reg.trace;
    $("aventure-km").value = reg.aventureKm;
    $("aventure-km").addEventListener("change", () => { reg.aventureKm = $("aventure-km").value; sauver(); });
    $("course-format").addEventListener("change", majAccueil);
    $("gravel-pneus").addEventListener("change", () => { reg.pneus = $("gravel-pneus").value; sauver(); derniereEnvoyee = null; });
    $("gravel-crevaisons").addEventListener("change", () => { reg.crevaisons = $("gravel-crevaisons").checked; sauver(); });
    $("gravel-trace").addEventListener("change", () => { reg.trace = $("gravel-trace").checked; sauver(); });
    $("avatar-velo").addEventListener("change", () => { if (VELOS[$("avatar-velo").value]) { reg.velo = $("avatar-velo").value; sauver(); } });
    $("hz-trace").querySelectorAll("i").forEach((x, k) => x.addEventListener("click", () => choisir(k - 1 - etat.ligne)));
    document.addEventListener("keydown", (e) => {
      if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.ctrlKey || e.metaKey || e.altKey) return;
      const c = e.target;
      if (c && /INPUT|SELECT|TEXTAREA/.test(c.tagName)) return;
      if (!$("world-jeu").hidden && !$("onglet-world").hidden && choisir(e.key === "ArrowLeft" ? -1 : 1)) e.preventDefault();
    });
  }
  return { SURFACES, PNEUS, VELOS, reg, etat, actif, secteurA, chrono, facteur, facteurIA, abriK, vmax, texte, profil, tick, boue, lat, surface, oublier, ajusterVelo, majAccueil, brancher, bonneLigne, choisir };
})();
