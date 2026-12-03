/* ==========================================================
   POEIRA: as letras surgem da poeira enquanto a página desce
   - Títulos (.mix), números e a frase do rodapé: uma nuvem de
     poeira chega com o vento, assenta no desenho das letras e a
     letra "condensa" (desfoque + limiar, como tinta assentando).
     Movimento inspirado no melon.studio; a poeira, no inacionakiti.com.
   - Frases grandes (.frase): as palavras acendem uma a uma.
   - Cabeças de seção (.cabeca): o fio desenha e o texto sobe.
   - Capa: o "Kactus" gigante e o título se montam da poeira na
     abertura, e o "Kactus" vira poeira de novo quando a página desce.
   Tudo acompanha a rolagem, indo e voltando. Com movimento reduzido
   nada disso roda e o texto aparece normal.
   No computador o efeito é o "líquido" (filtro SVG); no celular e
   no Safari, um desfoque simples, mais leve.
   ========================================================== */
(function () {
  "use strict";
  const doc = document;
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NADA = { iniciar() {}, tocar() {} };
  if (reduzido || !window.requestAnimationFrame || !("IntersectionObserver" in window)) { window.KPoeira = NADA; return; }

  const desk = matchMedia("(min-width: 900px) and (pointer: fine)").matches;
  const ua = navigator.userAgent;
  const safari = /safari/i.test(ua) && !/chrome|chromium|crios|edg|fxios|android/i.test(ua);
  let liquido = desk && !safari;
  const DPR = Math.min(window.devicePixelRatio || 1, desk ? 2 : 1.5);
  const NS = "http://www.w3.org/2000/svg";
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const suave = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerpF = (f, dt) => 1 - Math.pow(1 - f, dt * 60);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

  let tela = null, ctx = null, defs = null, io = null, W = innerWidth, H = innerHeight;
  let fontesOk = false, rodando = false, iniciado = false, ultimo = 0, seq = 0, lentos = 0;
  const itens = [];

  /* ---------------- tela da poeira + filtros ---------------- */
  function montarTela() {
    tela = doc.createElement("canvas");
    tela.className = "poeira-tela";
    tela.setAttribute("aria-hidden", "true");
    doc.body.appendChild(tela);
    ctx = tela.getContext("2d");
    const svg = doc.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    defs = doc.createElementNS(NS, "defs");
    svg.appendChild(defs);
    doc.body.appendChild(svg);
    medirTela();
  }
  function medirTela() {
    W = innerWidth; H = innerHeight;
    tela.width = Math.round(W * DPR);
    tela.height = Math.round(H * DPR);
  }

  function filtro(it) {
    if (it.fe) return it.fe;
    const f = doc.createElementNS(NS, "filter");
    f.setAttribute("id", "poeira-" + it.id);
    f.setAttribute("x", "-40%"); f.setAttribute("y", "-70%");
    f.setAttribute("width", "180%"); f.setAttribute("height", "240%");
    f.setAttribute("color-interpolation-filters", "sRGB");
    const b = doc.createElementNS(NS, "feGaussianBlur");
    b.setAttribute("in", "SourceGraphic"); b.setAttribute("stdDeviation", "0"); b.setAttribute("result", "b");
    const m = doc.createElementNS(NS, "feColorMatrix");
    m.setAttribute("in", "b"); m.setAttribute("type", "matrix");
    m.setAttribute("values", "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0");
    f.appendChild(b); f.appendChild(m); defs.appendChild(f);
    return (it.fe = { b, m, url: "url(#poeira-" + it.id + ")" });
  }

  /* ---------------- itens ---------------- */
  function registrar(el, op) {
    if (!el) return null;
    if (el.__poeira) return el.__poeira;
    const it = Object.assign({
      el, tipo: "letra", modo: "rolagem", p: 0, alvo: 0, perto: false, mudou: true,
      inicio: .97, fim: .5, nMax: desk ? 1000 : 340, rect: null,
      amostrado: false, part: null, N: 0, fs: 16, cor: "#B07040", fe: null, comFiltro: false,
      t0: 0, dur: 1600, depois: "fixo", ref: null, fimSaida: .6, inverso: false, pals: null, ops: null
    }, op || {});
    it.id = ++seq;
    el.__poeira = it;
    if (it.tipo === "letra") el.classList.add("poeira-alvo");
    if (it.tipo === "frase") { it.pals = embrulhar(el); it.ops = it.pals.map(() => ""); }
    itens.push(it);
    io.observe(el);
    aplicar(it);
    return it;
  }

  /* cada palavra da frase grande vira um <span class="fp"> (mantém <b>) */
  function embrulhar(el) {
    const tw = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), nos = [];
    while (tw.nextNode()) nos.push(tw.currentNode);
    nos.forEach(no => {
      const fr = doc.createDocumentFragment();
      no.textContent.split(/(\s+)/).forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) { fr.appendChild(doc.createTextNode(p)); return; }
        const s = doc.createElement("span"); s.className = "fp"; s.textContent = p; fr.appendChild(s);
      });
      no.parentNode.replaceChild(fr, no);
    });
    return Array.from(el.querySelectorAll(".fp"));
  }

  /* ---------------- aparência da letra para um progresso p ---------------- */
  function aplicar(it) {
    if (it.tipo === "frase") return aplicarFrase(it);
    const el = it.el, p = it.p;
    const a = suave(.05, .45, p);   // a letra aparece...
    const c = suave(.16, 1, p);     // ...e condensa
    el.style.opacity = a <= .001 ? "0" : a >= .999 ? (it.modo === "rolagem" ? "" : "1") : a.toFixed(3);
    el.style.setProperty("--poeira-mix", ((1 - c) * 100).toFixed(1) + "%");
    if (a <= .001 || c >= .985) {
      if (it.comFiltro) { el.style.filter = ""; it.comFiltro = false; }
      return;
    }
    if (liquido) {
      const fe = filtro(it), k = Math.pow(1 - c, 1.5);
      const sd = Math.min(30, it.fs * .2 * k);
      const A = 6 + 18 * c, C = .45 + 9.2 * Math.pow(c, 1.25);
      fe.b.setAttribute("stdDeviation", sd.toFixed(2));
      fe.m.setAttribute("values", "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 " + A.toFixed(3) + " " + (-C).toFixed(3));
      if (!it.comFiltro) { el.style.filter = fe.url; it.comFiltro = true; }
    } else {
      const sd = Math.min(16, it.fs * .13 * Math.pow(1 - c, 1.6));
      el.style.filter = sd < .2 ? "" : "blur(" + sd.toFixed(2) + "px)";
      it.comFiltro = sd >= .2;
    }
  }
  function aplicarFrase(it) {
    const n = it.pals.length, jan = 4, v = it.p * (n + jan);
    for (let i = 0; i < n; i++) {
      const o = .16 + .84 * clamp((v - i) / jan);
      const s = o >= .995 ? "" : o.toFixed(3);
      if (it.ops[i] !== s) { it.ops[i] = s; it.pals[i].style.opacity = s; }
    }
  }

  /* ---------------- desenho das letras → pontos de poeira ----------------
     Desenha as palavras num canvas escondido, na mesma fonte e posição
     da página, e sorteia pontos dentro do traço. As tarjas entram cheias. */
  const cv = doc.createElement("canvas");
  const g = cv.getContext("2d", { willReadFrequently: true });
  function amostrar(it) {
    it.amostrado = true;
    const el = it.el, base = el.getBoundingClientRect();
    const w = Math.ceil(base.width), h = Math.ceil(base.height);
    if (w < 4 || h < 4) { it.part = null; return; }
    const cs = getComputedStyle(el);
    it.fs = parseFloat(cs.fontSize) || 16;
    it.cor = (cs.getPropertyValue("--poeira-cor") || "").trim() || "#B07040";
    cv.width = w; cv.height = h;
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#000";
    g.textBaseline = "alphabetic";
    el.querySelectorAll("em .pal").forEach(s => {
      const bg = getComputedStyle(s).backgroundColor;
      if (!bg || bg === "transparent" || /rgba\(.*,\s*0\)$/.test(bg)) return;
      const r = s.getBoundingClientRect();
      g.fillRect(r.left - base.left, r.top - base.top, r.width, r.height);
    });
    const tw = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), rg = doc.createRange();
    while (tw.nextNode()) {
      const no = tw.currentNode, txt = no.textContent, pe = no.parentElement;
      if (!pe || !/\S/.test(txt)) continue;
      const ps = getComputedStyle(pe), fsz = parseFloat(ps.fontSize) || it.fs;
      g.font = ps.fontStyle + " " + ps.fontWeight + " " + ps.fontSize + " " + ps.fontFamily;
      if ("letterSpacing" in g) g.letterSpacing = ps.letterSpacing === "normal" ? "0px" : ps.letterSpacing;
      const re = /\S+/g; let m;
      while ((m = re.exec(txt))) {
        rg.setStart(no, m.index); rg.setEnd(no, m.index + m[0].length);
        const rs = rg.getClientRects();
        if (!rs.length) continue;
        const r = rs[0], mt = g.measureText(m[0]);
        const asc = mt.fontBoundingBoxAscent || fsz * .8, desc = mt.fontBoundingBoxDescent || fsz * .2;
        g.fillText(m[0], r.left - base.left, r.top - base.top + (r.height - asc - desc) / 2 + asc);
      }
    }
    const dados = g.getImageData(0, 0, w, h).data;
    const passo = clamp(it.fs / 26, 1.4, 4), cand = [];
    for (let y = passo * .5; y < h; y += passo) {
      const yi = y | 0;
      for (let x = passo * .5; x < w; x += passo) {
        if (dados[(yi * w + (x | 0)) * 4 + 3] > 110) cand.push(x + (Math.random() - .5) * passo, y + (Math.random() - .5) * passo);
      }
    }
    const total = cand.length >> 1, N = Math.min(it.nMax, total);
    if (!N) { it.part = null; return; }
    const idx = new Uint32Array(total);
    for (let i = 0; i < total; i++) idx[i] = i;
    for (let i = 0; i < N; i++) { const j = i + Math.floor(Math.random() * (total - i)), t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    const F = n => new Float32Array(n);
    const P = { tx: F(N), ty: F(N), ox: F(N), oy: F(N), ex: F(N), ey: F(N), atraso: F(N), tam: F(N), fase: F(N), vel: F(N), solto: new Uint8Array(N) };
    const esp = Math.max(90, it.fs * 2.4);
    for (let i = 0; i < N; i++) {
      const k = idx[i], tx = cand[k * 2], ty = cand[k * 2 + 1];
      P.tx[i] = tx; P.ty[i] = ty;
      P.ox[i] = -(.3 + Math.random() * .9) * esp + gauss() * esp * .3;   // vem da esquerda, de baixo
      P.oy[i] = (.1 + Math.random() * .6) * esp * .55 + gauss() * esp * .25;
      P.solto[i] = Math.random() < .2 ? 1 : 0;                         // parte não assenta: passa com o vento
      P.ex[i] = (.4 + Math.random() * .9) * esp;
      P.ey[i] = -(.1 + Math.random() * .5) * esp * .5;
      P.atraso[i] = Math.random() * .3 + (tx / w) * .12;               // assenta da esquerda pra direita
      P.tam[i] = (desk ? .9 : 1.1) * (.7 + Math.random() * 1.4);
      P.fase[i] = Math.random() * 6.283;
      P.vel[i] = .6 + Math.random() * 1.6;
    }
    it.N = N; it.part = P;
  }

  function desenhar(it, t) {
    const r = it.rect, P = it.part;
    if (!r || !P || r.bottom < -120 || r.top > H + 120) return;
    const p = it.p;
    if (p <= .003 || p >= .992) return;
    const some = 1 - suave(.6, .97, p);       // a poeira some quando a letra fica sólida
    if (some <= .01) return;
    const amp = it.fs * .14, inv = it.inverso ? -1 : 1, x0 = r.left, y0 = r.top, N = it.N;
    ctx.fillStyle = it.cor;
    for (let i = 0; i < N; i++) {
      const q = clamp((p - P.atraso[i]) / .6);
      if (q <= 0) continue;
      const rest = (1 - q) * (1 - q) * (1 - q), m = 1 - rest;
      const ond = rest * amp, f = t * P.vel[i] + P.fase[i];
      let x = x0 + P.tx[i] + Math.sin(f) * ond, y = y0 + P.ty[i] + Math.cos(f * .8) * ond, a;
      if (P.solto[i]) {
        x += (P.ox[i] * rest + P.ex[i] * m) * inv;
        y += (P.oy[i] * rest + P.ey[i] * m) * inv;
        a = Math.sin(q * Math.PI) * .75;
      } else {
        x += P.ox[i] * rest * inv;
        y += P.oy[i] * rest * inv;
        a = suave(0, .18, q) * (.5 + .5 * m);
      }
      a *= some;
      if (a < .03) continue;
      const s = P.tam[i] * (1 + rest * 1.6);
      ctx.globalAlpha = a > 1 ? 1 : a;
      ctx.fillRect(x - s * .5, y - s * .5, s, s);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------- laço ---------------- */
  /* modo de teste: index.html?poeira=0.5 congela todas as letras nesse ponto */
  const mT = /[?&]poeira=([\d.]+)/.exec(location.search);
  const congelado = mT ? clamp(parseFloat(mT[1])) : null;

  function quadro(agora) {
    if (passo(agora)) requestAnimationFrame(quadro);
    else { rodando = false; ctx.clearRect(0, 0, W, H); }
  }
  function passo(agora) {
    const dt = Math.min(.05, Math.max(.001, (agora - ultimo) / 1000));
    ultimo = agora;
    const t = agora / 1000;
    let vivo = false, amostrou = false, filtrando = false;

    if (congelado !== null) {
      for (let i = 0; i < itens.length; i++) {
        const it = itens[i];
        if (it.p !== congelado) { it.p = congelado; it.mudou = true; }
        it.rect = it.el.getBoundingClientRect();
        if (it.tipo === "letra" && !it.amostrado && fontesOk) amostrar(it);
      }
      for (let i = 0; i < itens.length; i++) { const it = itens[i]; if (it.mudou) { it.mudou = false; aplicar(it); } }
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < itens.length; i++) if (itens[i].part) desenhar(itens[i], t);
      return true;
    }

    // 1) leituras e progresso
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i];
      if (it.modo === "espera" || it.modo === "fixo") { it.rect = null; continue; }
      if (it.modo === "tempo") {
        const v = clamp((agora - it.t0) / it.dur), e = v * v * (3 - 2 * v);
        if (e !== it.p) { it.p = e; it.mudou = true; }
        if (v < 1) vivo = true;
        else { it.modo = it.depois; if (it.modo === "saida") it.inverso = true; it.mudou = true; }
        it.rect = it.el.getBoundingClientRect();
      } else {
        if (it.modo === "rolagem" && !it.perto) { it.rect = null; continue; }
        const r = it.rect = it.el.getBoundingClientRect();
        if (it.modo === "saida") {
          const rr = it.ref ? it.ref.getBoundingClientRect() : r;
          it.alvo = 1 - clamp(-rr.top / (H * it.fimSaida));
        } else {
          const ini = H * it.inicio, fim = H * it.fim;
          it.alvo = clamp((ini - r.top) / (ini - fim));
        }
        const ant = it.p;
        it.p += (it.alvo - it.p) * lerpF(it.tipo === "frase" ? .2 : .1, dt);
        if (Math.abs(it.alvo - it.p) < .0008) it.p = it.alvo;
        if (it.p !== ant) { it.mudou = true; vivo = true; }
      }
      if (it.tipo === "letra" && it.p > .003 && it.p < .992) {
        if (!it.amostrado && fontesOk && !amostrou) { amostrar(it); amostrou = true; }
        if (it.part && it.rect && it.rect.bottom > -120 && it.rect.top < H + 120) vivo = true;
        if (it.comFiltro) filtrando = true;
      }
    }

    // 2) escritas
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i];
      if (it.mudou) { it.mudou = false; aplicar(it); }
    }

    // 3) poeira
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < itens.length; i++) if (itens[i].part && itens[i].rect) desenhar(itens[i], t);

    // se o filtro líquido pesar demais nesta máquina, troca pelo desfoque simples
    if (liquido && filtrando && !doc.hidden) {
      lentos = dt > .034 ? lentos + 1 : Math.max(0, lentos - 1);
      if (lentos > 40) {
        liquido = false;
        itens.forEach(it => { if (it.comFiltro) { it.el.style.filter = ""; it.comFiltro = false; it.mudou = true; } });
        vivo = true;
      }
    }

    return vivo;
  }
  function acordar() {
    if (rodando || !tela) return;
    rodando = true;
    ultimo = performance.now();
    requestAnimationFrame(quadro);
  }

  /* ---------------- API ---------------- */
  function iniciar() {
    if (iniciado) return;
    iniciado = true;
    io = new IntersectionObserver(es => {
      es.forEach(e => { const it = e.target.__poeira; if (it) it.perto = e.isIntersecting; });
      acordar();
    }, { rootMargin: "25% 0px 25% 0px" });
    montarTela();

    doc.querySelectorAll(".mix").forEach(el => {
      if (el.closest(".hero")) return;           // a capa entra pela abertura (tocar)
      const t3 = el.classList.contains("t3");
      registrar(el, { inicio: .98, fim: t3 ? .62 : .5, nMax: t3 ? (desk ? 520 : 200) : (desk ? 1000 : 340) });
    });
    doc.querySelectorAll(".rodape-frase").forEach(el => registrar(el, { inicio: 1.02, fim: .62, nMax: desk ? 1100 : 380 }));
    doc.querySelectorAll(".destaques dt, .metricas-kactus-grade dt").forEach(el => registrar(el, { inicio: .96, fim: .64, nMax: desk ? 300 : 120 }));
    doc.querySelectorAll(".frase").forEach(el => registrar(el, { tipo: "frase", inicio: .9, fim: .36 }));

    const cabecas = doc.querySelectorAll(".cabeca");
    if (cabecas.length) {
      doc.body.classList.add("js-cabeca");
      const oc = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("vista"); oc.unobserve(e.target); }
      }), { rootMargin: "0px 0px -10% 0px" });
      cabecas.forEach(c => oc.observe(c));
    }

    const prontas = doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve();
    prontas.catch(() => {}).then(() => { fontesOk = true; itens.forEach(it => { it.amostrado = false; }); acordar(); });

    let rt;
    addEventListener("scroll", acordar, { passive: true });
    addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(() => { medirTela(); itens.forEach(it => { it.amostrado = false; it.part = null; }); acordar(); }, 180);
    });
    acordar();
  }

  /* entrada por tempo (abertura). op: { dur, atraso, depois: "fixo" | "saida", ref, fimSaida, nMax } */
  function tocar(el, op) {
    if (!iniciado || !el) return;
    op = op || {};
    const it = el.__poeira || registrar(el, { modo: "espera", nMax: op.nMax || (desk ? 1000 : 340) });
    if (op.nMax) it.nMax = op.nMax;
    it.dur = op.dur || 1600;
    it.t0 = performance.now() + (op.atraso || 0);
    it.depois = op.depois || "fixo";
    if (op.ref) it.ref = op.ref;
    if (op.fimSaida) it.fimSaida = op.fimSaida;
    it.inverso = false;
    it.modo = "tempo";
    acordar();
  }

  /* _passo: desenha um quadro na hora (só pra conferência visual) */
  window.KPoeira = { iniciar, tocar, _passo: () => { if (tela) passo(performance.now()); } };
})();
