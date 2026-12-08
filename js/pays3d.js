"use strict";
/* =====================================================================
   (v114) Six pays de plus pour le monde 3D : Camargue, Hollande, Provence,
   Auvergne, fjord de Norvège et Dolomites. Ce fichier contient leurs couleurs,
   leur relief, leurs plans d'eau et leurs objets ; js/monde3d.js l'appelle.
   Un thème « pays » : THEMES[nom].pays === true.
   - herite : familles d'objets empruntées à un autre décor (herbes, fleurs, vaches…)
   - eau    : couleurs de l'eau (dessinée par le shader du sol, voir LAC_SOL)
   - champs : 1 = rangs de tulipes, 2 = lavande, blé et tournesols (peints sur le sol)
   ===================================================================== */
const Pays3D = (function () {

  const THEMES = {
    camargue: {
      nom: "Camargue", pays: true, herite: ["campagne"],
      cielHaut: 0x4f93d4, cielHorizon: 0xf2e3cf, brume: 0xeadfce, fogProche: 190, fogLoin: 780, soleil: 0xffe6bc,
      herbe1: 0xa8a468, herbe2: 0x8d9455, champ: 0xc8bc8c, champ2: 0x77864a, clair: 0xcfc79a,
      accotement: 0xc9bd9c, roche: 0xb3a78e, neige: 0xffffff, sol: 0xa59c72,
      arbres: [0x6f8a58, 0x80946a, 0x5e7a48, 0xa08a86], conifere: false, ligne: "pointille",
      mur: 0xf3efe4, toit: 0xb5603a, solTerre: 0x9a8466, solSec: 0.8,
      amplitude: 0, largeur: 150, pic: 1, densite: 0.09, limiteArbres: 1e9, rochers: 0.03, poussiere: 0xe0d4b4,
      eau: { fond: 0x2b5a68, bord: 0x8fa79a, berge: 0xd9cfb4 }
    },
    hollande: {
      nom: "Hollande", pays: true, herite: ["campagne"], champs: 1,
      cielHaut: 0x4a8fd4, cielHorizon: 0xd8e8f2, brume: 0xd2dfe8, fogProche: 180, fogLoin: 760, soleil: 0xfff1da,
      herbe1: 0x6fb04a, herbe2: 0x579a3c, champ: 0x8abf52, champ2: 0x4a8a36, clair: 0x9ed066,
      accotement: 0x9d968a, roche: 0x8a8a86, neige: 0xffffff, sol: 0x699a48,
      arbres: [0x4f9a42, 0x62ac4a, 0x3f8a3e, 0x74b854], conifere: false, ligne: "pointille",
      mur: 0xa8503a, toit: 0x4a4048, solTerre: 0x5e4a36, solSec: 0.25,
      amplitude: 0, largeur: 150, pic: 1, densite: 0.1, limiteArbres: 1e9, rochers: 0, poussiere: 0xb8b0a0,
      eau: { fond: 0x203a44, bord: 0x4a665a, berge: 0x6a5a40 }
    },
    provence: {
      nom: "Provence", pays: true, herite: ["campagne"], champs: 2, fond: "collines",
      cielHaut: 0x2f80d8, cielHorizon: 0xdbe6f2, brume: 0xd6deea, fogProche: 190, fogLoin: 820, soleil: 0xffedc6,
      herbe1: 0xb9a86a, herbe2: 0x9a9456, champ: 0xe0c262, champ2: 0x76883f, clair: 0xd2c084,
      accotement: 0xd0bc98, roche: 0xcabb9c, neige: 0xffffff, sol: 0xac9a68,
      arbres: [0x56723a, 0x688046, 0x4a6632, 0x7c8c52], conifere: false, ligne: "pointille",
      mur: 0xe6cda4, toit: 0xbd6a40, solTerre: 0xa5764e, solSec: 0.7,
      amplitude: 40, largeur: 220, pic: 1.2, densite: 0.16, limiteArbres: 1e9, rochers: 0.18, poussiere: 0xe4d2ac
    },
    auvergne: {
      nom: "Volcans d’Auvergne", pays: true, herite: ["campagne"], fond: "puys",
      cielHaut: 0x4a86c4, cielHorizon: 0xd4e0e8, brume: 0xc6d4de, fogProche: 140, fogLoin: 700, soleil: 0xfff0d6,
      herbe1: 0x64a03c, herbe2: 0x4c8632, champ: 0x8aac48, champ2: 0x365a2a, clair: 0x8fbc54,
      accotement: 0x6e6a66, roche: 0x45413f, neige: 0xffffff, sol: 0x557a3c,
      arbres: [0x2e6638, 0x3f7c3c, 0x275232, 0x528a40], conifere: false, ligne: "pointille",
      mur: 0x6a6662, toit: 0x3c3a3e, solTerre: 0x4a3a30, solSec: 0.5,
      amplitude: 60, largeur: 210, pic: 1.25, densite: 0.4, limiteArbres: 1e9, rochers: 0.4, poussiere: 0x9a928a,
      eau: { fond: 0x0d2c44, bord: 0x2f5a58, berge: 0x4c443c }
    },
    fjord: {
      nom: "Fjord de Norvège", pays: true, herite: ["campagne"], fond: "fjord", facettes: true,
      cielHaut: 0x4378b0, cielHorizon: 0xcddce6, brume: 0xbfd0dc, fogProche: 300, fogLoin: 1250, soleil: 0xeef2ff,
      herbe1: 0x578c48, herbe2: 0x40743c, champ: 0x76a052, champ2: 0x2f5434, clair: 0x7cac5c,
      accotement: 0x86847e, roche: 0x6c7276, neige: 0xf2f6f9, sol: 0x4c7248,
      arbres: [0x1f5438, 0x2b6844, 0x1a4630, 0x4a8448], conifere: false, ligne: "jaune",
      mur: 0x9e2f24, toit: 0x4c6a36, solTerre: 0x4e4438, solSec: 0.2,
      amplitude: 150, largeur: 260, pic: 1.4, densite: 0.75, limiteArbres: 150, rochers: 0.6, poussiere: 0xa8a8a4,
      eau: { fond: 0x06283c, bord: 0x1f5a62, berge: 0x5c6264 }
    },
    dolomites: {
      nom: "Dolomites", pays: true, herite: ["montagne"], fond: "dolomites",
      cielHaut: 0x2766c4, cielHorizon: 0xd8e6f6, brume: 0xd2e0f0, fogProche: 320, fogLoin: 1200, soleil: 0xfff2dc,
      herbe1: 0x6aa844, herbe2: 0x528c38, champ: 0x8cb850, champ2: 0x3a6a34, clair: 0x98c65e,
      accotement: 0xb4ac9e, roche: 0xd2c2b2, neige: 0xf6f8fb, sol: 0x65904a,
      arbres: [0x1f5a36, 0x2a6c3e, 0x4e8a3c, 0x1a4c30], conifere: true, ligne: "jaune",
      mur: 0xf0e8da, toit: 0x6a4632, solTerre: 0x8a7660, solSec: 0.35,
      facettes: true, amplitude: 150, largeur: 300, pic: 1.4, densite: 0.55, limiteArbres: 70, ligneArbres: 2110, rochers: 0.55, poussiere: 0xd0c8b8,
      eau: { fond: 0x0f6a70, bord: 0x52c0aa, berge: 0xd2ccbc }
    },
    // ---------- (v115) décors des parcours gravel ----------
    landes: {
      nom: "Landes", pays: true, herite: ["campagne"],
      cielHaut: 0x5596d2, cielHorizon: 0xefe4cc, brume: 0xe4dcc4, fogProche: 160, fogLoin: 720, soleil: 0xffe8bc,
      herbe1: 0x8c9244, herbe2: 0x66773a, champ: 0xc9aa6c, champ2: 0x4e6a30, clair: 0xdcc48a,
      accotement: 0xcdb078, roche: 0xb8a888, neige: 0xffffff, sol: 0xa08c5a,
      arbres: [0x34603a, 0x42703c, 0x2c5232, 0x5a7c40], conifere: false, ligne: "pointille",
      mur: 0xf0e8d8, toit: 0xa8563a, solTerre: 0xb8965e, solSec: 0.65,
      amplitude: 3, largeur: 150, pic: 1, densite: 0.85, limiteArbres: 1e9, rochers: 0.02, poussiere: 0xe4cc98,
      eau: { fond: 0x3a2c1c, bord: 0x7a6038, berge: 0xc8a870 }
    },
    causses: {
      nom: "Causses", pays: true, herite: ["campagne"], fond: "collines",
      cielHaut: 0x3f86d0, cielHorizon: 0xdfe8ee, brume: 0xd6dee4, fogProche: 220, fogLoin: 920, soleil: 0xfff0d0,
      herbe1: 0xb2a86c, herbe2: 0x928e56, champ: 0xc8b878, champ2: 0x74803f, clair: 0xd8d0a4,
      accotement: 0xd6ceb6, roche: 0xd4cebc, neige: 0xffffff, sol: 0xa89e6c,
      arbres: [0x4c6434, 0x5c7240, 0x3e562c, 0x6c7c48], conifere: false, ligne: "pointille",
      mur: 0xc8bca0, toit: 0x8a8478, solTerre: 0xa89678, solSec: 0.8,
      amplitude: 34, largeur: 200, pic: 1.3, densite: 0.1, limiteArbres: 1e9, rochers: 0.85, poussiere: 0xe8e0cc
    },
    kansas: {
      nom: "Grandes Plaines", pays: true, herite: ["campagne"],
      cielHaut: 0x3478cc, cielHorizon: 0xf0e8d6, brume: 0xe4ded0, fogProche: 320, fogLoin: 1300, soleil: 0xffe9b8,
      herbe1: 0xc0a850, herbe2: 0x9a9446, champ: 0xd8bc60, champ2: 0x72843a, clair: 0xdcca80,
      accotement: 0xc6b290, roche: 0xb8aa90, neige: 0xffffff, sol: 0xb09c54,
      arbres: [0x5a7436, 0x6c8642, 0x4a642c, 0x829048], conifere: false, ligne: "pointille",
      mur: 0xe8e2d4, toit: 0x6a6a70, solTerre: 0x9a7e58, solSec: 0.7,
      amplitude: 20, largeur: 260, pic: 1, densite: 0.025, limiteArbres: 1e9, rochers: 0.05, poussiere: 0xdcc8a0,
      eau: { fond: 0x4a3a28, bord: 0x8a7450, berge: 0xa88c60 }
    },
    gerone: {
      nom: "Gérone", pays: true, herite: ["campagne"], fond: "collines",
      cielHaut: 0x3d84d4, cielHorizon: 0xeee6da, brume: 0xe0dcd2, fogProche: 180, fogLoin: 800, soleil: 0xffe9c0,
      herbe1: 0x769a42, herbe2: 0x5a7e36, champ: 0xc8a254, champ2: 0x44662e, clair: 0x9cb056,
      accotement: 0xc08c5e, roche: 0xc0a080, neige: 0xffffff, sol: 0x8c7a44,
      arbres: [0x35602e, 0x487434, 0x2c5028, 0x60803a], conifere: false, ligne: "pointille",
      mur: 0xc8aa80, toit: 0xbd6a40, solTerre: 0xa86c40, solSec: 0.55,
      amplitude: 66, largeur: 200, pic: 1.2, densite: 0.55, limiteArbres: 1e9, rochers: 0.25, poussiere: 0xd8a878,
      eau: { fond: 0x14404a, bord: 0x4a8068, berge: 0x9a8060 }
    },
    islande: {
      nom: "Islande", pays: true, herite: [], fond: "islande", facettes: true,
      cielHaut: 0x5a80a8, cielHorizon: 0xd2dce2, brume: 0xc4d0d8, fogProche: 280, fogLoin: 1200, soleil: 0xeef0ff,
      herbe1: 0x7c8c34, herbe2: 0x56702e, champ: 0x9aa43c, champ2: 0x3c5228, clair: 0x28282c,
      accotement: 0x333236, roche: 0x2c2c30, neige: 0xf0f4f8, sol: 0x2e2e30,
      arbres: [0x4a5a30, 0x5a6c38, 0x3c4a28, 0x6a7a40], conifere: false, ligne: "pointille",
      mur: 0xe8e6e0, toit: 0x9a342a, solTerre: 0x1c1a1c, solSec: 0.1,
      amplitude: 60, largeur: 230, pic: 1.7, densite: 0, limiteArbres: 0, rochers: 0.75, poussiere: 0x6c6862,
      eau: { fond: 0x28404c, bord: 0x7c98a0, berge: 0x222224 }
    },
    assietta: {
      nom: "Assietta", pays: true, herite: ["campagne"], fond: "alpes", facettes: true,
      cielHaut: 0x2262bc, cielHorizon: 0xd6e4f6, brume: 0xccdcf0, fogProche: 340, fogLoin: 1300, soleil: 0xfff2da,
      herbe1: 0x94984a, herbe2: 0x6e8038, champ: 0xb0a45c, champ2: 0x44602e, clair: 0xb8ac6c,
      accotement: 0xbcb098, roche: 0x9c968c, neige: 0xf4f7fa, sol: 0x80784c,
      arbres: [0x2c5832, 0x8a9a3c, 0x24482c, 0xa8a040], conifere: true, ligne: "pointille",
      mur: 0xa89c88, toit: 0x5c5450, solTerre: 0x8a765c, solSec: 0.55,
      amplitude: 110, largeur: 300, pic: 1.4, densite: 0.45, limiteArbres: 60, ligneArbres: 2000, rochers: 0.7, poussiere: 0xd4c8b0
    }
  };
  // montagnes du lointain : roche, bas, sommet, largeur, hauteur, parois (Dolomites), neige, volcans (cratère)
  const FONDS = {
    collines: { r: 0x7e92b0, v: 0x849684, n: 0x98a8c2, l: 330, h: 75, voile: 0.45 },
    puys: { r: 0x55744a, v: 0x41702f, n: 0x8a6048, l: 250, h: 190, volcan: true, voile: 0.22 },
    puysH: { r: 0xaebbc2, v: 0x76867a, n: 0xf2f5f8, l: 250, h: 190, volcan: true, voile: 0.22 },
    fjord: { r: 0x3e5268, v: 0x1f4a32, n: 0xf0f5fa, l: 260, h: 270, neige: true, voile: 0.12 },
    dolomites: { r: 0xcb9c88, v: 0x587a56, n: 0xf4e4da, l: 170, h: 310, parois: true, voile: 0.15 },
    islande: { r: 0x35383e, v: 0x4a5c2c, n: 0xeef3f8, l: 380, h: 120, neige: true, voile: 0.2 },
    alpes: { r: 0x77777c, v: 0x5c6c42, n: 0xf4f7fb, l: 300, h: 220, neige: true, voile: 0.18 }
  };
  /* montagne du lointain : arêtes et couloirs, lumière peinte (matière sans éclairage), voile d'air. Parois : tours dressées sur un socle d'éboulis. */
  const SOLEIL = (() => { const n = Math.hypot(-0.7, 0.55, -0.25); return [-0.7 / n, 0.55 / n, -0.25 / n]; })();
  function montagne(T, hash, i, style, horizon) {
    const P = FONDS[style], N = 48, NH = 12;
    const larg = P.l * (0.7 + 0.65 * hash(i * 2.9)), haut = P.h * (0.65 + 0.75 * hash(i * 7.7)), g0 = hash(i * 1.7) * 40;
    const lisse = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const pt = (a0, j) => {
      const a = ((a0 % N) + N) % N, th = a / N * Math.PI * 2, t = j / NH;
      const arete = 0.5 * Math.abs(Math.sin(th * 3 + g0)) + 0.3 * Math.abs(Math.sin(th * 7 + g0 * 2)) + 0.2 * hash(a * 3.1 + g0);
      let r, y;
      if (P.parois) {                                   // éboulis évasés, puis paroi presque verticale et sommet déchiqueté
        r = t < 0.35 ? 1 - 1.5 * t : 0.475 - 0.3 * (t - 0.35);
        r *= 0.7 + 0.55 * arete + 0.14 * hash(a * 9.7 + j * 2.3 + g0);
        y = t < 0.35 ? t * 0.75 : 0.26 + (t - 0.35) / 0.65 * (0.74 + 0.3 * (hash(Math.floor(a / 3) * 5.3 + g0) - 0.5));
      } else if (P.volcan) {                            // cône régulier, cratère au sommet
        r = 1 - 0.78 * Math.pow(t, 0.8); r *= 0.92 + 0.14 * arete;
        y = Math.min(t, 0.9) / 0.9 * (0.92 + 0.08 * hash(a * 2.2 + g0)) - (j === NH ? 0.2 : 0);
        if (j === NH) r = 0.1;
      } else {
        r = (1 - Math.pow(t, 0.85) * 0.97) * (0.62 + 0.75 * arete) * (0.92 + 0.16 * hash(a * 5.1 + j * 1.3 + g0));
        y = Math.pow(t, 1.1) * (0.86 + 0.28 * hash(a * 1.9 + g0) * t);
      }
      return [Math.cos(th) * r * larg, y * haut, Math.sin(th) * r * larg];
    };
    const pos = [], col = [], c = new T.Color(), cR = new T.Color(P.r), cV = new T.Color(P.v), cN = new T.Color(P.n);
    const tri = (p, q, s, a, j) => {
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = s[0] - p[0], vy = s[1] - p[1], vz = s[2] - p[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (nx * (p[0] + q[0] + s[0]) + nz * (p[2] + q[2] + s[2]) < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const fr = (p[1] + q[1] + s[1]) / 3 / haut, h = hash(a * 7.7 + j * 3.3 + g0);
      const lum = 0.72 + 0.42 * Math.max(-0.3, nx * SOLEIL[0] + ny * SOLEIL[1] + nz * SOLEIL[2]) + 0.1 * (h - 0.5);
      c.copy(cV).lerp(cR, lisse((fr - (P.parois ? 0.2 : P.volcan ? 0.62 : 0.2)) * (P.parois ? 9 : 4) + (h - 0.5) * 0.5));
      if (P.parois) { if (fr > 0.3 && Math.sin(fr * 34 + g0) > 0.72) c.multiplyScalar(0.86); if (fr > 0.9 && ny > 0.35) c.lerp(cN, 0.8); }
      else if (P.neige) c.lerp(cN, lisse((fr - 0.55 + (h - 0.5) * 0.25) * 5) * (ny > 0.12 ? 1 : 0.35));
      else if (fr > 0.72) c.lerp(cN, lisse((fr - 0.72) * 5));
      for (const v of [p, q, s]) {
        pos.push(v[0], v[1], v[2]);
        const voile = Math.min(0.85, P.voile + 0.35 * (1 - lisse(v[1] / haut * 1.8)));
        col.push(c.r * lum + (horizon.r - c.r * lum) * voile, c.g * lum + (horizon.g - c.g * lum) * voile, c.b * lum + (horizon.b - c.b * lum) * voile);
      }
    };
    for (let a = 0; a < N; a++) for (let j = 0; j < NH; j++) {
      const p = pt(a, j), q = pt(a + 1, j), s = pt(a, j + 1), t = pt(a + 1, j + 1);
      tri(p, s, q, a, j); tri(q, s, t, a, j);
    }
    const sommet = [0, haut * (P.volcan ? 0.7 : P.parois ? 0.92 : 0.98), 0];
    for (let a = 0; a < N; a++) tri(pt(a, NH), sommet, pt(a + 1, NH), a, NH);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("color", new T.BufferAttribute(new Float32Array(col), 3));
    return g;
  }

  // rangs de tulipes (couleurs du sol et des fleurs)
  const TULIPES = [0xd8262e, 0xf4c418, 0xe8629c, 0xf6f0e6, 0x8a3aa8, 0xf0741e];
  // longueur d'une parcelle (m) : 2040 m = 12 parcelles (décalage des motifs du sol, voir `rueOff`)
  const PARCELLE = 170;
  const parcelle = (d) => ((Math.floor(d / PARCELLE) % 12) + 12) % 12;
  // 0 à 6 : même calcul que dans CHAMPS_SOL
  const sorte = (d, s) => (parcelle(d) * 5 + (s > 0 ? 3 : 0)) % 7;

  /* champs peints sur le sol, pixel par pixel : vRue = (distance le long de la route, écart signé à l'axe) */
  const CHAMPS_SOL = [
    "  if (uChamps > 0.5) {",
    "    float a = abs(vRue.y), cote = step(0.0, vRue.y), p = mod(floor(vRue.x / 170.0), 12.0);",
    "    float v = mod(p * 5.0 + cote * 3.0, 7.0), q = mod(vRue.x, 170.0);",
    "    float dans = smoothstep(2.0, 4.0, q) * (1.0 - smoothstep(166.0, 168.0, q));",
    "    float fa = fwidth(a), grain = 0.8 + 0.4 * bS(solP * 2.6);",
    "    if (uChamps < 1.5) {",
    "      float larg = smoothstep(6.8, 7.4, a) * (1.0 - smoothstep(51.2, 52.0, a)) * dans * step(v, 4.5);",
    "      if (larg > 0.0) {",
    "        float r = (a - 7.0) / 3.2, i = mod(floor(r) + p * 2.0 + cote, 6.0), f = fract(r);",
    "        vec3 fleur = i < 0.5 ? vec3(0.62, 0.016, 0.024) : i < 1.5 ? vec3(0.86, 0.53, 0.008) : i < 2.5 ? vec3(0.78, 0.11, 0.30) : i < 3.5 ? vec3(0.80, 0.76, 0.68) : i < 4.5 ? vec3(0.23, 0.033, 0.37) : vec3(0.82, 0.18, 0.008);",
    "        float allee = max(1.0 - smoothstep(0.04, 0.14 + fa, f), smoothstep(0.86 - fa, 0.96, f)) * (1.0 - smoothstep(0.5, 1.6, fa));",
    "        vec3 col = mix(fleur * grain * 0.8, vec3(0.05, 0.10, 0.02), allee);",
    "        diffuseColor.rgb = mix(diffuseColor.rgb, col, larg * 0.95);",
    "      }",
    "    } else {",
    "      float larg = smoothstep(7.6, 8.4, a) * (1.0 - smoothstep(76.0, 78.0, a)) * dans;",
    "      if (larg > 0.0) {",
    "        if (v < 3.5) {",
    "          float f = abs(fract((a - 8.0) / 2.4) - 0.5) * 2.0;",
    "          float rang = mix(1.0 - smoothstep(0.52 - fa, 0.74 + fa, f), 0.62, smoothstep(0.45, 1.5, fa));",
    "          vec3 col = mix(vec3(0.36, 0.20, 0.10) * grain, vec3(0.20, 0.09, 0.40) * (0.75 + 0.5 * bS(solP * 3.4)), rang);",
    "          diffuseColor.rgb = mix(diffuseColor.rgb, col, larg * 0.97);",
    "        } else if (v < 4.5) {",
    "          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.46, 0.08) * (0.8 + 0.4 * bS(solP * vec2(3.0, 0.6))), larg * 0.95);",
    "        } else if (v < 5.5) {",
    "          float t = smoothstep(0.42, 0.62, bS(solP * 1.9));",
    "          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.08, 0.17, 0.02), vec3(0.85, 0.55, 0.0), t), larg * 0.95);",
    "        }",
    "      }",
    "    }",
    "  }"].join("\n");

  /* lacs, étangs, canaux et fjord : vEau = (|écart à la route| − axe de l'eau, demi-largeur, hauteur du sol au-dessus de l'eau) */
  const LAC_SOL = [
    "if (uLac > 0.5 && vEau.y > 0.05 && abs(vEau.x) < vEau.y + 3.4) {",
    "  float t = uAirT;",
    "  float e = vEau.y - abs(vEau.x) + (bS(solP * 0.3 + 2.0) - 0.5) * 1.5;",
    "  float eau = smoothstep(-0.2, 0.25, e) * (1.0 - smoothstep(-0.05, 0.12, vEau.z));",
    "  float berge = (1.0 - smoothstep(0.5, 2.4, -e + (bS(solP * 1.4) - 0.5) * 0.8)) * (1.0 - smoothstep(0.7, 1.8, vEau.z)) * smoothstep(0.05, 0.6, vEau.y);",
    "  gl_FragColor.rgb = mix(gl_FragColor.rgb, uEauT * uJour * (0.75 + 0.5 * bS(solP * 4.0)), berge * 0.8 * (1.0 - eau));",
    "  if (eau > 0.0) {",
    "    float dist = length(vViewPosition), fin = 1.0 - smoothstep(18.0, 60.0, dist), d = 0.18;",
    "    float h0 = vagueS(solP * 1.8, t * 0.8, fin);",
    "    vec2 g = vec2(vagueS((solP + vec2(d, 0.0)) * 1.8, t * 0.8, fin) - h0, vagueS((solP + vec2(0.0, d)) * 1.8, t * 0.8, fin) - h0) / d;",
    "    g *= 0.22 / (1.0 + dist / 120.0);",
    "    vec3 n = normalize(mat3(viewMatrix) * vec3(-g.x, 1.0, -g.y)), V = normalize(vViewPosition), hv = mat3(viewMatrix) * vec3(0.0, 1.0, 0.0);",
    "    float F = clamp(0.03 + 0.97 * pow(1.0 - max(dot(n, V), 0.0), 4.0), 0.1, uLac > 1.5 ? 0.3 : 0.62);",
    "    vec3 col = mix(uEauB, uEauF, smoothstep(0.2, 7.0, e)) * uJour;",
    "    col = mix(col, cielVers(abs(dot(reflect(-V, n), hv)) + 0.1), F);",
    "    col += uSolC * pow(max(dot(n, normalize(uSolV + V)), 0.0), 360.0) * 1.8 * uClair;",
    "    gl_FragColor.rgb = mix(gl_FragColor.rgb, col, eau);",
    "    gl_FragColor.a = 1.0 - eau * F;",
    "  }",
    "}"].join("\n");

  /* =====================================================================
     c : outils prêtés par js/monde3d.js (T, hash, lisse01, F, dl, ville, alt3d, reliefBrut,
     P3, maison3, fusionnerCouleur, geoDecor, route(), th(), nom(), saison(), air)
     ===================================================================== */
  function installer(c) {
    const { hash, lisse01: L, F, dl, ville, alt3d } = c;
    const arete = (x) => 1 - Math.abs(Math.sin(x));
    const bruit = (d, u) => 0.5 + 0.5 * (0.55 * Math.sin(d * F(0.0105) + u * 0.021 + 1.3) + 0.3 * Math.sin(d * F(0.023) - u * 0.034 + 4.0) + 0.15 * Math.sin(d * F(0.057) + u * 0.05));

    /* ---------- Eau ---------- */
    // lacs de montagne (route.lacs = [début, fin, côté]) : part du lac à la distance d (0 à 1) et son niveau
    function lac(d, s) {
      const r = c.route();
      if (!r.lacs) return null;
      const x = dl(d);
      for (const q of r.lacs) if (q[2] === s && x > q[0] && x < q[1]) return { t: L((x - q[0]) / 110) * L((q[1] - x) / 110), niveau: alt3d(d - x + (q[0] + q[1]) / 2) - 1.6 };
      return null;
    }
    const niveauFjord = () => c.route().alt0 - 3.5;
    const riveFjord = (d) => 17 + 9 * Math.sin(d * F(0.0043) + 1) + 6 * Math.sin(d * F(0.013)) + 2.1 * Math.max(0, alt3d(d) - niveauFjord() - 4);
    const _e = { c: 0, w: 0, niveau: null };
    // plan d'eau du côté s : axe (m depuis la route), demi-largeur (0 = pas d'eau) et niveau (null : sol plat, eau peinte partout)
    function eau(d, s) {
      const nom = c.nom();
      _e.c = 1000; _e.w = 0; _e.niveau = null;
      if (nom === "camargue") {
        const p = L((Math.sin(d * F(s > 0 ? 0.0046 : 0.0034) + (s > 0 ? 2.4 : 0.3)) + 0.45 * Math.sin(d * F(0.0103) + s)) * 1.5 + 0.35) * (1 - ville(d));
        const rive = 11 + 9 * (0.5 + 0.5 * Math.sin(d * F(0.017) + s * 2)) + 4 * Math.sin(d * F(0.049));
        _e.w = 75 * p; _e.c = rive + _e.w;
      } else if (nom === "hollande") {
        if (s > 0) { _e.c = 59 + 0.6 * Math.sin(d * F(0.011)); _e.w = 3.6; if (parcelle(d) % 3 === 0) { _e.c = 9.6; _e.w = 2.1; } }
        else { const g = parcelle(d + 340) % 4 === 0; _e.c = g ? 66 : 58; _e.w = g ? 11 : 3.2; }
      } else if (nom === "fjord") {
        if (s < 0) { _e.niveau = niveauFjord(); _e.w = 200; _e.c = riveFjord(d) + 200; }
      } else if (c.route().gravel) {                      // (v115) ruisseau en travers de la piste, au droit d'un gué
        const x = dl(d);
        for (const q of c.route().secteurs) if (q[3] === "gue" && x > q[0] - 3 && x < q[1] + 3) { const k = L((x - q[0] + 3) / 7) * L((q[1] + 3 - x) / 7); _e.c = 24; _e.w = 23 * k; break; }
      } else {
        const q = lac(d, s);
        if (q) { _e.niveau = q.niveau; _e.w = 58 * q.t; _e.c = 74; }
      }
      return _e;
    }
    function dansEau(d, u, marge) {
      if (!c.th().eau) return false;
      const e = eau(d, u < 0 ? -1 : 1);
      if (!(e.w > 0.4) || Math.abs(Math.abs(u) - e.c) > e.w + (marge || 0)) return false;
      return e.niveau === null || alt3d(d) + c.reliefBrut(d, u) < e.niveau + (marge ? 0.8 : 0.1);
    }

    /* ---------- Relief ---------- */
    function relief(d, u) {
      const a = Math.abs(u), nom = c.nom(), th = c.th(), s = u < 0 ? -1 : 1;
      if (a <= 6) return 0;
      const ondul = Math.min(1, (a - 6) / 20) * Math.sin(d * F(0.045) + u * 0.11);
      if (nom === "camargue" || nom === "hollande") return 0.08 * ondul;
      if (nom === "fjord") {
        const niv = niveauFjord(), bas = niv - alt3d(d);
        const cretes = 0.55 * arete(d * F(0.0087) + u * 0.017) + 0.3 * arete(d * F(0.019) - u * 0.029 + 4) + 0.15 * arete(d * F(0.047) + u * 0.041);
        if (u > 0) return 210 * Math.pow(L((a - 15) / 300), 1.15) * (0.45 + 0.75 * cretes) * (1 - 0.6 * ville(d) * (1 - L((a - 60) / 120))) + 0.5 * ondul;
        const rive = riveFjord(d);
        if (a < rive + 4) { const t = Math.min(1, Math.max(0, (a - 8) / Math.max(6, rive - 6))); return (bas - 1.2) * (alt3d(d) - niv < 20 ? L(t) : t) + 0.3 * ondul; }
        if (a < rive + 400) return bas - 2.5;
        return bas - 2.5 + 260 * L((a - rive - 400) / 380) * (0.4 + 0.8 * cretes);        // l'autre rive du fjord
      }
      let r;
      if (nom === "assietta") {                                        // piste en balcon : le vide à gauche, la montagne à droite
        const cretes = 0.55 * arete(d * F(0.0079) + u * 0.016 + 1.3) + 0.3 * arete(d * F(0.019) - u * 0.027 + 4) + 0.15 * arete(d * F(0.043) + u * 0.04);
        if (s < 0) return -45 * Math.pow(L((a - 9) / 230), 1.1) * (0.4 + 0.7 * bruit(d, u)) + 70 * L((a - 330) / 320) * cretes + 0.7 * ondul;
        return 9 * L((a - 7) / 40) * bruit(d, u) + 80 * Math.pow(L((a - 60) / 420), 1.2) * (0.35 + 0.8 * cretes) + 0.8 * ondul;
      }
      if (nom === "dolomites") {
        const cretes = 0.55 * arete(d * F(0.0079) + u * 0.016 + 1.3) + 0.3 * arete(d * F(0.019) - u * 0.027 + 4) + 0.15 * arete(d * F(0.043) + u * 0.04);
        r = 20 * L((a - 8) / 130) * bruit(d, u) + 75 * Math.pow(L((a - 170) / 450), 1.2) * (0.35 + 0.8 * cretes) + 0.7 * ondul;
      } else {
        const n = Math.pow(Math.min(1, Math.max(0, bruit(d, u))), th.pic);
        r = th.amplitude * L((a - 8) / th.largeur) * (0.2 + 0.8 * n) + 1.1 * ondul;
        if (nom === "provence") {                                     // plateau : champs presque plats près de la route, et un village perché
          r *= L((a - 30) / 90) * 0.9 + 0.1;
          const v = ville(d);
          if (v > 0 && s === cotePerche(d)) r += 30 * v * Math.exp(-Math.pow((a - 112) / 48, 2));
        }
      }
      const q = lac(d, s);
      if (q && q.t > 0) {                                             // cuvette du lac, puis la pente reprend sur l'autre rive
        const fond = q.niveau - alt3d(d) - 2.2, k = q.t * L((a - 8) / 13) * (1 - L((a - 128) / 60));
        r += (fond - r) * k;
      }
      if (c.route().gravel && c.th().eau) { const e = eau(d, s); if (e.w > 0.5) r *= 1 - L(e.w / 12) * (1 - L((a - 50) / 40)); }   // (v115) lit du ruisseau d'un gué
      return r;
    }
    const cotePerche = (d) => hash(Math.floor((dl(d) + 800) / 6000) * 3.7 + 2) < 0.5 ? -1 : 1;

    /* ---------- Couleurs du sol ---------- */
    let k = null;
    function couleur(d, u, rel, n1, n2, out) {
      const th = c.th(), col = th.c, a = Math.abs(u), nom = c.nom();
      if (!k) k = { sel: new c.T.Color(0xe8e2d6), rose: new c.T.Color(0xc49a96), vase: new c.T.Color(0x8c8268), lave: new c.T.Color(0x6a4a38), pave: new c.T.Color(0xb9b0a0), bruyere: new c.T.Color(0x9a6078), rouge: new c.T.Color(0xa5583a), labour: new c.T.Color(0x7a5a3a) };
      if (nom === "camargue") {
        const tache = Math.sin(d * F(0.011) + u * 0.037) * Math.sin(d * F(0.0067) - u * 0.021 + 2);
        if (tache > 0.25) out.lerp(k.sel, Math.min(0.8, (tache - 0.25) * 2.2) * L((a - 7) / 8));
        else if (tache < -0.35) out.lerp(k.rose, Math.min(0.55, (-0.35 - tache) * 1.6));
        if (n2 > 0.75) out.lerp(col.champ2, (n2 - 0.75) * 2);
      } else if (nom === "hollande") {
        if (a > 55) { const h = hash(Math.floor(dl(d) / 230) * 3.1 + Math.floor((a - 55) / 75) * 7.7 + (u < 0 ? 2 : 5)); out.lerp(h < 0.35 ? col.champ : h < 0.6 ? col.champ2 : col.clair, 0.75); }
      } else if (nom === "provence") {
        if (a > 80) { const h = hash(Math.floor(dl(d) / 170) * 3.1 + Math.floor((a - 80) / 60) * 7.7 + (u < 0 ? 2 : 5)); if (h < 0.3) out.lerp(col.champ, 0.8); else if (h < 0.5) out.lerp(col.champ2, 0.7); else if (h < 0.62) out.setHex(0x8a74ac).lerp(col.herbe1, 0.25); }
        if (rel > 24) out.lerp(col.roche, Math.min(0.55, (rel - 24) / 40));
      } else if (nom === "auvergne") {
        if (a > 12) { const ch = Math.sin(d * F(0.0121) + u * 0.029) * Math.sin(d * F(0.0069) - u * 0.017 + 2); if (ch > 0.3) out.lerp(col.champ, Math.min(0.8, (ch - 0.3) * 2.4)); else if (ch < -0.4) out.lerp(col.champ2, Math.min(0.7, (-0.4 - ch) * 2)); }
        out.lerp(col.clair, Math.min(0.3, rel / 100));
        if (rel > 30 && n1 > 0.7) out.lerp(k.lave, (n1 - 0.7) * 2);
      } else if (nom === "fjord") {
        const A = alt3d(d) + rel;
        out.lerp(col.champ2, 0.5 * L((a - 20) / 40) * n1);
        if (u > 0) out.lerp(col.roche, L((rel - 45) / 60) * (0.75 + 0.25 * n2));
        else out.lerp(col.roche, L((rel - 30) / 50) * 0.7);
        const nv = Math.max(L((A - 480) / 220), u > 0 ? L((rel - 165) / 35) : L((rel - 190) / 40)) * (0.5 + 0.8 * n2);
        if (nv > 0) out.lerp(col.neige, Math.min(1, nv));
        if (a < 60 && rel < 1) { const rive = riveFjord(d); if (u < 0 && a > rive - 3) out.lerp(col.roche, 0.8); }
      } else if (nom === "landes") {
        const tache = Math.sin(d * F(0.0137) + u * 0.041) * Math.sin(d * F(0.0071) - u * 0.023 + 2);
        if (tache > 0.22) out.lerp(col.clair, Math.min(0.85, (tache - 0.22) * 2.4));
        else if (tache < -0.3) out.lerp(col.champ2, Math.min(0.7, (-0.3 - tache) * 2));
        else if (n2 > 0.72) out.lerp(k.bruyere, (n2 - 0.72) * 1.6);
      } else if (nom === "causses") {
        const tache = Math.sin(d * F(0.019) + u * 0.057) * Math.sin(d * F(0.0083) - u * 0.031 + 2);
        if (tache > 0.2) out.lerp(col.roche, Math.min(0.8, (tache - 0.2) * 2));
        else if (tache < -0.5) out.lerp(k.rouge, Math.min(0.5, (-0.5 - tache) * 1.4));
        if (n2 > 0.7) out.lerp(col.champ2, (n2 - 0.7) * 1.2);
      } else if (nom === "kansas") {
        if (a > 14) { const h = hash(Math.floor(dl(d) / 420) * 3.1 + Math.floor((a - 14) / 140) * 7.7 + (u < 0 ? 2 : 5)); if (h < 0.28) out.lerp(col.champ, 0.75); else if (h < 0.46) out.lerp(col.champ2, 0.6); else if (h < 0.56) out.lerp(k.labour, 0.6); }
        if (n2 > 0.68) out.lerp(col.clair, (n2 - 0.68) * 1.4);
      } else if (nom === "gerone") {
        if (a > 12) { const ch = Math.sin(d * F(0.0121) + u * 0.029) * Math.sin(d * F(0.0069) - u * 0.017 + 2); if (ch > 0.35) out.lerp(col.champ, Math.min(0.75, (ch - 0.35) * 2.4)); else if (ch < -0.35) out.lerp(col.champ2, Math.min(0.75, (-0.35 - ch) * 2)); }
        if (n1 > 0.74) out.lerp(k.rouge, (n1 - 0.74) * 1.8);
        if (rel > 34 && n2 > 0.6) out.lerp(col.roche, (n2 - 0.6) * 1.2);
      } else if (nom === "islande") {                                  // sable noir, plaques de mousse, neige sur les hauteurs
        const mousse = Math.sin(d * F(0.0091) + u * 0.027) + 0.7 * Math.sin(d * F(0.023) - u * 0.049 + 2) + 0.5 * (n2 - 0.5);
        const noir = out.copy(col.accotement).lerp(col.clair, n1);
        if (mousse > 0.1) noir.lerp(n2 > 0.5 ? col.champ : col.herbe2, Math.min(0.95, (mousse - 0.1) * 2));
        if (rel > 34) out.lerp(col.neige, L((rel - 34) / 18) * L(n2 * 2.4 - 0.8));
      } else if (nom === "assietta") {
        const A = alt3d(d) + rel;
        out.lerp(col.champ, 0.5 * n2 * L((a - 10) / 30));
        out.lerp(col.roche, Math.max(L((rel - 48) / 30) * 0.85, L(n1 * 3 - 2.1) * 0.7, L((A - 2400) / 200) * 0.5));
        if (A > 2250 && n2 > 0.72) out.lerp(col.neige, Math.min(0.9, (n2 - 0.72) * 5));
      } else if (nom === "dolomites") {                              // Dolomites : alpages
      } else if (nom === "dolomites") {                              // Dolomites : alpages, puis éboulis clairs, roche rose et un peu de neige
        const A = alt3d(d) + rel;
        out.lerp(col.clair, 0.35 * n2 * L((a - 12) / 30));
        out.lerp(k.pave, Math.max(L((rel - 38) / 30), L((A - 2140) / 160)) * 0.75);
        out.lerp(col.roche, L((rel - 62) / 45));
        if (rel > 150) out.lerp(col.neige, Math.min(0.7, (rel - 150) / 40) * L(n2 * 2 - 0.6));
        if (a > 260 && rel > 55 && Math.sin(rel * 0.21 + n1 * 3) > 0.5) out.lerp(col.rose || k.rose, 0.35);
      }
      if (a < 9) out.lerp(col.accotement, Math.min(1, (9 - a) / 4));
    }

    /* ---------- Arbres ---------- */
    function espece(alea) {
      const r = (alea * 7.31) % 1;
      switch (c.nom()) {
        case "camargue": return r < 0.55 ? "olivier" : r < 0.85 ? "pin_parasol" : "peuplier";
        case "hollande": return r < 0.45 ? "tilleul" : r < 0.7 ? "peuplier" : r < 0.85 ? "bouleau" : "chene_b";
        case "provence": return r < 0.45 ? "olivier" : r < 0.72 ? "chene_b" : r < 0.9 ? "pin_parasol" : "peuplier";
        case "auvergne": return r < 0.3 ? "sapin_a" : r < 0.55 ? "chene_a" : r < 0.75 ? "sapin_b" : r < 0.88 ? "tilleul" : "bouleau";
        case "fjord": return r < 0.4 ? "sapin_a" : r < 0.75 ? "sapin_b" : "bouleau";
        case "landes": return r < 0.82 ? "pin_parasol" : r < 0.92 ? "bouleau" : "chene_b";
        case "causses": return r < 0.55 ? "chene_b" : r < 0.8 ? "pin_parasol" : "olivier";
        case "kansas": return r < 0.5 ? "chene_a" : r < 0.8 ? "tilleul" : "peuplier";
        case "gerone": return r < 0.4 ? "chene_a" : r < 0.62 ? "pin_parasol" : r < 0.8 ? "chene_b" : r < 0.92 ? "olivier" : "peuplier";
        case "assietta": return r < 0.55 ? "sapin_b" : "sapin_a";
        default: return r < 0.5 ? "sapin_a" : "sapin_b";
      }
    }
    // densité des arbres à la distance d (u : écart à la route, quand on le connaît)
    function densite(d) {
      const nom = c.nom(), th = c.th();
      if (ville(d) > 0.3) return 0;
      if (nom === "auvergne") return L((0.4 + 0.6 * Math.sin(d * F(0.0017) + 2) + 0.35 * Math.sin(d * F(0.0049))) * 1.6) * 0.95 + 0.07;
      if (nom === "dolomites") return th.densite * (0.35 + L(0.5 + Math.sin(d * F(0.0023) + 1) * 1.4));
      if (nom === "gerone") return L(0.55 + Math.sin(d * F(0.0021) + 1) * 0.9 + Math.sin(d * F(0.0063)) * 0.5) * 0.95 + 0.05;
      return th.densite;
    }
    // un arbre à cet endroit ? (pas dans l'eau, ni dans les champs de fleurs)
    function arbreOk(d, u) {
      const a = Math.abs(u), th = c.th();
      if (th.eau && dansEau(d, u, 2.5)) return false;
      if (c.nom() === "fjord" && u < 0 && alt3d(d) - niveauFjord() > 18) return a > 30 && hash(Math.floor(d / 7) * 3.1 + Math.floor(a / 9)) < 0.25;
      if (th.champs === 1 && a < 54) return a < 7.2 ? false : sorte(d, u) > 4;
      if (th.champs === 2 && a < 80) return sorte(d, u) > 5;
      return true;
    }

    /* ---------- Objets le long de la route ---------- */
    function familles(liste) {
      const { T, maison3, fusionnerCouleur: fus, partieCouleur: pc, geoDecor } = c, P3 = c.outils;
      const { boite, cyl, cone, boule, prisme } = P3;
      const H = (k2, s) => hash(k2 * 12.9898 + s * 78.233), BLANC = 0xffffff, PI = Math.PI;
      const B = !!geoDecor("herbe");
      const f = (o) => liste.push(o);
      const face = (s) => (s > 0 ? PI : 0);                       // façade (+x) tournée vers la route
      const baton = (r1, r2, h, n, x, y, z, rx, rz, col) => { const g = new T.CylinderGeometry(r1, r2, h, n); g.rotateX(rx || 0); g.rotateZ(rz || 0); g.translate(x, y, z); return pc(g, col); };
      // maisons d'un village : un ou deux rangs de chaque côté
      const village = (theme, geo, o) => f({ bati: true, theme, local: true, pas: o.pas || 13, n: o.n || 66, geo,
        regle: (k2) => {
          const d = k2 * (o.pas || 13) + H(k2, 201) * 4;
          if (ville(d) < 0.45 || H(k2, 202) < 0.14) return null;
          const s = H(k2, 203) < 0.5 ? -1 : 1, rang = H(k2, 204) < 0.65 ? 0 : 1, u = s * ((o.u0 || 12.5) + rang * 13 + H(k2, 205) * 2.5);
          if (dansEau(d, u, 5) || c.reliefBrut(d, u) > 11) return null;
          return { d, u, rot: face(s), e: 0.85 + 0.25 * H(k2, 206), ey: 0.85 + 0.35 * H(k2, 207), col: o.tons[Math.floor(H(k2, 208) * o.tons.length)] };
        } });
      // objets isolés à la campagne
      const semis = (theme, pas, n, geo, o) => f(Object.assign({ theme, local: true, pas, n, geo,
        regle: (k2, s0) => {
          if (H(k2, o.g) > o.dens) return null;
          const d = k2 * pas + H(k2, o.g + 1) * pas * 0.6, s = o.cote || (H(k2, o.g + 2) < 0.5 ? -1 : 1), u = s * (o.u0 + Math.pow(H(k2, o.g + 3), o.pui || 1) * o.uw);
          if (ville(d) > 0.2 || dansEau(d, u, 3) || (o.si && !o.si(d, u))) return null;
          return { d, u, e: (o.e0 || 0.9) + (o.ew === undefined ? 0.25 : o.ew) * H(k2, o.g + 4), rot: o.rot ? o.rot(k2, s) : H(k2, o.g + 5) * 6.28, dy: o.dy || 0, col: o.cols ? o.cols[Math.floor(H(k2, o.g + 6) * o.cols.length)] : undefined };
        } }, o.famille || {}));
      const troupeau = (theme, geo, o) => f({ theme, local: true, pas: o.pas, n: o.n, geo,
        regle: (k2) => {
          const d = k2 * o.pas + H(k2, o.g) * o.pas, t = Math.floor(d / o.long);
          if (hash(t * 4.7 + o.g) > o.dens || ville(d) > 0.15) return null;
          const s = hash(t * 3.3 + o.g + 1) < 0.5 ? -1 : 1, u = s * (o.u0 + hash(t * 5.1 + o.g) * o.uw + (H(k2, o.g + 1) - 0.5) * 14);
          if (Math.abs(u) < 7.5 || dansEau(d, u, 1.5) || c.reliefBrut(d, u) > 24) return null;
          return { d, u, rot: H(k2, o.g + 2) * 6.28, e: 0.88 + 0.22 * H(k2, o.g + 3), col: o.cols ? o.cols[Math.floor(H(k2, o.g + 4) * o.cols.length)] : undefined };
        } });
      // silhouette de bête à quatre pattes (corps, encolure, tête, pattes, queue)
      const bete = (robe, crin, o) => {
        const p = [boule(0.5, 0.82, 0.92, 1.7, 0, 1.05, 0, robe, 1), baton(0.16, 0.25, 0.8, 7, 0, 1.45, -0.85, -0.75, 0, robe), boule(0.2, 0.85, 0.85, 1.7, 0, 1.76, -1.2, robe, 1),
          baton(0.05, 0.11, 0.8, 5, 0, 0.82, 0.95, 0.55, 0, crin)];
        for (const x of [-0.25, 0.25]) for (const z of [-0.55, 0.55]) p.push(cyl(0.085, 0.065, 0.85, 6, x, 0, z, robe), cyl(0.075, 0.085, 0.1, 6, x, 0, z, 0x2a2420));
        for (const x of [-0.09, 0.09]) p.push(cone(0.05, 0.17, 4, x, 1.9, -1.06, robe));
        if (o === "criniere") for (let i = 0; i < 6; i++) p.push(boule(0.11, 0.45, 1.2, 1, 0, 1.86 - i * 0.085, -1.0 + i * 0.1, crin));
        if (o === "cornes") for (const x of [-1, 1]) p.push(baton(0.012, 0.04, 0.42, 5, x * 0.26, 2.0, -1.2, 0, -x * 0.8, 0xe8e0c8));
        return fus(p);
      };

      /* ----- Camargue : roseaux, flamants, chevaux blancs, taureaux, cabanes de gardian, mas, sel ----- */
      const roseaux = () => { const p = []; for (let i = 0; i < 26; i++) { const x = (hash(i * 3.1) - 0.5) * 1.5, z = (hash(i * 5.7) - 0.5) * 1.5, h = 0.9 + 1.0 * hash(i * 2.2);
        p.push(baton(0.006, 0.018, h, 3, x, h / 2, z, (hash(i * 9) - 0.5) * 0.3, (hash(i * 4) - 0.5) * 0.3, i % 3 ? 0xb8a860 : 0x7f9248));
        if (i % 5 === 0) p.push(cyl(0.035, 0.035, 0.24, 5, x, h - 0.05, z, 0x6a4428)); } return fus(p); };
      f({ theme: "camargue", local: true, dansEau: true, ombre: false, pas: 1.4, n: 420, geo: roseaux,
        regle: (k2) => {                                           // au bord des étangs, en touffes serrées
          const d = k2 * 1.4 + H(k2, 211), s = H(k2, 212) < 0.5 ? -1 : 1, e = eau(d, s);
          if (H(k2, 213) > 0.8 || Math.sin(k2 * 0.11) + Math.sin(k2 * 0.047) < -0.35) return null;
          const u = e.w > 4 ? s * (e.c - e.w + (H(k2, 214) - 0.65) * 3.4) : s * (6.5 + H(k2, 214) * 16);
          return Math.abs(u) < 5.6 ? null : { d, u, e: 0.7 + 0.7 * H(k2, 215), rot: H(k2, 216) * 6.28 };
        } });
      const flamant = () => fus([boule(0.24, 0.9, 0.85, 1.5, 0, 0.86, 0, 0xf29aa8, 1), boule(0.14, 0.7, 0.6, 1.4, 0, 0.9, 0.34, 0xe86a80, 1),
        baton(0.012, 0.012, 0.7, 4, -0.07, 0.35, 0, 0, 0, 0xd8707c), baton(0.012, 0.012, 0.42, 4, 0.09, 0.55, 0.08, 0.9, 0, 0xd8707c),
        baton(0.035, 0.06, 0.45, 6, 0, 1.14, -0.4, -0.55, 0, 0xf6aeba), baton(0.03, 0.035, 0.34, 6, 0, 1.46, -0.45, 0.35, 0, 0xf6aeba),
        boule(0.07, 0.9, 0.9, 1.3, 0, 1.63, -0.44, 0xf6aeba, 1), baton(0.012, 0.03, 0.18, 5, 0, 1.57, -0.57, -2.2, 0, 0x2a2024)]);
      f({ theme: "camargue", local: true, dansEau: true, ombre: false, pas: 2.2, n: 220, geo: flamant,
        regle: (k2) => {
          const d = k2 * 2.2 + H(k2, 221) * 2, g = Math.floor(d / 95), s = hash(g * 7.7 + 1) < 0.5 ? -1 : 1, e = eau(d, s);
          if (hash(g * 3.1 + 4) > 0.62 || H(k2, 222) > 0.55 || e.w < 12) return null;
          return { d, u: s * (e.c - e.w + 3 + hash(g * 5.9) * 22 + (H(k2, 223) - 0.5) * 9), e: 0.95 + 0.3 * H(k2, 224), rot: hash(g * 2.3) * 6.28 + (H(k2, 225) - 0.5), dy: -0.12 };
        } });
      troupeau("camargue", () => bete(0xf4f1ea, 0xdcd6c8, "criniere"), { pas: 9, n: 46, long: 260, dens: 0.55, u0: 11, uw: 28, g: 231 });
      troupeau("camargue", () => bete(0x1c1815, 0x14110f, "cornes"), { pas: 11, n: 40, long: 330, dens: 0.4, u0: 14, uw: 34, g: 241 });
      const gardian = () => {                                      // cabane de gardian : murs blancs, abside ronde, toit de chaume, croix
        const p = [boite(4.4, 2.3, 6.2, 0, 0, 0, BLANC), prisme(5.2, 2.7, 6.4, 0, 2.25, 0, 0xa8925a), cone(2.7, 2.9, 10, 0, 2.2, -3.2, 0x9c8852),
          cyl(2.2, 2.2, 2.3, 10, 0, 0, -3.2, BLANC), boite(0.1, 1.9, 1.0, 2.21, 0, 0.9, 0x3a6a8a), boite(0.1, 0.8, 0.8, 2.21, 1.0, -1.4, 0x3a6a8a),
          boite(0.1, 1.5, 0.1, 0, 4.7, 3.1, 0x6a5238), boite(0.1, 0.1, 0.7, 0, 5.75, 3.1, 0x6a5238)];
        return fus(p); };
      semis("camargue", 95, 11, gardian, { g: 251, dens: 0.6, u0: 15, uw: 45, rot: (k2, s) => face(s) + (H(k2, 258) - 0.5), famille: { bati: true } });
      village("camargue", () => maison3({ l: 7, h: 5.4, p: 9, toit: 1.8, coulToit: 0xbd6a40, volets: 0x3a6a9a, etages: [1.05, 3.2] }), { tons: [0xf6f1e4, 0xefe0c4, 0xfaf6ee, 0xe8d3b0] });
      f({ theme: "camargue", local: true, pas: 14, n: 34, geo: () => { const p = []; for (let i = 0; i < 5; i++) p.push(cone(3.6 - 0.25 * Math.abs(i - 2), 2.8 - 0.3 * Math.abs(i - 2), 11, 0, 0, i * 2.2 - 4.4, i % 2 ? 0xf6f4f2 : 0xece8e6)); return fus(p); },
        regle: (k2) => { const d = k2 * 14, x = dl(d), r = c.route(); if (!r.salins) return null; if (x < r.salins[0] || x > r.salins[1]) return null; return { d: d + H(k2, 261) * 5, u: 30 + (k2 % 3) * 16, e: 0.75 + 0.5 * H(k2, 262), rot: H(k2, 263) * 6.28 }; } });
      f({ theme: "camargue", local: true, pas: 5, n: 90, geo: () => fus([cyl(0.07, 0.09, 1.2, 5, 0, 0, -2.4, 0x8a7458), cyl(0.07, 0.09, 1.1, 5, 0, 0, 0.1, 0x7c684e), boite(0.05, 0.08, 5, 0, 0.9, 0, 0x93805e), boite(0.05, 0.07, 5, 0, 0.55, 0, 0x93805e)]),
        regle: (k2) => { const d = k2 * 5 + 2.5, s = Math.sin(d * 0.0023) > 0 ? 1 : -1; return Math.sin(d * 0.0071 + 1) < 0.2 || ville(d) > 0.2 || dansEau(d, s * 8.2, 1) ? null : { d, u: s * 8.2 }; } });

      /* ----- Hollande : tulipes, moulins, maisons de brique, saules têtards, vaches ----- */
      const tulipe = () => { const p = []; for (let i = 0; i < 11; i++) { const x = (hash(i * 3.7) - 0.5) * 1.0, z = (hash(i * 6.1) - 0.5) * 1.0, h = 0.26 + 0.14 * hash(i * 2.9);
        p.push(baton(0.008, 0.01, h, 3, x, h / 2, z, 0, 0, 0x3c7a2c), baton(0.05, 0.028, 0.1, 6, x, h + 0.04, z, (hash(i) - 0.5) * 0.25, (hash(i * 11) - 0.5) * 0.25, BLANC));
        if (i % 3 === 0) p.push(baton(0.002, 0.03, 0.24, 3, x + 0.05, 0.11, z, 0, -0.5, 0x4a8a34)); } return fus(p); };
      f({ theme: "hollande", local: true, ombre: false, saisons: ["printemps", "ete"], pas: 0.45, n: 1500, geo: tulipe,
        regle: (k2) => {                                           // 5 rangs de chaque côté, à la couleur peinte sur le sol
          const j = ((k2 % 10) + 10) % 10, s = j < 5 ? -1 : 1, rang = j % 5, d = Math.floor(k2 / 10) * 4.5 + H(k2, 271) * 3.6;
          const p = parcelle(d), x = d - Math.floor(d / PARCELLE) * PARCELLE;
          if (sorte(d, s) > 4 || x < 3 || x > 167) return null;
          const u = s * (7 + rang * 3.2 + 0.6 + 2 * H(k2, 272));
          if (dansEau(d, u, 0.6)) return null;
          return { d, u, e: 0.85 + 0.3 * H(k2, 273), rot: H(k2, 274) * 6.28, col: TULIPES[(rang + p * 2 + (s > 0 ? 1 : 0)) % 6] };
        } });
      const placeMoulin = (k2) => {
        if (H(k2, 281) > 0.7) return null;
        const d = k2 * 210 + H(k2, 282) * 90, s = H(k2, 283) < 0.5 ? -1 : 1, u = s * (66 + H(k2, 284) * 60);
        if (ville(d) > 0.3 || dansEau(d, u, 9)) return null;
        return { d, u, rot: face(s) + s * 0.75, e: 0.95 + 0.2 * H(k2, 285) };
      };
      const moulin = () => {
        const p = [cyl(3.6, 4.2, 1.6, 8, 0, 0, 0, 0x8a4a34), cyl(2.1, 3.5, 10.4, 8, 0, 1.6, 0, 0x4a3c34), cyl(3.9, 3.9, 0.25, 8, 0, 4.2, 0, 0xe6e2d6),
          boule(2.35, 1, 0.8, 1.15, 0, 12.2, 0, 0x5c3a2c, 1), boite(2.0, 0.55, 0.55, 2.2, 12.1, 0, 0x2e2420), boite(0.2, 2.4, 1.4, 3.9, 0, 0, 0x2f5a3c)];
        for (let i = 0; i < 16; i++) { const a = i * PI / 8; p.push(boite(0.08, 1.0, 0.08, Math.cos(a) * 3.85, 4.4, Math.sin(a) * 3.85, 0xe6e2d6)); }
        for (const [y, r] of [[6.2, 2.9], [8.8, 2.55]]) p.push(boite(0.14, 0.9, 0.75, r, y, 0, BLANC), boite(0.1, 0.75, 0.6, r + 0.06, y + 0.08, 0, 0x34485c));
        return fus(p); };
      f({ bati: true, theme: "hollande", local: true, pas: 210, n: 8, geo: moulin, regle: placeMoulin });
      const ailes = () => {                                        // dans le plan de la façade, centrées sur le moyeu (y = 12.35)
        const p = [boite(0.3, 0.7, 0.7, 3.25, 12.0, 0, 0x2e2420)];
        for (let i = 0; i < 4; i++) {
          const q = [boite(0.16, 9.6, 0.2, 0, 0, 0, 0x5a4636), boite(0.05, 7.4, 1.5, 0, 2.1, 0.85, 0xe9e2cc)];
          for (let j = 0; j < 8; j++) q.push(boite(0.09, 0.09, 1.65, 0, 2.2 + j * 1.0, 0.85, 0x6a5440));
          q.push(boite(0.09, 7.5, 0.09, 0, 2.1, 1.65, 0x6a5440));
          for (const g of q) { g.rotateX(i * PI / 2 + 0.3); g.translate(3.35, 12.35, 0); p.push(g); }
        }
        return fus(p); };
      f({ theme: "hollande", local: true, tourne: 12.35, ombre: false, pas: 210, n: 8, geo: ailes, regle: placeMoulin });
      const pignon = () => {                                       // maison hollandaise : brique, grand toit, pignon à redans vers la route
        const p = [boite(8, 4.6, 6.4, 0, 0, 0, BLANC), prisme(6.8, 3.9, 8.1, 0, 4.6, 0, 0x4a4048)];
        for (const g of p.slice(1)) { g.translate(0, -4.6, 0); g.rotateY(PI / 2); g.translate(0, 4.6, 0); }
        for (let i = 0; i < 5; i++) p.push(boite(0.4, 0.8, 6.0 - i * 1.25, 4.05, 4.6 + i * 0.8, 0, BLANC), boite(0.55, 0.14, 6.15 - i * 1.25, 4.05, 5.36 + i * 0.8, 0, 0xe9e4d8));
        for (const [y, zs] of [[0.9, [-2.1, 2.1]], [2.9, [-2.1, 0, 2.1]], [5.3, [-0.9, 0.9]]]) for (const z of zs) p.push(boite(0.1, 1.35, 1.05, y > 5 ? 4.27 : 4.02, y - 0.09, z, 0xf2eee2), boite(0.1, 1.15, 0.85, y > 5 ? 4.31 : 4.06, y, z, 0x34485c));
        p.push(boite(0.1, 2.3, 1.1, 4.05, 0, 0, 0x2f5a3c), boite(0.8, 1.4, 0.7, -1.5, 7.0, 0, 0x7a4636));
        return fus(p); };
      village("hollande", pignon, { pas: 11, n: 70, u0: 13, tons: [0xa8503a, 0x8e3e30, 0xb86a44, 0x6e4238, 0xd8c9a8, 0x4e5a52] });
      const tetard = () => { const p = [cyl(0.26, 0.38, 1.7, 8, 0, 0, 0, 0x6a5a46), boule(0.45, 1.1, 0.8, 1.1, 0, 1.8, 0, 0x6a5a46, 1)];
        for (let i = 0; i < 34; i++) { const a = i * 2.4, o = 0.35 + 0.65 * hash(i * 1.7), h = 1.1 + 0.9 * hash(i * 3.3); p.push(baton(0.008, 0.035, h, 3, Math.cos(a) * o * 0.55, 1.9 + h * 0.42, Math.sin(a) * o * 0.55, Math.sin(a) * o * 0.6, -Math.cos(a) * o * 0.6, 0x8a8a40)); }
        for (let i = 0; i < 12; i++) { const a = i * 2.1; p.push(boule(0.34, 1, 0.9, 1, Math.cos(a) * 0.75, 2.7 + 0.5 * hash(i), Math.sin(a) * 0.75, i % 2 ? 0x7fa048 : 0x94b456)); }
        return fus(p); };
      f({ theme: "hollande", local: true, pas: 8, n: 90, cotes: 2, geo: tetard,
        regle: (k2, s) => { const d = k2 * 8 + 1, x = d - Math.floor(d / 340) * 340; return x > 130 || hash(Math.floor(d / 340) * 5.5 + s) > 0.45 || ville(d) > 0.15 || dansEau(d, s * 6, 0.5) ? null : { d, u: s * 5.9, e: 0.85 + 0.25 * H(k2, 291), rot: H(k2, 292) * 6.28 }; } });
      troupeau("hollande", () => { const p = bete(0xf4f2ee, 0x26221f, "cornes"); return fus([p, boule(0.4, 1.04, 0.75, 0.8, 0, 1.2, -0.3, 0x1c1a19, 1), boule(0.36, 1.1, 0.8, 0.9, 0, 1.0, 0.5, 0x1c1a19, 1)]); }, { pas: 10, n: 44, long: 300, dens: 0.5, u0: 66, uw: 40, g: 295 });
      semis("hollande", 130, 9, () => maison3({ l: 9, h: 3.6, p: 13, toit: 4.4, coulToit: 0x6a3a30, volets: 0x2f5a3c, etages: [1.05] }), { g: 301, dens: 0.5, u0: 72, uw: 70, rot: (k2, s) => face(s), cols: [0xa8503a, 0xb86a44, 0xd8c9a8], famille: { bati: true } });

      /* ----- Provence : lavande, tournesols, bories, mas, village perché, platanes ----- */
      const lavande = () => { const p = [boule(0.4, 1.05, 0.6, 1.05, 0, 0.1, 0, 0x5c4e8a, 1)];
        for (let i = 0; i < 30; i++) { const a = i * 2.39, o = Math.sqrt((i + 0.5) / 30) * 0.5, h = 0.3 + 0.2 * (1 - o) + 0.1 * hash(i * 4.4);
          p.push(baton(0.01, 0.01, h * 0.75, 3, Math.cos(a) * o * 0.8, h * 0.45, Math.sin(a) * o * 0.8, Math.sin(a) * o * 0.8, -Math.cos(a) * o * 0.8, 0x7a8a68),
            baton(0.016, 0.055, 0.24, 5, Math.cos(a) * o, h + 0.06, Math.sin(a) * o, Math.sin(a) * o * 0.8, -Math.cos(a) * o * 0.8, i % 3 ? 0x8a64cc : 0x6c48b0)); }
        return fus(p); };
      f({ theme: "provence", local: true, ombre: false, pas: 0.12, n: 2100, geo: lavande,
        regle: (k2) => {                                           // 5 rangs de chaque côté, sur les rangs peints au sol
          const j = ((k2 % 10) + 10) % 10, s = j < 5 ? -1 : 1, rang = j % 5, d = Math.floor(k2 / 10) * 1.2 + H(k2, 311) * 0.5;
          const x = d - Math.floor(d / PARCELLE) * PARCELLE;
          if (sorte(d, s) > 3 || x < 3 || x > 167 || ville(d) > 0.2) return null;
          const u = s * (8 + 1.2 + rang * 2.4);
          return { d, u, e: 0.85 + 0.35 * H(k2, 312), rot: H(k2, 313) * 6.28, col: saison() === "hiver" ? 0x9a9488 : saison() === "printemps" ? 0xb8d0a8 : BLANC };
        } });
      const tournesol = () => { const p = [baton(0.018, 0.026, 1.25, 5, 0, 0.62, 0, 0, 0, 0x4f7a2c), boule(0.16, 1.3, 0.12, 0.8, 0, 0.55, 0.14, 0x5c8c30, 1), boule(0.14, 0.8, 0.12, 1.3, 0.12, 0.85, 0, 0x6a9a36, 1)];
        const tete = [boule(0.13, 0.45, 1, 1, 0, 0, 0, 0x4a2e14, 1)];
        for (let i = 0; i < 14; i++) { const a = i * PI / 7, g = new T.IcosahedronGeometry(0.075, 0); g.scale(0.18, 1.5, 0.7); g.translate(0, 0.19, 0); g.rotateX(a); tete.push(pc(g, i % 2 ? 0xffc414 : 0xf0a80c)); }
        for (const g of tete) { g.rotateZ(0.25); g.translate(0.05, 1.3, 0); p.push(g); }
        return fus(p); };
      f({ theme: "provence", local: true, ombre: false, saisons: ["ete"], pas: 0.14, n: 1300, geo: tournesol,
        regle: (k2) => {
          const j = ((k2 % 8) + 8) % 8, s = j < 4 ? -1 : 1, rang = j % 4, d = Math.floor(k2 / 8) * 1.1 + H(k2, 321) * 0.8;
          const x = d - Math.floor(d / PARCELLE) * PARCELLE;
          if (sorte(d, s) !== 5 || x < 3 || x > 167 || ville(d) > 0.2) return null;
          return { d, u: s * (9 + rang * 1.7 + H(k2, 322) * 0.9), e: 0.85 + 0.3 * H(k2, 323), rot: (H(k2, 324) - 0.5) * 0.5 };
        } });
      const borie = () => { const p = []; for (let i = 0; i < 6; i++) p.push(cyl(2.4 * Math.cos(i * 0.24), 2.4 * Math.cos(Math.max(0, i - 0.2) * 0.24), 0.52, 12, 0, i * 0.5, 0, i % 2 ? 0xb4aa94 : 0xa59b86));
        p.push(cone(0.8, 0.5, 10, 0, 3.0, 0, 0x948a76), boite(0.4, 1.4, 0.9, 2.25, 0, 0, 0x241e18)); return fus(p); };
      semis("provence", 190, 7, borie, { g: 331, dens: 0.55, u0: 12, uw: 50, rot: (k2, s) => face(s), famille: { bati: true } });
      const mas = () => maison3({ l: 7.4, h: 5.6, p: 11, toit: 1.7, coulToit: 0xbd6a40, volets: 0x5a7ab0, etages: [1.05, 3.25] });
      semis("provence", 150, 10, mas, { g: 341, dens: 0.5, u0: 30, uw: 70, rot: (k2, s) => face(s), cols: [0xe6cda4, 0xd9b98c, 0xefdcb8], famille: { bati: true }, si: (d, u) => sorte(d, u) > 4 || Math.abs(u) > 80 });
      village("provence", mas, { pas: 22, n: 30, u0: 13, tons: [0xe6cda4, 0xd9b98c, 0xefdcb8, 0xcca880] });
      f({ bati: true, theme: "provence", local: true, pas: 6, n: 130, geo: () => maison3({ l: 6, h: 6.6, p: 6.4, toit: 1.5, coulToit: 0xb5603a, volets: 0x6a86b4, etages: [1.2, 3.9] }),
        regle: (k2) => {                                           // le village perché, sur sa colline
          const d = k2 * 6 + H(k2, 351) * 4;
          if (ville(d) < 0.55 || H(k2, 352) < 0.2) return null;
          const s = cotePerche(d), u = s * (82 + Math.pow(H(k2, 353), 0.9) * 52);
          return { d, u, rot: face(s) + (H(k2, 354) - 0.5) * 0.9, e: 0.8 + 0.35 * H(k2, 355), ey: 0.8 + 0.6 * H(k2, 356), dy: -0.8, col: [0xe6cda4, 0xd2ae82, 0xefdcb8, 0xc49a72, 0xe0bc90][Math.floor(H(k2, 357) * 5)] };
        } });
      const campanile = () => { const p = [boite(4.4, 17, 4.4, 0, 0, 0, 0xd6bc92), boite(4.9, 0.5, 4.9, 0, 13, 0, 0xbfa478), cone(3.3, 1.8, 4, 0, 17, 0, 0xb5603a, PI / 4)];
        for (const z of [-1.2, 1.2]) p.push(boite(0.14, 2.1, 0.9, 2.2, 14, z, 0x3a2c22));
        for (let i = 0; i < 8; i++) { const a = i * PI / 4; p.push(baton(0.05, 0.05, 2.6, 4, Math.cos(a) * 0.8, 19.8, Math.sin(a) * 0.8, Math.sin(a) * 0.5, -Math.cos(a) * 0.5, 0x2a2622)); }
        p.push(boule(0.22, 1, 1, 1, 0, 21.2, 0, 0x2a2622)); return fus(p); };
      f({ bati: true, theme: "provence", local: true, pas: 400, n: 4, geo: campanile,
        regle: (k2) => { const d0 = k2 * 400; for (let i = 0; i < 400; i += 40) if (ville(d0 + i) > 0.99) return { d: d0 + i, u: cotePerche(d0 + i) * 112, e: 1.15, dy: -0.5 }; return null; } });
      f({ theme: "provence", local: true, veg: B, col: 0x6a8a3e, pas: 11, n: 50, cotes: 2, geo: B ? () => geoDecor("tilleul_0") : () => fus([cyl(0.25, 0.35, 4, 8, 0, 0, 0, 0xb8b09a), boule(2.4, 1, 0.8, 1, 0, 5.2, 0, 0x5a7a36, 1)]),
        regle: (k2, s) => { const d = k2 * 11, b = Math.floor(d / 900); return hash(b * 3.9 + 2) > 0.3 || d - b * 900 > 300 || ville(d) > 0.3 ? null : { d, u: s * 6.6, e: 0.9 + 0.2 * H(k2, 361), rot: H(k2, 362) * 6.28 }; } });

      /* ----- Auvergne : puys, maisons de pierre noire, église romane, vaches salers, genêts, murets noirs ----- */
      const puy = (hiver) => () => {                                          // cône volcanique égueulé : flancs verts et boisés, cratère brun-rouge
        const prof = [[1.0, 0], [0.82, 0.16], [0.6, 0.42], [0.42, 0.68], [0.28, 0.92], [0.22, 1.0], [0.14, 0.9], [0.0, 0.84]].map((q) => new T.Vector2(q[0] * 100, q[1] * 78));
        let g = new T.LatheGeometry(prof, 30).toNonIndexed();
        const p = g.attributes.position, col = [];
        const k3 = new T.Color();
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), h = y / 78;
          const f2 = 1 + 0.1 * Math.sin(a * 5 + 1) + 0.07 * Math.sin(a * 11 + h * 7);
          p.setXYZ(i, x * f2, y * (1 - 0.22 * Math.max(0, Math.cos(a - 1.2)) * L((h - 0.6) * 3)), z * f2);
          const bois = Math.sin(a * 7 + h * 9) + Math.sin(a * 13 - h * 17) > 0.5;
          if (hiver) k3.setHex(bois ? 0x4e5e52 : r < 21 && h > 0.7 ? 0xc8c4c6 : h > 0.5 ? 0xeef2f6 : 0xdce3e8);
          else if (r < 21 && h > 0.7) k3.setHex(0x7a4a36); else if (h > 0.8) k3.setHex(0x77724a); else k3.setHex(bois ? 0x2c5230 : h > 0.5 ? 0x5e8a3c : 0x4a7c36);
          col.push(k3.r, k3.g, k3.b);
        }
        g = pc(g, 0xffffff);
        const c0 = g.attributes.color;                             // pc a mis une couleur unie : on la remplace sommet par sommet
        if (c0.count === p.count) for (let i = 0; i < c0.count; i++) c0.setXYZ(i, col[i * 3], col[i * 3 + 1], col[i * 3 + 2]);
        g.computeVertexNormals();
        return g; };
      for (const [hiver, saisons] of [[false, ["printemps", "ete", "automne"]], [true, ["hiver"]]]) f({ theme: "auvergne", local: true, ombre: false, lointain: 125, pas: 520, n: 8, geo: puy(hiver), saisons,
        regle: (k2) => {
          const d = k2 * 520 + H(k2, 371) * 200, s = H(k2, 372) < 0.5 ? -1 : 1;
          return { d, u: s * (190 + H(k2, 373) * 200), e: 0.85 + 0.7 * H(k2, 374), ey: 0.8 + 0.5 * H(k2, 375), rot: H(k2, 376) * 6.28, dy: -26 };
        } });
      const noire = () => maison3({ l: 7.2, h: 4.8, p: 10, toit: 4.0, coulToit: 0x33343a, volets: 0x8a2f28, etages: [1.05, 3.0] });
      village("auvergne", noire, { tons: [0x6a6662, 0x57534f, 0x7a746c, 0x4c4946, 0x8c8478] });
      semis("auvergne", 160, 9, noire, { g: 381, dens: 0.45, u0: 20, uw: 55, rot: (k2, s) => face(s), cols: [0x6a6662, 0x57534f, 0x7a746c], famille: { bati: true }, si: (d, u) => c.reliefBrut(d, u) < 16 });
      const romane = () => { const p = [boite(8, 7, 18, 0, 0, 0, 0x6e6860), prisme(9, 3.6, 18.4, 0, 7, 0, 0x34353b), cyl(4, 4, 6, 12, 0, 0, -9, 0x746e66), cone(4.4, 2.6, 12, 0, 6, -9, 0x34353b),
        boite(4.6, 15, 4.6, 0, 0, 4, 0x5e5953), cone(3.5, 7, 8, 0, 15, 4, 0x2e3036), boite(0.15, 3.2, 2, 4.05, 0, -2, 0x3a2418)];
        for (const z of [-6, 1, 7]) p.push(boite(0.15, 2.2, 0.9, 4.05, 3, z, 0x1e2634)); for (const z of [3, 5]) p.push(boite(0.15, 2.4, 0.9, 2.32, 11, z, 0x22201e));
        p.push(boite(0.1, 1.4, 0.1, 0, 22, 4, 0x1e1c1a), boite(0.1, 0.1, 0.7, 0, 22.8, 4, 0x1e1c1a)); return fus(p); };
      f({ bati: true, theme: "auvergne", local: true, pas: 400, n: 4, geo: romane,
        regle: (k2) => { const d0 = k2 * 400; for (let i = 0; i < 400; i += 40) if (ville(d0 + i) > 0.99) { const s = hash(k2 * 3.1) < 0.5 ? -1 : 1; return dansEau(d0 + i, s * 34, 12) ? null : { d: d0 + i, u: s * 34, rot: face(s) }; } return null; } });
      troupeau("auvergne", () => bete(0x8e3a20, 0x6a2812, "cornes"), { pas: 9, n: 50, long: 240, dens: 0.65, u0: 12, uw: 34, g: 391 });
      const genet = () => { const p = [boule(0.55, 1.1, 0.8, 1.1, 0, 0.4, 0, 0x4a6a2a, 1)];
        for (let i = 0; i < 46; i++) { const a = i * 2.39, h = Math.sqrt(hash(i * 5.1)), o = 0.62 * Math.sqrt(1 - h * h * 0.7); p.push(boule(0.075, 1, 0.9, 1, Math.cos(a) * o, 0.3 + h * 0.65, Math.sin(a) * o, i % 4 ? 0xf6c80e : 0xffe04a)); }
        return fus(p); };
      f({ theme: "auvergne", local: true, saisons: ["printemps", "ete"], pas: 2.6, n: 200, geo: genet,
        regle: (k2) => {
          const d = k2 * 2.6 + H(k2, 401) * 2, s = H(k2, 402) < 0.5 ? -1 : 1, u = s * (6.4 + Math.pow(H(k2, 403), 1.5) * 34);
          return Math.sin(k2 * 0.053) + Math.sin(k2 * 0.021 + 2) < 0.4 || H(k2, 404) > 0.6 || ville(d) > 0.2 || dansEau(d, u, 1) ? null : { d, u, e: 0.7 + 0.9 * H(k2, 405), rot: H(k2, 406) * 6.28 };
        } });
      f({ theme: "auvergne", local: true, pas: 4, n: 110, cotes: 2, geo: geoDecor("muret") ? () => geoDecor("muret") : () => boite(0.5, 0.9, 4, 0, 0, 0, 0x8a8680), col: 0x6e6a68,
        regle: (k2, s) => { const d = k2 * 4 + 2; return Math.sin(d * 0.0041 + s * 2) < 0.45 || ville(d) > 0.1 || dansEau(d, s * 7, 1) ? null : { d, u: s * 6.9 }; } });

      /* ----- Fjord : maisons rouges au toit d'herbe, hangars à bateaux, barques, ferries, mâts à drapeau ----- */
      const rouge = () => maison3({ l: 6.8, h: 4.6, p: 9, toit: 2.9, coulToit: 0x55743a, volets: undefined, etages: [1.05, 2.9] });
      village("fjord", rouge, { pas: 14, n: 56, tons: [0x9e2f24, 0x8a261e, 0xb03a2a, 0xd9a63c, 0xece8de] });
      semis("fjord", 120, 12, rouge, { g: 411, dens: 0.45, u0: 13, uw: 24, rot: (k2, s) => face(s), cols: [0x9e2f24, 0xb03a2a, 0xd9a63c], famille: { bati: true }, si: (d, u) => c.reliefBrut(d, u) < 14 && (u > 0 || alt3d(d) - niveauFjord() < 30) });
      const hangar = () => fus([boite(5.4, 2.8, 4.2, 0, 0, 0, 0x962b22), prisme(5.8, 1.9, 5.0, 0, 2.8, 0, 0x45464c), boite(0.1, 2.0, 2.4, 2.72, 0, 0, 0x2a1e1a), boite(5.6, 0.2, 0.2, 0, 2.7, 2.1, 0xece8de), boite(5.6, 0.2, 0.2, 0, 2.7, -2.1, 0xece8de), boite(5.5, 0.25, 1.4, 3.8, 0.25, 0, 0x8a7458)]);
      for (const g of [[30, 40, 421, 0.45]]) f({ bati: true, theme: "fjord", local: true, dansEau: true, pas: g[0], n: g[1], geo: hangar,
        regle: (k2) => { const d = k2 * g[0] + H(k2, g[2]) * 12; if (H(k2, g[2] + 1) > g[3] || alt3d(d) - niveauFjord() > 14) return null; const rive = riveFjord(d); return { d, u: -(rive + 1.5), e: 0.8 + 0.3 * H(k2, g[2] + 2), rot: (H(k2, g[2] + 3) - 0.5) * 0.3, dy: niveauFjord() - alt3d(d) - c.reliefBrut(d, -(rive + 1.5)) + 0.1 }; } });
      const barque = () => { const p = [boule(0.7, 0.9, 0.5, 2.7, 0, 0.1, 0, BLANC, 1), boite(0.9, 0.08, 2.9, 0, 0.34, 0, 0x7a5a3c), boite(1.0, 0.1, 0.25, 0, 0.4, 0.4, 0x5a3f29)]; return fus(p); };
      const surEau = (pas, n, g, dens, dmin, dmax, geo, dy, e0, ew, cols) => f({ theme: "fjord", local: true, dansEau: true, ombre: false, pas, n, geo,
        regle: (k2) => {
          if (H(k2, g) > dens) return null;
          const d = k2 * pas + H(k2, g + 1) * pas, u = -(riveFjord(d) + dmin + H(k2, g + 2) * (dmax - dmin));
          return { d, u, e: e0 + ew * H(k2, g + 3), rot: H(k2, g + 4) * 6.28, dy: niveauFjord() - alt3d(d) - c.reliefBrut(d, u) + dy, col: cols ? cols[Math.floor(H(k2, g + 5) * cols.length)] : undefined };
        } });
      surEau(40, 30, 431, 0.55, 3, 30, barque, 0, 0.8, 0.5, [0xece8de, 0x962b22, 0x2a5a7a]);
      surEau(420, 5, 441, 0.7, 70, 260, () => fus([boite(9, 2.6, 42, 0, 0, 0, 0x1e2c44), boite(9.2, 0.6, 42.4, 0, 2.6, 0, 0x962b22), boite(7.6, 3.0, 28, 0, 3.2, 0, BLANC), boite(6.8, 2.0, 16, 0, 6.2, 2, 0xf0f0ee), boite(7.7, 0.8, 27, 0, 4.2, 0, 0x2a3a52), cyl(1.1, 1.3, 3.4, 10, 0, 8.2, 5, 0x962b22), cyl(0.12, 0.12, 5, 6, 0, 8.2, -4, 0xd0d4d8)]), -0.4, 0.8, 0.4);
      f({ theme: "fjord", local: true, pas: 4, n: 175, geo: () => fus([boite(0.06, 0.32, 4.05, 0, 0.42, 0, 0xc9ced3), boite(0.1, 0.78, 0.1, 0.1, 0, 0, 0x8a9096)]),
        regle: (k2) => { const d = k2 * 4 + 2; return alt3d(d) - niveauFjord() > 22 ? { d, u: -4.7 } : null; } });

      /* ----- Dolomites : tours de roche pâle, chalets du Tyrol, clocher à bulbe, fenils ----- */
      const tyrol = () => {
        const p = [boite(8, 3, 10, 0, 0, 0, BLANC), boite(8.05, 2.8, 10.05, 0, 3, 0, 0x8a5a34), prisme(11.2, 2.6, 12.4, 0, 5.8, 0, 0x6a5040), boite(0.3, 0.14, 12.5, 0, 8.35, 0, 0x4a362a),
          boite(1.1, 0.14, 10.2, 4.5, 3.0, 0, 0x5c3a22), boite(0.1, 0.85, 10.2, 5.02, 3.1, 0, 0x6b4127), boite(0.12, 2.2, 1.3, 4.03, 0, 0, 0x4a2c1c)];
        for (const z of [-3.2, 3.2]) p.push(boite(0.12, 1.2, 1.4, 4.05, 1.1, z, 0xf4f0e6), boite(0.1, 1.0, 1.2, 4.1, 1.2, z, 0x2a3a4e), boite(0.12, 1.2, 0.5, 4.08, 1.1, z - 1.0, 0x2f6a40), boite(0.12, 1.2, 0.5, 4.08, 1.1, z + 1.0, 0x2f6a40));
        for (const z of [-3.2, 0, 3.2]) { p.push(boite(0.1, 1.1, 1.2, 4.07, 4.0, z, 0x2a3a4e), boite(0.12, 0.14, 1.4, 4.1, 3.86, z, 0xf4f0e6));
          for (let i = 0; i < 7; i++) p.push(boule(0.12, 1, 0.9, 1, 5.12, 3.98, z - 0.55 + i * 0.19, i % 3 ? 0xd8302c : 0xe8607a)); }
        p.push(boite(0.9, 1.5, 0.9, -1.8, 6.4, 2.8, 0xe6e0d4)); return fus(p); };
      village("dolomites", tyrol, { pas: 18, n: 40, u0: 14, tons: [0xf6f0e4, 0xf2e6c8, 0xece4dc, 0xf4dcc0] });
      const bulbe = () => { const p = [boite(8, 7, 15, 0, 0, 0, 0xf2eee4), prisme(9, 3.8, 15.4, 0, 7, 0, 0x7a3a2c), boite(4.4, 18, 4.4, 0, 0, 9, 0xf6f2e8), boite(4.8, 0.4, 4.8, 0, 14.6, 9, 0xd0c4a8),
        boule(2.3, 1, 1.25, 1, 0, 20.4, 9, 0x3e6a5c, 2), cyl(1.1, 2.0, 1.2, 12, 0, 18, 9, 0x3e6a5c), cone(0.9, 3.4, 10, 0, 22.4, 9, 0x3e6a5c), boule(0.35, 1, 1, 1, 0, 25.8, 9, 0xd8b45a)];
        for (const z of [-5, -1, 3]) p.push(boite(0.15, 2.8, 1.1, 4.05, 2.2, z, 0x2a3448)); for (const x of [-2.25, 2.25]) p.push(boite(0.12, 2.4, 1.1, x, 15.2, 9, 0x3a2c22), boite(0.1, 1.8, 1.8, x, 12, 9, 0xe8e2d0));
        return fus(p); };
      f({ bati: true, theme: "dolomites", local: true, pas: 400, n: 4, geo: bulbe,
        regle: (k2) => { const d0 = k2 * 400; for (let i = 0; i < 400; i += 40) if (ville(d0 + i) > 0.99) { const s = hash(k2 * 5.7) < 0.5 ? -1 : 1; return dansEau(d0 + i, s * 40, 12) || c.reliefBrut(d0 + i, s * 40) > 18 ? null : { d: d0 + i, u: s * 40, rot: face(s) }; } return null; } });
      semis("dolomites", 75, 16, () => fus([boite(3.6, 2.2, 4.6, 0, 0, 0, 0x7a5434), prisme(4.4, 1.5, 5.4, 0, 2.2, 0, 0x5a4a40), boite(0.1, 1.5, 1.2, 1.82, 0, 0, 0x2e1e12), boite(3.65, 0.1, 4.65, 0, 0.9, 0, 0x5a3c24), boite(3.65, 0.1, 4.65, 0, 1.5, 0, 0x5a3c24)]),
        { g: 471, dens: 0.55, u0: 16, uw: 70, famille: { bati: true }, si: (d, u) => c.reliefBrut(d, u) < 22 && alt3d(d) < 2150 });
      /* ===================== (v115) décors des parcours gravel ===================== */
      // touffe de feuilles en éventail (fougères, graminées, lupins)
      const touffe = (n, h, large, tons, epi) => () => { const p = [];
        for (let i = 0; i < n; i++) { const a = i * 2.39, o = Math.sqrt((i + 0.5) / n), t = h * (0.6 + 0.5 * hash(i * 3.7));
          p.push(baton(0.004, large, t, 3, Math.cos(a) * o * h * 0.35, t * 0.45, Math.sin(a) * o * h * 0.35, Math.sin(a) * o * 0.8, -Math.cos(a) * o * 0.8, tons[i % tons.length]));
          if (epi && i % 3 === 0) p.push(cone(large * 2.6, t * 0.42, 5, Math.cos(a) * o * h * 0.6, t * 0.72, Math.sin(a) * o * h * 0.6, epi[i % epi.length])); }
        return fus(p); };
      // bords de piste fournis
      const bordure = (theme, geo, pas, n, g, dens, u0, uw, o) => f(Object.assign({ theme, local: true, ombre: false, pas, n, geo,
        regle: (k2) => {
          const d = k2 * pas + H(k2, g) * pas, s = H(k2, g + 1) < 0.5 ? -1 : 1, u = s * (u0 + Math.pow(H(k2, g + 2), 1.6) * uw);
          if (H(k2, g + 3) > dens || ville(d) > 0.2 || dansEau(d, u, 0.5)) return null;
          return { d, u, e: 0.7 + 0.8 * H(k2, g + 4), rot: H(k2, g + 5) * 6.28 };
        } }, o || {}));

      /* ----- Landes : fougères, piles de grumes, cabanes de chasse sur pilotis, maisons à colombages ----- */
      bordure("landes", touffe(16, 0.8, 0.07, [0x5c8a30, 0x74993a, 0x8a7c30]), 0.9, 480, 501, 0.75, 4.4, 16);
      bordure("landes", touffe(12, 0.4, 0.05, [0x8a5a74, 0xa06a86, 0x6a7a3a]), 2.1, 180, 511, 0.45, 4.6, 12);
      const grumes = () => { const p = [];
        for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) { const x = (i - (5 - j) / 2) * 0.46; p.push(baton(0.22, 0.22, 5, 8, x, 0.22 + j * 0.39, 0, PI / 2, 0, j % 2 ? 0x8a5c38 : 0x7a4e30));
          for (const z of [-2.51, 2.51]) p.push(baton(0.16, 0.16, 0.02, 8, x, 0.22 + j * 0.39, z, PI / 2, 0, 0xd8a86a)); }
        return fus(p); };
      semis("landes", 210, 8, grumes, { g: 521, dens: 0.55, u0: 7.5, uw: 5, rot: (k2) => (H(k2, 527) - 0.5) * 0.2 });
      const palombiere = () => { const p = [];
        for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) p.push(cyl(0.11, 0.14, 3.4, 6, x, 0, z, 0x6a5038));
        p.push(boite(3.2, 0.18, 3.2, 0, 3.3, 0, 0x7a5c40), boite(2.8, 1.7, 2.8, 0, 3.48, 0, 0x8c6c48), prisme(3.4, 0.9, 3.2, 0, 5.18, 0, 0x4c5a30), boite(0.05, 0.5, 1.6, 1.41, 4.3, 0, 0x201812));
        for (let i = 0; i < 6; i++) p.push(boite(0.08, 0.06, 0.8, 1.75 + i * 0.12, 3.2 - i * 0.55, 0, 0x6a5038));
        return fus(p); };
      semis("landes", 340, 5, palombiere, { g: 531, dens: 0.6, u0: 11, uw: 22, rot: (k2, s) => face(s), famille: { bati: true } });
      const landaise = () => maison3({ l: 7.6, h: 3.9, p: 11, toit: 2.4, coulToit: 0xa8563a, volets: 0x7a2c24, etages: [1.05] });
      village("landes", landaise, { pas: 17, n: 46, u0: 12, tons: [0xf2ead8, 0xeadcbc, 0xf6f0e4] });
      semis("landes", 420, 4, landaise, { g: 541, dens: 0.6, u0: 20, uw: 30, rot: (k2, s) => face(s), cols: [0xf2ead8, 0xeadcbc], famille: { bati: true } });

      /* ----- Causses : murets blancs, genévriers, chaos de rochers, caselles, mas de pierre ----- */
      f({ theme: "causses", local: true, pas: 4, n: 130, cotes: 2, geo: geoDecor("muret") ? () => geoDecor("muret") : () => boite(0.5, 0.8, 4, 0, 0, 0, 0xd0c8b4), col: 0xd8d0bc,
        regle: (k2, s) => { const d = k2 * 4 + 2; return Math.sin(d * 0.0053 + s * 2.4) < 0.3 || ville(d) > 0.1 ? null : { d, u: s * 5.6, e: 0.85 }; } });
      const genevrier = () => { const p = [];
        for (let i = 0; i < 9; i++) { const a = i * 2.4, o = i ? 0.22 + 0.3 * hash(i * 2.1) : 0, h = i ? 0.8 + 0.8 * hash(i * 5.3) : 2.1; p.push(cone(0.3 + 0.16 * hash(i), h, 7, Math.cos(a) * o, 0, Math.sin(a) * o, i % 3 ? 0x3e5a34 : 0x55703c)); }
        return fus(p); };
      f({ theme: "causses", local: true, pas: 4, n: 150, geo: genevrier,
        regle: (k2) => { const d = k2 * 4 + H(k2, 551) * 3, s = H(k2, 552) < 0.5 ? -1 : 1, u = s * (6.5 + Math.pow(H(k2, 553), 1.4) * 55); return H(k2, 554) > 0.55 || ville(d) > 0.2 ? null : { d, u, e: 0.6 + 0.9 * H(k2, 555), rot: H(k2, 556) * 6.28 }; } });
      const chaos = () => { const p = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, o = i ? 1 + hash(i * 3.1) * 1.2 : 0; p.push(boule(0.7 + 0.9 * hash(i * 1.9), 1, 0.7 + 0.7 * hash(i * 4.1), 1, Math.cos(a) * o, 0.3 + (i ? 0 : 0.7), Math.sin(a) * o, i % 2 ? 0xc8c2b0 : 0xb4ae9c, 0)); } return fus(p); };
      semis("causses", 70, 20, chaos, { g: 561, dens: 0.6, u0: 11, uw: 70, e0: 0.7, ew: 1.3 });
      semis("causses", 260, 6, borie, { g: 571, dens: 0.6, u0: 10, uw: 35, rot: (k2, s) => face(s), famille: { bati: true } });
      const caussenarde = () => maison3({ l: 7, h: 5.2, p: 10, toit: 3.2, coulToit: 0x8a8478, volets: 0x6a4a34, etages: [1.05, 3.1] });
      village("causses", caussenarde, { pas: 15, n: 52, tons: [0xc8bca0, 0xb8ac92, 0xd4cab2] });
      semis("causses", 380, 5, caussenarde, { g: 581, dens: 0.55, u0: 22, uw: 50, rot: (k2, s) => face(s), cols: [0xc8bca0, 0xb8ac92], famille: { bati: true } });

      /* ----- Grandes Plaines : clôtures, herbes hautes, éoliennes de pompage, éoliennes, silos, granges, bovins noirs ----- */
      f({ theme: "kansas", local: true, pas: 5, n: 120, cotes: 2, geo: () => fus([cyl(0.07, 0.09, 1.15, 5, 0, 0, -2.4, 0x6a5840), boite(0.015, 0.015, 5, 0, 0.95, 0, 0x8a8276), boite(0.015, 0.015, 5, 0, 0.65, 0, 0x8a8276), boite(0.015, 0.015, 5, 0, 0.35, 0, 0x8a8276)]),
        regle: (k2, s) => { const d = k2 * 5 + 2.5; return ville(d) > 0.15 || dansEau(d, s * 6, 1) ? null : { d, u: s * 5.8 }; } });
      bordure("kansas", touffe(15, 0.75, 0.03, [0xc8ac58, 0xdcc476, 0xa8963c], [0xe0c880]), 0.8, 520, 591, 0.8, 4.2, 24);
      const placePompe = (k2) => { const d = k2 * 620 + H(k2, 601) * 300, s = H(k2, 602) < 0.5 ? -1 : 1; return H(k2, 603) > 0.75 || ville(d) > 0.2 ? null : { d, u: s * (24 + H(k2, 604) * 45), rot: face(s) + 0.5, e: 1 }; };
      f({ theme: "kansas", local: true, pas: 620, n: 4, geo: () => { const p = [];
          for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(baton(0.05, 0.06, 7.3, 5, x * 0.55, 3.6, z * 0.55, z * 0.13, -x * 0.13, 0x8a8e92));
          for (const y of [1.8, 3.6, 5.4]) { const w = 1.6 - y * 0.22; p.push(boite(w, 0.06, 0.06, 0, y, w / 2, 0x8a8e92), boite(w, 0.06, 0.06, 0, y, -w / 2, 0x8a8e92)); }
          p.push(boite(0.9, 0.22, 0.22, -0.2, 7.1, 0, 0x6a6e72), boite(0.05, 0.8, 1.1, -1.2, 6.9, 0, 0xb04a34), cyl(1.4, 1.4, 0.7, 12, 2.4, 0, 0, 0x9aa0a4));
          return fus(p); }, regle: placePompe });
      f({ theme: "kansas", local: true, tourne: 7.2, ombre: false, pas: 620, n: 4, geo: () => { const p = [];
          for (let i = 0; i < 14; i++) { const g = boite(0.03, 1.15, 0.28, 0, 0.35, 0, i % 2 ? 0xc8ccd0 : 0xdfe3e6); g.rotateX(i * PI / 7); g.translate(0.4, 7.2, 0); p.push(g); }
          return fus(p); }, regle: placePompe });
      const placeEolienne = (k2) => { const d = k2 * 300 + H(k2, 611) * 80, g = Math.floor(d / 2400), s = hash(g * 5.3 + 1) < 0.5 ? -1 : 1; return hash(g * 3.9 + 2) > 0.45 ? null : { d, u: s * (150 + hash(g * 2.7) * 90 + (H(k2, 612) - 0.5) * 30), rot: face(s), e: 1 }; };
      f({ theme: "kansas", local: true, lointain: 30, ombre: false, pas: 300, n: 14, geo: () => fus([cyl(0.7, 1.5, 46, 10, 0, 0, 0, 0xeef0f2), boite(3.2, 1.8, 1.8, 0.6, 45.2, 0, 0xe4e7ea)]), regle: placeEolienne });
      f({ theme: "kansas", local: true, lointain: 30, tourne: 46, ombre: false, pas: 300, n: 14, geo: () => { const p = [boule(0.8, 1, 1, 1, 2.4, 46, 0, 0xe4e7ea, 1)];
          for (let i = 0; i < 3; i++) { const g = baton(0.08, 0.7, 20, 5, 0, 10, 0, 0, 0, 0xf4f5f6); g.scale(0.25, 1, 1); g.rotateX(i * PI * 2 / 3 + 0.4); g.translate(2.4, 46, 0); p.push(g); }
          return fus(p); }, regle: placeEolienne });
      const balle = () => fus([baton(0.8, 0.8, 1.5, 14, 0, 0.8, 0, PI / 2, 0, 0xd8b45a), baton(0.55, 0.55, 1.52, 14, 0, 0.8, 0, PI / 2, 0, 0xc09c48), baton(0.25, 0.25, 1.54, 10, 0, 0.8, 0, PI / 2, 0, 0xd8b45a)]);
      semis("kansas", 24, 40, balle, { g: 621, dens: 0.35, u0: 10, uw: 60 });
      const grange = () => fus([boite(9, 4.4, 13, 0, 0, 0, 0x9a3426), prisme(10, 3.4, 13.4, 0, 4.4, 0, 0x5c5c64), boite(0.12, 3.2, 3.4, 4.55, 0, 0, 0xf0ece0), boite(0.14, 3.0, 3.1, 4.58, 0, 0, 0x6a2418), boite(0.16, 0.16, 4.2, 4.6, 2.6, 0, 0xf0ece0),
        cyl(2.2, 2.2, 9.5, 14, -2, 0, -9.6, 0xc4c8cc), boule(2.2, 1, 0.55, 1, -2, 9.5, -9.6, 0xaab0b6, 1)]);
      semis("kansas", 780, 4, grange, { g: 631, dens: 0.75, u0: 26, uw: 45, rot: (k2, s) => face(s), e0: 1, ew: 0.1, famille: { bati: true } });
      village("kansas", () => maison3({ l: 7, h: 4.2, p: 9, toit: 2.2, coulToit: 0x6a6a72, volets: 0x3a5a6a, etages: [1.05] }), { pas: 18, n: 44, u0: 13, tons: [0xf2eee4, 0xd8c8a8, 0xb86a50, 0xaab8c0] });
      troupeau("kansas", () => bete(0x1e1a18, 0x161210, "cornes"), { pas: 8, n: 56, long: 420, dens: 0.4, u0: 12, uw: 50, g: 641 });

      /* ----- Gérone : mas de pierre ocre, village et clocher, vignes, coquelicots, murets ----- */
      const masia = () => maison3({ l: 7.8, h: 6, p: 11, toit: 1.8, coulToit: 0xbd6a40, volets: 0x6a4026, etages: [1.05, 3.3] });
      semis("gerone", 260, 7, masia, { g: 651, dens: 0.55, u0: 20, uw: 55, rot: (k2, s) => face(s), cols: [0xc8aa80, 0xb8986c, 0xd8bc90], famille: { bati: true }, si: (d, u) => c.reliefBrut(d, u) < 18 });
      village("gerone", masia, { pas: 13, n: 60, u0: 11, tons: [0xc8aa80, 0xb08c64, 0xd8bc90, 0xbc9a74] });
      f({ bati: true, theme: "gerone", local: true, pas: 400, n: 4, geo: campanile,
        regle: (k2) => { const d0 = k2 * 400; for (let i = 0; i < 400; i += 40) if (ville(d0 + i) > 0.99) { const s = hash(k2 * 4.1) < 0.5 ? -1 : 1; return c.reliefBrut(d0 + i, s * 36) > 14 ? null : { d: d0 + i, u: s * 36, rot: face(s) }; } return null; } });
      const cep = () => fus([cyl(0.04, 0.06, 0.45, 5, 0, 0, 0, 0x5a4028), boule(0.34, 1, 0.9, 1.1, 0, 0.7, 0, 0x5c8430, 1), boule(0.2, 1, 1, 1, 0.1, 0.95, 0.12, 0x74983a), boite(0.04, 0.95, 0.04, 0, 0, 0.5, 0x8a7458)]);
      f({ theme: "gerone", local: true, pas: 0.25, n: 900, geo: cep,
        regle: (k2) => { const j = ((k2 % 6) + 6) % 6, s = j < 3 ? -1 : 1, d = Math.floor(k2 / 6) * 1.5, b = Math.floor(d / 380), u = s * (8 + (j % 3) * 2.4);
          return hash(b * 7.1 + (s > 0 ? 2 : 4)) > 0.22 || d - b * 380 > 220 || ville(d) > 0.1 || c.reliefBrut(d, u) > 8 || dansEau(d, u, 1) ? null : { d, u, e: 0.85 + 0.3 * H(k2, 661), rot: H(k2, 662) * 0.5 }; } });
      bordure("gerone", touffe(9, 0.4, 0.02, [0x6a8a34, 0x84983c], [0xd82818, 0xe84428]), 1.8, 220, 671, 0.45, 4.2, 10, { saisons: ["printemps", "ete"] });
      f({ theme: "gerone", local: true, pas: 4, n: 110, cotes: 2, geo: geoDecor("muret") ? () => geoDecor("muret") : () => boite(0.5, 0.9, 4, 0, 0, 0, 0xb8986c), col: 0xc0a27c,
        regle: (k2, s) => { const d = k2 * 4 + 2; return Math.sin(d * 0.0047 + s * 3) < 0.62 || ville(d) > 0.1 || dansEau(d, s * 6, 1) ? null : { d, u: s * 5.9 }; } });

      /* ----- Islande : lupins, blocs de basalte, cairns, maisons de tôle colorée, église blanche ----- */
      bordure("islande", touffe(14, 0.55, 0.025, [0x5a7430, 0x6e8838], [0x6a4ac8, 0x8a64dc, 0x5438a8]), 0.8, 460, 681, 0.55, 4.6, 18, { saisons: ["printemps", "ete"] });
      const basalte = () => { const p = []; for (let i = 0; i < 12; i++) { const a = i * 2.4, o = Math.sqrt(i) * 0.5; p.push(cyl(0.34, 0.36, 0.8 + 2.2 * hash(i * 3.3) * (1 - o / 2.4), 6, Math.cos(a) * o, 0, Math.sin(a) * o, i % 2 ? 0x2e2e32 : 0x3a3a40)); } return fus(p); };
      semis("islande", 90, 16, basalte, { g: 691, dens: 0.55, u0: 12, uw: 60, e0: 0.7, ew: 1.4 });
      const cairn = () => { const p = []; let y = 0; for (let i = 0; i < 6; i++) { const r = 0.34 - i * 0.04; p.push(boule(r, 1.2, 0.62, 1, (hash(i * 3) - 0.5) * 0.1, y + r * 0.5, (hash(i * 7) - 0.5) * 0.1, i % 2 ? 0x4a4a50 : 0x606066, 0)); y += r * 1.05; } return fus(p); };
      semis("islande", 55, 22, cairn, { g: 701, dens: 0.7, u0: 4.8, uw: 2.5 });
      const tole = () => maison3({ l: 6.4, h: 4, p: 9, toit: 3.4, coulToit: 0x8a2c24, volets: undefined, etages: [1.05, 2.7] });
      village("islande", tole, { pas: 17, n: 42, tons: [0xf0eee8, 0xb83428, 0x2c5a8a, 0xd8a83c, 0x3c6a54] });
      f({ bati: true, theme: "islande", local: true, pas: 400, n: 4, geo: () => fus([boite(6, 4.4, 11, 0, 0, 0, 0xf6f6f2), prisme(6.8, 3, 11.4, 0, 4.4, 0, 0xa8342a), boite(2.8, 8, 2.8, 0, 0, 5, 0xf6f6f2), cone(2.2, 4.4, 4, 0, 8, 5, 0xa8342a, PI / 4), boite(0.12, 2.2, 1.2, 3.05, 0, -1, 0x2a3448), boite(0.08, 1.2, 0.08, 0, 12.4, 5, 0x2a2a2a), boite(0.08, 0.08, 0.6, 0, 13.1, 5, 0x2a2a2a)]),
        regle: (k2) => { const d0 = k2 * 400; for (let i = 0; i < 400; i += 40) if (ville(d0 + i) > 0.99) { const s = hash(k2 * 6.7) < 0.5 ? -1 : 1; return { d: d0 + i, u: s * 38, rot: face(s) }; } return null; } });

      /* ----- Assietta : piquets, cairns, forts militaires en ruine, casernes de pierre, bergeries ----- */
      f({ theme: "assietta", local: true, pas: 9, n: 66, geo: () => fus([cyl(0.06, 0.08, 1.2, 6, 0, 0, 0, 0x6a5038), boite(0.14, 0.18, 0.14, 0, 1.1, 0, 0xd8442c)]),
        regle: (k2) => { const d = k2 * 9; return ville(d) > 0.1 ? null : { d, u: -4.4 }; } });
      semis("assietta", 140, 10, cairn, { g: 711, dens: 0.6, u0: 5, uw: 4, e0: 1.2, ew: 0.8 });
      semis("assietta", 55, 22, chaos, { g: 721, dens: 0.55, u0: 9, uw: 60, e0: 0.6, ew: 1.1, cols: [0xb8b4ac, 0xa09c94] });
      const fort = () => { const p = [boite(8, 4.2, 22, 0, 0, 0, 0x9c9282), boite(8.4, 0.4, 22.4, 0, 4.2, 0, 0x857c6e)];
        for (let i = 0; i < 12; i++) p.push(boite(0.9, 0.8, 1, 3.7, 4.6, -10.6 + i * 1.93, 0x9c9282));
        for (let i = 0; i < 7; i++) p.push(boite(0.12, 0.9, 0.35, 4.06, 2.2, -9 + i * 3, 0x24201c));
        p.push(cyl(3, 3.3, 6.4, 12, 0, 0, 12.5, 0x948a7a), cyl(3.3, 3.3, 0.5, 12, 0, 6.4, 12.5, 0x857c6e), boite(0.14, 2.6, 1.8, 4.07, 0, 1, 0x2c2218));
        return fus(p); };
      semis("assietta", 1300, 3, fort, { g: 731, dens: 0.85, u0: 20, uw: 22, rot: (k2, s) => face(s), e0: 1, ew: 0.15, cote: 1, famille: { bati: true } });
      const baraque = () => maison3({ l: 6.6, h: 3.4, p: 12, toit: 2, coulToit: 0x5c5450, volets: undefined, etages: [1.05] });
      semis("assietta", 520, 4, baraque, { g: 741, dens: 0.5, u0: 14, uw: 20, rot: (k2, s) => face(s), cols: [0xa89c88, 0x948a7a], famille: { bati: true }, cote: 1 });
      village("assietta", () => maison3({ l: 7, h: 5, p: 9, toit: 3, coulToit: 0x5c5450, volets: 0x7a4a30, etages: [1.05, 3.1] }), { pas: 17, n: 40, tons: [0xb4a894, 0x9c9282, 0xc4baa8] });
      troupeau("assietta", () => bete(0xd8ccb4, 0xb8a888, "cornes"), { pas: 12, n: 36, long: 700, dens: 0.35, u0: 12, uw: 30, g: 751 });
    }
    const saison = () => c.saison();

    return { eau, dansEau, relief, couleur, espece, densite, arbreOk, familles, riveFjord, niveauFjord };
  }

  return { THEMES, FONDS, montagne, CHAMPS_SOL, LAC_SOL, TULIPES, installer };
})();
