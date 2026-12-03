/* ==========================================================
   ABA 1: monta o conteúdo a partir da config e orquestra
   a entrada (carregamento → abertura). Desktop ganha rolagem
   suave, parallax nas fotos e grama animada; celular fica leve.
   ========================================================== */
(function () {
  const C = window.KACTUS, { Store, track, mixTipo, XILO, XILO_ORDEM, esc, linkWhats, brl, ehDesktop, movimentoReduzido } = window.KX;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const desktop = ehDesktop() && !movimentoReduzido();
  const AQUI = document.currentScript ? document.currentScript.src : location.href;
  document.body.classList.add("intro-js");

  /* ---------------- logo 3D da abertura (js/logo-3d.js) ----------------
     Começa a baixar já (o Three.js é o mesmo da tela de carregamento).
     Se não der (sem WebGL, sem internet, movimento reduzido), fica a
     logo plana, que já está na página. */
  let logo3d = null;
  const logoPronto = (function carregarLogo3d() {
    const canvas = $(".hero-3d"), alvo = $(".hero-logo"), raiz = $(".hero");
    if (movimentoReduzido() || !canvas || !alvo) return Promise.resolve(null);
    const modulo = import(new URL("logo-3d.js", AQUI).href);
    /* a cena só é montada quando a cortina do carregamento começa a subir:
       assim os dois 3D não disputam a placa de vídeo ao mesmo tempo */
    const livre = new Promise(ok => {
      const L = window.KCarrega;
      if (!L || L.fase !== "carga") ok(); else L.aoCobrir(ok);
    });
    return Promise.all([modulo, livre])
      .then(([m]) => m.criar({ canvas, alvo, raiz, desk: ehDesktop() }))
      .then(api => (logo3d = api))
      .catch(e => { console.warn("Logo sem 3D:", e); return null; });
  })();

  /* ---------------- conteúdo dinâmico ---------------- */
  function xilos(raiz) { $$("[data-xilo]", raiz).forEach(el => { el.innerHTML = XILO[el.dataset.xilo] || ""; }); }

  /* varal de cordel no sertão: js/varal.js */
  function montarVaral() { if (window.KVaral) window.KVaral.montar(); }

  function montarCortes() {
    if (!C.cortes || !C.cortes.length) return;
    $("#cortes").hidden = false;
    $("#cortesGrade").innerHTML = C.cortes.map(id => `
      <button class="corte" data-yt="${esc(id)}" aria-label="Assistir corte">
        <img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy">
        <span class="corte-play" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24"><path fill="currentColor" d="M8 5v14l11-7z"/></svg></span>
      </button>`).join("");
    $("#cortesGrade").addEventListener("click", e => {
      const b = e.target.closest(".corte"); if (!b || b.querySelector("iframe")) return;
      b.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1" title="Corte do Kactus" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      track("corte_play", { id: b.dataset.yt });
    });
  }

  function montarPlataformas() {
    const ok = (C.plataformas || []).filter(p => p.url);
    if (!ok.length) return;
    $("#plataformas").hidden = false;
    $("#plataformasLista").innerHTML = ok.map(p => `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.nome)}</a>`).join("");
  }

  function montarApresentador() {
    $("#nomeApresentador").textContent = C.apresentador.nome;
    $("#funcoes").innerHTML = C.apresentador.funcoes.map(f => `<li class="couro pesponto">${esc(f)}</li>`).join("");
  }

  function montarLupa() {
    const L = C.lupa1, max = Math.max(...L.crescimento.map(c => c.valor));
    $("#barras").innerHTML = L.crescimento.map(c => `
      <div class="barra">
        <span class="barra-valor" data-valor="${c.valor}">+${c.valor}%</span>
        <span class="barra-coluna couro pesponto" style="--h:${Math.round(c.valor / max * 78)}%"></span>
        <span class="barra-rede">${esc(c.rede)}</span>
      </div>`).join("");
    $("#destaques").innerHTML = L.destaques.map(d => `<div><dt>${esc(d.valor)}</dt><dd>${esc(d.rotulo)}</dd></div>`).join("");
    const itens = L.esteira.map(t => `<span class="item">${esc(t)}<span class="xilo">${XILO.estrela}</span></span>`).join("");
    $("#esteiraLupa").innerHTML = itens + itens;
    $("#fonteLupa").textContent = "Fonte: " + L.fonte;
    if (C.repriseTV) $("#vinculoReprise span").textContent = C.repriseTV;
    if (C.metricasKactus && C.metricasKactus.length) {
      $("#metricasKactus").hidden = false;
      $("#metricasKactusGrade").innerHTML = C.metricasKactus.map(m => `<dl><dt>${esc(m.valor)}</dt><dd>${esc(m.rotulo)}${m.fonte ? `<br><span class="miudo">${esc(m.fonte)}</span>` : ""}</dd></dl>`).join("");
    }
  }

  function montarProjetos() {
    $("#indiceProjetos").innerHTML = C.categoriasProjetos.map(cat => {
      const projs = (C.projetos || []).filter(p => p.categoria === cat.nome);
      const status = projs.length ? (projs.length === 1 ? "1 projeto" : projs.length + " projetos") : "cases chegando";
      const grade = projs.length ? `<div class="indice-projetos">${projs.map(p => `
        <a class="projeto" ${p.link ? `href="${esc(p.link)}" target="_blank" rel="noopener"` : ""}>
          ${p.imagem ? `<img src="${esc(p.imagem)}" alt="" loading="lazy">` : ""}
          <div><b>${esc(p.titulo)}</b><span class="miudo">${esc(p.descricao || "")}</span></div>
        </a>`).join("")}</div>` : "";
      return `<li><h3>${esc(cat.nome)}</h3><p>${esc(cat.texto)}</p><span class="indice-status">${status}</span>${grade}</li>`;
    }).join("");
  }

  function montarOportunidades() {
    $("#oportunidades").innerHTML = C.oportunidades.map(o => `<li class="couro pesponto">${esc(o)}</li>`).join("");
  }

  function montarContato() {
    const c = C.contato, links = [];
    const w = linkWhats();
    if (w) links.push(`<a class="btn verde" href="${w}" target="_blank" rel="noopener" data-evento="whatsapp_rodape">Chamar no WhatsApp</a>`);
    if (c.instagram) links.push(`<a class="btn claro" href="${esc(c.instagram)}" target="_blank" rel="noopener">Instagram</a>`);
    if (c.email) links.push(`<a class="btn vazado" href="mailto:${esc(c.email)}">${esc(c.email)}</a>`);
    links.push(`<a class="btn" href="diagnostico.html" data-ir-diagnostico>Monte sua estratégia</a>`);
    $("#contatos").innerHTML = links.join("");
    $("#creditos").textContent = C.creditos || "";
  }

  /* ---------------- carregamento → abertura ---------------- */
  function intro() {
    document.body.classList.add("intro-ok");
    if (movimentoReduzido() || !document.body.classList.contains("js-intro")) { document.body.classList.remove("js-intro"); return; }
    const ease = "cubic-bezier(.2,.7,.1,1)";
    const anim = (el, quadros, opts) => el && el.animate(quadros, Object.assign({ fill: "both", easing: ease }, opts));
    /* a logo: se o 3D já chegou, ele entra girando e "inflando";
       senão a logo plana entra e vira 3D quando ele chegar */
    const hero = $(".hero");
    anim($(".hero-logo"), [{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 1000, delay: 80, easing: "cubic-bezier(.3,1.4,.5,1)" });
    if (logo3d) { hero.classList.add("logo-3d"); logo3d.entrar(); }
    else logoPronto.then(api => { if (!api) return; hero.classList.add("logo-3d"); api.entrar({ deChapado: true }); });
    anim($(".hero-desce"), [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 1400 });
    /* o "Kactus" gigante e o título se montam da poeira (js/poeira.js);
       o "Kactus" volta a ser poeira quando a página desce */
    const P = window.KPoeira;
    if (P && P.tocar) {
      P.tocar($(".hero-marca"), { dur: 2100, atraso: 120, depois: "saida", ref: $(".hero"), fimSaida: .62, nMax: desktop ? 1800 : 650 });
      P.tocar($(".hero-titulo"), { dur: 1500, atraso: 420, nMax: desktop ? 900 : 320 });
    } else {
      [".hero-marca", ".hero-titulo"].forEach((sel, i) => anim($(sel), [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 200 + i * 250 }));
    }
    [".hero-quinta", ".hero-lead", ".hero-acoes", ".hero-lupa"].forEach((sel, i) =>
      anim($(sel), [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 800, delay: 700 + i * 120 }));
    setTimeout(() => document.body.classList.remove("js-intro"), 2200);
  }

  /* O carregamento "Se achegue" (js/carregamento.js) avisa quando a
     cortina começa a subir: aí a abertura da home roda por baixo dela.
     Sem carregamento (segunda visita na sessão), a abertura entra
     com a animação de sempre. */
  function carregar() {
    const L = window.KCarrega;
    const grama = () => window.KGrama && window.KGrama.iniciar(".grama");
    if (!L || L.fase === "pulado") {
      document.body.classList.remove("carregando");
      document.body.classList.add("carregado");
      grama(); intro();
      return;
    }
    L.aoCobrir(() => { grama(); intro(); }); // a cortina começa a subir: a abertura da home roda por baixo
    L.aoTerminar(() => document.body.classList.add("intro-ok"));
  }

  /* ---------------- topo e menu ---------------- */
  function topo() {
    const t = $("#topo");
    const atualizar = () => t.classList.toggle("solido", scrollY > 40);
    addEventListener("scroll", atualizar, { passive: true }); atualizar();
    const b = $("#botaoMenu");
    const fechar = () => { document.body.classList.remove("menu-aberto"); b.setAttribute("aria-expanded", "false"); };
    b.addEventListener("click", () => {
      const aberto = document.body.classList.toggle("menu-aberto");
      b.setAttribute("aria-expanded", String(aberto));
    });
    $$("#menu a").forEach(a => a.addEventListener("click", fechar));
    addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });
  }

  /* ---------------- rolagem suave + parallax (desktop) ---------------- */
  let lenis = null;
  function rolagem() {
    if (desktop && window.Lenis) {
      lenis = new window.Lenis({ lerp: .1, smoothWheel: true });
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
      const alvo = a.getAttribute("href"); if (alvo.length < 2) return;
      const el = document.querySelector(alvo); if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el, { offset: alvo === "#inicio" ? 0 : -10, duration: 1.4 });
      else el.scrollIntoView({ behavior: movimentoReduzido() ? "auto" : "smooth" });
    }));
    if (!desktop) return;
    /* profundidade: o fundo do estúdio e o apresentador andam juntos,
       o "Kactus" gigante (atrás dele) anda mais devagar, e as palavras
       de fundo das seções escorregam de lado */
    const fotos = $$(".hero-foto img, .sobre-foto img, .chamada-foto img");
    const marca = $(".hero-marca"), fundos = $$(".fundo-palavra");
    let pend = false;
    const mover = () => {
      pend = false;
      const vh = innerHeight;
      fotos.forEach(img => {
        const r = img.closest("section").getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        img.style.transform = `translate3d(0, ${(r.top * -.09).toFixed(1)}px, 0) scale(1.07)`;
      });
      if (marca) {
        const r = marca.closest("section").getBoundingClientRect();
        if (r.bottom > 0) marca.style.transform = `translate3d(0, ${(r.top * -.2).toFixed(1)}px, 0)`;
      }
      fundos.forEach(f => {
        const r = f.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        f.style.transform = `translate3d(${(r.top * .12).toFixed(1)}px, 0, 0)`;
      });
    };
    addEventListener("scroll", () => { if (!pend) { pend = true; requestAnimationFrame(mover); } }, { passive: true });
    mover();
  }

  /* ---------------- barras dos números ---------------- */
  function barras() {
    const caixa = $("#barras");
    if (movimentoReduzido() || !("IntersectionObserver" in window)) return;
    document.body.classList.add("js-barras");
    new IntersectionObserver((es, obs) => {
      if (!es[0].isIntersecting) return; obs.disconnect();
      $$(".barra", caixa).forEach((b, i) => {
        const col = $(".barra-coluna", b), val = $(".barra-valor", b), alvo = +val.dataset.valor;
        col.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 1100, delay: i * 180, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
        val.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: 600 + i * 180, fill: "both" });
        const ini = performance.now() + i * 180;
        const contar = t => { const p = Math.min(1, Math.max(0, (t - ini) / 1100)); val.textContent = "+" + Math.round(alvo * (1 - Math.pow(1 - p, 3))) + "%"; if (p < 1) requestAnimationFrame(contar); };
        requestAnimationFrame(contar);
      });
      setTimeout(() => document.body.classList.remove("js-barras"), 100);
    }, { threshold: .45 }).observe(caixa);
  }

  /* ---------------- ida pra aba 2 (diagnóstico) ---------------- */
  function linksDiagnostico() {
    const cortina = $("#cortina");
    cortina.classList.add("couro");
    document.addEventListener("click", e => {
      const a = e.target.closest("[data-ir-diagnostico]"); if (!a) return;
      track("clique_quero_divulgar", { origem: a.closest("section,header,footer")?.id || "?" });
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1 || movimentoReduzido()) return;
      e.preventDefault();
      cortina.classList.add("ativa");
      setTimeout(() => { location.href = a.getAttribute("href"); }, 620);
    });
    addEventListener("pageshow", ev => { if (ev.persisted) cortina.classList.remove("ativa"); });
    document.addEventListener("click", e => { const a = e.target.closest("[data-evento]"); if (a) track(a.dataset.evento); });
  }

  /* ---------------- bandeirolas de São João (topo dos projetos) ----------------
     2 ou 3 cordas penduradas, com as bandeiras seguindo a barriga de
     cada corda; cada uma balança no seu tempo, como no vento. */
  function bandeirolas() {
    const caixa = $("#bandeirolas"); if (!caixa) return;
    const cores = ["var(--couro)", "var(--dourado-2)", "var(--mandacaru)", "var(--couro-2)", "var(--caramelo)"];
    const montar = () => {
      const w = caixa.clientWidth; if (!w) return;
      const cordas = w > 900 ? 3 : 2, porCorda = Math.max(5, Math.round(w / cordas / 44)), sag = w > 900 ? 30 : 20;
      let caminho = "", bandeiras = "", k = 0;
      for (let c = 0; c < cordas; c++) {
        const x0 = c / cordas * w, x1 = (c + 1) / cordas * w;
        caminho += `M${x0.toFixed(1)} 4 Q${((x0 + x1) / 2).toFixed(1)} ${(4 + sag * 2).toFixed(1)} ${x1.toFixed(1)} 4 `;
        for (let i = 1; i < porCorda; i++) {
          const t = i / porCorda, x = x0 + (x1 - x0) * t, y = 4 + sag * 4 * t * (1 - t);
          bandeiras += `<i class="bandeira" style="left:${x.toFixed(1)}px;top:${(y - 1).toFixed(1)}px;background-color:${cores[k % cores.length]};animation-delay:${(-(k * .37) % 2.6).toFixed(2)}s"></i>`;
          k++;
        }
      }
      caixa.innerHTML = `<svg class="corda" viewBox="0 0 ${w} 96" preserveAspectRatio="none" aria-hidden="true"><path d="${caminho}" fill="none" stroke="#8E6B3A" stroke-width="2" stroke-linecap="round"/></svg>${bandeiras}`;
    };
    montar();
    let rt;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(montar, 200); });
  }

  function privacidade() {
    const d = $("#privacidade");
    $("#abrirPrivacidade").addEventListener("click", () => d.showModal ? d.showModal() : d.setAttribute("open", ""));
  }

  /* ---------------- início ---------------- */
  mixTipo();
  xilos();
  montarVaral(); montarCortes(); montarPlataformas(); montarApresentador(); montarLupa();
  /* v5: projetos e formatos de marca saíram daqui: js/secoes-v2.js */
  montarContato();
  mixTipo();
  topo(); rolagem(); barras(); linksDiagnostico(); privacidade(); bandeirolas();
  if (window.KPoeira) window.KPoeira.iniciar();   // letras que surgem da poeira ao rolar
  Store.registrarVisita("home"); track("visita_home");
  carregar();
})();
