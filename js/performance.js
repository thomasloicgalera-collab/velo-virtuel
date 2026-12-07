"use strict";
/* =====================================================================
   (v99) Régulateur de performance (qualité « Automatique ») pour les ordinateurs moins puissants.
   Il mesure les images par seconde en jeu : sous 55 images/s pendant 4 s il baisse d'un niveau (moins de coureurs réalistes, ombres plus petites puis coupées,
   image moins grande, moins de supporters et d'arbres ; voir PERF_TAB dans js/monde3d.js), et il remonte d'un niveau après 16 s à 58 images/s ou plus
   (jamais pendant 3 minutes si la remontée n'avait pas tenu). Le dernier niveau qui a marché est gardé (velo_perf_niveau) : la sortie suivante démarre dessus.
   (v109) Les préréglages fixes : Bas = niveau 3, Moyen = niveau 1, Élevé et Ultra = niveau 0. Il tient aussi le compteur d'images par seconde.
   ===================================================================== */
const Perf = (function () {
  const CLE = "velo_perf_niveau", NOMS = ["Élevé", "Moyen", "Réduit", "Bas"];
  const FIXES = { ultra: [0, "Ultra"], eleve: [0, "Élevé"], moyen: [1, "Moyen"], bas: [3, "Bas"] };
  const lire = () => { try { const v = parseInt(localStorage.getItem(CLE), 10); return v >= 0 && v <= 3 ? v : null; } catch (e) { return null; } };
  const faible = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
  let mode = "auto", nomFixe = "", ips = false, t0 = 0, vues = 0, pire = 0, avant = 0, niveau = lire() !== null ? lire() : (faible ? 1 : 0);
  let somme = 0, nb = 0, derniere = 0, ignorer = 2, mauvais = 0, bons = 0, verrou = 0, tMontee = 0, fps = 0;

  const nom = () => (mode === "auto" ? "Automatique · " + NOMS[niveau] : nomFixe);
  function afficher() {
    const e = document.getElementById("perf-etat");
    if (e) e.textContent = nom() + (fps ? " · " + Math.round(fps) + " images/s" : "");
  }
  function appliquer(n) {
    niveau = n;
    if (typeof monde3d !== "undefined" && monde3d && monde3d.definirPerf) monde3d.definirPerf(n);
    afficher();
  }
  // qualité choisie dans les réglages (et à la création du monde 3D)
  function regler(q) {
    const f = FIXES[q];
    const etait = mode;
    mode = f ? "fixe" : "auto"; nomFixe = f ? f[1] : ""; fps = 0;
    appliquer(f ? f[0] : etait === "auto" ? niveau : lire() !== null ? lire() : faible ? 1 : 0);
  }
  // (v109) compteur d'images par seconde (en bas à gauche), mis à jour deux fois par seconde, avec l'image la plus lente
  function afficherIps(oui) {
    ips = !!oui; t0 = 0;
    const e = document.getElementById("hz-ips");
    if (e) { e.hidden = !ips; e.textContent = "… images/s"; }
  }
  function compter(t) {
    if (!ips) return;
    if (!t0 || t - avant > 600) { t0 = t; vues = 0; pire = 0; avant = t; return; }
    pire = Math.max(pire, t - avant); avant = t; vues++;
    if (t - t0 < 500) return;
    const e = document.getElementById("hz-ips");
    if (e) e.textContent = Math.round(vues * 1000 / (t - t0)) + " images/s · la plus lente " + Math.round(pire) + " ms · " + nom();
    t0 = t; vues = 0; pire = 0;
  }
  // appelée à chaque image du jeu (dtMs : durée de l'image précédente)
  function image(dtMs) {
    const t = performance.now();
    compter(t);
    if (t - derniere > 600) { somme = 0; nb = 0; ignorer = 2; }       // on revient dans le jeu (changement d'onglet, de monde) : on laisse les ombres et les décors se préparer
    derniere = t;
    if (mode !== "auto") return;
    somme += Math.min(dtMs, 120); nb++;
    if (somme < 2000) return;
    fps = nb / (somme / 1000); somme = 0; nb = 0;
    if (ignorer > 0) { ignorer--; afficher(); return; }
    if (fps < 55) { mauvais++; bons = 0; } else if (fps >= 58) { bons++; mauvais = 0; } else { mauvais = 0; bons = 0; }
    if (mauvais >= 2 && niveau < 3) {
      if (tMontee && t - tMontee < 30000) verrou = t + 180000;         // la remontée n'a pas tenu : on n'essaie plus de remonter pendant 3 min
      appliquer(niveau + 1); mauvais = 0; ignorer = 1;
      try { localStorage.setItem(CLE, String(niveau)); } catch (e) { /* ignoré */ }
      log("Performance : " + Math.round(fps) + " images/s, qualité réduite au niveau " + niveau + " (" + NOMS[niveau] + ") pour garder la fluidité.");
    } else if (bons >= 8 && niveau > 0 && t > verrou) {
      appliquer(niveau - 1); bons = 0; ignorer = 1; tMontee = t;
      try { localStorage.setItem(CLE, String(niveau)); } catch (e) { /* ignoré */ }
      log("Performance : " + Math.round(fps) + " images/s, qualité remontée au niveau " + niveau + " (" + NOMS[niveau] + ").");
    }
    afficher();
  }
  return { regler, image, afficherIps, niveau: () => niveau, fps: () => fps, mode: () => mode };
})();
