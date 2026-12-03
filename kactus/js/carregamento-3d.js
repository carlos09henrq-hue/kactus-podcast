/* ==========================================================
   CARREGAMENTO 3D "Se achegue" (cena em Three.js)
   Referência: igloo.inc. O igloo é montado de blocos de gelo;
   aqui é o mandacaru do Kactus que se monta:
     1. rede de estrelas (as do chapéu) e a planta da obra no chão;
     2. o mandacaru é desenhado em linhas, de baixo pra cima;
     3. uma costura de luz sobe e ele fica sólido, no pôr do sol;
     4. o chapéu de couro cai na cabeça dele.
   Quem manda é o js/carregamento.js: ele passa o percentual a
   cada quadro e esta cena só desenha. Tudo anda por tempo (dt),
   e todo valor passa por suavização.
   ========================================================== */
import * as THREE from "https://unpkg.com/three@0.170.0/build/three.module.min.js";

const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mistura = (a, b, t) => a + (b - a) * t;
const lerpF = (f, dt) => 1 - Math.pow(1 - f, dt * 60);
const emInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const quique = t => { // easeOutBounce
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};
function semente(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const cor = h => new THREE.Color(h);

export function criar({ canvas, raiz, desk, congelado = null }) {
  const r = semente(1907);
  const descartaveis = [];
  const guarda = o => (descartaveis.push(o), o);

  /* ---------------- renderizador ---------------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  const DPR = Math.min(devicePixelRatio || 1, desk ? 2 : 1.5);
  renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const cena = new THREE.Scene();
  const corNevoa = cor("#5e2c15");
  cena.fog = new THREE.Fog(corNevoa, 7, 26);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  /* ---------------- céu de fim de tarde ---------------- */
  const solDir = new THREE.Vector3(-0.55, 0.12, -0.83).normalize();
  const ceu = new THREE.Mesh(guarda(new THREE.SphereGeometry(80, 32, 16)), guarda(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTopo: { value: cor("#120a07") }, uMeio: { value: cor("#2f170c") }, uHorizonte: { value: corNevoa.clone() },
      uChao: { value: cor("#140b07") }, uSol: { value: cor("#ff8a3d") }, uSolDir: { value: solDir }
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `precision mediump float;
      uniform vec3 uTopo, uMeio, uHorizonte, uChao, uSol, uSolDir; varying vec3 vDir;
      void main(){
        float h = vDir.y;
        vec3 c = mix(uHorizonte, uMeio, smoothstep(0.0, 0.18, h));
        c = mix(c, uTopo, smoothstep(0.18, 0.7, h));
        c = mix(c, uChao, smoothstep(-0.04, -0.3, h));
        float s = max(dot(normalize(vDir), uSolDir), 0.0);
        c += uSol * (pow(s, 5.0) * 0.45 + pow(s, 80.0) * 0.9) * smoothstep(-0.06, 0.04, h);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })));
  cena.add(ceu);

  /* ---------------- luz ---------------- */
  cena.add(new THREE.HemisphereLight(cor("#f2c48a"), cor("#2a170d"), 0.55));
  const sol = new THREE.DirectionalLight(cor("#ffb071"), 2.7);
  sol.position.set(-5, 6.5, 3.5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(desk ? 1024 : 512, desk ? 1024 : 512);
  Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 5, bottom: -2, near: 1, far: 20 });
  sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.02;
  cena.add(sol);
  const contra = new THREE.DirectionalLight(cor("#ff7a3a"), 2.4); // contraluz do sol baixo
  contra.position.copy(solDir).multiplyScalar(10).add(new THREE.Vector3(0, 2, 0));
  cena.add(contra);
  const fria = new THREE.DirectionalLight(cor("#7fb6c4"), 0.55);
  fria.position.set(4, 3, -2);
  cena.add(fria);

  /* ---------------- costura de luz (o corte que sobe) ---------------- */
  const corte = new THREE.Plane(new THREE.Vector3(0, -1, 0), -1);
  const uBrilho = { value: cor("#ffb45c").multiplyScalar(1.5) };
  const uCorte = { value: -1 };
  function costuraDeLuz(mat) {
    mat.clippingPlanes = [corte];
    mat.clipShadows = true;
    mat.onBeforeCompile = sh => {
      sh.uniforms.uCorte = uCorte; sh.uniforms.uBrilho = uBrilho;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vKY;")
        .replace("#include <project_vertex>", `#include <project_vertex>
          vec4 kw = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            kw = instanceMatrix * kw;
          #endif
          vKY = (modelMatrix * kw).y;`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vKY; uniform float uCorte; uniform vec3 uBrilho;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          totalEmissiveRadiance += uBrilho * pow(1.0 - smoothstep(0.0, 0.14, uCorte - vKY), 2.0);`);
    };
    return mat;
  }

  /* ---------------- mandacaru ----------------
     tubo com costelas: o raio varia com o ângulo, as cristas
     recebem espinhos e o topo é arredondado. */
  const linhasPos = [];
  const espinhos = [];
  function tubo(pts, R, costelas, segL, segR, base) {
    const curva = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, "centripetal");
    const comp = curva.getLength();
    const fr = curva.computeFrenetFrames(segL, false);
    const pos = new Float32Array((segL + 1) * segR * 3), cores = new Float32Array((segL + 1) * segR * 3), idx = [];
    const sulco = cor("#26380c"), crista = cor("#7f9c2c"), tmp = new THREE.Color();
    const capa = R * 0.95, aneis = [];
    const raio = u => {
      let rr = R * mistura(base, 1, Math.min(1, u * 5));
      const resto = comp * (1 - u);
      if (resto < capa) rr *= Math.sqrt(Math.max(0, 1 - Math.pow((capa - resto) / capa, 2)));
      return rr;
    };
    const perfil = a => 0.82 + 0.18 * Math.pow(Math.abs(Math.cos(a * costelas / 2)), 0.55);
    for (let i = 0; i <= segL; i++) {
      const u = i / segL, P = curva.getPointAt(u), N = fr.normals[i], B = fr.binormals[i], rr = raio(u);
      const anel = [];
      for (let j = 0; j < segR; j++) {
        const a = j / segR * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = perfil(a), k = (i * segR + j) * 3;
        pos[k] = P.x + rr * f * (c * N.x + s * B.x);
        pos[k + 1] = P.y + rr * f * (c * N.y + s * B.y);
        pos[k + 2] = P.z + rr * f * (c * N.z + s * B.z);
        tmp.copy(sulco).lerp(crista, Math.pow((f - 0.82) / 0.18, 1.4) * (0.85 + 0.15 * Math.sin(u * 40 + j)));
        cores[k] = tmp.r; cores[k + 1] = tmp.g; cores[k + 2] = tmp.b;
        anel.push(P.clone().addScaledVector(N, rr * f * c * 1.015).addScaledVector(B, rr * f * s * 1.015));
      }
      aneis.push(anel);
      if (i < segL) for (let j = 0; j < segR; j++) {
        const a = i * segR + j, b = i * segR + (j + 1) % segR, c = (i + 1) * segR + j, d = (i + 1) * segR + (j + 1) % segR;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(cores, 3));
    g.setIndex(idx);
    g.computeVertexNormals();

    /* linhas do desenho: anéis espaçados e as cristas */
    const passoAnel = Math.max(1, Math.round(segL / (comp / 0.22)));
    for (let i = 0; i <= segL; i += passoAnel) {
      const anel = aneis[i];
      for (let j = 0; j < segR; j += 2) { const p = anel[j], q = anel[(j + 2) % segR]; linhasPos.push(p.x, p.y, p.z, q.x, q.y, q.z); }
    }
    const passoCrista = segR / costelas;
    for (let c = 0; c < costelas; c++) {
      const j = Math.round(c * passoCrista) % segR;
      for (let i = 0; i < segL; i++) { const p = aneis[i][j], q = aneis[i + 1][j]; linhasPos.push(p.x, p.y, p.z, q.x, q.y, q.z); }
    }
    /* espinhos nas cristas, a cada ~16 cm */
    const passoE = Math.max(1, Math.round(segL / (comp / 0.16)));
    for (let c = 0; c < costelas; c++) {
      const j = Math.round(c * passoCrista) % segR;
      for (let i = 2; i < segL - 1; i += passoE) {
        const u = i / segL, P = curva.getPointAt(u), p = aneis[i][j];
        if (p.y < 0.08 || comp * (1 - u) < capa * 0.35) continue;
        const dir = p.clone().sub(P).normalize();
        espinhos.push({ p, dir, giro: r() });
      }
    }
    return g;
  }

  const sd = desk ? 1 : 0.7;
  const segR = Math.round(72 * sd);
  const geos = [
    tubo([[0, -0.4, 0], [0.03, 1.0, 0.02], [-0.03, 2.0, 0], [0, 3.05, 0]], 0.42, 9, Math.round(110 * sd), segR, 1),
    tubo([[-0.05, 1.12, 0], [-0.42, 1.14, -0.04], [-0.74, 1.32, -0.1], [-0.82, 1.75, -0.14], [-0.8, 2.38, -0.12]], 0.27, 7, Math.round(70 * sd), Math.round(segR * 0.8), 0.75),
    tubo([[0.05, 1.6, 0], [0.38, 1.6, 0.05], [0.66, 1.78, 0.14], [0.74, 2.15, 0.2], [0.72, 2.78, 0.18]], 0.25, 7, Math.round(70 * sd), Math.round(segR * 0.8), 0.75)
  ];
  const matCacto = costuraDeLuz(guarda(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0 })));
  const cacto = new THREE.Group();
  geos.forEach(g => { guarda(g); const m = new THREE.Mesh(g, matCacto); m.castShadow = true; m.receiveShadow = true; cacto.add(m); });
  cena.add(cacto);

  const geoEsp = guarda(new THREE.ConeGeometry(0.014, 0.1, 4).translate(0, 0.05, 0));
  const matEsp = costuraDeLuz(guarda(new THREE.MeshStandardMaterial({ color: cor("#f0dcae"), roughness: 0.45 })));
  const espMesh = new THREE.InstancedMesh(geoEsp, matEsp, espinhos.length * 2);
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(1, 1, 1);
    let n = 0;
    espinhos.forEach(e => {
      for (let k = 0; k < 2; k++) {
        const d = e.dir.clone().add(new THREE.Vector3((r() - 0.5) * 0.9, 0.25 + r() * 0.35, (r() - 0.5) * 0.9)).normalize();
        q.setFromUnitVectors(up, d);
        s.setScalar(0.7 + r() * 0.6);
        espMesh.setMatrixAt(n++, m.compose(e.p, q, s));
      }
    });
  }
  espMesh.castShadow = false;
  cena.add(espMesh);

  /* o desenho em linhas, que nasce de baixo pra cima */
  const uLinha = { value: -1 }, uAlphaLinha = { value: 1 };
  const corLinha = cor("#f3d29b");
  const geoLinhas = guarda(new THREE.BufferGeometry());
  geoLinhas.setAttribute("position", new THREE.Float32BufferAttribute(linhasPos, 3));
  const matLinhas = guarda(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uLinha, uCorte, uAlpha: uAlphaLinha, uCor: { value: corLinha } },
    vertexShader: `varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `precision mediump float;
      uniform float uLinha, uCorte, uAlpha; uniform vec3 uCor; varying float vY;
      void main(){
        if (vY > uLinha) discard;
        float frente = 1.0 - smoothstep(0.0, 0.4, uLinha - vY);
        float solido = smoothstep(-0.05, 0.3, uCorte - vY);
        gl_FragColor = vec4(uCor * (1.0 + 2.5 * frente), uAlpha * (0.32 + 0.9 * frente) * (1.0 - 0.9 * solido));
        #include <colorspace_fragment>
      }`
  }));
  cena.add(new THREE.LineSegments(geoLinhas, matLinhas));

  /* ---------------- chapéu de couro ----------------
     torno (lathe) com a aba virada pra cima na frente,
     como o chapéu do mascote e o de vaqueiro/cangaceiro. */
  const perfilChapeu = [[0, 0.5], [0.14, 0.495], [0.25, 0.46], [0.34, 0.39], [0.39, 0.28], [0.415, 0.15], [0.425, 0.06], [0.48, 0.04], [0.58, 0.035], [0.67, 0.05], [0.72, 0.075], [0.73, 0.05], [0.66, 0.012], [0.55, -0.005], [0.44, -0.01], [0.4, 0.02], [0.2, 0.05], [0, 0.06]];
  const levanta = (rr, frente) => { const k = Math.max(0, (rr - 0.43) / 0.3); return Math.pow(k, 1.3) * 0.36 * Math.pow(Math.max(0, frente), 1.2) + k * k * 0.05; };
  const geoChapeu = guarda(new THREE.LatheGeometry(perfilChapeu.map(([x, y]) => new THREE.Vector2(x, y)), desk ? 96 : 64));
  {
    const p = geoChapeu.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z);
      if (rr > 0.44) p.setY(i, p.getY(i) + levanta(rr, z / rr));
    }
    geoChapeu.computeVertexNormals();
  }
  const chapeu = new THREE.Group();
  const matCouro = guarda(new THREE.MeshStandardMaterial({ color: cor("#a8461a"), roughness: 0.5, side: THREE.DoubleSide }));
  const corpoChapeu = new THREE.Mesh(geoChapeu, matCouro); corpoChapeu.castShadow = true; chapeu.add(corpoChapeu);
  const faixa = new THREE.Mesh(guarda(new THREE.TorusGeometry(0.43, 0.028, 8, 64)), guarda(new THREE.MeshStandardMaterial({ color: cor("#4a1a08"), roughness: 0.6 })));
  faixa.rotation.x = Math.PI / 2; faixa.position.y = 0.09; chapeu.add(faixa);
  /* estrelas douradas na aba da frente */
  function estrela(pontas, ext, int) {
    const s = new THREE.Shape();
    for (let i = 0; i < pontas * 2; i++) { const a = i / (pontas * 2) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? int : ext; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    return guarda(new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false }));
  }
  const matOuro = guarda(new THREE.MeshStandardMaterial({ color: cor("#e4af3e"), roughness: 0.32, emissive: cor("#5a3a06"), emissiveIntensity: 0.5 }));
  const naAba = (th, rr) => {
    const P = (t, q) => new THREE.Vector3(q * Math.sin(t), 0.012 + levanta(q, Math.cos(t)), q * Math.cos(t));
    const p = P(th, rr), dT = P(th + 0.01, rr).sub(p), dR = P(th, rr + 0.01).sub(p);
    const n = new THREE.Vector3().crossVectors(dT, dR).normalize();
    if (n.z < 0) n.negate();
    return { p: p.addScaledVector(n, 0.012), n };
  };
  [[0, 0.6, 8, 0.11, 0.045], [-0.55, 0.58, 6, 0.055, 0.025], [0.55, 0.58, 6, 0.055, 0.025]].forEach(([th, rr, n, e, i]) => {
    const { p, n: nn } = naAba(th, rr);
    const m = new THREE.Mesh(estrela(n, e, i), matOuro);
    m.position.copy(p); m.lookAt(p.clone().add(nn)); chapeu.add(m);
  });
  const chapeuRepouso = new THREE.Vector3(0, 2.74, 0.02);
  chapeu.scale.setScalar(1.06);
  chapeu.position.set(0, 40, 0);
  chapeu.visible = false;
  cena.add(chapeu);

  /* ---------------- chão: terra que se revela num anel ---------------- */
  const uRaio = { value: 0 };
  const geoChao = guarda(new THREE.PlaneGeometry(70, 70, desk ? 160 : 100, desk ? 160 : 100).rotateX(-Math.PI / 2));
  {
    const p = geoChao.attributes.position, c = new Float32Array(p.count * 3);
    const terra = cor("#5f3820"), escura = cor("#2a180e"), clara = cor("#86593a"), tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z);
      const ruido = Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.5 + Math.sin(x * 4.1 + z * 3.3) * 0.25 + Math.sin(x * 9.7 - z * 7.1) * 0.12;
      const y = 0.16 * Math.exp(-d * d / 5) + ruido * 0.05 * Math.min(1, d / 2) + Math.sin(x * 0.35 + 1) * Math.cos(z * 0.3) * 0.35 * suave(4, 16, d) - 0.02;
      p.setY(i, y);
      tmp.copy(terra).lerp(escura, suave(1.5, 12, d) * 0.8 + 0.2 * (0.5 - ruido * 0.5)).lerp(clara, Math.max(0, ruido) * 0.25 * (1 - suave(2, 6, d)));
      c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b;
    }
    geoChao.setAttribute("color", new THREE.BufferAttribute(c, 3));
    geoChao.computeVertexNormals();
  }
  const matChao = guarda(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
  matChao.onBeforeCompile = sh => {
    sh.uniforms.uRaio = uRaio; sh.uniforms.uBrilho = uBrilho;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vKXZ;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 kw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          kw = instanceMatrix * kw;
        #endif
        vKXZ = (modelMatrix * kw).xz;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vKXZ; uniform float uRaio; uniform vec3 uBrilho;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float kd = uRaio - length(vKXZ);
        if (kd < 0.0) discard;
        totalEmissiveRadiance += uBrilho * 0.35 * (1.0 - smoothstep(0.0, 0.7, kd));`);
  };
  const chao = new THREE.Mesh(geoChao, matChao);
  chao.receiveShadow = true;
  cena.add(chao);

  /* pedrinhas e touceiras secas em volta, pra dar escala */
  {
    const geoPedra = guarda(new THREE.IcosahedronGeometry(1, 0));
    const pedras = new THREE.InstancedMesh(geoPedra, guarda(new THREE.MeshStandardMaterial({ color: cor("#a3876a"), roughness: 0.9, flatShading: true })), 70);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2, d = 0.9 + Math.pow(r(), 0.7) * 6;
      p.set(Math.cos(a) * d, 0.02, Math.sin(a) * d);
      const t = 0.03 + r() * r() * 0.12; s.set(t * (1 + r()), t * 0.6, t * (1 + r()));
      pedras.setMatrixAt(i, m.compose(p, q.setFromEuler(e.set(r() * 3, r() * 3, r() * 3)), s));
    }
    pedras.receiveShadow = true; pedras.castShadow = true;
    pedras.material.onBeforeCompile = matChao.onBeforeCompile;
    cena.add(pedras);
  }

  /* planta da obra: grade polar no chão, como a do igloo */
  const uGrade = { value: 0 };
  const grade = [];
  for (let k = 1; k <= 9; k++) {
    const rr = k * 0.75;
    for (let j = 0; j < 96; j++) { const a = j / 96 * Math.PI * 2, b = (j + 1) / 96 * Math.PI * 2; if (k % 3 || j % 2 === 0) grade.push(Math.cos(a) * rr, 0.03, Math.sin(a) * rr, Math.cos(b) * rr, 0.03, Math.sin(b) * rr); }
  }
  for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2; grade.push(Math.cos(a) * 0.5, 0.03, Math.sin(a) * 0.5, Math.cos(a) * 7, 0.03, Math.sin(a) * 7); }
  const geoGrade = guarda(new THREE.BufferGeometry());
  geoGrade.setAttribute("position", new THREE.Float32BufferAttribute(grade, 3));
  cena.add(new THREE.LineSegments(geoGrade, guarda(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uA: uGrade, uCor: { value: corLinha } },
    vertexShader: `varying float vD; void main(){ vD = length(position.xz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `precision mediump float; uniform float uA; uniform vec3 uCor; varying float vD;
      void main(){ gl_FragColor = vec4(uCor, uA * (1.0 - smoothstep(2.0, 7.0, vD)));
      #include <colorspace_fragment>
      }`
  }))));

  /* ---------------- rede de estrelas (plexo) ---------------- */
  const NP = desk ? 170 : 100;
  const pts = [], sem = new Float32Array(NP);
  while (pts.length < NP) {
    const a = r() * Math.PI * 2, d = 3.2 + r() * 8, y = -0.2 + Math.pow(r(), 1.3) * 7.5;
    if (d < 4 && y < 4.2) continue;
    pts.push(new THREE.Vector3(Math.cos(a) * d, y, Math.sin(a) * d));
  }
  for (let i = 0; i < NP; i++) sem[i] = r();
  const lig = [];
  pts.forEach((p, i) => {
    const viz = pts.map((q, j) => [p.distanceToSquared(q), j]).filter(([d2, j]) => j > i && d2 < 9).sort((a, b) => a[0] - b[0]).slice(0, 2);
    viz.forEach(([, j]) => lig.push(p.x, p.y, p.z, pts[j].x, pts[j].y, pts[j].z));
  });
  const plexo = new THREE.Group();
  const uPlexo = { value: 0 }, uTempo = { value: 0 };
  const geoPts = guarda(new THREE.BufferGeometry().setFromPoints(pts));
  geoPts.setAttribute("aSem", new THREE.BufferAttribute(sem, 1));
  plexo.add(new THREE.Points(geoPts, guarda(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uA: uPlexo, uT: uTempo, uDpr: { value: DPR }, uCor: { value: cor("#ffd89c") } },
    vertexShader: `attribute float aSem; uniform float uT, uDpr; varying float vBrilho;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vBrilho = 0.55 + 0.45 * sin(uT * (1.2 + aSem * 2.5) + aSem * 30.0);
        gl_PointSize = (3.0 + aSem * 6.0) * uDpr * (9.0 / -mv.z) * (0.7 + vBrilho * 0.5);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `precision mediump float; uniform float uA; uniform vec3 uCor; varying float vBrilho;
      void main(){
        vec2 c = gl_PointCoord - 0.5; float d = length(c);
        float a = smoothstep(0.5, 0.0, d); a *= a;
        float cruz = max(0.0, 1.0 - abs(c.x) * 14.0) * max(0.0, 1.0 - abs(c.y) * 2.2) + max(0.0, 1.0 - abs(c.y) * 14.0) * max(0.0, 1.0 - abs(c.x) * 2.2);
        gl_FragColor = vec4(uCor * 1.6, uA * vBrilho * (a + cruz * 0.5));
        #include <colorspace_fragment>
      }`
  }))));
  const geoLig = guarda(new THREE.BufferGeometry());
  geoLig.setAttribute("position", new THREE.Float32BufferAttribute(lig, 3));
  const matLig = guarda(new THREE.LineBasicMaterial({ color: corLinha, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
  plexo.add(new THREE.LineSegments(geoLig, matLig));
  cena.add(plexo);

  /* ---------------- etiquetas (como os números do igloo) ---------------- */
  const etiquetas = [
    { el: raiz.querySelector('[data-tag="1"]'), p: new THREE.Vector3(0.44, 1.0, 0.12), de: 0.14, fn: v => suave(0.12, 0.62, v) },
    { el: raiz.querySelector('[data-tag="2"]'), p: new THREE.Vector3(-0.8, 2.25, -0.12), de: 0.38, fn: v => suave(0.4, 0.88, v) },
    { el: raiz.querySelector('[data-tag="3"]'), p: new THREE.Vector3(0.36, 3.12, 0.1), de: 2, fn: () => 1 }
  ].filter(e => e.el);
  etiquetas.forEach(e => { e.num = e.el.querySelector("b"); e.rot = e.el.querySelector("span"); e.ult = -1; e.vis = false; e.esq = e.el.classList.contains("esq"); e.pref = e.esq; e.larg = 0; });
  const tmpV = new THREE.Vector3();

  /* ---------------- enquadramento ---------------- */
  let W = 1, H = 1, dist = 8, alvoY = 1.6, retrato = false;
  function redimensionar() {
    W = raiz.clientWidth || innerWidth; H = raiz.clientHeight || innerHeight;
    if (typeof etiquetas !== "undefined") etiquetas.forEach(e => { e.larg = 0; });
    renderer.setSize(W, H, false);
    const asp = W / H; retrato = asp < 0.85;
    cam.aspect = asp; cam.fov = retrato ? 40 : 30; cam.updateProjectionMatrix();
    const tanV = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), tanH = tanV * asp;
    dist = Math.max(4.3 / (2 * tanV * (retrato ? 0.5 : 0.62)), 2.6 / (2 * tanH * 0.74));
    alvoY = retrato ? 1.35 : 1.62;
  }
  redimensionar();

  /* mouse: a câmera acompanha de leve */
  const mouse = { x: 0, y: 0, lx: 0, ly: 0 };
  const aoMover = e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; };
  addEventListener("pointermove", aoMover, { passive: true });

  /* ---------------- quadro ---------------- */
  let v = 0, t = 0, chapeuT = -1, pousou = false, primeiro = true;
  const alvo = new THREE.Vector3();
  function quadro(dt, p, saida) {
    t += dt;
    v = congelado !== null ? p : Math.min(p, v + dt * 0.42); // se a cena chegou atrasada, ela ainda monta inteira
    uTempo.value = t;

    uPlexo.value = suave(0, 0.14, v) * (1 - 0.45 * suave(0.6, 0.95, v));
    matLig.opacity = 0.3 * uPlexo.value;
    uGrade.value = 0.34 * suave(0.02, 0.14, v) * (1 - 0.78 * suave(0.5, 0.85, v));
    uLinha.value = mistura(-0.4, 3.5, suave(0.07, 0.56, v));
    uCorte.value = mistura(-0.4, 3.55, Math.pow(suave(0.4, 0.92, v), 1.15));
    corte.constant = uCorte.value;
    uAlphaLinha.value = 1 - 0.65 * suave(0.85, 1, v);
    uRaio.value = 0.2 + 36 * Math.pow(suave(0.3, 0.9, v), 1.8);
    plexo.rotation.y = t * 0.018;

    /* chapéu: cai quando o mandacaru termina */
    if (chapeuT < 0 && v >= 0.93) { chapeuT = 0; chapeu.visible = true; }
    if (chapeuT >= 0 && !pousou) {
      chapeuT += congelado !== null ? 1 : dt;
      const u = Math.min(1, chapeuT / 1.05);
      const queda = 1 - quique(u);
      chapeu.position.set(chapeuRepouso.x, chapeuRepouso.y + queda * 3.6, chapeuRepouso.z);
      chapeu.rotation.set(-0.06 + queda * 0.5, 0.22 + (1 - emInOut(u)) * Math.PI * 1.5, 0.08 + queda * 0.4);
      if (u >= 1) pousou = true;
    }

    /* câmera: começa alta (planta da obra) e desce até a altura do olho */
    const e = emInOut(suave(0, 0.97, v));
    mouse.lx += (mouse.x - mouse.lx) * lerpF(0.05, dt);
    mouse.ly += (mouse.y - mouse.ly) * lerpF(0.05, dt);
    const az = mistura(-1.05, 0.28, e) + Math.sin(t * 0.21) * 0.05 + mouse.lx * 0.16 - saida * 0.12;
    const el = mistura(0.88, 0.16, e) + mouse.ly * 0.05 + saida * 0.06;
    const dd = dist * mistura(1.4, 1, e) * (1 - saida * 0.06);
    alvo.set(0, mistura(1.3, alvoY, e) + saida * 0.9, 0);
    cam.position.set(Math.sin(az) * Math.cos(el) * dd, alvo.y + Math.sin(el) * dd, Math.cos(az) * Math.cos(el) * dd);
    cam.lookAt(alvo);

    renderer.render(cena, cam);
    if (primeiro) { primeiro = false; raiz.classList.add("ld-3d-vivo"); }

    /* etiquetas presas no 3D */
    etiquetas.forEach((et, i) => {
      const ligada = i === 2 ? pousou : v >= et.de;
      if (ligada !== et.vis) { et.vis = ligada; et.el.classList.toggle("on", ligada); }
      if (!ligada) return;
      tmpV.copy(et.p);
      if (i === 2) tmpV.add(chapeu.position).sub(chapeuRepouso);
      tmpV.project(cam);
      const x = (tmpV.x * 0.5 + 0.5) * W, y = (-tmpV.y * 0.5 + 0.5) * H;
      /* a etiqueta vira de lado se não couber na tela */
      if (!et.larg) et.larg = et.rot.offsetWidth + (W < 600 ? 22 : 32);
      const cabeDir = x + et.larg < W - 8, cabeEsq = x - et.larg > 8;
      const esq = et.pref ? (cabeEsq || !cabeDir) : (!cabeDir && cabeEsq);
      if (esq !== et.esq) { et.esq = esq; et.el.classList.toggle("esq", esq); }
      et.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      const n = Math.round(et.fn(v) * 100);
      if (n !== et.ult) { et.ult = n; et.num.textContent = String(n).padStart(2, "0"); }
    });
  }

  function destruir() {
    removeEventListener("pointermove", aoMover);
    descartaveis.forEach(o => o.dispose && o.dispose());
    espMesh.dispose();
    renderer.dispose();
    try { renderer.forceContextLoss(); } catch (e) {}
  }

  return { quadro, redimensionar, destruir, montada: () => pousou };
}
