/* ==========================================================
   KACTUS: utilidades compartilhadas
   - Store: onde os dados ficam (PROTÓTIPO: no navegador)
   - track(): eventos de funil (vão pro painel e pro GA4)
   - mixTipo(): prepara os títulos (Londrina Solid): frase normal, destaque em tarja
   - XILO: ilustrações em estilo xilogravura
   ========================================================== */
(function () {
  const C = window.KACTUS || {};

  /* ---------------- Store ----------------
     PROTÓTIPO: localStorage. Os dados só existem neste navegador.
     Na fase 3, trocar o corpo destas funções por chamadas ao
     backend (ex.: Supabase) mantendo os mesmos nomes. */
  const K = { leads: "kactus_leads", eventos: "kactus_eventos", visitas: "kactus_visitas" };
  const ler = (k, padrao) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const sessao = () => {
    try {
      let s = sessionStorage.getItem("kactus_sid");
      if (!s) { s = Math.random().toString(36).slice(2, 10); sessionStorage.setItem("kactus_sid", s); }
      return s;
    } catch (e) { return "anon"; }
  };

  const Store = {
    leads: () => ler(K.leads, []),
    salvarLead(lead) {
      const todos = Store.leads();
      const i = todos.findIndex(l => l.id === lead.id);
      if (i >= 0) todos[i] = lead; else todos.unshift(lead);
      gravar(K.leads, todos);
      return lead;
    },
    atualizarLead(id, patch) {
      const todos = Store.leads();
      const i = todos.findIndex(l => l.id === id);
      if (i < 0) return null;
      todos[i] = Object.assign({}, todos[i], patch, { atualizadoEm: new Date().toISOString() });
      gravar(K.leads, todos);
      return todos[i];
    },
    removerLead(id) { gravar(K.leads, Store.leads().filter(l => l.id !== id)); },
    eventos: () => ler(K.eventos, []),
    visitas: () => ler(K.visitas, []),
    registrarVisita(pagina) {
      const v = Store.visitas();
      v.push({ ts: Date.now(), sid: sessao(), pagina });
      gravar(K.visitas, v.slice(-5000));
    },
    slotsOcupados() {
      return Store.leads().filter(l => l.reuniao && l.status !== "Perdido").map(l => l.reuniao.data + " " + l.reuniao.hora);
    },
    substituirTudo(dados) {
      gravar(K.leads, dados.leads || []);
      gravar(K.eventos, dados.eventos || []);
      gravar(K.visitas, dados.visitas || []);
    },
    limparTudo() { Object.values(K).forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); }
  };

  function track(tipo, dados) {
    const ev = Object.assign({ tipo, ts: Date.now(), sid: sessao() }, dados || {});
    const todos = Store.eventos(); todos.push(ev); gravar(K.eventos, todos.slice(-8000));
    if (typeof window.gtag === "function") window.gtag("event", tipo, dados || {});
  }

  /* GA4: só carrega se houver ID na config */
  if (C.ga4) {
    const s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(C.ga4);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date()); window.gtag("config", C.ga4);
  }

  /* ---------------- títulos ----------------
     Os títulos são frase normal numa fonte só (Londrina Solid), com
     o destaque em <em> (tarja nos grandes, cor nos pequenos). Cada
     palavra vira um <span class="pal">: a tarja é por palavra e a
     poeira (js/poeira.js) usa as palavras pra montar as letras.
     Títulos no formato antigo (MAIÚSCULAS e minúsculas para trocar
     de fonte, ex.: "QUEM é QUE CUIDA") viram frase normal sozinhos. */
  const NOMES = { kactus: "Kactus", lupa: "Lupa", teresina: "Teresina", "piauí": "Piauí", tv: "TV", whatsapp: "WhatsApp", instagram: "Instagram", google: "Google" };
  function normalizar(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const estado = { primeiro: true };
    while (walker.nextNode()) walker.currentNode.textContent = fraseNormal(walker.currentNode.textContent, estado);
  }
  /* mesma regra pra uma frase solta (ex.: o <legend> que o leitor de tela lê) */
  function fraseNormal(texto, estado) {
    if (!estado) {   // frase solta: só mexe se estiver no formato antigo
      if (!/[A-ZÀ-Ý]{2,}/.test(texto) || !/[a-zà-ÿ]/.test(texto)) return texto;
      estado = { primeiro: true };
    }
    {
      return texto.split(/(\s+)/).map(p => {
        if (!p || /^\s+$/.test(p)) return p;
        const letras = p.replace(/[^A-Za-zÀ-ÿ]/g, "");
        let w = letras && p === p.toLocaleUpperCase("pt-BR") && letras.length > 1 ? p.toLocaleLowerCase("pt-BR") : p;
        const nu = w.replace(/[^A-Za-zÀ-ÿ]/g, "").toLocaleLowerCase("pt-BR");
        if (NOMES[nu]) w = w.replace(new RegExp(nu, "i"), NOMES[nu]);
        if (estado.primeiro && letras) { estado.primeiro = false; w = w.replace(/[A-Za-zÀ-ÿ]/, c => c.toLocaleUpperCase("pt-BR")); }
        return w;
      }).join("");
    }
  }
  function mixTipo(raiz) {
    (raiz || document).querySelectorAll(".mix:not([data-mixado])").forEach(el => {
      el.setAttribute("data-mixado", "");
      if (!el.querySelector("em") && /[A-ZÀ-Ý]{2,}/.test(el.textContent) && /[a-zà-ÿ]/.test(el.textContent)) normalizar(el);
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const nos = []; while (walker.nextNode()) nos.push(walker.currentNode);
      nos.forEach(no => {
        const frag = document.createDocumentFragment();
        no.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
          const span = document.createElement("span");
          span.className = "pal"; span.textContent = p;
          frag.appendChild(span);
        });
        no.parentNode.replaceChild(frag, no);
      });
    });
  }

  /* ---------------- xilogravura (SVG) ----------------
     Formas cheias em tinta + sulcos em "papel", como talho de madeira. */
  const T = "currentColor";
  const XILO = {
    sol: `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${T}">${Array.from({ length: 16 }, (_, i) => { const a = i * 22.5, l = i % 2 ? 38 : 48; return `<path d="M50 50 L${50 + Math.cos((a - 5) * Math.PI / 180) * 24} ${50 + Math.sin((a - 5) * Math.PI / 180) * 24} L${50 + Math.cos(a * Math.PI / 180) * l} ${50 + Math.sin(a * Math.PI / 180) * l} L${50 + Math.cos((a + 5) * Math.PI / 180) * 24} ${50 + Math.sin((a + 5) * Math.PI / 180) * 24}Z"/>`; }).join("")}<circle cx="50" cy="50" r="22"/></g><g fill="none" stroke="var(--papel, #F7E2BE)" stroke-width="2.2"><circle cx="50" cy="50" r="15"/><path d="M42 47q8-6 16 0M44 55q6 4 12 0" stroke-linecap="round"/></g></svg>`,
    estrela: `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="${T}" d="M50 2 59 33 88 12 67 41 98 50 67 59 88 88 59 67 50 98 41 67 12 88 33 59 2 50 33 41 12 12 41 33Z"/><circle cx="50" cy="50" r="11" fill="none" stroke="var(--papel, #F7E2BE)" stroke-width="3"/><circle cx="50" cy="50" r="3.5" fill="var(--papel, #F7E2BE)"/></svg>`,
    mandacaru: `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="${T}" stroke-linecap="round"><path d="M50 96V14" stroke-width="17"/><path d="M50 62H30q-8 0-8-8V36M50 54h20q8 0 8-8V26" stroke-width="12"/></g><g fill="none" stroke="var(--papel, #F7E2BE)" stroke-width="1.8" stroke-linecap="round"><path d="M50 20v70M45 26v60M55 26v60M24 40v12M78 30v14"/></g><path d="M8 96h84" stroke="${T}" stroke-width="5" stroke-linecap="round"/></svg>`,
    chapeu: `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="${T}" d="M6 66q44-18 88 0q-6 10-22 12q-28 4-56-2Q8 73 6 66Z"/><path fill="${T}" d="M22 62q2-34 28-38q26 4 28 38q-28-7-56 0Z"/><path fill="var(--papel, #F7E2BE)" d="M50 34 53 44 62 40 56 48 64 52 55 54 58 62 50 56 42 62 45 54 36 52 44 48 38 40 47 44Z"/><path d="M14 70q36-12 72 0" fill="none" stroke="var(--papel, #F7E2BE)" stroke-width="1.8" stroke-dasharray="4 3"/></svg>`,
    passaro: `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="${T}" d="M6 44q22-10 40 6q6-22 30-30q-8 14-6 26q14 0 24 8q-16 2-22 10q-8 14-28 14q-16 0-22-10q-6-8-16-24Z"/><path d="M30 58q14 2 26-8M38 66q12 0 20-8" fill="none" stroke="var(--papel, #F7E2BE)" stroke-width="2" stroke-linecap="round"/><circle cx="80" cy="50" r="2.4" fill="var(--papel, #F7E2BE)"/></svg>`,
    microfone: `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="34" y="6" width="32" height="52" rx="16" fill="${T}"/><path d="M40 20h20M40 28h20M40 36h20M40 44h20" stroke="var(--papel, #F7E2BE)" stroke-width="2.4"/><path d="M24 46q0 26 26 26t26-26" fill="none" stroke="${T}" stroke-width="7" stroke-linecap="round"/><path d="M50 72v18M32 94h36" stroke="${T}" stroke-width="7" stroke-linecap="round"/></svg>`,
    bandeirola: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M2 22q48 22 96 0" fill="none" stroke="${T}" stroke-width="3"/>${[12, 30, 50, 70, 88].map((x, i) => { const y = 22 + Math.sin(x / 100 * Math.PI) * 11; return `<path fill="${T}" d="M${x - 8} ${y}h16v${i % 2 ? 24 : 30}l-8-7-8 7Z"/>`; }).join("")}</svg>`
  };
  const XILO_ORDEM = ["microfone", "mandacaru", "sol", "chapeu", "passaro", "estrela", "bandeirola"];

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const linkWhats = (texto) => {
    const n = (C.contato && C.contato.whatsapp || "").replace(/\D/g, "");
    if (!n) return null;
    return "https://wa.me/" + n + "?text=" + encodeURIComponent(texto || (C.contato.mensagemWhatsapp || ""));
  };
  const brl = v => v == null ? null : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  const ehDesktop = () => window.matchMedia("(min-width: 900px) and (pointer: fine)").matches;
  const movimentoReduzido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- regras do funil ----------------
     recomendar(): a faixa de investimento manda (cada faixa só recomenda
     pacotes que cabem nela, em config.faixasInvestimento[].entre); dentro
     da faixa, sobe pro pacote maior quando a campanha é maior: alcance,
     continuidade, vários formatos e urgência. Faixa desconhecida (lead
     antigo) cai no pacote do meio.
     temperatura(): 0 a 10, pra priorizar quem chamar primeiro. */
  const CAMPANHA_GRANDE = 1.25;   // soma dos extras a partir da qual sobe pro pacote maior da faixa
  function extrasCampanha(r) {
    let extra = ({ "Minha cidade": 0, "Teresina e região": .25, "Piauí todo": .5, "Nordeste": .75, "Brasil": 1 })[r.regiao] || 0;
    if (/^Contínua/.test(r.continuidade || "")) extra += .5;
    const f = r.formatos || [];
    if (f.length >= 3) extra += .5;
    if (f.some(x => /influenciador|campanha especial|ações presenciais/i.test(x))) extra += .5;
    if (r.inicio === "Agora, este mês") extra += .25;
    return extra;
  }
  function recomendar(r) {
    const p = C.pacotes || [];
    if (!p.length) return undefined;
    const faixa = (C.faixasInvestimento || []).find(f => f.rotulo === r.investimento);
    const [min, max] = (faixa && faixa.entre) || [1, 1];
    const idx = extrasCampanha(r) >= CAMPANHA_GRANDE ? max : min;
    return p[Math.max(0, Math.min(idx, p.length - 1))].id;
  }
  function temperatura(r) {
    const faixa = (C.faixasInvestimento || []).find(f => f.rotulo === r.investimento);
    let t = (faixa ? faixa.peso : 1) * 1.2;
    t += ({ "Agora, este mês": 2.2, "No próximo mês": 1.5, "Daqui a 2 ou 3 meses": .8 })[r.inicio] || 0;
    t += ({ "Perco espaço pra concorrência": 1.6, "Vou ter que cortar custos": 1.6, "Dá pra segurar, mas quero crescer": 1.2, "Fico do mesmo tamanho": .8, "Vixe, prefiro nem pensar": 1 })[r.consequencia] || 0;
    if (typeof r.satisfacao === "number") t += r.satisfacao <= 5 ? 1.6 : r.satisfacao <= 7 ? .8 : 0;
    else if (/^Ninguém/.test(r.quemCuida || "")) t += 1.2;
    if (/^Contínua/.test(r.continuidade || "")) t += 1;
    return Math.min(10, Math.round(t * 10) / 10);
  }
  const rotuloTemperatura = t => t >= 6.5 ? "quente" : t >= 4 ? "morno" : "frio";

  /* retratos do apresentador: entram suaves quando a foto chega
     (assim não aparece a silhueta escura antes da imagem) */
  (function retratos() {
    const figs = document.querySelectorAll(".retrato");
    if (!figs.length) return;
    document.documentElement.classList.add("js-retratos");
    figs.forEach(fig => {
      const img = fig.querySelector("img"); if (!img) return;
      const ok = () => fig.classList.add("ok");
      if (img.complete && img.naturalWidth) ok();
      else { img.addEventListener("load", ok, { once: true }); img.addEventListener("error", ok, { once: true }); }
    });
  })();

  window.KX = { Store, track, mixTipo, fraseNormal, XILO, XILO_ORDEM, esc, linkWhats, brl, ehDesktop, movimentoReduzido, sessao, recomendar, temperatura, rotuloTemperatura };
})();
