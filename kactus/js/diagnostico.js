/* ==========================================================
   ABA 2: diagnóstico "Monte sua estratégia de divulgação"
   10 perguntas em roleta (uma em destaque, as próximas
   esperando embaixo com sombra). O contato é pego na última
   pergunta, ANTES dos pacotes: quem desistir no preço já
   ficou salvo no painel como "viu os pacotes e não agendou".
   Ordem das perguntas segue o SPIN: situação → problema →
   consequência → desejo, e depois o planejamento.
   ========================================================== */
(function () {
  const C = window.KACTUS;
  const { Store, track, mixTipo, fraseNormal = t => t, XILO, esc, linkWhats, brl, ehDesktop, movimentoReduzido, recomendar, temperatura } = window.KX;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const desktop = ehDesktop() && !movimentoReduzido();
  const OUTRO = "__outro";

  const ETAPAS = window.KPERGUNTAS;
  const resolver = (v, r) => typeof v === "function" ? v(r) : v;

  /* ---------------- estado ---------------- */
  const CHAVE = "kactus_diag";
  let estado = { r: {}, atual: 0, fase: "intro", leadId: null };
  try { const s = JSON.parse(sessionStorage.getItem(CHAVE)); if (s && s.r) estado = Object.assign(estado, s); } catch (e) {}
  const salvar = () => { try { sessionStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) {} };
  const r = estado.r;

  const roleta = $("#roleta"), trilho = $("#trilho");

  /* ---------------- desenho dos cartões ---------------- */
  function campoHTML(c, etapa) {
    const id = "f-" + c.nome, err = `<p class="erro" id="e-${c.nome}" role="alert"></p>`;
    const larg = c.largo ? " campo-largo" : "";
    if (["text", "tel", "email"].includes(c.tipo)) {
      const lista = c.lista ? `<datalist id="l-${c.nome}">${c.lista.map(o => `<option value="${esc(o)}">`).join("")}</datalist>` : "";
      return `<div class="campo${larg}"><label class="campo-rotulo" for="${id}">${esc(c.rotulo)}</label>
        <input id="${id}" name="${c.nome}" type="${c.tipo}" value="${esc(r[c.nome] || "")}" placeholder="${esc(c.placeholder || "")}"
          ${c.auto ? `autocomplete="${c.auto}"` : ""} ${c.tipo === "tel" ? 'inputmode="tel"' : ""} ${c.lista ? `list="l-${c.nome}"` : ""} aria-describedby="e-${c.nome}" ${c.obrig ? 'aria-required="true"' : ""}>${lista}${err}</div>`;
    }
    if (c.tipo === "area") {
      return `<div class="campo${larg}"><label class="campo-rotulo" for="${id}">${esc(c.rotulo)}</label>
        <textarea id="${id}" name="${c.nome}" placeholder="${esc(c.placeholder || "")}">${esc(r[c.nome] || "")}</textarea>${err}</div>`;
    }
    if (c.tipo === "unica" || c.tipo === "multi") {
      const multi = c.tipo === "multi";
      const sel = multi ? (r[c.nome] || []) : [r[c.nome]];
      const rot = c.rotulo ? `<legend class="campo-rotulo">${esc(c.rotulo)}</legend>` : `<legend class="sr-only">${esc(fraseNormal(resolver(etapa.titulo, r)))}</legend>`;
      const btn = (valor, texto) => `<button type="button" class="opcao" data-valor="${esc(valor)}" ${multi ? `aria-pressed="${sel.includes(valor)}"` : `role="radio" aria-checked="${sel.includes(valor)}"`}>${esc(texto)}</button>`;
      const outroAtivo = sel.includes(OUTRO);
      return `<fieldset class="campo${larg}">${rot}
        <div class="opcoes${c.cartoes ? " cartoes" : ""}" data-nome="${c.nome}" data-tipo="${c.tipo}" ${c.max ? `data-max="${c.max}"` : ""} ${multi ? 'role="group"' : 'role="radiogroup"'}>
          ${c.opcoes.map(o => btn(o, o)).join("")}${c.outro ? btn(OUTRO, "Outro") : ""}
        </div>
        ${c.outro ? `<input class="opcao-outro" type="text" name="${c.nome}Outro" value="${esc(r[c.nome + "Outro"] || "")}" placeholder="Qual?" aria-label="Descreva" ${outroAtivo ? "" : "hidden"}>` : ""}
        ${err}</fieldset>`;
    }
    if (c.tipo === "escala") {
      const tom = n => { const a = [148, 43, 6], b = [74, 89, 10], t = n / 10; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(",")})`; };
      return `<fieldset class="campo${larg}"><legend class="campo-rotulo">${esc(c.rotulo)}</legend>
        <div class="opcoes escala" data-nome="${c.nome}" data-tipo="escala" role="radiogroup">
          ${Array.from({ length: 11 }, (_, n) => `<button type="button" class="opcao" role="radio" data-valor="${n}" aria-checked="${r[c.nome] === n}" style="--tom:${tom(n)}">${n}</button>`).join("")}
        </div>
        <div class="escala-legenda" aria-hidden="true"><span>nada satisfeito</span><span>muito satisfeito</span></div>${err}</fieldset>`;
    }
    if (c.tipo === "aceite") {
      return `<div class="campo${larg}"><label class="aceite"><input type="checkbox" name="${c.nome}" ${r[c.nome] ? "checked" : ""} aria-describedby="e-${c.nome}">
        <span>Autorizo o Kactus a usar esses dados pra responder minha solicitação, conforme a <a href="index.html#contato" target="_blank">política de privacidade</a>.</span></label>${err}</div>`;
    }
    return "";
  }

  function cartaoHTML(etapa, i) {
    const campos = resolver(etapa.campos, r), ajuda = resolver(etapa.ajuda, r);
    return `<p class="cartao-num">pergunta ${i + 1} de ${ETAPAS.length}</p>
      <h2 class="mix" id="t-${i}">${esc(resolver(etapa.titulo, r))}</h2>
      ${ajuda ? `<p class="cartao-ajuda">${esc(ajuda)}</p>` : ""}
      <div class="${etapa.colunas ? "duas-colunas" : ""}">${campos.map(c => campoHTML(c, etapa)).join("")}</div>
      <div class="cartao-acoes">
        <button type="button" class="btn-voltar" data-acao="voltar" ${i === 0 ? "hidden" : ""}>Voltar</button>
        <button type="button" class="btn" data-acao="proxima">${esc(etapa.botao || "Próxima")}</button>
      </div>`;
  }

  function montar() {
    ETAPAS.forEach((e, i) => {
      const el = document.createElement("div");
      el.className = "cartao pesponto"; el.dataset.i = i;
      el.setAttribute("role", "group"); el.setAttribute("aria-labelledby", "t-" + i);
      el.innerHTML = cartaoHTML(e, i);
      trilho.appendChild(el);
    });
    mixTipo(trilho);
    new ResizeObserver(() => agendarPosicao()).observe(trilho);
    $$(".cartao", trilho).forEach(c => new ResizeObserver(() => agendarPosicao()).observe(c));
    addEventListener("resize", agendarPosicao);
  }

  function rerender(i) {
    const el = $(`.cartao[data-i="${i}"]`, trilho);
    el.innerHTML = cartaoHTML(ETAPAS[i], i);
    mixTipo(el);
  }

  /* ---------------- roleta ---------------- */
  let pendPos = false;
  function agendarPosicao() { if (!pendPos) { pendPos = true; requestAnimationFrame(() => { pendPos = false; posicionar(); }); } }
  function posicionar() {
    const cards = $$(".cartao", trilho); if (!cards.length || roleta.hidden) return;
    const hAtual = cards[estado.atual].offsetHeight;
    cards.forEach((el, j) => {
      const off = j - estado.atual;
      let y, s, o, rx;
      if (off === 0) { y = 0; s = 1; o = 1; rx = 0; }
      else if (off < 0) { y = -Math.min(el.offsetHeight, 520) * .55 - 70; s = .9; o = 0; rx = desktop ? 16 : 0; }
      else { y = hAtual + 30 + (off - 1) * 62; s = 1 - off * .05; o = off <= 2 ? 1 : 0; rx = desktop ? -9 * off : 0; }
      el.style.transform = `translate3d(0, ${y}px, ${off === 0 ? 0 : -Math.abs(off) * 40}px) rotateX(${rx}deg) scale(${s})`;
      el.style.opacity = o;
      el.style.setProperty("--sombra", off === 1 ? .42 : .68);
      el.style.zIndex = 50 - Math.abs(off);
      el.classList.toggle("fila", off > 0);
      el.inert = off !== 0;
      el.setAttribute("aria-hidden", String(off !== 0));
    });
    roleta.style.height = (hAtual + 250) + "px";
  }

  function estrelas() {
    const ol = $("#estrelas");
    if (!ol.children.length) ol.innerHTML = ETAPAS.map(() => "<li></li>").join("");
    const fim = estado.fase !== "intro" && estado.fase !== "roleta";
    $$("li", ol).forEach((li, i) => {
      li.classList.toggle("feita", fim || (estado.fase === "roleta" && i < estado.atual));
      li.classList.toggle("atual", estado.fase === "roleta" && i === estado.atual);
    });
    ol.setAttribute("aria-label", fim ? "Diagnóstico concluído" : estado.fase === "roleta" ? `Pergunta ${estado.atual + 1} de ${ETAPAS.length}` : "Progresso");
  }

  function irPara(i, focar) {
    estado.atual = Math.max(0, Math.min(ETAPAS.length - 1, i)); salvar();
    const et = ETAPAS[estado.atual];
    if (typeof et.campos === "function" || typeof et.titulo === "function") rerender(estado.atual);
    posicionar(); estrelas();
    track("diag_etapa", { etapa: estado.atual + 1 });
    const topo = roleta.getBoundingClientRect().top + scrollY - 90;
    if (scrollY > topo + 10) scrollTo({ top: topo, behavior: movimentoReduzido() ? "auto" : "smooth" });
    if (focar !== false) setTimeout(() => {
      const c = $(`.cartao[data-i="${estado.atual}"]`, trilho);
      const alvo = $("input:not([hidden]):not([type=checkbox]), textarea, .opcao", c);
      alvo && alvo.focus({ preventScroll: true });
    }, movimentoReduzido() ? 0 : 520);
  }

  /* ---------------- respostas ---------------- */
  function campoDef(nome) {
    for (const e of ETAPAS) { const c = resolver(e.campos, r).find(x => x.nome === nome); if (c) return c; }
    return null;
  }
  function erro(nome, msg) { const p = $("#e-" + nome, trilho); if (p) p.textContent = msg || ""; }

  trilho.addEventListener("click", e => {
    const op = e.target.closest(".opcao");
    if (op) {
      const grupo = op.parentElement, nome = grupo.dataset.nome, tipo = grupo.dataset.tipo, v = op.dataset.valor;
      erro(nome);
      if (tipo === "multi") {
        const atual = new Set(r[nome] || []);
        if (atual.has(v)) atual.delete(v);
        else {
          const max = +grupo.dataset.max || 99;
          if (atual.size >= max) { erro(nome, `Escolha no máximo ${max}. Desmarque uma pra trocar.`); return; }
          atual.add(v);
        }
        r[nome] = Array.from(atual);
        $$(".opcao", grupo).forEach(b => b.setAttribute("aria-pressed", String(atual.has(b.dataset.valor))));
      } else {
        r[nome] = tipo === "escala" ? +v : v;
        $$(".opcao", grupo).forEach(b => b.setAttribute("aria-checked", String(b === op)));
      }
      const outro = grupo.parentElement.querySelector(".opcao-outro");
      if (outro) {
        const mostrar = tipo === "multi" ? (r[nome] || []).includes(OUTRO) : r[nome] === OUTRO;
        outro.hidden = !mostrar;
        if (mostrar) outro.focus();
      }
      salvar();
      // a próxima pergunta pode depender desta resposta (ex.: agência x ninguém): atualiza a prévia
      const prox = ETAPAS[estado.atual + 1];
      if (prox && (typeof prox.titulo === "function" || typeof prox.campos === "function")) rerender(estado.atual + 1);
      // pergunta de uma escolha só: avança sozinha, como a roleta girando
      const etapa = ETAPAS[estado.atual], campos = resolver(etapa.campos, r);
      if (campos.length === 1 && tipo === "unica" && v !== OUTRO) setTimeout(() => proxima(), 380);
      return;
    }
    const acao = e.target.closest("[data-acao]");
    if (acao) acao.dataset.acao === "proxima" ? proxima() : irPara(estado.atual - 1);
  });
  trilho.addEventListener("input", e => {
    const el = e.target; if (!el.name || el === $("#potinho")) return;
    r[el.name] = el.type === "checkbox" ? el.checked : el.value;
    erro(el.name.replace(/Outro$/, "")); erro(el.name);
    salvar();
  });
  trilho.addEventListener("change", e => { if (e.target.type === "checkbox") { r[e.target.name] = e.target.checked; erro(e.target.name); salvar(); } });
  trilho.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "checkbox") { e.preventDefault(); proxima(); }
  });

  function validar() {
    const etapa = ETAPAS[estado.atual]; let primeiro = null;
    resolver(etapa.campos, r).forEach(c => {
      let msg = "";
      const v = r[c.nome];
      if (c.tipo === "text" && c.obrig && String(v || "").trim().length < 2) msg = "Preenche esse campo pra seguir.";
      if (c.tipo === "tel" && c.obrig && String(v || "").replace(/\D/g, "").length < 10) msg = "Coloca o WhatsApp com DDD, por favor.";
      if (c.tipo === "email" && c.obrig && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim())) msg = "Esse e-mail parece incompleto.";
      if (c.tipo === "unica" && c.obrig && !v) msg = "Escolhe uma opção.";
      if (c.tipo === "escala" && c.obrig && typeof v !== "number") msg = "Escolhe uma nota de 0 a 10.";
      if (c.tipo === "multi" && c.obrig && !(v && v.length)) msg = "Escolhe pelo menos uma opção.";
      if ((c.tipo === "unica" && v === OUTRO) || (c.tipo === "multi" && (v || []).includes(OUTRO))) {
        if (!String(r[c.nome + "Outro"] || "").trim()) msg = "Conta pra gente qual é o \"outro\".";
      }
      if (c.tipo === "aceite" && c.obrig && !v) msg = "Pra seguir, marque a autorização.";
      erro(c.nome, msg);
      if (msg && !primeiro) primeiro = c.nome;
    });
    if (primeiro) {
      const card = $(`.cartao[data-i="${estado.atual}"]`, trilho);
      const el = $(`[name="${primeiro}"], [data-nome="${primeiro}"] .opcao`, card);
      el && el.focus();
      card.animate([{ transform: card.style.transform + " translateX(0)" }, { transform: card.style.transform + " translateX(-8px)" }, { transform: card.style.transform + " translateX(8px)" }, { transform: card.style.transform + " translateX(0)" }], { duration: 300 });
    }
    return !primeiro;
  }

  function proxima() {
    if (!validar()) return;
    if (estado.atual < ETAPAS.length - 1) irPara(estado.atual + 1);
    else concluir();
  }

  /* ---------------- conclusão ---------------- */
  function respostasFinais() {
    const out = {};
    const nomes = new Set();
    ETAPAS.forEach(e => resolver(e.campos, r).forEach(c => nomes.add(c.nome)));
    nomes.forEach(n => {
      let v = r[n];
      if (v === undefined || v === "") return;
      if (v === OUTRO) v = "Outro: " + (r[n + "Outro"] || "").trim();
      if (Array.isArray(v)) v = v.map(x => x === OUTRO ? "Outro: " + (r[n + "Outro"] || "").trim() : x);
      if (typeof v === "string") v = v.trim();
      out[n] = v;
    });
    return out;
  }

  function concluir() {
    const resp = respostasFinais();
    const spam = !!$("#potinho").value;
    const rec = recomendar(resp);
    const lead = {
      id: "L" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      criadoEm: new Date().toISOString(), status: "Novo contato", origem: "diagnóstico",
      respostas: resp, pacoteRecomendado: rec, pacoteEscolhido: null, viuPacotes: false,
      reuniao: null, temperatura: temperatura(resp), observacoes: "", valorFechado: null
    };
    if (!spam) Store.salvarLead(lead);
    estado.leadId = lead.id; estado.fase = "cozinhando"; estado.lead = lead; salvar();
    track("diag_concluido", { pacote: rec });
    roleta.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-40px)" }], { duration: movimentoReduzido() ? 1 : 450, fill: "forwards" })
      .finished.then(() => {
        roleta.hidden = true;
        const coz = $("#cozinhando"); coz.hidden = false; estrelas();
        scrollTo({ top: 0 });
        setTimeout(() => { coz.hidden = true; mostrarResultado(); }, movimentoReduzido() ? 200 : 1700);
      });
  }

  /* ---------------- resultado ---------------- */
  const pacotePorId = id => C.pacotes.find(p => p.id === id) || C.pacotes[0];
  function mostrarResultado() {
    const lead = estado.lead, resp = lead.respostas;
    estado.fase = "resultado"; salvar(); estrelas();
    const nome = (resp.nome || "").split(" ")[0] || "";
    const t = $("#resultadoTitulo");
    t.innerHTML = `Pronto${nome ? ", " + esc(nome) : ""}! Olha o que <em>a gente entendeu</em>`;
    t.removeAttribute("data-mixado"); mixTipo(t.parentElement);
    // junta as respostas numa frase: só a primeira letra de cada item muda, nomes próprios ficam intactos
    const juntar = a => (Array.isArray(a) ? a : [a]).filter(Boolean)
      .map((s, i) => i === 0 ? s : s.charAt(0).toLocaleLowerCase("pt-BR") + s.slice(1)).join(", ");
    $("#resumo").innerHTML = [
      ["o que mais aperreia hoje", juntar(resp.dores)],
      ["o que você quer agora", juntar(resp.objetivos)],
      ["onde quer chegar em 5 anos", juntar(resp.visao5anos)]
    ].filter(x => x[1]).map(([b, s]) => `<li><b>${esc(b)}</b><span>${esc(s)}</span></li>`).join("");

    $("#pacotes").innerHTML = C.pacotes.map(p => {
      const rec = p.id === lead.pacoteRecomendado;
      const preco = p.preco != null
        ? `<small>investimento a partir de</small><span class="valor">${brl(p.preco)}</span><span class="mes">/mês</span>`
        : `<small>investimento a partir de</small><span class="valor a-definir">valor a definir</span>`;
      return `<article class="pacote${rec ? " recomendado couro pesponto" : ""}" data-id="${p.id}">
        ${rec ? `<span class="pacote-selo"><span class="xilo">${XILO.estrela}</span>recomendado pra você</span>` : ""}
        <div class="pacote-cabeca"><h4 class="pacote-nome">${esc(p.nome)}</h4>
        <p class="pacote-frase">${esc(p.frase)}</p></div>
        <div class="pacote-preco">${preco}</div>
        <ul class="lista-estrela">${p.itens.map(i => `<li>${esc(i)}</li>`).join("")}</ul>
        <button class="btn ${rec ? "claro" : "vazado"}" data-escolher="${p.id}">${rec ? "Agendar conversa" : "Conversar sobre esse"}</button>
      </article>`;
    }).join("");

    const sec = $("#resultado"); sec.hidden = false;
    if (!movimentoReduzido()) {
      sec.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 700, easing: "cubic-bezier(.2,.7,.1,1)" });
      $$(".pacote", sec).forEach((p, i) => p.animate([{ opacity: 0, transform: "translateY(40px) rotate(" + (i - 1) * 2 + "deg)" }, { opacity: 1, transform: p.classList.contains("recomendado") && innerWidth > 760 ? "translateY(-12px)" : "none" }], { duration: 800, delay: 350 + i * 140, easing: "cubic-bezier(.2,.7,.1,1)", fill: "backwards" }));
    }
    sec.focus({ preventScroll: true });
    if (!lead.viuPacotes) { Store.atualizarLead(lead.id, { viuPacotes: true }); lead.viuPacotes = true; salvar(); track("pacotes_vistos", { pacote: lead.pacoteRecomendado }); }
  }

  $("#pacotes").addEventListener("click", e => {
    const b = e.target.closest("[data-escolher]"); if (!b) return;
    escolherPacote(b.dataset.escolher);
  });
  $("#soWhats").addEventListener("click", () => {
    Store.atualizarLead(estado.leadId, { pediuWhatsapp: true });
    track("pediu_whatsapp");
    mostrarPronto(null);
  });

  /* ---------------- agenda ---------------- */
  const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const ag = { formato: null, data: null, hora: null };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const quando = (data, hora) => { const [y, m, d] = data.split("-").map(Number), [h, mi] = hora.split(":").map(Number); return new Date(y, m - 1, d, h, mi); };
  const limite = () => Date.now() + C.agenda.antecedenciaHoras * 3600e3;

  function diasDisponiveis() {
    const out = [], hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    for (let k = 0; k <= C.agenda.diasAFrente + 7 && out.length < C.agenda.diasAFrente; k++) {
      const d = new Date(hoje); d.setDate(hoje.getDate() + k);
      if (!C.agenda.diasSemana.includes(d.getDay())) continue;
      if (C.agenda.horarios.some(h => quando(iso(d), h).getTime() > limite())) out.push(d);
    }
    return out;
  }

  function escolherPacote(id) {
    const p = pacotePorId(id);
    Store.atualizarLead(estado.leadId, { pacoteEscolhido: id });
    estado.lead.pacoteEscolhido = id; salvar();
    track("pacote_escolhido", { pacote: id, recomendado: id === estado.lead.pacoteRecomendado });
    const a = $("#agenda"); a.hidden = false;
    mixTipo(a);
    $("#agendaPacote").textContent = `Conversa sobre o pacote ${p.nome}. Leva uns ${C.agenda.duracaoMin} minutos.`;
    ag.formato = ag.formato || estado.lead.respostas.preferenciaReuniao || "Online";
    desenharFormato();
    const dias = diasDisponiveis();
    $("#dias").innerHTML = dias.map(d => `<button type="button" class="dia" role="radio" aria-checked="false" data-data="${iso(d)}"><span class="sem">${SEM[d.getDay()]}</span><span class="num">${String(d.getDate()).padStart(2, "0")}</span><span class="mes">${MES[d.getMonth()]}</span></button>`).join("");
    if (dias.length) escolherDia(ag.data && dias.some(d => iso(d) === ag.data) ? ag.data : iso(dias[0]));
    a.scrollIntoView({ behavior: movimentoReduzido() ? "auto" : "smooth", block: "start" });
    setTimeout(() => a.focus({ preventScroll: true }), 500);
  }
  function desenharFormato() {
    $$("#formato button").forEach(b => b.setAttribute("aria-checked", String(b.dataset.valor === ag.formato)));
    $("#agendaLocal").textContent = ag.formato === "Presencial" ? C.agenda.localPresencial : C.agenda.online;
  }
  function escolherDia(data) {
    ag.data = data; ag.hora = null; $("#agendaErro").textContent = "";
    $$("#dias .dia").forEach(b => b.setAttribute("aria-checked", String(b.dataset.data === data)));
    const ocupados = new Set(Store.slotsOcupados());
    const livres = C.agenda.horarios.map(h => ({ h, ok: quando(data, h).getTime() > limite() && !ocupados.has(data + " " + h) }));
    $("#horas").innerHTML = livres.some(x => x.ok)
      ? livres.map(x => `<button type="button" class="hora" role="radio" aria-checked="false" data-hora="${x.h}" ${x.ok ? "" : "disabled"}>${x.h}</button>`).join("")
      : `<p class="horas-vazio">Esse dia lotou. Escolhe outro, por favor.</p>`;
  }
  $("#formato").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { ag.formato = b.dataset.valor; desenharFormato(); } });
  $("#dias").addEventListener("click", e => { const b = e.target.closest(".dia"); if (b) escolherDia(b.dataset.data); });
  $("#horas").addEventListener("click", e => {
    const b = e.target.closest(".hora"); if (!b || b.disabled) return;
    ag.hora = b.dataset.hora; $("#agendaErro").textContent = "";
    $$("#horas .hora").forEach(x => x.setAttribute("aria-checked", String(x === b)));
  });
  $("#confirmar").addEventListener("click", () => {
    if (!ag.data || !ag.hora) { $("#agendaErro").textContent = !ag.data ? "Escolhe um dia." : "Escolhe um horário."; return; }
    if (new Set(Store.slotsOcupados()).has(ag.data + " " + ag.hora)) { $("#agendaErro").textContent = "Esse horário acabou de ser ocupado. Escolhe outro."; escolherDia(ag.data); return; }
    const reuniao = { data: ag.data, hora: ag.hora, formato: ag.formato, pacote: estado.lead.pacoteEscolhido, marcadaEm: new Date().toISOString() };
    Store.atualizarLead(estado.leadId, { reuniao, preferenciaReuniao: ag.formato });
    track("reuniao_marcada", { formato: ag.formato, pacote: reuniao.pacote });
    mostrarPronto(reuniao);
  });

  /* ---------------- pronto ---------------- */
  function mostrarPronto(reuniao) {
    estado.fase = "pronto"; salvar(); estrelas();
    $("#resultado").hidden = true;
    const s = $("#pronto"); s.hidden = false;
    const lead = estado.lead, resp = lead.respostas, p = pacotePorId(lead.pacoteEscolhido || lead.pacoteRecomendado);
    const t = $("#prontoTitulo");
    t.innerHTML = reuniao ? "Tá <em>marcado!</em>" : "<em>Combinado!</em>";
    t.removeAttribute("data-mixado"); mixTipo(s);
    $("#prontoTexto").textContent = reuniao
      ? "Recebemos suas informações! Nossa equipe vai analisar os objetivos da sua empresa e chegar na conversa com possibilidades de divulgação pensadas pra ela."
      : "Recebemos suas informações! Nossa equipe vai analisar os objetivos da sua empresa e te chamar no WhatsApp pra apresentar possibilidades de divulgação personalizadas.";
    const det = [];
    if (reuniao) {
      const d = quando(reuniao.data, reuniao.hora);
      det.push(["dia", d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })]);
      det.push(["horário", reuniao.hora]);
      det.push(["formato", reuniao.formato === "Presencial" ? "Presencial. " + C.agenda.localPresencial : "Online. " + C.agenda.online]);
    } else det.push(["contato", resp.whatsapp]);
    det.push(["pacote de referência", p.nome]);
    $("#prontoDetalhes").innerHTML = det.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("");

    const acoes = [];
    if (reuniao) {
      const ini = quando(reuniao.data, reuniao.hora), fim = new Date(ini.getTime() + C.agenda.duracaoMin * 60e3);
      const f = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}00`;
      const url = "https://calendar.google.com/calendar/render?action=TEMPLATE"
        + "&text=" + encodeURIComponent("Conversa com o Kactus Podcast")
        + "&dates=" + f(ini) + "/" + f(fim)
        + "&details=" + encodeURIComponent("Estratégia de divulgação para " + (resp.empresa || "sua empresa") + ". Pacote de referência: " + p.nome + ".")
        + "&location=" + encodeURIComponent(reuniao.formato === "Presencial" ? C.agenda.localPresencial : C.agenda.online);
      acoes.push(`<a class="btn claro" href="${url}" target="_blank" rel="noopener">Adicionar à agenda</a>`);
    }
    const w = linkWhats(`Oi! Sou ${resp.nome} da ${resp.empresa}. Acabei de fazer o diagnóstico no site do Kactus${reuniao ? ` e marquei uma conversa pra ${reuniao.data.split("-").reverse().join("/")} às ${reuniao.hora}` : ""}. Pacote de referência: ${p.nome}.`);
    if (w) acoes.push(`<a class="btn verde" href="${w}" target="_blank" rel="noopener">Falar no WhatsApp</a>`);
    acoes.push(`<a class="btn vazado" href="index.html">Voltar pro site</a>`);
    $("#prontoAcoes").innerHTML = acoes.join("");
    scrollTo({ top: 0, behavior: movimentoReduzido() ? "auto" : "smooth" });
    s.focus({ preventScroll: true });
    try { sessionStorage.removeItem(CHAVE); } catch (e) {}
  }

  /* ---------------- patrocinadores ---------------- */
  function patrocinadores() {
    const lista = C.patrocinadores && C.patrocinadores.length ? C.patrocinadores : null;
    const um = lista
      ? lista.map(p => `<a class="patro" ${p.url ? `href="${esc(p.url)}" target="_blank" rel="noopener"` : ""} aria-label="${esc(p.nome)}"><img src="${esc(p.logo)}" alt="${esc(p.nome)}" loading="lazy"></a>`).join("")
      : Array.from({ length: 6 }, () => `<span class="patro vazio">sua marca aqui</span>`).join("");
    const t = $("#patroTrilho");
    t.innerHTML = um;
    while (t.scrollWidth < innerWidth * 1.1 && t.children.length < 60) t.innerHTML += um;
    t.innerHTML += t.innerHTML;
    if (!lista) $("#tituloPatro").textContent = "patrocinadores do kactus";
  }

  /* ---------------- início ---------------- */
  $$("[data-xilo]").forEach(el => { el.innerHTML = XILO[el.dataset.xilo] || ""; });
  mixTipo();
  montar(); estrelas(); patrocinadores();
  Store.registrarVisita("diagnostico");

  function abrirRoleta(focar) {
    $("#intro").hidden = true; roleta.hidden = false;
    estado.fase = "roleta"; salvar();
    posicionar(); irPara(estado.atual, focar);
  }
  $("#comecar").addEventListener("click", () => { track("diag_inicio"); abrirRoleta(true); });

  // retomada: se a pessoa recarregar no meio, volta de onde parou
  if (estado.fase === "roleta") abrirRoleta(false);
  else if ((estado.fase === "resultado" || estado.fase === "cozinhando") && estado.lead) { $("#intro").hidden = true; mostrarResultado(); }
})();
