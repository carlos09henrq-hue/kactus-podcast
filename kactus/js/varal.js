/* Varal de cordel no sertão.
   Cenário em camadas (assets/img/sertao/*.svg, gerado por ferramentas/sertao-svg.js) correndo em paralaxe,
   mandacarus e estacas segurando a corda, corda caindo em barriga entre eles, folhetos de papel
   balançando com a brisa (rajadas que atravessam a tela) e areia voando por cima.
   Interação: passar o mouse sopra os folhetos e diminui a esteira até parar; dá pra arrastar o varal
   (mouse ou dedo) e soltar com embalo. Com "reduzir movimento": tudo parado e a faixa rola na mão. */
(function () {
  const { XILO, XILO_ORDEM, esc, movimentoReduzido } = window.KX;
  const C = window.KACTUS;
  const NS = "http://www.w3.org/2000/svg";
  const VEL = 26;                      // px/s da esteira (calma)
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  function montar() {
    const cena = document.getElementById("varal"); if (!cena) return;
    const faixa = cena.querySelector(".varal-faixa"), trilho = document.getElementById("varalTrilho");
    const postes = cena.querySelector(".varal-postes"), canvas = cena.querySelector(".varal-areia");
    const camadas = [...cena.querySelectorAll(".varal-camada")].map(el => ({ el, v: parseFloat(el.dataset.v) || 0 }));
    const parado = movimentoReduzido();
    const lista = (C.convidados && C.convidados.length)
      ? C.convidados
      : Array.from({ length: C.convidadosExemplo || 8 }, (_, i) => ({ nome: "Nome do convidado", episodio: "00", tema: "tema do episódio", exemplo: true, arte: XILO_ORDEM[i % XILO_ORDEM.length] }));
    const capa = (g, i, copia) => {
      const arte = g.foto ? `<img src="${esc(g.foto)}" alt="" loading="lazy" draggable="false">` : (XILO[g.arte || XILO_ORDEM[i % XILO_ORDEM.length]] || XILO.sol);
      const tag = g.link ? "a" : "div";
      const extra = copia ? ' aria-hidden="true" tabindex="-1"' : ` aria-label="${esc(g.nome)}${g.tema ? ", " + esc(g.tema) : ""}"`;
      const href = g.link ? ` href="${esc(g.link)}" target="_blank" rel="noopener" draggable="false"` : "";
      return `<${tag} class="folheto"${href}${extra}>
        <div class="folheto-capa"><div class="folheto-moldura">
          <p class="folheto-titulo">${esc(g.nome)}</p>
          <div class="folheto-arte">${arte}</div>
          <p class="folheto-rodape">${g.episodio ? "ep. " + esc(g.episodio) + "<br>" : ""}${esc(g.tema || "")}</p>
        </div></div></${tag}>`;
    };

    let F = [], P = [], G = {}, cordas = [];
    let off = 0, vel = -VEL, alvoVel = -VEL, velAnt = -VEL, t = 0, foco = null;

    /* ---------- monta a geometria (de novo a cada mudança de largura) ---------- */
    function construir() {
      const vw = cena.clientWidth;
      const fw = Math.round(Math.max(140, Math.min(210, vw * .145)));
      const fh = fw * 4.25 / 3, vao = fw * .44, folga = fw * .5;
      const cordaY = Math.round(fw * .58), barriga = fw * .2;
      const chaoY = Math.round(cordaY + barriga + fh + fw * .5);
      const H = Math.round(chaoY + fw * .3);
      const segW = folga * 2 + fw * 3 + vao * 2;
      let m = 3; while (m < lista.length || (m / 3) * segW < vw * 1.15) m += 3;
      const segs = m / 3, copiaW = segs * segW, copias = parado ? 1 : 2;
      G = { vw, fw, fh, cordaY, barriga, chaoY, H, segW, segs, copiaW, copias, tile: H * 4 };
      cena.style.setProperty("--fw", fw + "px");
      cena.style.height = H + "px";
      const totalW = copiaW * copias + (parado ? fw : 0);
      faixa.style.width = totalW + "px";
      camadas.forEach(c => { c.el.style.width = (vw + G.tile + 4) + "px"; });

      // postes: um a cada 3 folhetos; o tipo e a altura repetem a cada cópia (emenda sem salto)
      P = [];
      for (let k = 0; k <= segs * copias; k++) {
        const kk = k % segs, h = hash(kk + 3);
        const tipo = (kk % 3 === 0 || h > .78) ? "mandacaru" : "estaca";
        P.push({ x: k * segW, tipo, a: cordaY + (h - .5) * fw * .1 + (tipo === "mandacaru" ? fw * .03 : 0), g: chaoY + (hash(kk + 9) - .5) * fw * .08, h, kk });
      }
      // folhetos
      F = []; let html = "";
      for (let c = 0; c < copias; c++) for (let i = 0; i < m; i++) {
        const seg = Math.floor(i / 3), j = i % 3;
        const x = c * copiaW + seg * segW + folga + fw / 2 + j * (fw + vao);
        html += capa(lista[i % lista.length], i, c > 0);
        F.push({ x, seg: c * segs + seg, base: (hash(i + 1) - .5) * 5, fase: hash(i + 7) * 6.28, th: 0, om: 0, ga: 0 });
      }
      trilho.innerHTML = html;
      [...trilho.children].forEach((el, n) => { F[n].el = el; el.style.left = (F[n].x - fw / 2) + "px"; F[n].th = F[n].base; });
      desenharPostes();
      if (parado) { posicionar(0); cena.classList.add("estatico"); }
    }

    /* ---------- mandacaru, estaca e corda em SVG ---------- */
    function el(tag, at, pai) { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (pai) pai.appendChild(e); return e; }
    function linha(pai, d, cor, w, extra = {}) { return el("path", Object.assign({ d, stroke: cor, "stroke-width": w, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, extra), pai); }
    function mandacaru(g, p) {
      const { fw } = G, x = p.x, base = p.g, topo = p.a - fw * (.42 + p.h * .14), sw = fw * .19, h = base - topo;
      el("ellipse", { cx: x + sw * .6, cy: base + 2, rx: sw * 2.6, ry: sw * .35, fill: "#140904", "fill-opacity": ".45" }, g);
      const yA = base - h * (.38 + p.h * .08), yB = base - h * (.56 + p.h * .06), bE = sw * 1.75, bD = sw * 1.55;
      const bracos = [
        `M${x},${yA} L${x - bE * .6},${yA} Q${x - bE},${yA} ${x - bE},${yA - sw * .6} L${x - bE},${topo + h * .2}`,
        `M${x},${yB} L${x + bD * .6},${yB} Q${x + bD},${yB} ${x + bD},${yB - sw * .6} L${x + bD},${topo + h * .3}`,
      ];
      const tronco = `M${x},${base} L${x},${topo + sw * .5}`;
      const todos = [[tronco, sw], [bracos[0], sw * .72], [bracos[1], sw * .72]];
      todos.forEach(([d, w]) => linha(g, d, "#46602f", w));
      todos.forEach(([d, w]) => linha(g, d, "#2b3d1f", w * .42, { transform: `translate(${w * .22} 0)` }));
      todos.forEach(([d, w]) => linha(g, d, "#86a35a", Math.max(1, w * .07), { transform: `translate(${-w * .18} 0)`, "stroke-opacity": ".7" }));
      todos.forEach(([d, w]) => linha(g, d, "#f2b674", Math.max(1.2, w * .09), { transform: `translate(${-w * .42} 0)`, "stroke-opacity": ".55" }));
      todos.forEach(([d, w]) => linha(g, d, "#f1e2b4", 1.3, { transform: `translate(${w * .5} 0)`, "stroke-dasharray": "1.4 7", "stroke-opacity": ".55" }));
      if (p.kk % 2 === 0) { // flor do mandacaru
        el("ellipse", { cx: x + 1, cy: topo + sw * .05, rx: sw * .26, ry: sw * .2, fill: "#f6efdc" }, g);
        el("circle", { cx: x + 1, cy: topo + sw * .02, r: sw * .08, fill: "#e8b84a" }, g);
      }
      return sw;
    }
    function estaca(g, p) {
      const { fw } = G, x = p.x, base = p.g, topo = p.a - fw * .17, w = fw * .085, inc = (p.h - .5) * 5;
      const grupo = el("g", { transform: `rotate(${inc} ${x} ${base})` }, g);
      el("ellipse", { cx: x + w, cy: base + 2, rx: w * 2.4, ry: w * .4, fill: "#140904", "fill-opacity": ".45" }, g);
      el("path", { d: `M${x - w / 2},${base} L${x - w / 2},${topo + w * .35} L${x + w / 2},${topo} L${x + w / 2},${base} Z`, fill: "#7a5230" }, grupo);
      el("path", { d: `M${x + w * .05},${base} L${x + w * .05},${topo + w * .18} L${x + w / 2},${topo} L${x + w / 2},${base} Z`, fill: "#4d321c" }, grupo);
      el("path", { d: `M${x - w / 2},${topo + w * .35} L${x + w / 2},${topo}`, stroke: "#d0a46a", "stroke-width": 2 }, grupo);
      for (let k = 0; k < 3; k++) linha(grupo, `M${x - w * .3 + k * w * .25},${topo + w * (1 + k)} l${(hash(k + p.kk) - .5) * 2},${(base - topo) * .55}`, "#3c2614", 1, { "stroke-opacity": ".6" });
      linha(grupo, `M${x - w / 2 + 1},${topo + w * .5} L${x - w / 2 + 1},${base}`, "#c99a5e", 1.2, { "stroke-opacity": ".5" });
      el("circle", { cx: x, cy: p.a + 2, r: Math.max(1.6, w * .14), fill: "#9a9690" }, grupo);
      // pedras no pé
      [[-1.3, .55], [1.1, .45], [.1, .38]].forEach(([dx, r]) => {
        const R = w * r * 2.2;
        el("path", { d: `M${x + dx * w - R},${base + 2} Q${x + dx * w - R * .8},${base - R * .9} ${x + dx * w},${base - R} Q${x + dx * w + R * .9},${base - R * .7} ${x + dx * w + R},${base + 2} Z`, fill: "#6b3a22" }, g);
      });
      return w;
    }
    function desenharPostes() {
      postes.innerHTML = "";
      postes.setAttribute("width", faixa.style.width.replace("px", "")); postes.setAttribute("height", G.H);
      const gP = el("g", {}, postes), gC = el("g", {}, postes), gN = el("g", {}, postes);
      const larg = P.map(p => (p.tipo === "mandacaru" ? mandacaru : estaca)(gP, p));
      // corda: sombra, corpo e torção
      cordas = [
        linha(gC, "", "#120804", 5.5, { "stroke-opacity": ".35", transform: "translate(2 4)" }),
        linha(gC, "", "#9c7442", 4),
        linha(gC, "", "#e2c38a", 2.2, { "stroke-dasharray": "5 4", "stroke-opacity": ".85" }),
      ];
      // nós de amarração por cima do poste
      P.forEach((p, k) => {
        const r = larg[k] * (p.tipo === "mandacaru" ? .55 : .6);
        for (let n = 0; n < 2; n++) linha(gN, `M${p.x - r},${p.a - 3 + n * 5} Q${p.x},${p.a + 4 + n * 5} ${p.x + r},${p.a - 3 + n * 5}`, n ? "#e2c38a" : "#9c7442", 3);
      });
    }

    /* ---------- vento ---------- */
    function vento(X) {
      const base = .34 + .18 * Math.sin(t * .23 + X * .0011);
      const fr = t - X / 260;                                   // rajada que atravessa a tela da esquerda pra direita
      const g = Math.max(0, Math.sin(fr * .55) * Math.sin(fr * .21 + 1.7));
      return base + g * g * 1.15;
    }
    const barrigaDe = k => G.barriga * (1 + .05 * Math.sin(t * .8 + k * 1.3)) + vento(P[k].x + G.segW / 2 + off) * G.fw * .025;
    function alturaCorda(x, k, bk) { const a = P[k], b = P[k + 1], u = (x - a.x) / (b.x - a.x); return a.a + (b.a - a.a) * u + bk * 4 * u * (1 - u); }

    function posicionar(dt) {
      const B = P.slice(0, -1).map((_, k) => barrigaDe(k));
      const d = B.map((bk, k) => { const a = P[k], b = P[k + 1], cx = (a.x + b.x) / 2, cy = (a.a + b.a) / 2 + bk * 2; return `${k ? "" : `M${a.x},${a.a}`} Q${cx},${cy} ${b.x},${b.a}`; }).join(" ");
      cordas.forEach(c => c.setAttribute("d", d));
      const acc = dt ? Math.max(-30000, Math.min(30000, (vel - velAnt) / dt)) : 0;
      for (const f of F) {
        const X = f.x + off, w = vento(X);
        if (dt) {
          f.om += (-8 * (f.th - f.base) - 1.5 * f.om - 30 * w + acc * .02) * dt;
          f.th += f.om * dt;
          f.ga += ((-26 * w + f.om * .4) - f.ga) * Math.min(1, dt * 3);
        }
        if (X < -G.fw * 1.5 || X > G.vw + G.fw * 1.5) continue;      // fora da tela: só a física
        const tremor = dt ? (.9 * Math.sin(t * 4.3 + f.fase) + .5 * Math.sin(t * 7.1 + f.fase * 1.7)) * (.3 + w * .5) : 0;
        const y = alturaCorda(f.x, f.seg, B[f.seg]);
        f.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0) perspective(800px) rotate(${(f.th + tremor).toFixed(2)}deg) rotateY(${f.ga.toFixed(2)}deg) rotateX(${(3 + w * 5).toFixed(2)}deg)`;
        f.el.style.setProperty("--luz", Math.min(1, Math.abs(f.ga) / 22).toFixed(2));
      }
    }

    /* ---------- areia ---------- */
    const ctx = canvas.getContext("2d");
    let graos = [], dpr = 1;
    function prepararAreia() {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(G.vw * dpr); canvas.height = Math.round(G.H * dpr);
      const n = G.vw < 700 ? 70 : 190;
      graos = Array.from({ length: n }, () => novoGrao(Math.random() * G.vw));
    }
    function novoGrao(x) {
      const fio = Math.random() < .12;
      return { x, y: G.H * (.42 + Math.pow(Math.random(), .6) * .55), s: fio ? 0 : .8 + Math.random() * 1.9, fio, l: 30 + Math.random() * 110, a: .25 + Math.random() * .45, f: Math.random() * 6.28, v: .6 + Math.random() * .8 };
    }
    function areia(dt) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, G.vw, G.H);
      for (const p of graos) {
        const w = vento(p.x);
        p.x += (40 + 120 * w) * p.v * dt;
        p.y += Math.sin(t * 1.7 + p.f) * 8 * dt - (w - .4) * 6 * dt;
        if (p.x > G.vw + 120) Object.assign(p, novoGrao(-Math.random() * 80));
        if (p.fio) {
          ctx.strokeStyle = `rgba(240,196,138,${(p.a * .6 * Math.min(1, w)).toFixed(3)})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x - p.l, p.y + 3); ctx.quadraticCurveTo(p.x - p.l / 2, p.y - 4 * Math.sin(t + p.f), p.x, p.y); ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(240,200,140,${p.a.toFixed(3)})`;
          ctx.fillRect(p.x, p.y, p.s * (1 + w), p.s);
        }
      }
    }

    /* ---------- laço ---------- */
    let rodando = false, ultimo = 0, visivel = false, dentro = false, arrastando = false, moveu = false, xAnt = 0, tAnt = 0, xMouse = -1e4, vxMouse = 0;
    function quadro(agora) {
      if (!rodando) return;
      const dt = Math.min(.05, (agora - (ultimo || agora)) / 1000); ultimo = agora; t += dt;
      velAnt = vel;
      if (foco) {
        let d = (G.vw / 2 - foco.x) - off; d = ((d % G.copiaW) + G.copiaW * 1.5) % G.copiaW - G.copiaW / 2;
        vel = d * 4; off += d * Math.min(1, dt * 4);
      } else if (!arrastando) {
        vel += (alvoVel - vel) * (1 - Math.pow(dentro ? .05 : .25, dt));
        off += vel * dt;
      }
      while (off <= -G.copiaW) off += G.copiaW;
      while (off > 0) off -= G.copiaW;
      faixa.style.transform = `translate3d(${off.toFixed(1)}px,0,0)`;
      camadas.forEach(c => { c.el.style.transform = `translate3d(${((off * c.v) % G.tile).toFixed(1)}px,0,0)`; });
      // o mouse passando sopra os folhetos
      if (Math.abs(vxMouse) > 1) {
        for (const f of F) { const dx = f.x + off - xMouse, r = G.fw * .9; if (Math.abs(dx) < r) f.om -= vxMouse * .03 * (1 - Math.abs(dx) / r); }
        vxMouse *= .5;
      }
      posicionar(dt);
      areia(dt);
      requestAnimationFrame(quadro);
    }
    function ligar() { const deve = visivel && !document.hidden; if (deve && !rodando) { rodando = true; ultimo = 0; requestAnimationFrame(quadro); } else if (!deve) rodando = false; }

    construir();
    if (parado) return;
    prepararAreia();
    posicionar(0);
    new IntersectionObserver(es => { visivel = es[0].isIntersecting; ligar(); }, { rootMargin: "120px 0px" }).observe(cena);
    document.addEventListener("visibilitychange", ligar);
    let larguraAnt = cena.clientWidth, espera;
    new ResizeObserver(() => { if (Math.abs(cena.clientWidth - larguraAnt) < 2) return; larguraAnt = cena.clientWidth; clearTimeout(espera); espera = setTimeout(() => { construir(); prepararAreia(); posicionar(0); }, 150); }).observe(cena);

    // mouse: diminui até parar e sopra os folhetos; arrastar com mouse ou dedo
    const fino = matchMedia("(pointer: fine)").matches;
    cena.addEventListener("pointerenter", e => { if (e.pointerType === "mouse" && fino) { dentro = true; alvoVel = 0; } });
    cena.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { dentro = false; alvoVel = -VEL; xMouse = -1e4; } });
    cena.addEventListener("pointermove", e => {
      const r = cena.getBoundingClientRect(), x = e.clientX - r.left, agora = performance.now();
      const dtm = Math.max(8, agora - tAnt) / 1000;
      if (xMouse > -1e3) vxMouse = vxMouse * .5 + ((x - xMouse) / dtm) * .5;
      xMouse = x; tAnt = agora;
    });
    let xIni = 0, tArr = 0;
    addEventListener("pointermove", e => {
      if (!arrastando) return;
      const agora = performance.now(), dtm = Math.max(8, agora - tArr) / 1000, dx = e.clientX - xAnt;
      xAnt = e.clientX; tArr = agora;
      off += dx; vel = vel * .6 + (dx / dtm) * .4;
      if (Math.abs(e.clientX - xIni) > 6) moveu = true;
    });
    cena.addEventListener("pointerdown", e => {
      if (e.button !== 0) return;
      arrastando = true; xIni = xAnt = e.clientX; tArr = performance.now(); moveu = false; foco = null;
      cena.classList.add("arrastando");
    });
    const soltar = () => { if (!arrastando) return; arrastando = false; cena.classList.remove("arrastando"); };
    addEventListener("pointerup", soltar); addEventListener("pointercancel", soltar);
    cena.addEventListener("click", e => { if (moveu) { e.preventDefault(); e.stopPropagation(); moveu = false; } }, true);
    cena.addEventListener("dragstart", e => e.preventDefault());
    // teclado: o folheto focado vem pro meio e a esteira espera
    trilho.addEventListener("focusin", e => { const n = [...trilho.children].indexOf(e.target.closest(".folheto")); if (n >= 0) foco = F[n]; });
    trilho.addEventListener("focusout", () => { foco = null; });
  }

  window.KVaral = { montar };
})();
