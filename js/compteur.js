"use strict";
/* =====================================================================
   (v108) Compteur de vélo : son écran (dessiné ici dans un canvas, affiché sur le guidon par monde3d.js) et l'onglet « Compteur »
   qui règle ses pages. Aucun logo ni nom de marque (règle des modèles 3D).
   Une page « données » : jusqu'à deux jauges en haut (puissance, cœur, vitesse, cadence) puis des cases au choix ;
   une page « profil » : la route des 2 prochains kilomètres.
   ===================================================================== */
const Compteur = (() => {
  const CLE = "velo_compteur_v1", L = 480, H = 800, MAX_PAGES = 6, MAX_CASES = 8;
  const POLICE = "'Avenir Next Condensed','Roboto Condensed','Arial Narrow',-apple-system,sans-serif";
  const DEFAUT = {
    affiche: true, taille: "grand", defile: 0, theme: "sombre",
    pages: [
      { type: "donnees", jauges: ["fc", "vit"], cases: ["dist", "alt", "p", "cad", "heure", "tss"] },
      { type: "donnees", jauges: ["p", ""], cases: ["p3", "pmoy", "np", "wkg", "cad", "duree"] },
      { type: "profil", jauges: ["", ""], cases: ["pente", "reste", "alt", "deniv"] }
    ]
  };

  /* ---------- moyennes et maximums, calculés au fil de la sortie (un échantillon par seconde) ---------- */
  let St = null;
  const vide = (arr) => ({ arr, n: 0, sv: 0, nv: 0, vmax: 0, sc: 0, nc: 0, sh: 0, nh: 0, hmax: 0, sp: 0, np: 0, pmax: 0, kj: 0, f: [], sf: 0, s4: 0, n4: 0 });
  function cumuler() {
    const s = session.samples;
    if (!St || St.arr !== s || s.length < St.n) St = vide(s);
    for (; St.n < s.length; St.n++) {
      const e = s[St.n], p = e.p || 0;
      if ((e.v || 0) > 0.5) { St.sv += e.v; St.nv++; if (e.v > St.vmax) St.vmax = e.v; }
      if ((e.c || 0) > 0) { St.sc += e.c; St.nc++; }
      if ((e.hr || 0) > 0) { St.sh += e.hr; St.nh++; if (e.hr > St.hmax) St.hmax = e.hr; }
      St.sp += p; St.np++; St.kj += p / 1000; if (p > St.pmax) St.pmax = p;
      St.f.push(p); St.sf += p; if (St.f.length > 30) St.sf -= St.f.shift();      // puissance normalisée : moyenne glissante de 30 s à la puissance 4
      if (St.f.length === 30) { St.s4 += Math.pow(St.sf / 30, 4); St.n4++; }
    }
  }
  const normalisee = () => (St.n4 ? Math.pow(St.s4 / St.n4, 0.25) : null);

  let mesure = { p: null, fc: null };                      // dernières valeurs des capteurs (données par majHud)
  let demo = false;                                        // aperçu de l'onglet avant toute sortie : valeurs d'exemple
  const EXEMPLE = { p: 212, p3: 218, pmoy: 188, np: 201, wkg: "2,9", zone: "Z3", cible: 220, vit: "31,4", vmoy: "28,7", vmax: "52,3",
    cad: 88, cmoy: 85, fc: 142, fcmoy: 134, fcmax: 171, pctfc: 77, dist: "14,61", reste: "10,4", dtour: "4,21", duree: "32:08", heure: "11:34",
    alt: 214, deniv: 186, pente: "4,2", tss: 38, if: "0,81", kj: 402 };

  const nb = (x) => (x === null || x === undefined || !isFinite(x) ? "–" : Math.round(x));
  const revue = () => typeof Revoir !== "undefined" && Revoir.actif;
  const watts = () => (revue() ? Revoir.puissance() : mesure.p);
  const coeur = () => (revue() ? Revoir.fc() || null : mesure.fc);
  const derniers = (n) => { const s = session.samples; if (!s.length) return watts(); let t = 0, k = 0; for (let i = Math.max(0, s.length - n); i < s.length; i++) { t += s[i].p || 0; k++; } return t / k; };
  const resteM = () => {
    const l = route.longueur;
    return route.boucle ? l - (balade.distance % l) : Math.max(0, l - balade.distance);
  };
  // [identifiant, nom dans la liste, titre sur l'écran, valeur]
  const CHAMPS = [
    ["p", "Puissance", "Puissance", () => nb(watts())],
    ["p3", "Puissance (3 s)", "Puiss. 3 s", () => nb(derniers(3))],
    ["pmoy", "Puissance moyenne", "Puiss. moy.", () => nb(St.np ? St.sp / St.np : null)],
    ["np", "Puissance normalisée", "NP", () => nb(normalisee())],
    ["wkg", "Watts par kilo", "W/kg", () => { const p = watts(); return p === null ? "–" : fr1(p / (parseFloat($("poids").value) || 75)); }],
    ["zone", "Zone de puissance", "Zone", () => { const p = watts(); return p === null ? "–" : ZONES_P[indexZone(ZONES_P, p / ftp())].nom; }],
    ["cible", "Puissance cible (séance)", "Cible", () => (modeActuel() === "erg" ? nb(seance.cibleW) : "–")],
    ["if", "Intensité (IF)", "IF", () => { const n = normalisee(); return n ? fr2(n / ftp()) : "–"; }],
    ["tss", "Charge d’entraînement (TSS)", "Charge", () => { const n = normalisee(); return n ? Math.round(St.np * n * n / (ftp() * ftp()) / 36) : 0; }],
    ["kj", "Énergie (kJ)", "Énergie kJ", () => nb(St.kj)],
    ["vit", "Vitesse", "Vitesse", () => fr1(balade.vitesse * 3.6)],
    ["vmoy", "Vitesse moyenne", "Vit. moy.", () => fr1(St.nv ? St.sv / St.nv * 3.6 : 0)],
    ["vmax", "Vitesse maximale", "Vit. max.", () => fr1(St.vmax * 3.6)],
    ["cad", "Cadence", "Cadence", () => (balade.cadence > 0 ? Math.round(balade.cadence) : "–")],
    ["cmoy", "Cadence moyenne", "Cad. moy.", () => nb(St.nc ? St.sc / St.nc : null)],
    ["fc", "Fréquence cardiaque", "Cœur", () => nb(coeur())],
    ["fcmoy", "Fréquence cardiaque moyenne", "Cœur moy.", () => nb(St.nh ? St.sh / St.nh : null)],
    ["fcmax", "Fréquence cardiaque maximale atteinte", "Cœur max.", () => nb(St.hmax || null)],
    ["pctfc", "% de la fréquence cardiaque maximale", "% FC max", () => (coeur() === null ? "–" : Math.round(coeur() / fcmax() * 100))],
    ["dist", "Distance de la sortie", "Distance", () => fr2((balade.distance - (balade.d0 || 0)) / 1000)],
    ["dtour", "Distance du tour", "Tour km", () => fr2((route.boucle ? balade.distance % route.longueur : balade.distance - (balade.d0 || 0)) / 1000)],
    ["reste", "Distance restante (parcours ou tour)", "Reste km", () => fr1(resteM() / 1000)],
    ["duree", "Durée", "Durée", () => formatDuree(balade.temps)],
    ["heure", "Heure", "Heure", () => { const d = new Date(); return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); }],
    ["alt", "Altitude", "Altitude", () => Math.round(balade.altitude || 0)],
    ["deniv", "Dénivelé positif", "D+", () => Math.round(dernierDeniv)],
    ["pente", "Pente", "Pente %", () => fr1(penteA(balade.distance))]
  ];
  const parId = {};
  for (const c of CHAMPS) parId[c[0]] = c;
  const JAUGES = { p: "Puissance", fc: "Cœur", vit: "Vitesse", cad: "Cadence" };
  const valeur = (id) => (demo ? EXEMPLE[id] : parId[id][3]());

  /* ---------- réglages ---------- */
  const copie = (o) => JSON.parse(JSON.stringify(o));
  function nettoyer(r) {                                   // un réglage relu (ou restauré d'une sauvegarde) est entièrement vérifié
    const c = copie(DEFAUT);
    if (!r || typeof r !== "object") return c;
    if (typeof r.affiche === "boolean") c.affiche = r.affiche;
    if (["normal", "grand", "tres"].includes(r.taille)) c.taille = r.taille;
    if ([0, 5, 10, 20].includes(r.defile)) c.defile = r.defile;
    if (["sombre", "clair"].includes(r.theme)) c.theme = r.theme;
    if (Array.isArray(r.pages) && r.pages.length) {
      c.pages = r.pages.slice(0, MAX_PAGES).map((p) => ({
        type: p && p.type === "profil" ? "profil" : "donnees",
        jauges: [0, 1].map((i) => (p && Array.isArray(p.jauges) && Object.prototype.hasOwnProperty.call(JAUGES, p.jauges[i]) ? p.jauges[i] : "")),
        cases: (p && Array.isArray(p.cases) ? p.cases : []).filter((x) => Object.prototype.hasOwnProperty.call(parId, x)).slice(0, MAX_CASES)
      }));
    }
    return c;
  }
  let cfg;
  try { cfg = nettoyer(JSON.parse(localStorage.getItem(CLE) || "null")); } catch (e) { cfg = nettoyer(null); }
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(cfg)); } catch (e) { /* plein */ } };

  /* ---------- dessin de l'écran ---------- */
  const canvas = document.createElement("canvas"); canvas.width = L; canvas.height = H;
  const x = canvas.getContext("2d");
  let page = 0, version = 0, dernier = 0, change = 0;
  const TEINTES = { sombre: { fond: "#0b0d0e", texte: "#f6f2e8", titre: "#9aa09c", trait: "#2a2f31" }, clair: { fond: "#eef0ea", texte: "#101314", titre: "#555c59", trait: "#c4c9c1" } };
  let C = TEINTES.sombre;

  function texte(t, px, py, taille, couleur, align, largeur, gras) {
    t = String(t);
    x.font = (gras === false ? "500 " : "700 ") + taille + "px " + POLICE;
    if (largeur) { const l = x.measureText(t).width; if (l > largeur) x.font = (gras === false ? "500 " : "700 ") + Math.floor(taille * largeur / l) + "px " + POLICE; }
    x.fillStyle = couleur; x.textAlign = align || "center"; x.textBaseline = "alphabetic"; x.fillText(t, px, py);
  }
  const trait = (y) => { x.fillStyle = C.trait; x.fillRect(0, y, L, 3); };

  function jauge(id, y, h) {
    const cote = (etiq, v, px, align) => { texte(etiq, px, y + 30, 24, C.titre, align, 110, false); texte(v, px, y + 66, 38, C.texte, align, 120); };
    let val, unite, g, d;
    if (id === "p") { val = valeur("p"); unite = "W"; g = valeur("pmoy"); d = demo ? 486 : nb(St.pmax || null); }
    else if (id === "fc") { val = valeur("fc"); unite = "bpm"; g = valeur("fcmoy"); d = valeur("fcmax"); }
    else if (id === "vit") { val = valeur("vit"); unite = "km/h"; g = valeur("vmoy"); d = valeur("vmax"); }
    else { val = valeur("cad"); unite = "tr/min"; g = valeur("cmoy"); d = null; }
    cote("MOY", g, 16, "left");
    if (d !== null) cote("MAX", d, L - 16, "right");
    texte(val, L / 2 - 18, y + h - 52, 96, C.texte, "center", 210);
    const lv = Math.min(210, x.measureText(String(val)).width);
    texte(unite, L / 2 - 18 + lv / 2 + 8, y + h - 54, 28, C.titre, "left", 80, false);
    // barre : zones colorées (puissance, cœur) ou graduations (vitesse, cadence)
    const by = y + h - 34, bx = 16, bl = L - 32;
    const n = parseFloat(String(val).replace(",", "."));
    if (id === "p" || id === "fc") {
      const zones = id === "p" ? ZONES_P : ZONES_FC, rapport = isFinite(n) ? n / (id === "p" ? ftp() : fcmax()) : 0;
      const k = indexZone(zones, rapport), pas = bl / zones.length;
      zones.forEach((z, i) => { x.fillStyle = z.couleur; x.globalAlpha = i === k && rapport > 0 ? 1 : 0.55; x.fillRect(bx + i * pas + 2, by + (i === k ? 0 : 5), pas - 4, i === k ? 18 : 8); });
      x.globalAlpha = 1;
      if (rapport > 0) {
        const bas = k ? zones[k - 1].max : (id === "p" ? 0 : 0.4), haut = isFinite(zones[k].max) ? zones[k].max : bas * 1.25;
        const px = bx + (k + Math.max(0, Math.min(1, (rapport - bas) / (haut - bas)))) * pas;
        x.fillStyle = C.texte; x.fillRect(px - 4, by - 8, 8, 34);
      }
    } else {
      const part = isFinite(n) ? Math.max(0, Math.min(1, n / (id === "vit" ? 60 : 120))) : 0;
      for (let i = 0; i < 44; i++) { x.fillStyle = i / 44 < part ? "#35d0c0" : C.trait; x.fillRect(bx + i * bl / 44, by + 2, bl / 44 - 4, 16); }
    }
    trait(y + h);
  }

  function cases(ids, y, h) {
    if (!ids.length) return;
    const col = ids.length <= 3 ? 1 : 2, lig = Math.ceil(ids.length / col), hc = h / lig, lc = L / col;
    ids.forEach((id, i) => {
      const cx = (i % col) * lc, cy = y + Math.floor(i / col) * hc;
      const seul = col === 2 && i === ids.length - 1 && ids.length % 2 === 1, l = seul ? L : lc;
      const taille = Math.min(hc - 40, col === 1 ? 150 : 100);
      texte(parId[id][2], cx + 16, cy + 28, Math.min(28, hc * 0.3), C.titre, "left", l - 24, false);
      texte(valeur(id), cx + l / 2, cy + hc / 2 + taille * 0.36 + 12, taille, C.texte, "center", l - 24);
      if (i % col && !seul) { x.fillStyle = C.trait; x.fillRect(cx - 1, cy + 8, 3, hc - 16); }
      if (cy + hc < y + h - 4) { x.fillStyle = C.trait; x.fillRect(cx, cy + hc - 1, l, 3); }
    });
  }

  function profil(y, h) {
    const d0 = balade.distance, portee = 2000, N = 40;
    const alts = [];
    for (let i = 0; i <= N; i++) alts.push(demo ? 200 + 60 * Math.max(0, Math.sin(i / 11)) + i * 0.6 : altitudeA(d0 + i * portee / N));
    const min = Math.min(...alts), ecart = Math.max(30, Math.max(...alts) - min), bas = y + h - 40, bx = 16, bl = L - 32;
    const py = (a) => bas - (a - min) / ecart * (h - 130) - 12;
    texte("Les 2 prochains km", 16, y + 36, 30, C.titre, "left", 300, false);
    texte("+" + Math.round(alts.reduce((s, a, i) => s + (i ? Math.max(0, a - alts[i - 1]) : 0), 0)) + " m", L - 16, y + 40, 40, C.texte, "right", 150);
    for (let i = 0; i < N; i++) {
      x.fillStyle = couleurPente((alts[i + 1] - alts[i]) / (portee / N) * 100);
      x.beginPath(); x.moveTo(bx + i * bl / N, bas); x.lineTo(bx + i * bl / N, py(alts[i])); x.lineTo(bx + (i + 1) * bl / N + 0.7, py(alts[i + 1])); x.lineTo(bx + (i + 1) * bl / N + 0.7, bas); x.fill();
    }
    x.fillStyle = C.texte; x.beginPath(); x.arc(bx + 6, py(alts[0]), 10, 0, 6.2832); x.fill();
    for (const km of [0, 1, 2]) texte(km + " km", bx + km * bl / 2, bas + 30, 24, C.titre, km === 0 ? "left" : km === 2 ? "right" : "center", 90, false);
    trait(y + h);
  }

  function dessiner() {
    cumuler();
    C = TEINTES[cfg.theme];
    const p = cfg.pages[page = Math.min(page, cfg.pages.length - 1)];
    x.fillStyle = C.fond; x.fillRect(0, 0, L, H);
    const pied = cfg.pages.length > 1 ? 30 : 8;
    let y = 4;
    if (p.type === "profil") { const h = p.cases.length ? 400 : H - pied - 12; profil(y, h); y += h + 3; }
    else {
      const j = p.jauges.filter(Boolean);
      const h = p.cases.length ? 190 : Math.min(300, (H - pied - 8) / Math.max(1, j.length));
      for (const id of j) { jauge(id, y, h); y += h + 3; }
    }
    cases(p.cases, y, H - pied - y);
    if (cfg.pages.length > 1) cfg.pages.forEach((_, i) => { x.fillStyle = i === page ? C.texte : C.trait; x.beginPath(); x.arc(L / 2 + (i - (cfg.pages.length - 1) / 2) * 30, H - 15, 7, 0, 6.2832); x.fill(); });
    version++;
  }

  /* ---------- pendant la sortie ---------- */
  function rafraichirEcran(force) {
    const t = performance.now();
    if (cfg.defile && cfg.pages.length > 1 && t - change > cfg.defile * 1000) { page = (page + 1) % cfg.pages.length; change = t; force = true; }
    if (!force && t - dernier < 250) return;
    dernier = t; demo = false; dessiner();
    // en vue POV, la bande de profil du bas se range à droite pour laisser voir le compteur
    $("hud-zone").classList.toggle("pov-compteur", cfg.affiche && $("vue-camera").value === "action");
  }
  function pageSuivante() {
    page = (page + 1) % cfg.pages.length; change = performance.now();
    rafraichirEcran(true);
  }
  const mesurer = (p, fc) => { mesure = { p, fc }; };

  /* ---------- onglet « Compteur » ---------- */
  let onglet = null, edit = 0;
  const el = (balise, classe, txt) => { const e = document.createElement(balise); if (classe) e.className = classe; if (txt !== undefined) e.textContent = txt; return e; };
  function liste(libelle, options, courant, surChoix) {
    const l = el("label", "cpt-ligne", libelle + " "), s = el("select");
    for (const [v, n] of options) { const o = el("option", "", n); o.value = v; s.append(o); }
    s.value = String(courant);
    s.addEventListener("change", () => { surChoix(s.value); sauver(); apercu(); });
    l.append(s);
    return l;
  }
  function apercu() {
    if (!onglet || onglet.hidden) return;
    demo = !(balade.temps > 0); page = edit; dessiner(); demo = false;
    const c = $("cpt-apercu"), g = c.getContext("2d");
    g.drawImage(canvas, 0, 0, c.width, c.height);
  }
  function rendre() {
    onglet = $("onglet-compteur");
    edit = Math.min(edit, cfg.pages.length - 1);
    const zone = $("cpt-reglages"); zone.textContent = "";

    const pages = el("div", "sous-onglets"); pages.setAttribute("role", "tablist"); pages.setAttribute("aria-label", "Pages du compteur");
    cfg.pages.forEach((_, i) => {
      const b = el("button", "", "Page " + (i + 1)); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(i === edit));
      b.addEventListener("click", () => { edit = i; rendre(); });
      pages.append(b);
    });
    if (cfg.pages.length < MAX_PAGES) {
      const b = el("button", "", "+ Ajouter"); b.type = "button";
      b.addEventListener("click", () => { cfg.pages.push({ type: "donnees", jauges: ["vit", ""], cases: ["dist", "duree"] }); edit = cfg.pages.length - 1; sauver(); rendre(); });
      pages.append(b);
    }
    zone.append(pages);

    const p = cfg.pages[edit];
    zone.append(liste("Type de page", [["donnees", "Données"], ["profil", "Profil de la route"]], p.type, (v) => { p.type = v; rendre(); }));
    if (p.type === "donnees") {
      const choix = [["", "— aucune —"], ...Object.entries(JAUGES)];
      [0, 1].forEach((i) => zone.append(liste("Jauge " + (i + 1), choix, p.jauges[i], (v) => { p.jauges[i] = v; })));
    }
    const grille = el("div", "cpt-cases");
    const choix = [["", "— vide —"], ...CHAMPS.map((c) => [c[0], c[1]])];
    for (let i = 0; i < MAX_CASES; i++) {
      grille.append(liste("Case " + (i + 1), choix, p.cases[i] || "", (v) => {
        if (v) p.cases[Math.min(i, p.cases.length)] = v; else p.cases.splice(i, 1);
        rendre();
      }));
    }
    zone.append(grille);

    const actions = el("div", "cpt-actions");
    const bouton = (txt, actif, fn) => { const b = el("button", "", txt); b.type = "button"; b.disabled = !actif; b.addEventListener("click", () => { fn(); sauver(); rendre(); }); actions.append(b); };
    bouton("◀ Avancer la page", edit > 0, () => { const [q] = cfg.pages.splice(edit, 1); cfg.pages.splice(--edit, 0, q); });
    bouton("Supprimer la page", cfg.pages.length > 1, () => { cfg.pages.splice(edit, 1); edit = Math.max(0, edit - 1); });
    bouton("Revenir aux pages d’origine", true, () => { cfg.pages = copie(DEFAUT.pages); edit = 0; });
    zone.append(actions);

    const gen = el("fieldset", "cpt-general");
    gen.append(el("legend", "", "Le compteur"));
    gen.append(liste("Sur le guidon", [["1", "Affiché"], ["0", "Retiré"]], cfg.affiche ? "1" : "0", (v) => { cfg.affiche = v === "1"; }));
    gen.append(liste("Taille en vue POV", [["normal", "Réaliste"], ["grand", "Grand"], ["tres", "Très grand"]], cfg.taille, (v) => { cfg.taille = v; }));
    gen.append(liste("Changement de page", [["0", "À la main (touche C)"], ["5", "Toutes les 5 s"], ["10", "Toutes les 10 s"], ["20", "Toutes les 20 s"]], cfg.defile, (v) => { cfg.defile = Number(v); }));
    gen.append(liste("Écran", [["sombre", "Fond noir"], ["clair", "Fond clair"]], cfg.theme, (v) => { cfg.theme = v; }));
    zone.append(gen);
    apercu();
  }

  $("tab-compteur").addEventListener("click", () => { afficherOnglet("compteur"); rendre(); });
  $("btn-compteur").addEventListener("click", pageSuivante);
  $("btn-cpt-pov").addEventListener("click", () => {
    const s = $("vue-camera"); s.value = "action"; s.dispatchEvent(new Event("change")); afficherOnglet("world");
  });

  dessiner();
  return {
    canvas, mesurer, pageSuivante, rafraichir: rafraichirEcran,
    version: () => version,
    reglages: () => cfg,
    page: () => page
  };
})();
