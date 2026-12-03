/* ==========================================================
   GRAMA: touceiras de capim desenhadas folha por folha (folha
   afinando com dobra de sombra, nervura e pendão de semente).
   Começa seca e murcha (capim da caatinga, amarelado) e
   verdeja conforme a página rola. No rodapé, capivaras pastam
   e passeiam no meio do mato (data-capivaras).
   No desktop balança com o vento e foge do cursor; no celular
   e com "reduzir movimento" fica parada e só muda de cor.
   Desempenho: cada touceira vira uma imagem pronta (sprite);
   o vento só entorta a imagem, então o quadro custa pouco.
   ========================================================== */
(function () {
  /* cores: seco = capim amarelado e murcho; verde = capim depois da chuva */
  const PAL = {
    seco:  { base: [78, 58, 24], meio: [172, 136, 64], ponta: [222, 192, 120], queimado: [132, 92, 46], nervura: [240, 218, 160], espiga: [206, 170, 104] },
    verde: { base: [16, 46, 10], meio: [48, 102, 26], ponta: [128, 182, 62], queimado: [92, 138, 42], nervura: [180, 220, 116], espiga: [160, 182, 86] }
  };
  const mistura = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const rgba = (c, a = 1, k = 1) => `rgba(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)},${a})`;
  const paleta = p => { const o = {}; for (const k in PAL.seco) o[k] = mistura(PAL.seco[k], PAL.verde[k], p); return o; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const semente = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const gauss = r => (r() + r() + r() - 1.5) / 1.5;

  let progresso = 0;
  const calcProgresso = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progresso = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  };
  const mouse = { x: -9999, y: -9999 };
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  /* ---------- uma folha: curva cúbica que afina até a ponta ---------- */
  function folha(g, f, pal, k) {
    const dir = a => [Math.sin(a), -Math.cos(a)];
    const d0 = dir(f.ang), d1 = dir(f.ang + f.curva);
    const P0 = [f.x, f.y], P1 = [f.x + d0[0] * f.L * .38, f.y + d0[1] * f.L * .38];
    const P2 = [f.x + d0[0] * f.L * .7, f.y + d0[1] * f.L * .7];
    const P3 = [P2[0] + d1[0] * f.L * .42, P2[1] + d1[1] * f.L * .42];
    const N = 14, esq = [], dirt = [], meio = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      const x = u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0];
      const y = u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1];
      const dx = 3 * u * u * (P1[0] - P0[0]) + 6 * u * t * (P2[0] - P1[0]) + 3 * t * t * (P3[0] - P2[0]);
      const dy = 3 * u * u * (P1[1] - P0[1]) + 6 * u * t * (P2[1] - P1[1]) + 3 * t * t * (P3[1] - P2[1]);
      const n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
      const w = f.larg * .5 * Math.pow(1 - t, .8) * (t < .15 ? .7 + t * 2 : 1);
      esq.push([x + nx * w, y + ny * w]); dirt.push([x - nx * w, y - ny * w]); meio.push([x, y]);
    }
    const gr = g.createLinearGradient(P0[0], P0[1], P3[0], P3[1]);
    gr.addColorStop(0, rgba(pal.base, 1, k));
    gr.addColorStop(.42, rgba(pal.meio, 1, k));
    gr.addColorStop(.82, rgba(pal.ponta, 1, k));
    gr.addColorStop(1, rgba(f.queimada ? pal.queimado : pal.ponta, 1, k * (f.queimada ? .9 : 1.04)));
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(esq[0][0], esq[0][1]);
    for (const p of esq) g.lineTo(p[0], p[1]);
    for (let i = dirt.length - 1; i >= 0; i--) g.lineTo(dirt[i][0], dirt[i][1]);
    g.closePath(); g.fill();
    // dobra: metade da folha na sombra dá volume
    g.fillStyle = "rgba(8,16,4,.2)";
    g.beginPath(); g.moveTo(meio[0][0], meio[0][1]);
    for (const p of meio) g.lineTo(p[0], p[1]);
    for (let i = dirt.length - 1; i >= 0; i--) g.lineTo(dirt[i][0], dirt[i][1]);
    g.closePath(); g.fill();
    // nervura clara
    g.strokeStyle = rgba(pal.nervura, .32 * k); g.lineWidth = Math.max(.45, f.larg * .09);
    g.beginPath(); g.moveTo(meio[1][0], meio[1][1]);
    for (let i = 2; i < N - 1; i++) g.lineTo(meio[i][0], meio[i][1]);
    g.stroke();
  }

  /* ---------- pendão de semente (como no capim da referência) ---------- */
  function espiga(g, e, pal, k) {
    const dir = a => [Math.sin(a), -Math.cos(a)];
    const d0 = dir(e.ang), d1 = dir(e.ang + e.curva);
    const P0 = [e.x, e.y], P1 = [e.x + d0[0] * e.L * .6, e.y + d0[1] * e.L * .6], P2 = [P1[0] + d1[0] * e.L * .45, P1[1] + d1[1] * e.L * .45];
    g.strokeStyle = rgba(mistura(pal.meio, pal.ponta, .4), 1, k); g.lineWidth = Math.max(.6, e.L * .008);
    g.beginPath(); g.moveTo(P0[0], P0[1]); g.quadraticCurveTo(P1[0], P1[1], P2[0], P2[1]); g.stroke();
    const n = 12;
    for (let i = 0; i < n; i++) {
      const t = .66 + .34 * i / (n - 1), u = 1 - t;
      const x = u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], y = u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1];
      const tx = 2 * u * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]), ty = 2 * u * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]);
      const a = Math.atan2(ty, tx) + (i % 2 ? .5 : -.5), comp = e.L * .045 * (1 - (t - .66) * 1.1);
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = rgba(pal.espiga, 1, k * (i % 2 ? 1 : .82));
      g.beginPath(); g.ellipse(comp * .5, 0, comp * .55, Math.max(.7, comp * .2), 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  }

  /* ---------- florzinha do mato (só no fim, quando o sertão floresce) ---------- */
  function flor(g, x, y, r, a) {
    g.strokeStyle = "rgba(60,110,30,.9)"; g.lineWidth = .8;
    g.beginPath(); g.moveTo(x, y + r * 6); g.quadraticCurveTo(x - r, y + r * 3, x, y); g.stroke();
    g.fillStyle = `rgba(250,240,222,${a})`;
    for (let k = 0; k < 5; k++) { const ang = k / 5 * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(ang) * r, y + Math.sin(ang) * r, r * .85, r * .55, ang, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = `rgba(228,175,62,${a})`; g.beginPath(); g.arc(x, y, r * .6, 0, Math.PI * 2); g.fill();
  }

  /* ---------- uma touceira pronta (sprite) ---------- */
  function touceira(seed, H, dpr, pal, op) {
    const r = semente(seed);
    const W = Math.round(H * 1.6), c = document.createElement("canvas");
    c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
    const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = W / 2, chao = H;
    const n = op.n, folhas = [];
    for (let i = 0; i < n; i++) {
      const x = cx + gauss(r) * W * .1;
      const lado = (x - cx) / (W * .1);
      const ang = gauss(r) * .42 + lado * .22;
      const curto = r();
      const L = H * lerp(.42, .98, Math.pow(r(), .7)) * (1 - Math.min(.45, Math.abs(ang) * .35));
      const arqueia = r() < .3;   // folha comprida que arqueia pra fora e cai (como na referência)
      folhas.push({
        x, y: chao + 2, ang, L: arqueia ? L * 1.05 : L,
        larg: H * lerp(.022, .045, r()) * (arqueia ? 1.25 : 1),
        curva: Math.sign(ang || (r() - .5)) * (arqueia ? lerp(.9, 2.1, r()) : lerp(.05, .55, r() * r())) * op.murcho,
        queimada: r() < op.secas, prof: r(), curto
      });
    }
    // fundo da touceira mais escuro, frente mais clara
    folhas.sort((a, b) => a.prof - b.prof);
    const espigas = [];
    for (let i = 0; i < op.espigas; i++) if (r() < .7) espigas.push({ x: cx + gauss(r) * W * .06, y: chao, ang: gauss(r) * .3, L: H * lerp(.85, 1.05, r()), curva: (r() - .5) * .5 + (op.murcho - 1) * .6 });
    // base sombreada (a touceira nasce de um tufo cheio)
    const bg = g.createRadialGradient(cx, chao, 1, cx, chao, W * .22);
    bg.addColorStop(0, rgba(pal.base, .9, .7)); bg.addColorStop(1, rgba(pal.base, 0, .7));
    g.fillStyle = bg; g.fillRect(cx - W * .25, chao - H * .14, W * .5, H * .16);
    folhas.forEach((f, i) => {
      folha(g, f, pal, op.k * lerp(.62, 1.05, f.prof));
      if (i === Math.floor(folhas.length * .55)) espigas.forEach(e => espiga(g, e, pal, op.k * .95));
    });
    if (op.flores > 0) {
      for (let i = 0; i < 2; i++) if (r() < .3) flor(g, cx + gauss(r) * W * .12, chao - H * lerp(.35, .75, r()), H * .022 + 1.4, op.flores);
    }
    return { c, W, H };
  }

  /* ---------- capivara ---------- */
  function capivara(g, cap, t, animado) {
    const L = cap.tam, h = L * .62;
    const passo = cap.estado === "andando" && animado ? Math.sin(t * .007 + cap.fase) : 0;
    g.save();
    g.translate(cap.x, cap.chao - Math.abs(passo) * 1.2);
    g.scale(cap.dir, 1);
    // sombra no chão
    g.fillStyle = "rgba(10,6,2,.35)";
    g.beginPath(); g.ellipse(L * .05, Math.abs(passo) * 1.2 + 1, L * .58, L * .07, 0, 0, Math.PI * 2); g.fill();
    // pernas
    g.fillStyle = "#3a2414";
    [[-.32, 1], [-.18, -1], [.22, -1], [.34, 1]].forEach(([px, s]) => {
      const off = passo * s * L * .035;
      g.beginPath(); g.roundRect(L * px - L * .05 + off, -h * .42, L * .1, h * .42 + Math.abs(passo) * 1.2, L * .03); g.fill();
    });
    // corpo (barril com o lombo alto atrás)
    const corpo = new Path2D();
    corpo.moveTo(-.48 * L, -.2 * h);
    corpo.bezierCurveTo(-.6 * L, -.72 * h, -.4 * L, -1.06 * h, -.06 * L, -1.02 * h);
    corpo.bezierCurveTo(.26 * L, -.99 * h, .46 * L, -.86 * h, .5 * L, -.56 * h);
    corpo.bezierCurveTo(.52 * L, -.32 * h, .42 * L, -.14 * h, .26 * L, -.12 * h);
    corpo.bezierCurveTo(0, -.08 * h, -.3 * L, -.06 * h, -.48 * L, -.2 * h);
    corpo.closePath();
    const gc = g.createLinearGradient(0, -h, 0, 0);
    gc.addColorStop(0, "#6e4627"); gc.addColorStop(.55, "#8a5c35"); gc.addColorStop(1, "#5a391f");
    g.fillStyle = gc; g.fill(corpo);
    // pelo: risquinhos no sentido do corpo
    g.save(); g.clip(corpo);
    for (const [px, py, cl] of cap.pelos) {
      g.strokeStyle = cl ? "rgba(196,140,86,.22)" : "rgba(40,22,10,.28)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(px * L, py * h); g.lineTo(px * L - L * .05, py * h + L * .012); g.stroke();
    }
    // sombra da barriga
    const gs = g.createLinearGradient(0, -.45 * h, 0, -.1 * h);
    gs.addColorStop(0, "rgba(30,15,6,0)"); gs.addColorStop(1, "rgba(30,15,6,.45)");
    g.fillStyle = gs; g.fillRect(-L, -h, L * 2, h);
    g.restore();
    // luz quente do sol nascente no lombo
    g.strokeStyle = "rgba(255,186,110,.55)"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(-.52 * L, -.45 * h);
    g.bezierCurveTo(-.58 * L, -.78 * h, -.4 * L, -1.06 * h, -.06 * L, -1.02 * h);
    g.bezierCurveTo(.26 * L, -.99 * h, .44 * L, -.88 * h, .48 * L, -.66 * h); g.stroke();
    // cabeça (gira pra baixo quando pasta)
    g.save();
    g.translate(.38 * L, -.78 * h);
    g.rotate(cap.cabeca + (cap.estado === "pastando" && animado ? Math.sin(t * .012 + cap.fase) * .04 : 0));
    const hl = L * .46, hh = h * .66;
    const cabeca = new Path2D();
    cabeca.moveTo(-.08 * hl, -.5 * hh);
    cabeca.bezierCurveTo(.28 * hl, -.72 * hh, .82 * hl, -.6 * hh, 1.0 * hl, -.22 * hh);
    cabeca.bezierCurveTo(1.08 * hl, .06 * hh, 1.0 * hl, .36 * hh, .84 * hl, .42 * hh);
    cabeca.bezierCurveTo(.5 * hl, .52 * hh, .14 * hl, .56 * hh, -.1 * hl, .42 * hh);
    cabeca.closePath();
    const gh = g.createLinearGradient(0, -.6 * hh, 0, .5 * hh);
    gh.addColorStop(0, "#7a4f2d"); gh.addColorStop(1, "#553519");
    g.fillStyle = gh; g.fill(cabeca);
    g.strokeStyle = "rgba(255,186,110,.45)"; g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(-.05 * hl, -.52 * hh); g.bezierCurveTo(.28 * hl, -.72 * hh, .8 * hl, -.6 * hh, .98 * hl, -.26 * hh); g.stroke();
    // orelha, olho, venta e boca
    g.fillStyle = "#4a2c16"; g.beginPath(); g.ellipse(.1 * hl, -.62 * hh, .09 * hl, .13 * hh, -.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#140a04"; g.beginPath(); g.arc(.42 * hl, -.3 * hh, Math.max(1, .055 * hl), 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(255,230,190,.7)"; g.beginPath(); g.arc(.43 * hl, -.33 * hh, Math.max(.4, .018 * hl), 0, Math.PI * 2); g.fill();
    g.fillStyle = "#24140a"; g.beginPath(); g.ellipse(.95 * hl, -.12 * hh, .035 * hl, .06 * hh, .3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(30,16,8,.6)"; g.lineWidth = .9;
    g.beginPath(); g.moveTo(.98 * hl, .14 * hh); g.quadraticCurveTo(.86 * hl, .26 * hh, .7 * hl, .24 * hh); g.stroke();
    g.restore();
    g.restore();
  }

  function criarCapivaras(w, H, celular) {
    const r = semente(42), lista = [];
    const n = celular ? 3 : 4;
    const base = H * (celular ? .56 : .58);
    const xs = celular ? [.24, .56, .8] : [.14, .36, .62, .84];
    for (let i = 0; i < n; i++) {
      const filhote = i === 1;
      const pelos = Array.from({ length: 70 }, () => [lerp(-.48, .44, r()), lerp(-.98, -.2, r()), r() < .3]);
      lista.push({
        x: w * xs[i], chao: H - 3, tam: base * (filhote ? .62 : lerp(.9, 1.08, r())), dir: xs[i] < .5 ? 1 : -1,   // as das pontas olham pra dentro
        estado: i % 2 ? "pastando" : "andando", cabeca: i % 2 ? .95 : .2, tempo: lerp(2, 6, r()), fase: r() * 6.28, pelos, r
      });
    }
    return lista;
  }
  function moverCapivaras(lista, w, dt) {
    for (const c of lista) {
      c.tempo -= dt;
      if (c.tempo <= 0) {
        const s = c.r();
        c.estado = s < .5 ? "pastando" : s < .8 ? "andando" : "olhando";
        c.tempo = c.estado === "pastando" ? lerp(4, 9, c.r()) : c.estado === "andando" ? lerp(3, 6, c.r()) : lerp(1.5, 3, c.r());
        if (c.estado === "andando" && c.r() < .35) c.dir *= -1;
      }
      const alvo = c.estado === "pastando" ? .95 : c.estado === "andando" ? .2 : -.08;
      c.cabeca += (alvo - c.cabeca) * Math.min(1, dt * 2.5);
      if (c.estado === "andando") {
        c.x += c.dir * c.tam * .1 * dt;
        const m = c.tam * .8;
        if (c.x < m) { c.x = m; c.dir = 1; } else if (c.x > w - m) { c.x = w - m; c.dir = -1; }
      }
    }
  }

  /* ---------- camadas de touceiras ---------- */
  const CAMADAS = [
    { k: .58, alt: [.4, .78], passo: .18, n: 20, espigas: 1 },
    { k: .84, alt: [.5, 1], passo: .24, n: 26, espigas: 2 },
    { k: 1.02, alt: [.35, 1.05], passo: .38, n: 24, espigas: 2 }
  ];
  const CAMADAS_PASTO = [   // rodapé com capivaras: capim da frente baixo, pra elas aparecerem
    { k: .6, alt: [.5, .8], passo: .2, n: 16, espigas: 1 },
    { k: .84, alt: [.36, .6], passo: .24, n: 18, espigas: 1 },
    { k: 1.02, alt: [.18, .36], passo: .14, n: 16, espigas: 0 }
  ];
  const VARIANTES = 6, PASSOS_COR = 8;

  class Grama {
    constructor(canvas, opts) {
      this.c = canvas;
      this.ctx = canvas.getContext("2d");
      this.o = Object.assign({ desktop: true, flores: false, base: 0, capivaras: false }, opts);
      this.visivel = false; this.ultimoP = -1; this.passoCor = -1; this.ultimoT = 0;
      this.redimensionar();
      new ResizeObserver(() => this.redimensionar()).observe(canvas);
      new IntersectionObserver(es => { this.visivel = es[0].isIntersecting; if (this.visivel) this.desenhar(performance.now()); }, { rootMargin: "80px" }).observe(canvas);
    }
    redimensionar() {
      const r = this.c.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.dpr = Math.min(devicePixelRatio || 1, this.o.desktop ? 2 : 1.5);
      this.w = r.width; this.h = r.height;
      this.c.width = Math.round(r.width * this.dpr); this.c.height = Math.round(r.height * this.dpr);
      const camadas = this.o.capivaras ? CAMADAS_PASTO : CAMADAS;
      const rnd = semente(Math.round(this.w) * 7 + Math.round(this.h));
      this.camadas = camadas.map((cf, ci) => {
        const inst = [], passo = cf.passo * this.h * (this.o.desktop ? 1 : 1.25);
        for (let x = -this.h * .3; x < this.w + this.h * .3; x += passo * lerp(.7, 1.3, rnd())) {
          inst.push({ x, esc: lerp(cf.alt[0], cf.alt[1], Math.pow(rnd(), .8)), flip: rnd() < .5, v: Math.floor(rnd() * VARIANTES), fase: rnd() * 6.28, empurrao: 0 });
        }
        return { cf, ci, inst, sprites: [] };
      });
      this.capis = this.o.capivaras ? criarCapivaras(this.w, this.h, !this.o.desktop) : null;
      this.passoCor = -1;
      this.desenhar(performance.now());
    }
    // refaz as touceiras quando a cor muda um degrau (seco → verde)
    preparar(p) {
      const passo = Math.round(p * PASSOS_COR);
      if (passo === this.passoCor) return;
      this.passoCor = passo;
      const q = passo / PASSOS_COR, pal = paleta(q);
      const murcho = lerp(1.6, 1, q), secas = lerp(.4, .04, q), flores = this.o.flores ? Math.max(0, (q - .7) / .3) : 0;
      for (const cam of this.camadas) {
        cam.sprites = [];
        for (let v = 0; v < VARIANTES; v++) {
          cam.sprites.push(touceira(1000 * cam.ci + v * 31 + 7, this.h, this.dpr, pal, {
            k: cam.cf.k, n: cam.cf.n, espigas: cam.cf.espigas, murcho, secas, flores: cam.ci > 0 ? flores : 0
          }));
        }
      }
      this.pal = pal;
    }
    desenhar(t) {
      if (!this.camadas) return;
      const p = Math.min(1, Math.pow(progresso, 1.7) * 1.15 + this.o.base);   // demora a verdejar: o começo fica seco
      this.preparar(p);
      const ctx = this.ctx, H = this.h, dpr = this.dpr, animado = this.o.desktop;
      const dt = this.ultimoT ? Math.min(.05, (t - this.ultimoT) / 1000) : 0; this.ultimoT = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.w, H);
      const r = this.c.getBoundingClientRect(), mx = mouse.x - r.left, my = mouse.y - r.top;
      if (this.capis && animado) moverCapivaras(this.capis, this.w, dt);
      for (const cam of this.camadas) {
        if (cam.ci === 2 && this.capis) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.capis.forEach(c => capivara(ctx, c, t, animado)); }
        for (const i of cam.inst) {
          const sp = cam.sprites[i.v]; if (!sp) continue;
          let torto = 0;
          if (animado) {
            const rajada = Math.pow(Math.max(0, Math.sin(t * .00045 - i.x * .0021)), 6) * .07;
            torto = Math.sin(t * .0011 + i.x * .006 + i.fase) * .045 + Math.sin(t * .0026 + i.x * .017) * .018 + rajada;
            const dx = i.x - mx, dy = (H - sp.H * i.esc * .5) - my, d = Math.hypot(dx, dy);
            const alvo = d < 120 ? Math.sign(dx || 1) * (1 - d / 120) * .38 : 0;
            i.empurrao += (alvo - i.empurrao) * .12;
            torto += i.empurrao;
          }
          const s = i.esc * dpr, fl = i.flip ? -1 : 1;
          ctx.setTransform(s * fl, 0, -torto * s, s, i.x * dpr, H * dpr);
          ctx.drawImage(sp.c, -sp.W / 2, -sp.H, sp.W, sp.H);
        }
        if (cam.ci === 0) { // chão de touceira atrás das camadas da frente
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const gch = ctx.createLinearGradient(0, H - 16, 0, H);
          gch.addColorStop(0, rgba(this.pal.base, 0, .8)); gch.addColorStop(1, rgba(this.pal.base, 1, .8));
          ctx.fillStyle = gch; ctx.fillRect(0, H - 16, this.w, 16);
        }
      }
      this.ultimoP = p;
    }
  }

  const instancias = [];
  let rodando = false;
  function loop(t) {
    let algum = false;
    for (const g of instancias) if (g.visivel && g.o.desktop) { g.desenhar(t); algum = true; }
    rodando = algum && !document.hidden;
    if (rodando) requestAnimationFrame(loop);
    else for (const g of instancias) g.ultimoT = 0;
  }
  function acordar() { if (!rodando && !document.hidden) { rodando = true; requestAnimationFrame(loop); } }

  let pendente = false;
  addEventListener("scroll", () => {
    calcProgresso();
    if (pendente) return; pendente = true;
    requestAnimationFrame(() => {
      pendente = false;
      for (const g of instancias) if (g.visivel && !g.o.desktop && Math.abs(g.ultimoP - progresso) > .01) g.desenhar(0);
      acordar();
    });
  }, { passive: true });
  document.addEventListener("visibilitychange", acordar);

  window.KGrama = {
    iniciar(seletor) {
      calcProgresso();
      const desktop = window.KX.ehDesktop() && !window.KX.movimentoReduzido();
      document.querySelectorAll(seletor).forEach(c => {
        instancias.push(new Grama(c, { desktop, flores: c.hasAttribute("data-flores"), capivaras: c.hasAttribute("data-capivaras"), base: parseFloat(c.dataset.base || 0) }));
      });
      acordar();
    }
  };
})();
