"use strict";
/* =====================================================================
   (v116) Mode Ghost : se promener sur le parcours avec une caméra libre pour repérer les défauts du décor.
   Rien n'est roulé, enregistré ni envoyé au home trainer (comme « Revoir ») : pas de coureurs, pas de chrono, pas de segments, pas de XP.
   Touches (par position physique, donc Z Q S D sur un clavier AZERTY) : avancer / reculer / côtés, E monter, C descendre, Maj ×4,
   souris glissée = regarder, molette = vitesse, R = recentrer, O = entrer / sortir.
   La caméra est repérée par rapport à la route : km parcouru (`d`), écart latéral (`x`, m) et hauteur au-dessus de la chaussée (`y`, m).
   ===================================================================== */
const Ghost = (function () {
  const VITESSES = [5, 25, 100, 400];                       // m/s
  const G = { actif: false, d: 0, x: 0, y: 4, yaw: 0, pitch: -0.12, v: [0, 0, 0], iv: 1, maj: false, cycliste: false, glisse: false, touches: new Set() };
  const borner = (v, a, b) => Math.max(a, Math.min(b, v));
  const entrees = () => { const t = document.activeElement && document.activeElement.tagName; return t === "INPUT" || t === "SELECT" || t === "TEXTAREA"; };
  const dansMonde = () => !$("onglet-world").hidden && !$("world-jeu").hidden;
  const fr = (v, n) => v.toLocaleString("fr-FR", { minimumFractionDigits: n, maximumFractionDigits: n });
  const longueur = () => route.longueur || 0;

  function recentrer() { G.x = 0; G.y = 4; G.yaw = 0; G.pitch = -0.12; G.v = [0, 0, 0]; }
  function placer(d) { G.d = borner(d, 0, longueur()); balade.distance = G.d; }

  function demarrer() {
    if (G.actif || !dansMonde() || !monde3d) return false;
    if (typeof Revoir !== "undefined" && Revoir.actif) return false;
    if (session.samples.length) { annoncer("Mode Ghost impossible", "termine ou abandonne d’abord la sortie en cours", "", 4); return false; }
    if (typeof annulerEchauffement === "function") annulerEchauffement();
    balade.enCours = false; balade.auto = false; balade.vitesse = 0; balade.immobile = 0;
    G.actif = true; G.cycliste = false;
    placer(balade.distance); recentrer();
    $("ghost-cycliste").checked = false;
    $("world-jeu").classList.add("ghost"); $("ghost-barre").hidden = false;
    if (typeof majBoutonBalade === "function") majBoutonBalade();
    lancerPeloton();                                         // sans coureurs ni course pendant le Ghost
    majBarre(true);
    annoncer("Mode Ghost", "Z Q S D pour te déplacer, souris pour regarder", "", 4);
    log("Mode Ghost : promenade libre, rien n’est enregistré.");
    return true;
  }
  function arreter() {
    if (!G.actif) return;
    G.actif = false;
    $("world-jeu").classList.remove("ghost"); $("ghost-barre").hidden = true;
    balade.distance = balade.d0 || 0; balade.vitesse = 0; balade.temps = 0; balade.altitude = balade.distance ? altitudeA(balade.distance) : route.alt0;
    if (typeof Progression !== "undefined") Progression.oublierSortie();   // le déplacement n'est ni roulé ni chronométré
    lancerPeloton();
    annoncer("");
  }

  // une image : déplacement selon les touches, et ce qu'il faut dessiner
  function image(dt) {
    const k = G.touches, p = (c) => (k.has(c) ? 1 : 0);
    const w = borner(p("KeyW") + p("ArrowUp") - p("KeyS") - p("ArrowDown"), -1, 1), a = borner(p("KeyD") + p("ArrowRight") - p("KeyA") - p("ArrowLeft"), -1, 1), up = p("KeyE") - p("KeyC");
    const V = VITESSES[G.iv] * (G.maj ? 4 : 1), cp = Math.cos(G.pitch), sy = Math.sin(G.yaw), cy = Math.cos(G.yaw);
    const cible = [V * (w * sy * cp + a * cy), V * (w * cy * cp - a * sy), V * (w * Math.sin(G.pitch) + up * 0.6)];
    const f = Math.min(1, dt * 7);
    for (let i = 0; i < 3; i++) G.v[i] += (cible[i] - G.v[i]) * f;
    placer(G.d + G.v[1] * dt);
    G.x = borner(G.x + G.v[0] * dt, -1500, 1500);
    G.y = borner(G.y + G.v[2] * dt, -30, 1500);
    balade.distance = G.d; balade.vitesse = 0; balade.altitude = altitudeA(G.d);
    majBarre(false);
    return { d: G.d, v: 0, c: 0, ratio: 0, fc: 0, fige: false, peloton: null, libre: { x: G.x, y: G.y, yaw: G.yaw, pitch: G.pitch, cache: !G.cycliste } };
  }

  let infoTxt = "";
  function majBarre(force) {
    if (!G.glisse || force) $("ghost-pos").value = String(Math.round(G.d / Math.max(1, longueur()) * 1000));
    if (document.activeElement !== $("ghost-km") || force) $("ghost-km").value = (G.d / 1000).toFixed(3);
    const t = "écart " + fr(G.x, 0) + " m · hauteur " + fr(G.y, 0) + " m · vitesse " + fr(VITESSES[G.iv] * (G.maj ? 4 : 1) * 3.6, 0) + " km/h";
    if (t !== infoTxt) { infoTxt = t; $("ghost-info").textContent = t; }
    document.querySelectorAll(".ghost-vit button").forEach((b) => b.classList.toggle("choisi", +b.dataset.i === G.iv));
  }
  function copier() {
    const t = (route.nom || $("nom-monde-actif").textContent || "Parcours") + " · km " + fr(G.d / 1000, 3) + " · écart " + fr(G.x, 1) + " m · hauteur " + fr(G.y, 1) +
      " m · cap " + fr(G.yaw * 180 / Math.PI, 0) + "° · inclinaison " + fr(G.pitch * 180 / Math.PI, 0) + "° · version " + VERSION_APPLI;
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => annoncer("Position copiée", t, "", 4), () => annoncer("Copie impossible", t, "", 6));
    else annoncer("Position", t, "", 8);
  }

  // clavier : intercepté avant les autres raccourcis (E, C, flèches, Espace…) tant que le Ghost est actif
  const CODES = ["KeyW", "KeyA", "KeyS", "KeyD", "KeyE", "KeyC", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || entrees()) return;
    if (e.code === "KeyO") {
      if (!dansMonde()) return;
      if (G.actif) arreter(); else if (!demarrer()) return;
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (!G.actif || !dansMonde()) return;
    G.maj = e.shiftKey;
    if (CODES.includes(e.code)) { G.touches.add(e.code); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (e.code === "KeyR") { recentrer(); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (e.code === "Space") { e.preventDefault(); e.stopImmediatePropagation(); }       // pas de départ de sortie par Espace
  }, true);
  document.addEventListener("keyup", (e) => { G.touches.delete(e.code); G.maj = e.shiftKey; }, true);
  window.addEventListener("blur", () => { G.touches.clear(); G.maj = false; });

  // souris : glisser pour regarder, molette pour la vitesse
  const zone = $("monde-conteneur");
  let ancre = null;
  zone.addEventListener("pointerdown", (e) => {
    if (!G.actif || e.target.closest("button,input,select,label,#ghost-barre,#dock-jeu,#panneau-hud")) return;
    ancre = [e.clientX, e.clientY]; try { zone.setPointerCapture(e.pointerId); } catch (err) { /* ignoré */ }
  });
  zone.addEventListener("pointermove", (e) => {
    if (!G.actif || !ancre) return;
    G.yaw += (e.clientX - ancre[0]) * 0.0045; G.pitch = borner(G.pitch - (e.clientY - ancre[1]) * 0.0045, -1.5, 1.5);
    G.yaw = Math.atan2(Math.sin(G.yaw), Math.cos(G.yaw));
    ancre = [e.clientX, e.clientY];
  });
  const lacher = () => { ancre = null; };
  zone.addEventListener("pointerup", lacher); zone.addEventListener("pointercancel", lacher);
  zone.addEventListener("wheel", (e) => {
    if (!G.actif || e.target.closest("#ghost-barre,#dock-jeu,#panneau-hud")) return;
    e.preventDefault(); G.iv = borner(G.iv + (e.deltaY < 0 ? 1 : -1), 0, VITESSES.length - 1);
  }, { passive: false });

  // barre
  document.querySelectorAll(".ghost-vit button").forEach((b) => b.addEventListener("click", () => { G.iv = +b.dataset.i; }));
  $("ghost-pos").addEventListener("input", () => { if (G.actif) { G.glisse = true; placer($("ghost-pos").value / 1000 * longueur()); } });
  $("ghost-pos").addEventListener("change", () => { G.glisse = false; });
  $("ghost-km").addEventListener("change", () => { if (G.actif) { const v = parseFloat(String($("ghost-km").value).replace(",", ".")); if (isFinite(v)) placer(v * 1000); majBarre(true); } });
  $("ghost-cycliste").addEventListener("change", () => { G.cycliste = $("ghost-cycliste").checked; });
  $("ghost-copier").addEventListener("click", copier);
  $("ghost-quitter").addEventListener("click", arreter);
  $("btn-ghost").addEventListener("click", () => { if (G.actif) arreter(); else demarrer(); });
  $("btn-changer-monde").addEventListener("click", () => { if (G.actif) arreter(); }, true);       // « ← Mondes » : on sort d'abord du Ghost

  // depuis l'accueil : « Explorer en Ghost » lance le parcours puis passe en Ghost dès que la vue 3D est ouverte
  const bAcc = $("btn-ghost-accueil");
  if (bAcc) bAcc.addEventListener("click", () => {
    $("btn-cest-parti").click();
    let n = 0;
    const iv = setInterval(() => {
      if (!$("world-jeu").hidden && monde3d) { clearInterval(iv); demarrer(); }
      else if (++n > 40) clearInterval(iv);
    }, 150);
  });

  return { get actif() { return G.actif; }, demarrer, arreter, image };
})();
