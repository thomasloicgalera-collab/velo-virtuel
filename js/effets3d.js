"use strict";

/* =====================================================================
   (v106) Effets du monde 3D : occlusion ambiante, nuages en volume, lumière de contour, matières du décor.
   Utilisé par js/monde3d.js. Rien ici ne lit Three.js au chargement (il est reçu par creer*).
   ===================================================================== */
const Effets3D = (function () {

  /* ---------- Lumière de contour (« rim lighting ») sur les personnages ----------
     Un liseré clair sur les bords vus de biais, plus fort du côté du soleil : les silhouettes se détachent du décor. */
  const halo = { value: 0 };              // (v107) force du halo du soleil bas (monde3d.js)
  const rim = { uRimC: { value: null }, uRimK: { value: 1 }, uRimS: { value: null } };
  let T = null;
  function preparer(three) {
    T = three;
    if (!rim.uRimC.value) { rim.uRimC.value = new T.Color(0xfff0d6); rim.uRimS.value = new T.Vector3(0, 1, 0); }
  }
  // ajoute un traitement à une matière sans perdre celui qu'elle a déjà (et sans que deux matières différentes partagent le même programme)
  function chainer(m, cle, ajout) {
    const avant = m.onBeforeCompile, cleAvant = m.customProgramCacheKey();
    m.onBeforeCompile = function (s, r) { if (avant) avant.call(this, s, r); ajout(s); };
    m.customProgramCacheKey = () => cle + "|" + cleAvant;
    return m;
  }
  function contour(m, force) {
    const f = (force === undefined ? 1 : force).toFixed(2);
    return chainer(m, "rim" + f, (s) => {
      Object.assign(s.uniforms, rim);
      s.fragmentShader = "uniform vec3 uRimC, uRimS;\nuniform float uRimK;\n" + s.fragmentShader.replace("#include <output_fragment>", [
        "{ float rf = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);",
        "  float rs = 0.25 + 0.75 * clamp(dot(normal, uRimS) * 0.6 + 0.5, 0.0, 1.0);",
        "  outgoingLight += uRimC * (rf * rf * rf * rs * uRimK * " + f + ") * (0.22 + 0.6 * diffuseColor.rgb); }",
        "#include <output_fragment>"].join("\n"));
    });
  }

  /* ---------- Matières du décor ----------
     « bati » : pierres ou enduit sur les murs, rangs de tuiles ou d'ardoises sur les toits, salissures en bas des murs ;
     « roche » : strates et grain. Dessiné pixel par pixel, à partir de la position sur l'objet ; les détails s'effacent au loin. */
  const BRUIT = [
    "float hM(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }",
    "float bM(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(hM(i), hM(i + vec2(1.0, 0.0)), f.x), mix(hM(i + vec2(0.0, 1.0)), hM(i + 1.0), f.x), f.y); }"].join("\n");
  function matiere(m, type, opts) {
    const pied = opts && opts.pied === false ? 0 : 1;   // salissure au pied : seulement quand y = 0 est le bas de l'objet
    return chainer(m, "mat-" + type + pied, (s) => {
      s.vertexShader = "varying vec3 vMp, vMn;\n" + s.vertexShader.replace("#include <begin_vertex>", [
        "#include <begin_vertex>",
        "  vMp = position; vMn = normal;",
        "#ifdef USE_INSTANCING",
        "  vMp *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));",
        "#endif"].join("\n"));
      const corps = type === "roche" ? [
        "  float g1 = bM(mp.xz * 5.0 + mp.y * 3.0), g2 = bM(mp.xy * 17.0 + mp.z * 11.0);",
        "  float st = bM(vec2(mp.y * 9.0 + bM(mp.xz * 1.7) * 2.0, 0.5));",
        "  k = mix(1.0, (0.72 + 0.56 * g1) * (0.86 + 0.28 * g2) * (0.85 + 0.3 * st), net);",
        "  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.7, 0.95, 0.55), smoothstep(0.55, 0.75, bM(mp.xz * 2.3 + 7.0)) * max(an.y, 0.0) * 0.6);   // mousse"
      ] : [
        "  float h = an.x > an.z ? mp.z : mp.x;",
        "  if (an.y < 0.35) {                                    // mur : assises de pierres irrégulières",
        "    float rg = mp.y / 0.27; vec2 c = vec2(h / 0.52 + 0.5 * mod(floor(rg), 2.0) + 0.3 * hM(vec2(floor(rg), 3.0)), rg);",
        "    vec2 f = fract(c), fw = fwidth(c) * 1.2 + 0.02;",
        "    float joint = max(1.0 - smoothstep(0.0, fw.x + 0.05, min(f.x, 1.0 - f.x)), 1.0 - smoothstep(0.0, fw.y + 0.07, min(f.y, 1.0 - f.y)));",
        "    float pierre = 0.82 + 0.36 * hM(floor(c) + 11.0);",
        "    float enduit = (0.86 + 0.28 * bM(vec2(h, mp.y) * 1.6)) * (0.94 + 0.12 * bM(vec2(h, mp.y) * 14.0));",
        "    float nu = smoothstep(0.48, 0.66, bM(vec2(h, mp.y) * 0.8 + 5.0));          // plaques où l'enduit laisse voir la pierre",
        "    k = enduit * mix(1.0, pierre * (1.0 - 0.34 * joint), mix(0.3, 1.0, nu) * net);",
        "    k *= 1.0 - float(PIED) * 0.3 * (1.0 - smoothstep(0.0, 0.9, mp.y + 0.25 * bM(vec2(h * 3.0, 1.0))));",
        "  } else if (an.y < 0.97) {                             // toit : rangs de tuiles qui se recouvrent",
        "    float rg = mp.y / 0.17; vec2 c = vec2(h / 0.24 + 0.5 * mod(floor(rg), 2.0), rg), f = fract(c);",
        "    float ombre = 0.62 + 0.5 * smoothstep(0.0, 0.55, f.y), bord = 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.14, min(f.x, 1.0 - f.x)));",
        "    float tuile = 0.8 + 0.4 * hM(floor(c) + 23.0);",
        "    k = mix(1.0, ombre * bord * tuile * 1.04, net) * (0.9 + 0.2 * bM(mp.xz * 0.9));",
        "  } else {",
        "    k = 0.88 + 0.24 * bM(mp.xz * 7.0);",
        "  }"];
      s.fragmentShader = ["varying vec3 vMp, vMn;", "#define PIED " + pied, BRUIT, ""].join("\n") + s.fragmentShader.replace("#include <color_fragment>", [
        "#include <color_fragment>",
        "{ vec3 mp = vMp, an = abs(normalize(vMn)); float k = 1.0;",
        "  float net = 1.0 - smoothstep(25.0, 90.0, length(vViewPosition));",
        ...corps,
        "  diffuseColor.rgb *= k; }"].join("\n"));
    });
  }

  /* ---------- Occlusion ambiante et finition de l'image ----------
     La scène est dessinée dans une image intermédiaire qui garde la profondeur ; une première passe (à demi-résolution) assombrit les creux
     et les points de contact ; la seconde adoucit ce résultat, l'applique et finit l'image (un peu de contraste, de couleur et de vignettage). */
  const VS = "varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const PROF = [
    "uniform sampler2D tProf;\nuniform mat4 uProj, uInv;\nvarying vec2 vUv;",
    "vec3 posVue(vec2 uv) { float z = texture2D(tProf, uv).x; vec4 p = uInv * vec4(vec3(uv, z) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }"].join("\n");
  const FS_AO = [
    PROF, "uniform vec2 uPas;",
    "void main() {",
    "  vec3 P = posVue(vUv); float dist = -P.z;",
    "  float fondu = 1.0 - smoothstep(45.0, 85.0, dist);",
    "  if (fondu <= 0.0) { gl_FragColor = vec4(1.0); return; }",
    "  vec3 r = posVue(vUv + vec2(uPas.x, 0.0)) - P, l = P - posVue(vUv - vec2(uPas.x, 0.0));",
    "  vec3 h = posVue(vUv + vec2(0.0, uPas.y)) - P, b = P - posVue(vUv - vec2(0.0, uPas.y));",
    "  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(h.z) < abs(b.z) ? h : b));",
    "  float rayon = 0.75, rEcran = min(rayon * uProj[1][1] * 0.5 / dist, 0.12);",
    "  float a0 = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))), occ = 0.0;",
    "  for (int i = 0; i < 12; i++) {",
    "    float k = (float(i) + 0.6) / 12.0, a = a0 + float(i) * 2.39996;",
    "    vec2 o = vec2(cos(a) * uProj[0][0] / uProj[1][1], sin(a)) * rEcran * k;",
    "    vec3 v = posVue(vUv + o) - P; float d2 = dot(v, v);",
    "    occ += max(0.0, dot(N, v) / sqrt(d2 + 1e-5) - 0.12) * max(0.0, 1.0 - d2 / (rayon * rayon * 2.0));",
    "  }",
    "  gl_FragColor = vec4(vec3(1.0 - clamp(occ * 0.2, 0.0, 0.75) * fondu), 1.0);",
    "}"].join("\n");
  const FS_FIN = [
    PROF, "uniform sampler2D tImg, tAO;\nuniform vec2 uPas;\nuniform float uForce;\nuniform float uHalo;\nuniform vec3 uRimS, uRimC;",
    "void main() {",
    "  vec3 c = texture2D(tImg, vUv).rgb;",
    "  float z0 = -posVue(vUv).z, somme = 0.0, poids = 0.0;",
    "  for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) {",
    "    vec2 uv = vUv + (vec2(float(x), float(y)) - 1.5) * uPas;",
    "    float w = 1.0 / (1.0 + 40.0 * abs(-posVue(uv).z - z0) / (z0 + 0.5));",
    "    somme += texture2D(tAO, uv).r * w; poids += w;",
    "  }",
    "  c *= mix(1.0, somme / poids, uForce);",
    "  float l = dot(c, vec3(0.299, 0.587, 0.114));",
    "  c = mix(vec3(l), c, 1.1);                                    // couleurs un peu plus vives",
    "  c = mix(c, c * c * (3.0 - 2.0 * c), 0.18);                   // contraste doux, sans boucher les noirs",
    "  vec2 q = vUv - 0.5; c *= 1.0 - 0.22 * smoothstep(0.18, 0.62, dot(q, q));",
    // (v107) halo du soleil bas : l'air s'illumine au loin vers le soleil, et un voile éblouit quand le soleil est visible
    "  if (uHalo > 0.001) {",
    "    float s = max(dot(normalize(posVue(vUv)), uRimS), 0.0);",
    "    if (s > 0.3) {",
    "      float vu = 0.6;",
    "      vec4 e = uProj * vec4(uRimS, 0.0);",
    "      if (e.w > 0.0) { vec2 so = e.xy / e.w * 0.5 + 0.5;",
    "        if (so.x > 0.0 && so.x < 1.0 && so.y > 0.0 && so.y < 1.0) {",
    "          float libre = 0.0;",
    "          for (int i = 0; i < 8; i++) libre += step(400.0, -posVue(so + vec2(cos(float(i) * 0.785), sin(float(i) * 0.785)) * 0.018).z);",
    "          vu = mix(0.25, 1.0, libre / 8.0);",
    "        } }",
    "      vec3 h = uRimC * uHalo * (pow(s, 5.0) * 0.34 * smoothstep(12.0, 380.0, z0) + (pow(s, 22.0) * 0.2 + pow(s, 3.0) * 0.07) * vu);",
    "      c = 1.0 - (1.0 - c) * (1.0 - clamp(h, 0.0, 0.85));",
    "    }",
    "  }",
    "  gl_FragColor = vec4(c, 1.0);",
    "}"].join("\n");

  function creerPasse() {
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new T.Scene();
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); quad.frustumCulled = false; sc.add(quad);
    return (renderer, mat, cible) => { quad.material = mat; renderer.setRenderTarget(cible); renderer.render(sc, cam); };
  }
  function creerFinition() {
    let rtImg = null, rtAO = null, larg = 0, haut = 0, panne = false;
    const passe = creerPasse(), taille = new T.Vector2();
    const U = { tProf: { value: null }, tImg: { value: null }, tAO: { value: null }, uProj: { value: new T.Matrix4() }, uInv: { value: new T.Matrix4() }, uPas: { value: new T.Vector2() }, uForce: { value: 1 }, uHalo: halo, uRimS: rim.uRimS, uRimC: rim.uRimC };
    const mat = (fs) => new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false });
    const mAO = mat(FS_AO), mFin = mat(FS_FIN);
    function liberer() {
      if (rtImg) { rtImg.depthTexture.dispose(); rtImg.dispose(); rtAO.dispose(); rtImg = rtAO = null; }
      larg = haut = 0;
    }
    function preparerCibles(w, h, renderer) {
      liberer(); larg = w; haut = h;
      rtImg = new T.WebGLRenderTarget(w, h, { samples: renderer.capabilities.isWebGL2 ? 4 : 0, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
      // l'image intermédiaire reçoit exactement les mêmes couleurs que l'écran (déjà encodées, mélanges de transparence identiques)
      rtImg.isXRRenderTarget = true; rtImg.texture.encoding = T.sRGBEncoding; rtImg.texture.internalFormat = "RGBA8";
      rtAO = new T.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { depthBuffer: false });
    }
    return {
      liberer,
      rendre(renderer, scene, camera) {
        renderer.getDrawingBufferSize(taille);
        if (panne || !renderer.capabilities.isWebGL2 || taille.x < 2) { renderer.render(scene, camera); return; }
        if (taille.x !== larg || taille.y !== haut) preparerCibles(taille.x, taille.y, renderer);
        try {
          renderer.setRenderTarget(rtImg); renderer.render(scene, camera);
          U.uProj.value.copy(camera.projectionMatrix); U.uInv.value.copy(camera.projectionMatrixInverse);
          U.tProf.value = rtImg.depthTexture; U.tImg.value = rtImg.texture; U.tAO.value = null;
          U.uPas.value.set(2 / larg, 2 / haut);
          passe(renderer, mAO, rtAO);
          U.tAO.value = rtAO.texture; U.uPas.value.set(1 / larg, 1 / haut);
          passe(renderer, mFin, null);
        } catch (e) { panne = true; console.warn("finition de l'image désactivée", e); renderer.setRenderTarget(null); renderer.render(scene, camera); }
      }
    };
  }

  /* ---------- Nuages en volume ----------
     Chaque nuage est traversé par des rayons (épaisseur et lumière du soleil), mais une seule fois : le résultat est gardé dans une image
     panoramique du ciel (rouge : lumière reçue ; vert : opacité), recalculée par bandes quand la couverture ou le soleil changent.
     Pendant la sortie, le dôme ne fait plus que lire cette image : presque aucun coût. */
  function texBruit() {
    const n = 256, a = new Uint8Array(n * n * 4), r = new Uint8Array(n * n);
    let g = 12345;
    for (let i = 0; i < n * n; i++) { g = (g * 1103515245 + 12345) % 2147483648; r[i] = (g >> 16) & 255; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x;
      a[i * 4] = r[i]; a[i * 4 + 1] = r[((y + 17) % n) * n + ((x + 37) % n)]; a[i * 4 + 3] = 255;   // vert : la tranche suivante en hauteur (bruit continu)
    }
    const t = new T.DataTexture(a, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
    return t;
  }
  const FS_CUIRE = [
    "uniform sampler2D tB; uniform vec3 uSol; uniform float uCouv; varying vec2 vUv;",
    "float bruit(vec3 x) { vec3 p = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);",
    "  vec2 uv = p.xy + vec2(37.0, 17.0) * p.z + f.xy; vec2 rg = texture2D(tB, (uv + 0.5) / 256.0).xy; return mix(rg.x, rg.y, f.z); }",
    "float densite(vec3 p, int oct) {",
    "  float h = (p.y - 1.0) / 0.55; if (h <= 0.0 || h >= 1.0) return 0.0;",
    "  vec3 q = p * 1.55; float f = 0.0, a = 0.5;",
    "  for (int i = 0; i < 5; i++) { if (i >= oct) break; f += a * bruit(q); q = q * 2.13 + 3.1; a *= 0.5; }",
    "  float masse = bruit(p * vec3(0.45, 0.0, 0.45) + 11.0);                    // de grandes masses séparées par du ciel bleu",
    "  float profil = smoothstep(0.0, 0.12, h) * (1.0 - smoothstep(0.35, 1.0, h));   // base plate, sommet arrondi",
    "  return clamp((f * profil + (masse - 0.5) * 0.55 - mix(0.54, 0.14, uCouv)) * 3.4, 0.0, 1.0);",
    "}",
    "void main() {",
    "  float az = (vUv.x - 0.5) * 6.2831853, el = vUv.y * vUv.y, ce = sqrt(max(0.0, 1.0 - el * el));",
    "  vec3 d = vec3(sin(az) * ce, max(el, 0.004), cos(az) * ce);",
    "  float t0 = 1.0 / (d.y + 0.07), t1 = 1.55 / (d.y + 0.07);",
    "  vec3 o = vec3(0.0, 1.0 - t0 * d.y, 0.0);",
    "  float pas = (t1 - t0) / 28.0, alpha = 0.0, lum = 0.0;",
    "  float t = t0 + pas * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);",
    "  for (int i = 0; i < 28; i++) {",
    "    vec3 p = o + d * t; float den = densite(p, 5);",
    "    if (den > 0.01) {",
    "      float vers = 0.0;",
    "      for (int j = 1; j <= 4; j++) vers += densite(p + uSol * (0.07 * float(j)), 3);",
    "      float l = exp(-vers * 0.75) * 0.85 + 0.25 * smoothstep(1.0, 1.55, p.y);",
    "      float a = 1.0 - exp(-den * pas * 11.0);",
    "      lum += (1.0 - alpha) * a * l; alpha += (1.0 - alpha) * a;",
    "      if (alpha > 0.97) break;",
    "    }",
    "    t += pas;",
    "  }",
    "  gl_FragColor = vec4(alpha > 0.001 ? clamp(lum / alpha, 0.0, 1.0) : 0.0, alpha, 0.0, 1.0);",
    "}"].join("\n");
  function creerNuages(scene) {
    const passe = creerPasse(), BANDES = 24;
    const uC = { tB: { value: texBruit() }, uSol: { value: new T.Vector3(0, 1, 0) }, uCouv: { value: 0 } };
    const mCuire = new T.ShaderMaterial({ uniforms: uC, vertexShader: VS, fragmentShader: FS_CUIRE, depthTest: false, depthWrite: false });
    const U = { tN: { value: null }, uRot: { value: 0 }, uClair: { value: new T.Color(1, 1, 1) }, uOmbre: { value: new T.Color(0x8fa3bd) }, uHor: { value: new T.Color() },
      uSol: { value: new T.Vector3(0, 1, 0) }, uLueur: { value: new T.Color(0, 0, 0) }, uOpac: { value: 0 } };
    const dome = new T.Mesh(new T.SphereGeometry(950, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.ShaderMaterial({
      uniforms: U,
      vertexShader: "varying vec3 vDir;\nvoid main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: [
        "uniform sampler2D tN; uniform float uRot, uOpac; uniform vec3 uClair, uOmbre, uHor, uSol, uLueur; varying vec3 vDir;",
        "void main() {",
        "  vec3 d = normalize(vDir); float h = max(d.y, 0.0);",
        "  vec2 n = texture2D(tN, vec2(atan(d.x, d.z) / 6.2831853 + 0.5 + uRot, sqrt(h))).rg;",
        "  vec3 c = mix(uOmbre, uClair, smoothstep(0.1, 0.9, n.r));",
        "  float s = max(dot(d, uSol), 0.0);",
        "  c += uLueur * pow(s, 10.0) * (1.0 - n.g * 0.85);                 // bords argentés près du soleil",
        "  c = mix(c, uHor, exp(-h * 11.0));                                // les nuages lointains se fondent dans la brume",
        "  gl_FragColor = vec4(c, n.g * uOpac * smoothstep(0.0, 0.05, h));",
        "  #include <encodings_fragment>",
        "}"].join("\n"),
      side: T.BackSide, fog: false, depthWrite: false, transparent: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor }));
    dome.renderOrder = -9; dome.frustumCulled = false;      // dessiné juste après le ciel et avant tout le reste
    scene.add(dome);

    let cibles = null, devant = 0, bande = -1, largeur = 0, demande = null, cuit = null;
    const nouvelleCible = (w) => {
      const t = new T.WebGLRenderTarget(w, w / 3, { depthBuffer: false });
      t.texture.wrapS = T.RepeatWrapping; return t;
    };
    function cuireBande(renderer, i) {
      const c = cibles[1 - devant], w = Math.ceil(largeur / BANDES);
      c.scissorTest = true; c.scissor.set(i * w, 0, w, largeur / 3);
      const auto = renderer.autoClear; renderer.autoClear = false;
      passe(renderer, mCuire, c);
      renderer.autoClear = auto; renderer.setRenderTarget(null);
    }
    return {
      dome,
      // couleurs (gratuit, à chaque changement de météo ou de moment) ; sol et couverture (provoquent un nouveau calcul)
      regler(o) {
        const g = o.couv, nuit = o.nuit;
        U.uSol.value.copy(o.sol); U.uHor.value.copy(o.horizon);
        U.uClair.value.copy(o.soleil).lerp(new T.Color(1, 1, 1), 0.55).multiplyScalar(1.02 - 0.45 * g);
        U.uOmbre.value.copy(o.haut).lerp(o.horizon, 0.55).lerp(new T.Color(1, 1, 1), 0.12).multiplyScalar(1 - 0.4 * g);
        if (nuit) { U.uClair.value.multiplyScalar(0.09); U.uOmbre.value.multiplyScalar(0.25); }
        U.uLueur.value.copy(o.soleil).multiplyScalar(nuit ? 0.05 : 0.5 * Math.max(0, 1 - g * 1.4));
        demande = { couv: Math.round(Math.min(1, g) * 14) / 14, sol: o.sol.clone(), cle: "" };
        demande.cle = demande.couv + "|" + o.sol.x.toFixed(2) + "|" + o.sol.y.toFixed(2) + "|" + o.sol.z.toFixed(2);
      },
      // à chaque image : suit la caméra, dérive lentement, et avance le calcul d'une bande s'il y en a un en cours
      suivre(renderer, position, temps, fin) {
        dome.position.copy(position);
        U.uRot.value = temps * 0.0007;
        const w = fin ? 1536 : 768;
        if (!demande) return;
        if (!cibles || largeur !== w) {
          if (cibles) for (const c of cibles) c.dispose();
          largeur = w; cibles = [nouvelleCible(w), nouvelleCible(w)]; cuit = null; bande = -1; U.uOpac.value = 0;
        }
        if (bande < 0 && demande.cle !== cuit) { uC.uCouv.value = demande.couv; uC.uSol.value.copy(demande.sol); bande = 0; this.enCours = demande.cle; }
        if (bande >= 0) {
          const premier = cuit === null;                  // première image : tout d'un coup, ensuite une bande par image
          do { cuireBande(renderer, bande++); } while (premier && bande < BANDES);
          if (bande >= BANDES) { devant = 1 - devant; U.tN.value = cibles[devant].texture; U.uOpac.value = 0.97; cuit = this.enCours; bande = -1; }
        }
      }
    };
  }

  /* ---------- (v107) Bitume ----------
     Image de 1 m de chaussée fabriquée au démarrage : des milliers de petits cailloux enrobés, avec leur relief.
     Rouge : clarté (0,5 = inchangé) ; vert et bleu : pente du relief en x et en z, pour que la lumière du soleil accroche les grains. */
  let bitume = null;
  function texBitume() {
    if (bitume) return bitume;
    const n = 512, h = new Float32Array(n * n), c = new Float32Array(n * n).fill(0.34);
    let g = 7;
    const al = () => (g = (g * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9500; i++) {
      const cx = al() * n, cy = al() * n, ra = 1.6 + al() * al() * 4.6, teinte = 0.3 + al() * 0.42 + (al() < 0.035 ? 0.35 : 0), ap = 0.7 + al() * 0.6, ang = al() * 3.1416;
      const ca = Math.cos(ang), sa = Math.sin(ang), R = Math.ceil(ra * 1.4);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const px = Math.floor(cx) + x, py = Math.floor(cy) + y, dx = px - cx, dy = py - cy;
        const u = (dx * ca + dy * sa) / (ra * ap), v = (dy * ca - dx * sa) / (ra / ap), d2 = u * u + v * v;
        if (d2 >= 1) continue;
        const k = ((py + n) % n) * n + ((px + n) % n), z = Math.sqrt(1 - d2) * (0.45 + ra * 0.1);
        if (z > h[k]) { h[k] = z; c[k] = teinte * (0.9 + 0.2 * al()); }
      }
    }
    let moy = 0; for (let k = 0; k < n * n; k++) moy += c[k];
    moy /= n * n;
    const a = new Uint8Array(n * n * 4), oct = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = y * n + x;
      a[k * 4] = oct(0.5 + (c[k] - moy));
      a[k * 4 + 1] = oct(0.5 + (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * 0.5);
      a[k * 4 + 2] = oct(0.5 + (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * 0.5);
      a[k * 4 + 3] = 255;
    }
    bitume = new T.DataTexture(a, n, n);
    bitume.wrapS = bitume.wrapT = T.RepeatWrapping; bitume.magFilter = T.LinearFilter; bitume.minFilter = T.LinearMipmapLinearFilter;
    bitume.generateMipmaps = true; bitume.anisotropy = 8; bitume.needsUpdate = true;
    return bitume;
  }

  /* ---------- (v107) Herbe dense des bas-côtés ----------
     Des touffes de brins dans une bande qui suit le cycliste. Les rangs sont réutilisés en boucle : seuls ceux qui entrent dans la bande
     sont replacés. `place(d, cote, j)` (monde3d.js) dit où poser chaque touffe et de quelle couleur, ou null (route, eau, rocher…). */
  const H_PAS = 0.5, H_RANGS = 144, H_LARG = 9, H_ARRIERE = 14;
  function geoTouffe() {
    const pos = [], col = [], nor = [], idx = [];
    let g = 99;
    const al = () => (g = (g * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 28; i++) {
      const a = al() * 6.2832, ray = Math.sqrt(al()) * 0.36, x = Math.cos(a) * ray, z = Math.sin(a) * ray;
      const haut = 0.17 + al() * al() * 0.3, larg = 0.015 + al() * 0.014, dir = al() * 6.2832, pli = 0.05 + al() * 0.16;
      const tx = Math.cos(dir), tz = Math.sin(dir), lx = -tz * larg, lz = tx * larg, n0 = pos.length / 3;
      const mx = x + tx * pli * 0.35, mz = z + tz * pli * 0.35, my = haut * 0.62, teinte = 0.9 + al() * 0.2;
      pos.push(x - lx, -0.02, z - lz, x + lx, -0.02, z + lz, mx - lx * 0.65, my, mz - lz * 0.65, mx + lx * 0.65, my, mz + lz * 0.65, x + tx * pli, haut, z + tz * pli);
      for (const k of [0.55, 0.55, 0.9, 0.9, 1.28]) col.push(k * teinte, k * teinte, k * teinte * 0.92);
      for (let j = 0; j < 5; j++) nor.push(tx * 0.25, 0.94, tz * 0.25);
      idx.push(n0, n0 + 1, n0 + 2, n0 + 1, n0 + 3, n0 + 2, n0 + 2, n0 + 3, n0 + 4);
    }
    const G = new T.BufferGeometry();
    G.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    G.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    G.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    G.setIndex(idx);
    return G;
  }
  function creerHerbe(scene, temps) {
    const total = H_RANGS * 2 * H_LARG;
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, temps);
      s.vertexShader = "uniform float uTemps, uVent;\n" + s.vertexShader.replace("#include <begin_vertex>", [
        "#include <begin_vertex>",
        "{ vec3 o = vec3(instanceMatrix[3]); float loin = length((modelViewMatrix * vec4(o, 1.0)).xyz);",
        "  transformed.y *= 1.0 - smoothstep(38.0, 56.0, loin);                     // au loin, les brins s'effacent sans à-coup",
        "  float p = max(transformed.y, 0.0) * 3.0;",
        "  transformed.x += p * p * uVent * 0.035 * sin(uTemps * 2.1 + o.x * 0.7 + o.z * 0.45);",
        "  transformed.z += p * p * uVent * 0.025 * sin(uTemps * 1.6 + o.x * 0.35 - o.z * 0.6); }"].join("\n"));
      // les deux faces d'un brin sont éclairées comme le sol (pas de brins noirs vus de dos)
      s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", T.ShaderChunk.normal_fragment_begin.replace(/normal\s*=\s*normal\s*\*\s*faceDirection\s*;/g, ""));
    };
    mat.customProgramCacheKey = () => "herbe-dense";
    const mesh = new T.InstancedMesh(geoTouffe(), mat, total);
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(total * 3), 3);
    mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false;
    scene.add(mesh);
    const rang = new Array(H_RANGS).fill(null), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), E = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
    let cle = null;
    return {
      mesh,
      cacher() { mesh.visible = false; cle = null; },
      // cleMonde : change quand le terrain change (tout est alors replacé)
      maj(d, cleMonde, place) {
        if (cle !== cleMonde) { rang.fill(null); cle = cleMonde; }
        mesh.visible = true;
        const k0 = Math.floor((d - H_ARRIERE) / H_PAS);
        let change = false, faits = 0;
        for (let k = k0; k < k0 + H_RANGS; k++) {
          const r = ((k % H_RANGS) + H_RANGS) % H_RANGS;
          if (rang[r] === k) continue;
          rang[r] = k; change = true; faits++;
          for (let c = 0; c < 2; c++) for (let j = 0; j < H_LARG; j++) {
            const q = (r * 2 + c) * H_LARG + j, o = place(k * H_PAS, c ? 1 : -1, j);
            if (!o) M.makeScale(0, 0, 0).setPosition(0, -9999, 0);
            else { M.compose(P.set(o.x, o.y, o.z), Q.setFromAxisAngle(Y, o.rot), E.set(o.e, o.eh, o.e)); mesh.setColorAt(q, o.col); }
            mesh.setMatrixAt(q, M);
          }
        }
        if (change) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
        return faits;
      }
    };
  }

  return { preparer, contour, matiere, creerFinition, creerNuages, creerHerbe, texBitume, rim, halo };
})();
