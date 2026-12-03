/* ==========================================================
   LOGO 3D DA ABERTURA (composição: ousmaneballondor.fr)
   A logo do Kactus vira um emblema de couro de verdade, bem no
   centro da abertura:
   - laje: a silhueta da logo com espessura e quina arredondada,
     lateral de couro;
   - frente: a própria arte, com relevo tirado dela mesma
     (assets/img/logo3d/, gerado por ferramentas/logo3d.swift):
     o mascote salta pra frente, costuras, o "1" e o cacto em S
     ficam em relevo;
   - luz de estúdio quente + sombra macia na parede de trás.
   Entra "inflando" a partir da logo chapada (ou girando, se já
   estiver pronta quando a cortina sobe), balança devagar, segue o
   mouse e sobe girando quando a página desce. Só desenha quando a
   abertura está na tela.
   Usa o mesmo Three.js da tela de carregamento (já fica em cache).
   ========================================================== */
import * as THREE from "https://unpkg.com/three@0.170.0/build/three.module.min.js";

const LW = 3.3, LH = LW * 606 / 1000;     // tamanho da logo no mundo (proporção da arte)
const PROF = 0.12, BISEL = 0.045;          // espessura da laje e quina
const RELEVO = 0.3;                         // altura máxima do relevo (o mascote)
const DIST = 12;                            // distância da câmera

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const suave = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const saiCubica = t => 1 - Math.pow(1 - t, 3);
const saiVolta = t => { const c = 1.4; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const lerpF = (f, dt) => 1 - Math.pow(1 - f, dt * 60);

export async function criar({ canvas, alvo, raiz, desk }) {
  const pasta = new URL("../assets/img/", import.meta.url).href;
  const leitor = new THREE.TextureLoader();
  const textura = (nome, cor) => new Promise((ok, erro) => leitor.load(pasta + nome, t => {
    if (cor) t.colorSpace = THREE.SRGBColorSpace;
    ok(t);
  }, undefined, erro));
  const [mapa, relevo, normal, contorno] = await Promise.all([
    textura("kactus-logo-mascote.png", true),
    textura("logo3d/relevo.png"),
    textura("logo3d/normal.png"),
    fetch(pasta + "logo3d/contorno.json").then(r => { if (!r.ok) throw new Error("contorno da logo"); return r.json(); })
  ]);

  /* ---------------- render ---------------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, desk ? 2 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x000000, 0);
  mapa.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  camera.position.set(0, 0, DIST);

  /* ambiente: um estúdio pequeno com janelão quente, rebatedor frio e chão de terra
     (dá o brilho do couro sem precisar baixar HDRI) */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const estudio = new THREE.Scene();
  const descartar = [];
  const caixa = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 14), new THREE.MeshBasicMaterial({ color: 0x86725f, side: THREE.BackSide }));
  estudio.add(caixa); descartar.push(caixa);
  const janela = (w, h, x, y, z, cor, f) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(f), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); estudio.add(m); descartar.push(m);
  };
  janela(6, 4.5, -4.5, 4.5, 5, 0xffe2bd, 4.2);
  janela(4, 5, 5.5, 1, 3, 0xd9e3ff, 1.6);
  janela(10, 2.5, 0, -6, 2, 0xc79f74, 1.1);
  const env = pmrem.fromScene(estudio, 0.04).texture;
  cena.environment = env;
  descartar.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
  pmrem.dispose();

  const chave = new THREE.DirectionalLight(0xfff0dc, 2.3);
  chave.position.set(-3.5, 4.5, 6);
  const contra = new THREE.DirectionalLight(0xc9d8ff, 1.2);
  contra.position.set(4, 1.5, -3);
  const ceu = new THREE.HemisphereLight(0xfff3e0, 0x6b4a33, 0.35);
  cena.add(chave, contra, ceu);

  /* ---------------- a laje (espessura de couro) ---------------- */
  const forma = new THREE.Shape(contorno.pontos.map(([u, v]) => new THREE.Vector2((u - 0.5) * LW, (0.5 - v) * LH)));
  const geoLaje = new THREE.ExtrudeGeometry(forma, {
    depth: PROF, bevelEnabled: true, bevelThickness: BISEL, bevelSize: BISEL * 0.8, bevelSegments: 5, curveSegments: 2, steps: 1
  });
  geoLaje.translate(0, 0, -(PROF + BISEL));               // frente da laje em z = 0
  { // nas tampas, a textura cai no lugar certo da arte
    const p = geoLaje.attributes.position, uv = geoLaje.attributes.uv, g = geoLaje.groups[0];
    for (let i = g.start; i < g.start + g.count; i++) uv.setXY(i, p.getX(i) / LW + 0.5, p.getY(i) / LH + 0.5);
    uv.needsUpdate = true;
  }
  const matTampa = new THREE.MeshStandardMaterial({ map: mapa, normalMap: normal, roughness: 0.62, metalness: 0, alphaTest: 0.5 });
  const matLado = new THREE.MeshStandardMaterial({ color: 0x5a2710, roughness: 0.55, metalness: 0, envMapIntensity: 0.9 });
  const laje = new THREE.Mesh(geoLaje, [matTampa, matLado]);

  /* ---------------- a frente em relevo ---------------- */
  const geoFrente = new THREE.PlaneGeometry(LW, LH, desk ? 360 : 220, desk ? 218 : 134);
  const matFrente = new THREE.MeshPhysicalMaterial({
    map: mapa, normalMap: normal, normalScale: new THREE.Vector2(1, 1),
    displacementMap: relevo, displacementScale: 0,
    alphaTest: 0.5, roughness: 0.56, metalness: 0,
    clearcoat: 0.2, clearcoatRoughness: 0.45, envMapIntensity: 1
  });
  const frente = new THREE.Mesh(geoFrente, matFrente);
  frente.position.z = 0.004;

  const logo = new THREE.Group();
  logo.add(laje, frente);

  /* ---------------- sombra macia na parede ---------------- */
  const sombraTex = (() => {
    const img = mapa.image, w = 512, h = Math.round(w * img.height / img.width), m = 110;
    const c = document.createElement("canvas"); c.width = w + m * 2; c.height = h + m * 2;
    const g = c.getContext("2d");
    if ("filter" in g) {
      g.filter = "blur(26px)";
      g.drawImage(img, m, m, w, h);
    } else { // desfoque barato pros navegadores sem filtro no canvas
      const p = document.createElement("canvas"); p.width = 48; p.height = Math.round(48 * h / w);
      p.getContext("2d").drawImage(img, 0, 0, p.width, p.height);
      g.imageSmoothingEnabled = true; g.drawImage(p, m, m, w, h);
    }
    g.filter = "none";
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return { t, larg: LW * (w + m * 2) / w, alt: LW * (w + m * 2) / w * (c.height / c.width) };
  })();
  const matSombra = new THREE.MeshBasicMaterial({ map: sombraTex.t, color: 0x3a1f0c, transparent: true, opacity: 0, depthWrite: false });
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(sombraTex.larg, sombraTex.alt), matSombra);
  sombra.renderOrder = -1;
  cena.add(sombra, logo);

  /* ---------------- enquadramento: a logo 3D cai exatamente onde está a plana ---------------- */
  const base = { x: 0, y: 0, esc: 1 };
  let W = 1, H = 1;
  function medir() {
    W = Math.max(1, raiz.clientWidth); H = Math.max(1, raiz.clientHeight);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const visH = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), visW = visH * camera.aspect;
    const ppu = W / visW;                                  // pixels por unidade em z = 0
    base.esc = (alvo.offsetWidth / ppu) / LW;              // offset* não sofrem com animações de transform
    base.x = (alvo.offsetLeft - W / 2) / ppu;              // .hero-logo é centrado com translate -50% -50%
    base.y = -(alvo.offsetTop - H / 2) / ppu;
  }
  medir();

  /* ---------------- movimento ---------------- */
  const mouse = { x: 0, y: 0 }, alvoMouse = { x: 0, y: 0 };
  const aoMover = e => { alvoMouse.x = e.clientX / innerWidth * 2 - 1; alvoMouse.y = e.clientY / innerHeight * 2 - 1; };
  if (desk) addEventListener("pointermove", aoMover, { passive: true });

  let fase = "espera", t0 = 0, entrada = 0, deChapado = false, rol = 0;
  let rodando = false, vivo = true, visivel = true, ultimo = 0, raf = 0;

  function quadro(agora) {
    if (!vivo) return;
    if (!visivel || document.hidden || fase === "espera") { rodando = false; return; }
    const dt = Math.min(0.05, Math.max(0.001, (agora - ultimo) / 1000));
    ultimo = agora;
    const t = agora / 1000;

    if (fase === "entrando") { entrada = clamp((agora - t0) / 2100); if (entrada >= 1) fase = "viva"; }
    const e = saiCubica(entrada), amp = suave(0.3, 1, entrada);

    const r = raiz.getBoundingClientRect();
    const alvoRol = clamp(-r.top / (r.height * 0.9));
    rol += (alvoRol - rol) * lerpF(0.12, dt);
    mouse.x += (alvoMouse.x - mouse.x) * lerpF(0.06, dt);
    mouse.y += (alvoMouse.y - mouse.y) * lerpF(0.06, dt);

    const giroIni = deChapado ? 0 : -0.95, inclIni = deChapado ? 0 : 0.42, escIni = deChapado ? 1 : 0.8;
    const rotY = giroIni * (1 - e) + (Math.sin(t * 0.42) * 0.2 + mouse.x * 0.34) * amp + rol * 1.25;
    const rotX = inclIni * (1 - e) + (Math.sin(t * 0.57 + 1.3) * 0.05 + mouse.y * 0.2) * amp + rol * 0.32;
    logo.rotation.set(rotX, rotY, (1 - e) * (deChapado ? 0 : -0.1));
    const s = base.esc * (escIni + (1 - escIni) * (deChapado ? 1 : saiVolta(entrada))) * (1 - rol * 0.28);
    logo.scale.setScalar(s);
    logo.position.set(base.x, base.y + (Math.sin(t * 0.9) * 0.035 * amp + rol * 1.4) * base.esc, 0);
    matFrente.displacementScale = RELEVO * suave(deChapado ? 0 : 0.2, 1, entrada);

    const sz = 1.1;   // a parede fica mais longe: compensa a perspectiva
    sombra.position.set(logo.position.x + (0.16 - rotY * 0.22) * s, logo.position.y - 0.32 * s, -1.2);
    sombra.scale.setScalar(s * sz);
    matSombra.opacity = 0.42 * suave(0, 0.6, entrada) * (1 - rol);

    renderer.render(cena, camera);
    raf = requestAnimationFrame(quadro);
  }
  function acordar() {
    if (rodando || !vivo) return;
    rodando = true;
    ultimo = performance.now();
    raf = requestAnimationFrame(quadro);
  }

  const io = new IntersectionObserver(es => { visivel = es[0].isIntersecting; if (visivel) acordar(); });
  io.observe(raiz);
  const aoVoltar = () => { if (!document.hidden) acordar(); };
  document.addEventListener("visibilitychange", aoVoltar);
  const ro = new ResizeObserver(() => { medir(); if (fase !== "espera") renderer.render(cena, camera); });
  ro.observe(raiz);

  return {
    /* op.deChapado: a logo plana já está na tela; o 3D começa idêntico a ela e "infla" */
    entrar(op) {
      deChapado = !!(op && op.deChapado);
      medir();
      fase = "entrando"; entrada = 0; t0 = performance.now();
      acordar();
    },
    destruir() {
      vivo = false; cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      removeEventListener("pointermove", aoMover);
      document.removeEventListener("visibilitychange", aoVoltar);
      [geoLaje, geoFrente, sombra.geometry].forEach(g => g.dispose());
      [matTampa, matLado, matFrente, matSombra].forEach(m => m.dispose());
      [mapa, relevo, normal, sombraTex.t, env].forEach(t => t.dispose());
      renderer.dispose();
    }
  };
}
