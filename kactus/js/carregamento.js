/* ==========================================================
   CARREGAMENTO "Se achegue"  (referência: igloo.inc)
   Primeiro só um fio de pesponto anda no rodapé, enquanto a
   cena 3D (js/carregamento-3d.js, Three.js) baixa. Quando ela
   chega, o mandacaru do Kactus se monta junto com o percentual:
   linhas, costura de luz, sólido, e por fim o chapéu de couro.
   No 100 aparece "Se achegue!" e a tela sobe como uma cortina
   de couro costurado, revelando a página real.

   Este arquivo é JS comum e roda logo depois do #loader: ele
   mede a prontidão real da página, cuida do HUD e da saída, e
   funciona sozinho se o 3D falhar (sem internet, sem WebGL).
   Para rever a tela na mesma aba: index.html?loader
   ========================================================== */
(function () {
  "use strict";
  const doc = document, body = doc.body, raiz = doc.getElementById("loader");
  const esteScript = doc.currentScript;
  const esperaCobrir = [], esperaFim = [];
  const chamar = fn => { try { fn(); } catch (e) { console.error(e); } };

  /* contrato com o home.js */
  const API = window.KCarrega = {
    fase: "carga", // carga → coberto → fim  (ou "pulado")
    aoCobrir(fn) { API.fase === "carga" ? esperaCobrir.push(fn) : chamar(fn); },
    aoTerminar(fn) { (API.fase === "fim" || API.fase === "pulado") ? chamar(fn) : esperaFim.push(fn); },
    forcar() { terminar(); }
  };

  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduzido) body.classList.add("js-intro");

  let visto = false;
  try { visto = !!sessionStorage.getItem("kactus_loader_visto"); } catch (e) {}
  if (/[?&]loader\b/.test(location.search)) visto = false;
  if (!raiz || visto) {
    body.classList.add("loader-rapido");
    body.classList.remove("carregando");
    if (raiz) raiz.remove();
    API.fase = "pulado";
    return;
  }

  let cena = null;
  function cobrir() {
    if (API.fase !== "carga") return;
    API.fase = "coberto";
    try { history.scrollRestoration = "manual"; } catch (e) {}
    scrollTo(0, 0);
    esperaCobrir.splice(0).forEach(chamar);
  }
  function terminar() {
    if (API.fase === "fim") return;
    if (API.fase === "carga") cobrir();
    API.fase = "fim";
    try { sessionStorage.setItem("kactus_loader_visto", "1"); } catch (e) {}
    body.classList.remove("carregando");
    body.classList.add("carregado");
    if (cena) { try { cena.destruir(); } catch (e) {} cena = null; }
    if (raiz.parentNode) raiz.remove();
    esperaFim.splice(0).forEach(chamar);
    setTimeout(() => body.classList.remove("js-intro"), 2600); // garantia, caso a abertura não rode
  }

  try { iniciar(); } catch (e) { console.error(e); terminar(); }

  function iniciar() {
    const $ = s => raiz.querySelector(s);
    const numEl = $(".ld-num"), fioEl = $(".ld-fio-cheio"), noEl = $(".ld-no"), trilhoEl = $(".ld-fio");
    const fraseEl = $(".ld-frase"), tituloEl = $(".ld-titulo"), canvas = $(".ld-3d");
    const desk = innerWidth >= 900 && matchMedia("(hover: hover)").matches;
    const lerpF = (f, dt) => 1 - Math.pow(1 - f, dt * 60);
    /* modo de teste: index.html?loader&p=0.6 congela a tela nesse percentual */
    const mP = /[?&]p=([\d.]+)/.exec(location.search), congelado = mP ? Math.min(1, parseFloat(mP[1])) : null;

    /* grão de película, só no computador */
    if (desk && !reduzido) {
      try {
        const c = doc.createElement("canvas"); c.width = c.height = 128;
        const g = c.getContext("2d"), d = g.createImageData(128, 128);
        for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
        g.putImageData(d, 0, 0);
        raiz.style.setProperty("--ld-ruido", `url(${c.toDataURL()})`);
        raiz.classList.add("ld-granulado");
      } catch (e) {}
    }

    /* ---------------- cena 3D (baixa em paralelo) ---------------- */
    let estado3d = reduzido ? "off" : "baixando";
    if (!reduzido) {
      const url = new URL("carregamento-3d.js", esteScript ? esteScript.src : location.href);
      import(url.href).then(m => {
        if (API.fase === "fim") return;
        cena = m.criar({ canvas, raiz, desk, congelado });
        estado3d = "ok";
      }).catch(e => { console.warn("Carregamento sem 3D:", e); estado3d = "falhou"; raiz.classList.add("ld-sem-3d"); });
    }

    /* ---------------- prontidão real da página ---------------- */
    const marcos = { dom: false, fontes: false, foto: false, pagina: false };
    const fracao = () => (marcos.dom + marcos.fontes + marcos.foto + marcos.pagina) / 4;
    const tudoPronto = () => marcos.dom && marcos.fontes && marcos.foto && marcos.pagina;
    const quandoDom = () => {
      marcos.dom = true;
      const fontes = doc.fonts
        ? Promise.all(['400 1em "Anton"', '900 1em "Londrina Solid"', '300 1em "DM Sans"', '400 1em "DM Sans"', '700 1em "DM Sans"'].map(f => doc.fonts.load(f))).then(() => doc.fonts.ready)
        : Promise.resolve();
      fontes.catch(() => {}).then(() => { marcos.fontes = true; });
      const img = doc.querySelector(".hero-logo-plano");
      const decodificar = () => img && img.decode ? img.decode() : Promise.resolve();
      const foto = !img ? Promise.resolve()
        : (img.complete && img.naturalWidth) ? decodificar()
        : new Promise(ok => { img.addEventListener("load", ok, { once: true }); img.addEventListener("error", ok, { once: true }); }).then(decodificar);
      foto.catch(() => {}).then(() => { marcos.foto = true; });
    };
    doc.readyState === "loading" ? doc.addEventListener("DOMContentLoaded", quandoDom, { once: true }) : quandoDom();
    if (doc.readyState === "complete") marcos.pagina = true;
    else addEventListener("load", () => { marcos.pagina = true; }, { once: true });

    /* ---------------- HUD ---------------- */
    const frases = [
      [0, "Aguando o mandacaru"],
      [0.22, "Esquentando o microfone"],
      [0.44, "Chamando os convidados"],
      [0.64, "Passando um café"],
      [0.84, "Ajeitando o chapéu de couro"]
    ];
    let fraseAtual = -1, ultimoNum = -1, larguraFio = 0;
    const medirFio = () => { larguraFio = trilhoEl.getBoundingClientRect().width; };
    medirFio();
    function trocarTexto(el, texto) {
      el.classList.remove("troca"); void el.offsetWidth;
      el.textContent = texto; el.classList.add("troca");
    }
    function hud(p) {
      const n = Math.floor(p * 100 + 1e-6);
      if (n !== ultimoNum) { ultimoNum = n; numEl.textContent = String(n).padStart(3, "0"); }
      fioEl.style.clipPath = `inset(0 ${(100 - p * 100).toFixed(2)}% 0 0)`;
      noEl.style.transform = `translate3d(${(p * larguraFio).toFixed(1)}px,0,0)`;
      let f = 0; for (let i = 0; i < frases.length; i++) if (p >= frases[i][0]) f = i;
      if (f !== fraseAtual) { fraseAtual = f; trocarTexto(fraseEl, frases[f][1]); }
    }

    let resizeT;
    addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(() => { medirFio(); if (cena) cena.redimensionar(); }, 120); });

    const MIN = desk ? 4200 : 3800, MAX = 9000, ESPERA_3D = 3000, SEGURA = 950, DUR_SAIDA = 1250;
    const t0 = performance.now();
    let exibido = 0, ant = t0, tAnim = 0, fase = "carga", tPronto = 0, tFinal = 0, tSaida = 0;

    function finalizar(agora) {
      fase = "final"; tFinal = agora;
      raiz.classList.add("pronto");
      trocarTexto(tituloEl, "Se achegue!");
      trocarTexto(fraseEl, "Pronto, visse?");
      fraseAtual = 99;
    }

    /* ---------------- movimento reduzido: sem 3D, só o fio anda ---------------- */
    if (reduzido) {
      raiz.classList.add("ld-sem-3d");
      (function passo(agora) {
        const t = agora - t0, pronto = tudoPronto() || t > MAX;
        const alvo = pronto ? 1 : Math.min(0.9, 0.3 + 0.6 * fracao());
        exibido += (alvo - exibido) * 0.2;
        if (pronto && t > 1400 && exibido > 0.994) exibido = 1;
        hud(exibido);
        if (exibido < 1) return requestAnimationFrame(passo);
        finalizar(agora);
        setTimeout(() => { cobrir(); raiz.classList.add("sumindo"); setTimeout(terminar, 650); }, 700);
      })(t0);
      return;
    }

    /* ---------------- laço principal ---------------- */
    function quadro(agora) {
      const dt = Math.min(0.05, Math.max(0, (agora - ant) / 1000)); ant = agora;
      tAnim += dt * 1000;
      let u = 0;
      if (congelado !== null) { exibido = congelado; hud(exibido); }
      else if (fase === "carga") {
        const pronto = tudoPronto() || agora - t0 > MAX;
        if (pronto && !tPronto) tPronto = agora;
        const tempo = Math.min(1, tAnim / MIN);
        const teto = pronto ? 1 : Math.min(0.96, Math.max(0.45 + 0.45 * fracao(), 0.96 * (1 - Math.exp(-tAnim / 7000))));
        let alvo = Math.min(tempo, teto);
        /* espera um pouco a cena 3D terminar de montar (sem travar o site se ela demorar) */
        const esperando = tPronto && agora - tPronto < ESPERA_3D &&
          (estado3d === "baixando" || (cena && !cena.montada()));
        if (esperando) alvo = Math.min(alvo, 0.985);
        exibido += (alvo - exibido) * lerpF(0.085, dt);
        if (pronto && alvo >= 1 && exibido > 0.994) exibido = 1;
        hud(exibido);
        if (exibido === 1) finalizar(agora);
      } else if (fase === "final") {
        if (agora - tFinal > SEGURA) {
          fase = "saida"; tSaida = agora;
          cobrir();                       // a página real começa a abertura dela
          raiz.classList.add("saindo");   // e a cortina sobe
        }
      } else if (fase === "saida") {
        u = Math.min(1, (agora - tSaida) / DUR_SAIDA);
        if (u >= 1) return terminar();
      }
      if (cena) {
        try { cena.quadro(dt, exibido, u * u); }
        catch (e) { console.warn(e); try { cena.destruir(); } catch (_) {} cena = null; estado3d = "falhou"; raiz.classList.add("ld-sem-3d"); }
      }
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
  }
})();
