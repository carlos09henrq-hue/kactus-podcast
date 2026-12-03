/* ==========================================================
   KACTUS v5: duas seções novas (carregar ANTES do home.js)
   - Projetos: cartas numa roda que gira com a rolagem
   - Pra sua marca: cartas no centro + lista de formatos + Case do mês
   No computador as duas seções ficam presas na tela (sticky) e a
   rolagem passa as cartas. No celular viram blocos normais: as cartas
   ficam num carrossel de arrastar pro lado, e a descrição, os números
   e a lista acompanham a carta da vez.
   Números, cartas e formatos também funcionam pelo teclado (Enter/espaço).
   ========================================================== */
(function () {
  const C = window.KACTUS, { XILO, XILO_ORDEM, esc, ehDesktop, movimentoReduzido } = window.KX;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const calmo = movimentoReduzido();
  const celular = matchMedia("(max-width: 899px)").matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = t => t * t * (3 - 2 * t);
  const params = new URLSearchParams(location.search);

  /* deixa um elemento clicável usável pelo teclado */
  function botao(el, rotulo, acao) {
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    if (rotulo) el.setAttribute("aria-label", rotulo);
    el.addEventListener("click", acao);
    el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); acao(); } });
  }

  /* computador: a rolagem do trilho preso escolhe a carta da vez (lerp de 0,12);
     o laço só roda enquanto as cartas estão se mexendo */
  function cartasNaRolagem({ trilho, cartas, aoMudar, pos, lerp = .12 }) {
    const n = cartas.length;
    let alvo = 0, atual = 0, ultimoIdx = -1, rodando = false;
    const desenhar = () => {
      cartas.forEach((el, j) => pos(el, j - atual));
      const idx = Math.round(atual);
      if (idx !== ultimoIdx) { ultimoIdx = idx; aoMudar(idx, atual / Math.max(1, n - 1)); }
    };
    const loop = () => {
      const d = alvo - atual;
      if (Math.abs(d) < .0005) { if (atual !== alvo) { atual = alvo; desenhar(); } rodando = false; return; }
      atual += d * (calmo ? 1 : lerp);
      desenhar();
      requestAnimationFrame(loop);
    };
    const ler = () => {
      const r = trilho.getBoundingClientRect(), total = trilho.offsetHeight - innerHeight;
      alvo = clamp(-r.top / Math.max(1, total), 0, 1) * (n - 1);
      if (params.has("passo")) alvo = +params.get("passo");
      if (!rodando) { rodando = true; requestAnimationFrame(loop); }
    };
    addEventListener("scroll", ler, { passive: true }); addEventListener("resize", ler);
    ler(); atual = alvo; desenhar();
    return { ir: i => { const total = trilho.offsetHeight - innerHeight; scrollTo({ top: trilho.getBoundingClientRect().top + scrollY + total * i / (n - 1) + 2, behavior: calmo ? "auto" : "smooth" }); } };
  }

  /* celular: carrossel de arrastar; a carta mais perto do centro é a da vez */
  function cartasNoCarrossel({ caixa, cartas, aoMudar }) {
    caixa.classList.add("carrossel");
    let ultimoIdx = -1, pend = false;
    const atual = () => {
      const meio = caixa.scrollLeft + caixa.clientWidth / 2;
      let melhor = 0, dist = Infinity;
      cartas.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - meio); if (d < dist) { dist = d; melhor = i; } });
      return melhor;
    };
    const ver = () => { pend = false; const i = atual(); if (i !== ultimoIdx) { ultimoIdx = i; aoMudar(i, i / Math.max(1, cartas.length - 1)); } };
    caixa.addEventListener("scroll", () => { if (!pend) { pend = true; requestAnimationFrame(ver); } }, { passive: true });
    ver();
    return { ir: i => { const c = cartas[i]; caixa.scrollTo({ left: c.offsetLeft - (caixa.clientWidth - c.offsetWidth) / 2, behavior: calmo ? "auto" : "smooth" }); } };
  }

  /* =================== PROJETOS: CARTAS QUE GIRAM =================== */
  const CORES = [
    { bg: "var(--couro)", tinta: "var(--pergaminho)" }, { bg: "var(--mandacaru)", tinta: "var(--pergaminho)" },
    { bg: "var(--dourado)", tinta: "var(--cafe)" }, { bg: "var(--cafe-2)", tinta: "var(--dourado-2)" },
    { bg: "var(--couro-2)", tinta: "var(--pergaminho)" }, { bg: "var(--caramelo)", tinta: "var(--cafe)" }
  ];
  const ARTE_PROJ = ["estrela", "microfone", "bandeirola", "passaro", "chapeu", "sol", "mandacaru"];

  function projetos() {
    const caixa = $("#rodaCartas"), ind = $("#rodaIndice"), trilho = $("#rodaTrilho");
    if (!caixa) return;
    const cats = C.categoriasProjetos;
    trilho.style.setProperty("--n", cats.length);
    caixa.innerHTML = cats.map((c, i) => {
      const k = CORES[i % CORES.length], projs = (C.projetos || []).filter(p => p.categoria === c.nome);
      const foto = projs.find(p => p.imagem);
      return `<article class="carta pesponto" style="--arte-bg:${k.bg};--arte-tinta:${k.tinta}">
        <div class="carta-arte"><span class="carta-num">${String(i + 1).padStart(2, "0")} / ${String(cats.length).padStart(2, "0")}</span>
          ${foto ? `<img src="${esc(foto.imagem)}" alt="">` : `<span class="enf xilo">${XILO.sol}</span><span class="xilo">${XILO[ARTE_PROJ[i % ARTE_PROJ.length]]}</span>`}</div>
        <div class="carta-corpo"><h3>${esc(c.nome)}</h3></div></article>`;
    }).join("");
    ind.innerHTML = cats.map((c, i) => `<li>${String(i + 1).padStart(2, "0")}</li>`).join("");
    const desc = $("#rodaDesc");
    const mostrarDesc = i => {
      const c = cats[i], n = (C.projetos || []).filter(p => p.categoria === c.nome).length;
      desc.classList.remove("troca"); void desc.offsetWidth; desc.classList.add("troca");
      desc.innerHTML = `<span class="num">${String(i + 1).padStart(2, "0")} / ${String(cats.length).padStart(2, "0")}</span><p>${esc(c.texto)}</p><small>${n ? n + (n === 1 ? " projeto" : " projetos") : "Cases em breve"}</small>`;
    };
    const lis = $$("li", ind), barra = $(".roda-barra"), cartas = $$(".carta", caixa);
    const aoMudar = i => {
      lis.forEach((li, j) => { li.classList.toggle("ativo", j === i); li.setAttribute("aria-current", j === i ? "true" : "false"); });
      barra && barra.style.setProperty("--p", (i + 1) / lis.length);
      mostrarDesc(i);
    };
    let ctl;
    if (celular) {
      $(".roda-texto h2").after(caixa);   // no celular: título, cartas, descrição
      ctl = cartasNoCarrossel({ caixa, cartas, aoMudar });
    } else {
      const roda = { R: 0, cx: 0, cy: 0, passo: .34 };   // cx = onde fica o centro da carta da vez
      const aro = document.createElement("i"); aro.className = "roda-aro"; caixa.prepend(aro);
      const medirRoda = () => {
        const w = caixa.clientWidth, h = caixa.clientHeight;
        roda.R = Math.max(620, h * .85); roda.cx = w * .5; roda.cy = h * .5;
        Object.assign(aro.style, { width: roda.R * 2 + "px", height: roda.R * 2 + "px", left: (roda.cx - 200 - 26) + "px", top: (roda.cy - roda.R) + "px" });
      };
      medirRoda(); addEventListener("resize", medirRoda);
      ctl = cartasNaRolagem({
        trilho, cartas,
        pos: (el, off) => { // roda em círculo: o centro fica à direita; a carta da vez fica reta no meio, as outras sobem e descem pelo arco
          const R = roda.R, th = off * roda.passo, a = Math.abs(off);
          const x = roda.cx + R - R * Math.cos(th), y = roda.cy + R * Math.sin(th);
          const s = 1 - Math.min(a, 2.2) * .07, o = a < 1.9 ? 1 : clamp((2.7 - a) / .8, 0, 1);
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(-th * 180 / Math.PI).toFixed(2)}deg) scale(${s.toFixed(3)})`;
          el.style.opacity = o.toFixed(3);
          el.style.zIndex = 100 - Math.round(a * 10);
          el.style.setProperty("--sombra", Math.min(.45, a * .2).toFixed(2));
        },
        aoMudar
      });
    }
    lis.forEach((li, i) => botao(li, cats[i].nome, () => ctl.ir(i)));
    cartas.forEach((c, i) => botao(c, cats[i].nome, () => ctl.ir(i)));
  }

  /* =================== PRA SUA MARCA: CARTAS NO CENTRO =================== */
  const FOTOS = ["apresentador-combinado-solto-700.jpg", "apresentador-explicando-solto-700.jpg", "apresentador-apontando-lado-solto-700.jpg", "apresentador-boas-vindas-solto-700.jpg", "apresentador-sentado-solto-700.jpg"];
  function marca() {
    const caixa = $("#marcaCartas"), lista = $("#marcaLista"), trilho = $("#marcaTrilho");
    if (!caixa) return;
    const ops = C.oportunidades, det = C.oportunidadesDetalhe || {};
    trilho.style.setProperty("--n", ops.length);
    const bg = ["var(--couro)", "var(--mandacaru)", "var(--couro-2)", "var(--cafe-3)", "var(--caramelo)"];
    caixa.insertAdjacentHTML("afterbegin", ops.map((o, i) => {
      const foto = i === 0 ? FOTOS[2] : null;   // a foto do apresentador só na primeira; nas outras, arte de xilogravura
      return `<div class="mcarta pesponto" style="--mc-bg:${bg[i % bg.length]}">${foto ? `<img src="assets/img/${foto}" alt="">` : `<span class="enf xilo">${XILO.sol}</span><span class="xilo">${XILO[XILO_ORDEM[(i + 1) % XILO_ORDEM.length]]}</span>`}<p class="mcarta-nome">${esc(o)}</p></div>`;
    }).join(""));
    lista.innerHTML = ops.map(o => `<li><b>${esc(o)}</b><div class="det">${(det[o] || []).map(t => `<span>${esc(t)}</span>`).join("")}</div></li>`).join("");
    const lis = $$("li", lista), conta = $("#marcaConta"), cartas = $$(".mcarta", caixa);
    const aoMudar = i => {
      lis.forEach((li, j) => { li.classList.toggle("ativo", j === i); li.setAttribute("aria-current", j === i ? "true" : "false"); });
      if (conta) conta.textContent = String(i + 1).padStart(2, "0") + " / " + String(ops.length).padStart(2, "0");
    };
    const ctl = celular
      ? cartasNoCarrossel({ caixa, cartas, aoMudar })
      : cartasNaRolagem({
        trilho, cartas, lerp: .085,
        pos: (el, off) => { // a da frente no centro; as de trás abrem em leque; a que passou sai pro lado
          let x, y, rz, s, o;
          if (off <= 0) { const k = clamp(-off, 0, 1); x = -k * 260; y = -k * 30; rz = -k * 16; s = 1 - k * .12; o = 1 - suave(clamp(k * 2.2, 0, 1)); }   // sai pro lado e some rápido (não passa por cima do texto)
          else { const m = Math.min(off, 2.4); x = (Math.round(off) % 2 ? 1 : -1) * m * 20; y = m * 6; rz = (Math.round(off) % 2 ? 7 : -7) * Math.min(off, 1.4); s = 1 - m * .05; o = off < 2.4 ? 1 : clamp(3.4 - off, 0, 1); }
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rz.toFixed(2)}deg) scale(${s.toFixed(3)})`;
          el.style.opacity = o.toFixed(3); el.style.zIndex = 100 - Math.round(off * 10);
        },
        aoMudar
      });
    lis.forEach((li, i) => botao(li, ops[i], () => ctl.ir(i)));
    if (celular) cartas.forEach((c, i) => botao(c, ops[i], () => ctl.ir(i)));
  }

  projetos(); marca();
})();
