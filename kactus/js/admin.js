/* ==========================================================
   PAINEL DO KACTUS: contatos, funil, reuniões, inteligência
   e dicas. PROTÓTIPO: lê os dados do navegador (Store).
   ========================================================== */
(function () {
  const C = window.KACTUS, P = window.KPERGUNTAS;
  const { Store, esc, brl, recomendar, temperatura, rotuloTemperatura, mixTipo } = window.KX;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const ETAPAS_FUNIL = ["Novo contato", "Em análise", "Contatado", "Proposta enviada", "Em negociação", "Fechado", "Perdido"];
  const resolver = (v, r) => typeof v === "function" ? v(r) : v;
  const R = l => l.respostas || {};
  const pacoteNome = id => (C.pacotes.find(p => p.id === id) || {}).nome || "não definido";
  const pct = (a, b) => b ? Math.round(a / b * 100) + "%" : "0%";
  const frase = t => { const s = String(t).toLocaleLowerCase("pt-BR"); return s.charAt(0).toLocaleUpperCase("pt-BR") + s.slice(1); };
  const dataCurta = iso => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const quando = (d, h) => { const [y, m, dd] = d.split("-").map(Number), [hh, mi] = h.split(":").map(Number); return new Date(y, m - 1, dd, hh, mi); };
  const tempHTML = t => `<span class="temp ${rotuloTemperatura(t || 0)}">${rotuloTemperatura(t || 0)} ${String((t || 0).toFixed ? t.toFixed(1) : t).replace(".", ",")}</span>`;
  const zap = l => {
    let n = String(R(l).whatsapp || "").replace(/\D/g, "");
    if (!n) return null;
    if (n.length <= 11) n = "55" + n;
    return `https://wa.me/${n}?text=${encodeURIComponent(`Oi, ${(R(l).nome || "").split(" ")[0]}! Aqui é do Kactus Podcast. Vi seu diagnóstico da ${R(l).empresa || "sua empresa"} e queria conversar com você.`)}`;
  };

  /* ---------------- entrada ---------------- */
  const OK = "kactus_admin_ok";
  function entrou() { try { return sessionStorage.getItem(OK) === "1"; } catch (e) { return false; } }
  $("#formEntrada").addEventListener("submit", e => {
    e.preventDefault();
    if ($("#senha").value === C.admin.senha) { try { sessionStorage.setItem(OK, "1"); } catch (er) {} abrir(); }
    else { $("#erroEntrada").textContent = "Senha não confere. Tenta de novo."; $("#senha").select(); }
  });
  $("#sair").addEventListener("click", () => { try { sessionStorage.removeItem(OK); } catch (e) {} location.reload(); });

  function abrir() {
    $("#entrada").hidden = true; $("#painel").hidden = false;
    mixTipo(); tudo();
  }

  /* ---------------- abas ---------------- */
  let abaAtual = "geral";
  $(".abas").addEventListener("click", e => {
    const b = e.target.closest("[data-aba]"); if (!b) return;
    abaAtual = b.dataset.aba;
    $$(".abas [data-aba]").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    $$(".aba").forEach(s => { s.hidden = s.id !== "aba-" + abaAtual; });
    if (abaAtual === "contatos") { try { localStorage.setItem("kactus_admin_visto", Date.now()); } catch (er) {} }
    tudo();
  });

  function tudo() {
    geral(); funil(); contatos(); reunioes(); inteligencia(); dicas(); novos();
    $("#atualizado").textContent = "Atualizado às " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  // se outra aba do navegador gravar um diagnóstico novo, o painel atualiza sozinho
  addEventListener("storage", e => { if (/^kactus_/.test(e.key || "") && entrou()) tudo(); });

  function novos() {
    let visto = 0; try { visto = +localStorage.getItem("kactus_admin_visto") || 0; } catch (e) {}
    const n = Store.leads().filter(l => new Date(l.criadoEm).getTime() > visto).length;
    const b = $("#novos"); b.hidden = !n; b.textContent = n;
  }

  /* ---------------- números do funil ---------------- */
  function numeros() {
    const leads = Store.leads(), ev = Store.eventos(), vis = Store.visitas();
    const sids = tipo => new Set(ev.filter(e => e.tipo === tipo).map(e => e.sid));
    const home = vis.filter(v => v.pagina === "home");
    const maxEtapa = {};
    ev.forEach(e => { if (e.tipo === "diag_etapa") maxEtapa[e.sid] = Math.max(maxEtapa[e.sid] || 0, e.etapa); if (e.tipo === "diag_concluido") maxEtapa[e.sid] = 10; });
    const alcance = Array.from({ length: P.length }, (_, i) => Object.values(maxEtapa).filter(m => m >= i + 1).length);
    const fechados = leads.filter(l => l.status === "Fechado");
    return {
      leads, visitas: home.length, pessoas: new Set(home.map(v => v.sid)).size,
      cliques: sids("clique_quero_divulgar").size, inicio: Math.max(sids("diag_inicio").size, leads.length),
      concluiram: leads.length, viram: leads.filter(l => l.viuPacotes).length,
      reunioes: leads.filter(l => l.reuniao).length, fechados: fechados.length,
      receita: fechados.reduce((s, l) => s + (+l.valorFechado || 0), 0), alcance
    };
  }

  function hbarras(itens, total) {
    if (!itens.length) return `<p class="vazio">Ainda sem dados.</p>`;
    const max = total || Math.max(...itens.map(i => i[1]), 1);
    return `<div class="hbarras">${itens.map(([rot, n, extra]) => `
      <div class="hbarra"><span>${esc(rot)}</span><b>${n}${extra ? ` <small>${esc(extra)}</small>` : ""}</b>
      <div class="hbarra-trilho"><span style="width:${Math.max(2, n / max * 100)}%"></span></div></div>`).join("")}</div>`;
  }

  /* ---------------- visão geral ---------------- */
  function geral() {
    const n = numeros();
    const k = [
      ["Visitas no site", n.visitas, n.pessoas === 1 ? "1 pessoa" : n.pessoas + " pessoas"],
      ["Começaram o diagnóstico", n.inicio],
      ["Concluíram", n.concluiram, pct(n.concluiram, n.inicio)],
      ["Viram os pacotes", n.viram],
      ["Reuniões marcadas", n.reunioes, pct(n.reunioes, n.concluiram)],
      ["Contratos fechados", n.fechados],
      ["Receita fechada", brl(n.receita)],
      ["Conversão geral", pct(n.fechados, n.concluiram), "dos diagnósticos"]
    ];
    $("#kpis").innerHTML = k.map(([a, b, c]) => `<dl class="kpi"><dt>${esc(a)}</dt><dd>${esc(b)}${c ? `<small>${esc(c)}</small>` : ""}</dd></dl>`).join("");
    $("#caminho").innerHTML = hbarras([
      ["Visitaram o site", n.pessoas], ["Clicaram em quero divulgar", n.cliques], ["Começaram o diagnóstico", n.inicio],
      ["Concluíram e viram os pacotes", n.concluiram], ["Marcaram conversa", n.reunioes], ["Fecharam contrato", n.fechados]
    ]);
    const curtos = P.map((e, i) => frase(resolver(e.titulo, {})).replace(/\?$/, ""));
    $("#desistencia").innerHTML = n.alcance.some(Boolean)
      ? hbarras(n.alcance.map((v, i) => [`${i + 1}. ${curtos[i]}`, v, i ? pct(v, n.alcance[0]) : ""]))
      : `<p class="vazio">Ainda sem dados.</p>`;
    const prio = n.leads.filter(l => !l.reuniao && ["Novo contato", "Em análise", "Contatado"].includes(l.status))
      .sort((a, b) => (b.temperatura || 0) - (a.temperatura || 0)).slice(0, 8);
    $("#prioridade").innerHTML = prio.length ? prio.map(l => `
      <div class="linha-contato">
        <div><button class="nome" data-abrir="${l.id}">${esc(R(l).empresa)}</button>
        <span>${esc(R(l).nome || "")}, ${l.pediuWhatsapp ? "pediu contato no WhatsApp" : l.viuPacotes ? "viu os pacotes e não agendou" : "ainda não viu os pacotes"}. Pacote ${esc(pacoteNome(l.pacoteRecomendado))}.</span></div>
        <div>${tempHTML(l.temperatura)}</div>
      </div>`).join("") : `<p class="vazio">Ninguém esperando. Bom sinal.</p>`;
  }

  /* ---------------- funil (kanban) ---------------- */
  function funil() {
    const leads = Store.leads();
    $("#kanban").innerHTML = ETAPAS_FUNIL.map(s => {
      const da = leads.filter(l => (l.status || "Novo contato") === s);
      return `<section class="coluna" data-status="${s}" aria-label="${s}"><h3>${s}<span>${da.length}</span></h3>
        ${da.map(l => `<button class="card" draggable="true" data-abrir="${l.id}" data-id="${l.id}">
          <b>${esc(R(l).empresa)}</b><span>${esc(R(l).nome || "")}, ${esc(R(l).cidade || "")}</span>
          <span>${esc(pacoteNome(l.pacoteEscolhido || l.pacoteRecomendado))}${l.reuniao ? ", reunião " + l.reuniao.data.split("-").reverse().slice(0, 2).join("/") + " " + l.reuniao.hora : ""}</span>
          ${tempHTML(l.temperatura)}</button>`).join("")}
      </section>`;
    }).join("");
  }
  let arrastado = null;
  $("#kanban").addEventListener("dragstart", e => { const c = e.target.closest(".card"); if (!c) return; arrastado = c.dataset.id; c.classList.add("arrastando"); e.dataTransfer.effectAllowed = "move"; });
  $("#kanban").addEventListener("dragend", e => { const c = e.target.closest(".card"); c && c.classList.remove("arrastando"); $$(".coluna").forEach(x => x.classList.remove("alvo")); });
  $("#kanban").addEventListener("dragover", e => { const col = e.target.closest(".coluna"); if (!col || !arrastado) return; e.preventDefault(); $$(".coluna").forEach(x => x.classList.toggle("alvo", x === col)); });
  $("#kanban").addEventListener("drop", e => {
    const col = e.target.closest(".coluna"); if (!col || !arrastado) return;
    e.preventDefault(); Store.atualizarLead(arrastado, { status: col.dataset.status }); arrastado = null; tudo();
  });

  /* ---------------- contatos ---------------- */
  $("#filtroStatus").innerHTML = `<option value="">Todas as etapas</option>` + ETAPAS_FUNIL.map(s => `<option>${s}</option>`).join("");
  $("#busca").addEventListener("input", contatos);
  $("#filtroStatus").addEventListener("change", contatos);
  function contatos() {
    const q = $("#busca").value.trim().toLocaleLowerCase("pt-BR"), st = $("#filtroStatus").value;
    const lista = Store.leads().filter(l => (!st || l.status === st) && (!q || [R(l).empresa, R(l).nome, R(l).cidade, R(l).segmento].join(" ").toLocaleLowerCase("pt-BR").includes(q)));
    $("#tabela").innerHTML = `<thead><tr><th>Data</th><th>Empresa</th><th>Responsável</th><th>Segmento e cidade</th><th>Temperatura</th><th>Pacote</th><th>Reunião</th><th>Etapa</th></tr></thead>
      <tbody>${lista.length ? lista.map(l => `<tr tabindex="0" data-abrir="${l.id}">
        <td>${dataCurta(l.criadoEm)}</td><td><b>${esc(R(l).empresa)}</b></td><td>${esc(R(l).nome || "")}</td>
        <td>${esc(R(l).segmento || "")}, ${esc(R(l).cidade || "")}</td><td>${tempHTML(l.temperatura)}</td>
        <td>${esc(pacoteNome(l.pacoteEscolhido || l.pacoteRecomendado))}</td>
        <td>${l.reuniao ? l.reuniao.data.split("-").reverse().slice(0, 2).join("/") + " " + l.reuniao.hora + ", " + l.reuniao.formato.toLowerCase() : "não marcou"}</td>
        <td><span class="etapa" data-s="${esc(l.status)}">${esc(l.status)}</span></td></tr>`).join("")
        : `<tr><td colspan="8" class="vazio">Nenhum contato ${q || st ? "com esse filtro" : "ainda. Quando alguém concluir o diagnóstico, aparece aqui"}.</td></tr>`}</tbody>`;
  }
  $("#tabela").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.dataset.abrir) gaveta(e.target.dataset.abrir); });

  /* ---------------- reuniões ---------------- */
  function reunioes() {
    const lista = Store.leads().filter(l => l.reuniao).map(l => ({ l, t: quando(l.reuniao.data, l.reuniao.hora) })).sort((a, b) => a.t - b.t);
    if (!lista.length) { $("#listaReunioes").innerHTML = `<p class="vazio">Nenhuma reunião marcada ainda.</p>`; return; }
    const agora = Date.now(), dias = {};
    lista.forEach(x => { (dias[x.l.reuniao.data] = dias[x.l.reuniao.data] || []).push(x); });
    $("#listaReunioes").innerHTML = Object.entries(dias).map(([d, xs]) => `
      <div class="dia-reuniao"><h3>${frase(quando(d, "12:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }))}</h3>
      ${xs.map(({ l, t }) => `<div class="reuniao ${t < agora ? "passou" : ""}">
        <span class="hora">${l.reuniao.hora}</span>
        <div><b>${esc(R(l).empresa)}</b><br><span class="miudo">${esc(R(l).nome || "")}, ${esc(l.reuniao.formato)}, pacote ${esc(pacoteNome(l.reuniao.pacote || l.pacoteRecomendado))}${t < agora ? ", já passou" : ""}</span></div>
        <button class="btn vazado" data-abrir="${l.id}" style="--b-fg:var(--cafe);min-height:40px;padding:.4rem 1rem;font-size:.9rem">Abrir</button>
      </div>`).join("")}</div>`).join("");
  }

  /* ---------------- inteligência ---------------- */
  function contar(leads, campo) {
    const m = new Map(); let resp = 0;
    leads.forEach(l => {
      let v = R(l)[campo]; if (v == null || v === "") return; resp++;
      (Array.isArray(v) ? v : [v]).forEach(x => { const k = /^Outro:/.test(x) ? "Outro" : String(x).trim(); m.set(k, (m.get(k) || 0) + 1); });
    });
    return { lista: Array.from(m.entries()).sort((a, b) => b[1] - a[1]), resp };
  }
  const normalizar = s => frase(String(s || "").trim());
  function inteligencia() {
    const leads = Store.leads();
    if (!leads.length) { $("#rankings").innerHTML = `<article class="bloco"><p class="vazio">Quando chegarem os primeiros diagnósticos, as respostas aparecem aqui agrupadas. Use "Carregar dados de exemplo" pra ver como fica.</p></article>`; return; }
    const bloco = (titulo, campo, nota) => {
      const { lista, resp } = contar(leads, campo);
      return `<article class="bloco"><h3>${esc(titulo)}</h3>${nota ? `<p class="miudo">${esc(nota)}</p>` : ""}${hbarras(lista.slice(0, 8).map(([k, n]) => [k, n, pct(n, resp)]), resp)}</article>`;
    };
    // quem cuida + satisfação média
    const grupos = {};
    leads.forEach(l => { const q = R(l).quemCuida; if (!q) return; (grupos[q] = grupos[q] || []).push(R(l).satisfacao); });
    const quem = Object.entries(grupos).sort((a, b) => b[1].length - a[1].length).map(([q, s]) => {
      const notas = s.filter(x => typeof x === "number");
      return [q, s.length, notas.length ? "nota média " + (notas.reduce((a, b) => a + b, 0) / notas.length).toFixed(1).replace(".", ",") : ""];
    });
    // pacote recomendado × agendou
    const pac = C.pacotes.map(p => { const rec = leads.filter(l => l.pacoteRecomendado === p.id); return [p.nome, rec.length, pct(rec.filter(l => l.reuniao).length, rec.length) + " agendaram"]; });
    // segmentos e cidades com grafia normalizada
    const seg = {}, cid = {};
    leads.forEach(l => { const s = normalizar(R(l).segmento), c = normalizar(R(l).cidade); if (s) seg[s] = (seg[s] || 0) + 1; if (c) cid[c] = (cid[c] || 0) + 1; });
    const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => [k, n, pct(n, leads.length)]);
    const falas = leads.filter(l => R(l).marketingIdeal).slice(0, 6);
    $("#rankings").innerHTML = [
      bloco("Maiores aperreios", "dores"),
      bloco("O que incomoda no marketing atual", "incomodos", "Erros dos outros fornecedores. O Kactus não pode repetir."),
      bloco("O que falta pra quem não tem ninguém", "faltas"),
      `<article class="bloco"><h3>Quem cuida do marketing hoje</h3>${hbarras(quem, leads.length)}</article>`,
      bloco("O que querem alcançar", "objetivos"),
      bloco("Formatos que imaginam", "formatos"),
      bloco("Onde querem estar em 5 anos", "visao5anos"),
      bloco("Se nada mudar no próximo ano", "consequencia"),
      bloco("Investimento previsto por mês", "investimento"),
      `<article class="bloco"><h3>Pacote recomendado e quem agendou</h3>${hbarras(pac, leads.length)}</article>`,
      `<article class="bloco"><h3>Segmentos</h3>${hbarras(top(seg), leads.length)}</article>`,
      `<article class="bloco"><h3>Cidades</h3>${hbarras(top(cid), leads.length)}</article>`,
      bloco("Como preferem conversar", "preferenciaReuniao"),
      `<article class="bloco"><h3>Marketing dos sonhos, nas palavras deles</h3><p class="miudo">Use essas frases na proposta: é o cliente falando.</p>
        ${falas.length ? `<ul class="falas">${falas.map(l => `<li>“${esc(R(l).marketingIdeal)}”<span>${esc(normalizar(R(l).segmento))}, ${esc(normalizar(R(l).cidade))}</span></li>`).join("")}</ul>` : `<p class="vazio">Ninguém escreveu ainda.</p>`}</article>`
    ].join("");
  }

  /* ---------------- dicas ---------------- */
  const SOLUCAO = {
    "Não vejo resultado": "Entregue um relatório mensal simples, com números que o dono entende.",
    "Custa caro pelo que entrega": "Mostre item por item o que cada pacote inclui, antes de falar de valor.",
    "Demora pra responder": "Combine um prazo de resposta e cumpra. Vale até colocar no contrato.",
    "Conteúdo genérico, sem a cara da marca": "Faça uma imersão na empresa antes de criar qualquer coisa.",
    "Não entende meu negócio": "Comece a reunião pelas respostas do diagnóstico, mostrando que você leu tudo.",
    "Só posta, não tem estratégia": "Apresente um plano de 90 dias logo na primeira conversa.",
    "Não recebo relatório": "Relatório mensal fixo, sempre no mesmo dia."
  };
  function dicas() {
    const leads = Store.leads(), n = numeros(), out = [];
    const add = (tipo, titulo, texto) => out.push({ tipo, titulo, texto });
    if (!leads.length) { $("#dicas").innerHTML = `<li class="dica"><span class="dica-tipo" data-t="site">começo</span><b>As dicas aparecem com os primeiros diagnósticos.</b><p>Use "Carregar dados de exemplo" no menu pra ver como ficam.</p></li>`; return; }
    const dores = contar(leads, "dores");
    if (dores.lista[0] && dores.lista[0][1] / dores.resp >= .25) add("fechar mais", `${pct(dores.lista[0][1], dores.resp)} dizem que o maior aperreio é "${dores.lista[0][0]}".`, "Abra a conversa por esse ponto e leve um exemplo do Kactus resolvendo exatamente isso.");
    const ag = leads.filter(l => R(l).quemCuida === "Uma agência" && typeof R(l).satisfacao === "number");
    if (ag.length >= 2) {
      const media = ag.reduce((s, l) => s + R(l).satisfacao, 0) / ag.length;
      if (media <= 6.5) add("fechar mais", `Quem já tem agência dá nota média ${media.toFixed(1).replace(".", ",")} pra ela.`, "Tem espaço pra trocar de fornecedor. Mostre na conversa como o Kactus faz diferente, sem falar mal de ninguém.");
    }
    const inc = contar(leads, "incomodos").lista.filter(([k]) => SOLUCAO[k]);
    inc.slice(0, 2).forEach(([k, q]) => add("produto", `Erro pra não repetir: "${k}" (${q} ${q === 1 ? "pessoa" : "pessoas"}).`, SOLUCAO[k]));
    const viuSem = leads.filter(l => l.viuPacotes && !l.reuniao);
    if (leads.length >= 3 && viuSem.length / leads.length >= .35) add("fechar mais", `${pct(viuSem.length, leads.length)} viram os pacotes e não marcaram conversa.`, "Chame essas pessoas no WhatsApp em até 24 horas. A lista está em Visão geral, no bloco Pra chamar primeiro.");
    const quentes = leads.filter(l => (l.temperatura || 0) >= 6.5 && l.status === "Novo contato");
    if (quentes.length) add("fechar mais", `${quentes.length} ${quentes.length === 1 ? "contato quente parado" : "contatos quentes parados"} em Novo contato.`, "Quem está quente esfria rápido. Chame hoje.");
    let pior = null;
    for (let i = 1; i < n.alcance.length; i++) {
      const a = n.alcance[i - 1], b = n.alcance[i];
      if (a >= 4) { const queda = (a - b) / a; if (!pior || queda > pior.q) pior = { i, q: queda }; }
    }
    if (pior && pior.q >= .2) add("site", `Muita gente para na pergunta ${pior.i + 1} (${Math.round(pior.q * 100)}% desistem ali).`, `"${frase(resolver(P[pior.i].titulo, {}))}" Vale simplificar essa pergunta ou deixar algum campo opcional.`);
    const inv = contar(leads, "investimento"), nd = (inv.lista.find(([k]) => k === "Ainda não defini") || [0, 0])[1];
    if (inv.resp && nd / inv.resp >= .3) add("fechar mais", `${pct(nd, inv.resp)} ainda não definiram quanto investir.`, "Leve exemplos concretos pra conversa: quanto custa aparecer no podcast e o que isso traz.");
    const fmt = contar(leads, "formatos"), ns = (fmt.lista.find(([k]) => /^Ainda não sei/.test(k)) || [0, 0])[1];
    if (fmt.resp && ns / fmt.resp >= .25) add("produto", `${pct(ns, fmt.resp)} não sabem qual formato é melhor pra eles.`, "Crie um pacote de entrada pra testar por um mês. Reduz o medo de errar.");
    const seg = {}; leads.forEach(l => { const s = normalizar(R(l).segmento); if (s) seg[s] = (seg[s] || 0) + 1; });
    const topSeg = Object.entries(seg).sort((a, b) => b[1] - a[1])[0];
    if (topSeg && topSeg[1] >= 2) add("produto", `${topSeg[0]} é o segmento que mais procura o Kactus (${topSeg[1]}).`, "Grave um episódio com alguém desse segmento e use como case na apresentação.");
    const pref = contar(leads, "preferenciaReuniao"), pres = (pref.lista.find(([k]) => k === "Presencial") || [0, 0])[1];
    if (pref.resp >= 4) add("site", pres / pref.resp >= .6 ? "A maioria prefere conversar pessoalmente." : pres / pref.resp <= .4 ? "A maioria prefere conversar online." : "Presencial e online estão equilibrados.", pres / pref.resp >= .6 ? "Abra mais horários presenciais na agenda (config.js)." : "Mantenha bastante horário online e deixe o link pronto.");
    if (n.reunioes >= 3 && n.fechados / n.reunioes < .3) add("fechar mais", `Só ${pct(n.fechados, n.reunioes)} das reuniões viram contrato.`, "Comece a reunião pelo diagnóstico do cliente, depois o pacote. Termine com um próximo passo com data.");
    $("#dicas").innerHTML = out.length ? out.map(d => `<li class="dica"><span class="dica-tipo" data-t="${d.tipo}">${d.tipo}</span><b>${esc(d.titulo)}</b><p>${esc(d.texto)}</p></li>`).join("")
      : `<li class="dica"><span class="dica-tipo" data-t="site">tudo certo</span><b>Nenhum alerta agora.</b><p>Continue acompanhando conforme chegarem novos diagnósticos.</p></li>`;
  }

  /* ---------------- gaveta do contato ---------------- */
  document.addEventListener("click", e => { const b = e.target.closest("[data-abrir]"); if (b && !e.target.closest(".gaveta")) gaveta(b.dataset.abrir); });
  function rotuloDe(nome, r) {
    for (const et of P) {
      const c = resolver(et.campos, r).find(x => x.nome === nome);
      if (c) return c.rotulo || frase(resolver(et.titulo, r));
    }
    return nome;
  }
  function gaveta(id) {
    const l = Store.leads().find(x => x.id === id); if (!l) return;
    const r = R(l), g = $("#gaveta");
    const respostas = [];
    P.forEach(et => resolver(et.campos, r).forEach(c => {
      if (["nome", "whatsapp", "email", "consentimento"].includes(c.nome)) return;
      const v = r[c.nome]; if (v == null || v === "") return;
      respostas.push(`<div><dt>${esc(rotuloDe(c.nome, r))}</dt><dd>${esc(Array.isArray(v) ? v.join(", ") : v)}</dd></div>`);
    }));
    const z = zap(l);
    g.innerHTML = `<button class="gaveta-fechar" aria-label="Fechar">×</button>
      <p class="rotulo">${tempHTML(l.temperatura)} <span class="miudo">chegou em ${new Date(l.criadoEm).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span></p>
      <h2 id="gavetaTitulo">${esc(r.empresa)}</h2>
      <p class="gaveta-sub">${esc(r.nome || "")}, ${esc(r.segmento || "")}, ${esc(r.cidade || "")}</p>
      <div class="gaveta-acoes">
        ${z ? `<a class="btn verde" href="${z}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
        ${r.email ? `<a class="btn" href="mailto:${esc(r.email)}">E-mail</a>` : ""}
        ${r.instagram ? `<a class="btn vazado" style="--b-fg:var(--cafe)" href="${/^https?:/.test(r.instagram) ? esc(r.instagram) : "https://instagram.com/" + esc(r.instagram.replace(/^@/, ""))}" target="_blank" rel="noopener">Instagram</a>` : ""}
      </div>
      <div class="grupo"><h3>Negociação</h3>
        <label for="gStatus">Etapa</label><select id="gStatus">${ETAPAS_FUNIL.map(s => `<option ${s === l.status ? "selected" : ""}>${s}</option>`).join("")}</select>
        <label for="gValor">Valor fechado por mês (R$)</label><input id="gValor" type="number" min="0" step="50" value="${l.valorFechado || ""}" placeholder="0">
        <label for="gObs">Observações</label><textarea id="gObs" placeholder="O que ficou combinado, objeções, próximos passos…">${esc(l.observacoes || "")}</textarea>
        <div class="gaveta-rodape"><button class="btn" id="gSalvar">Salvar</button><button class="btn-texto" id="gApagar">Apagar contato</button></div>
      </div>
      <div class="grupo"><h3>Pacote e reunião</h3><dl>
        <div><dt>Recomendado pelo site</dt><dd>${esc(pacoteNome(l.pacoteRecomendado))}</dd></div>
        <div><dt>Escolhido pela pessoa</dt><dd>${l.pacoteEscolhido ? esc(pacoteNome(l.pacoteEscolhido)) : "ainda não escolheu"}</dd></div>
        <div><dt>Reunião</dt><dd>${l.reuniao ? `${quando(l.reuniao.data, l.reuniao.hora).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}, ${l.reuniao.hora}, ${esc(l.reuniao.formato.toLowerCase())}` : l.pediuWhatsapp ? "pediu contato pelo WhatsApp" : l.viuPacotes ? "viu os pacotes e não agendou" : "não marcou"}</dd></div>
        <div><dt>Contato</dt><dd>${esc(r.whatsapp || "")}${r.email ? "<br>" + esc(r.email) : ""}${r.melhorHorario ? "<br>Melhor horário: " + esc(r.melhorHorario.toLowerCase()) : ""}</dd></div>
      </dl></div>
      <div class="grupo"><h3>Diagnóstico</h3><dl>${respostas.join("")}</dl></div>`;
    $("#gavetaFundo").hidden = false; g.hidden = false;
    $(".gaveta-fechar", g).focus();
    $("#gSalvar").addEventListener("click", () => {
      Store.atualizarLead(id, { status: $("#gStatus").value, valorFechado: $("#gValor").value ? +$("#gValor").value : null, observacoes: $("#gObs").value });
      fecharGaveta(); tudo();
    });
    $("#gApagar").addEventListener("click", () => {
      if (confirm(`Apagar o contato de ${r.empresa}? Não dá pra desfazer.`)) { Store.removerLead(id); fecharGaveta(); tudo(); }
    });
    $(".gaveta-fechar", g).addEventListener("click", fecharGaveta);
  }
  function fecharGaveta() { $("#gaveta").hidden = true; $("#gavetaFundo").hidden = true; }
  $("#gavetaFundo").addEventListener("click", fecharGaveta);
  addEventListener("keydown", e => { if (e.key === "Escape" && !$("#gaveta").hidden) fecharGaveta(); });

  /* ---------------- ferramentas ---------------- */
  $("#exportar").addEventListener("click", () => {
    const leads = Store.leads();
    if (!leads.length) { alert("Ainda não tem contatos pra exportar."); return; }
    const chaves = Array.from(new Set(leads.flatMap(l => Object.keys(R(l)))));
    const cab = ["data", "etapa", "temperatura", "pacote recomendado", "pacote escolhido", "reunião", "valor fechado", "observações", ...chaves];
    const cel = v => `"${String(v == null ? "" : Array.isArray(v) ? v.join("; ") : v).replace(/"/g, '""')}"`;
    const linhas = leads.map(l => [new Date(l.criadoEm).toLocaleString("pt-BR"), l.status, l.temperatura, pacoteNome(l.pacoteRecomendado), l.pacoteEscolhido ? pacoteNome(l.pacoteEscolhido) : "", l.reuniao ? `${l.reuniao.data} ${l.reuniao.hora} ${l.reuniao.formato}` : "", l.valorFechado || "", l.observacoes || "", ...chaves.map(k => R(l)[k])].map(cel).join(";"));
    const blob = new Blob(["﻿" + [cab.map(cel).join(";"), ...linhas].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `kactus-contatos-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $("#limpar").addEventListener("click", () => {
    if (confirm("Apagar todos os contatos, reuniões e estatísticas guardados neste navegador? Não dá pra desfazer.")) { Store.limparTudo(); tudo(); }
  });
  $("#exemplos").addEventListener("click", () => {
    if (Store.leads().length && !confirm("Isso troca os dados atuais por dados de exemplo. Continuar?")) return;
    Store.substituirTudo(gerarExemplos()); tudo();
  });

  /* dados fictícios só pra visualizar o painel */
  function gerarExemplos() {
    const sorte = a => a[Math.floor(Math.random() * a.length)];
    const alguns = (a, max) => a.slice().sort(() => Math.random() - .5).slice(0, 1 + Math.floor(Math.random() * max));
    const empresas = ["Padaria Pão de Ouro", "Ótica Visão Clara", "Clínica Sorriso", "Loja Estilo Nosso", "Auto Peças Rocha", "Academia Força Total", "Restaurante Sabor do Sertão", "Construtora Alicerce", "Farmácia Bem Viver", "Escola Saber Mais", "Pet Shop Amigo Fiel", "Imobiliária Lar Doce", "Buffet Festa Boa", "Doceria Mel de Engenho", "Barbearia Cabra da Peste", "Moda Chita", "Açaí do Rio Poti", "Material de Construção Forte", "Laboratório Vida", "Churrascaria Brasa Viva", "Floricultura Mandacaru", "Odonto Prime", "Calçados Passo Certo", "Gráfica Cordel", "Hotel Encontro das Águas", "Café da Praça"];
    const nomes = ["Ana", "José", "Francisca", "Antônio", "Maria", "Raimundo", "Joana", "Carlos", "Luíza", "Pedro", "Rita", "Marcos", "Socorro", "Paulo"];
    const sobren = ["Silva", "Sousa", "Oliveira", "Lima", "Carvalho", "Araújo", "Rodrigues", "Pereira"];
    const cidades = ["Teresina", "Teresina", "Teresina", "Teresina", "Timon", "Parnaíba", "Picos", "Floriano", "Altos"];
    const falas = ["Quero que o povo lembre da minha loja quando pensar em presente.", "Queria aparecer pra quem ainda não me conhece, sem gastar à toa.", "Um marketing que traga cliente de verdade, não só curtida.", "Quero minha marca na boca do povo de Teresina.", "Que alguém cuide disso direito pra eu focar no negócio.", "Ser a primeira lembrança quando falarem em festa na cidade.", "Mostrar a história da empresa, que tem 20 anos e ninguém sabe."];
    const leads = [], eventos = [], visitas = [], agora = Date.now(), dia = 864e5;
    for (let i = 0; i < 26; i++) {
      const r = {}, sid = "ex" + i;
      P.forEach(et => resolver(et.campos, r).forEach(c => {
        if (c.nome === "empresa") r.empresa = empresas[i % empresas.length];
        else if (c.nome === "segmento") r.segmento = sorte(c.lista);
        else if (c.nome === "cidade") r.cidade = sorte(cidades);
        else if (c.nome === "instagram") r.instagram = "@" + r.empresa.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "").slice(0, 16);
        else if (c.nome === "nome") r.nome = sorte(nomes) + " " + sorte(sobren);
        else if (c.nome === "whatsapp") r.whatsapp = "(86) 9" + (8000 + Math.floor(Math.random() * 1999)) + "-" + (1000 + Math.floor(Math.random() * 8999));
        else if (c.nome === "email") r.email = r.nome.split(" ")[0].toLowerCase().normalize("NFD").replace(/[^a-z]/g, "") + "@exemplo.com";
        else if (c.nome === "marketingIdeal") { if (Math.random() < .55) r.marketingIdeal = sorte(falas); }
        else if (c.tipo === "unica") r[c.nome] = c.nome === "quemCuida" ? sorte(["Eu mesmo, no corre do dia a dia", "Eu mesmo, no corre do dia a dia", "Uma agência", "Uma agência", "Uma pessoa da minha equipe", "Um freelancer", "Ninguém, tá parado"]) : sorte(c.opcoes);
        else if (c.tipo === "multi") r[c.nome] = alguns(c.opcoes, c.max || 3);
        else if (c.tipo === "escala") r[c.nome] = Math.round(Math.random() * 6 + 2);
        else if (c.tipo === "aceite") r[c.nome] = true;
      }));
      const criado = agora - Math.random() * 28 * dia;
      const temReuniao = Math.random() < .55;
      let reuniao = null;
      if (temReuniao) {
        const d = new Date(criado + (2 + Math.floor(Math.random() * 6)) * dia); while (!C.agenda.diasSemana.includes(d.getDay())) d.setDate(d.getDate() + 1);
        reuniao = { data: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, hora: sorte(C.agenda.horarios), formato: r.preferenciaReuniao, pacote: null, marcadaEm: new Date(criado).toISOString() };
      }
      const status = temReuniao ? sorte(["Contatado", "Proposta enviada", "Em negociação", "Fechado", "Fechado", "Perdido", "Em análise"]) : sorte(["Novo contato", "Novo contato", "Em análise", "Contatado", "Perdido"]);
      const rec = recomendar(r);
      if (reuniao) reuniao.pacote = rec;
      leads.push({ id: "EX" + i, criadoEm: new Date(criado).toISOString(), status, origem: "exemplo", respostas: r, pacoteRecomendado: rec, pacoteEscolhido: reuniao ? rec : null, viuPacotes: true, reuniao, temperatura: temperatura(r), observacoes: "", valorFechado: status === "Fechado" ? sorte([1500, 2500, 2500, 4000]) : null });
      eventos.push({ tipo: "clique_quero_divulgar", ts: criado - 6e4, sid }, { tipo: "diag_inicio", ts: criado - 5e4, sid });
      for (let k = 1; k <= 10; k++) eventos.push({ tipo: "diag_etapa", etapa: k, ts: criado - 5e4 + k * 4e3, sid });
      eventos.push({ tipo: "diag_concluido", ts: criado, sid });
    }
    for (let j = 0; j < 22; j++) { // quem começou e desistiu no meio
      const sid = "des" + j, t = agora - Math.random() * 28 * dia, ate = sorte([1, 2, 3, 3, 3, 4, 6, 9, 9]);
      eventos.push({ tipo: "diag_inicio", ts: t, sid });
      for (let k = 1; k <= ate; k++) eventos.push({ tipo: "diag_etapa", etapa: k, ts: t + k * 4e3, sid });
      if (Math.random() < .7) eventos.push({ tipo: "clique_quero_divulgar", ts: t - 6e4, sid });
    }
    for (let v = 0; v < 240; v++) visitas.push({ ts: agora - Math.random() * 28 * dia, sid: "v" + Math.floor(Math.random() * 170), pagina: "home" });
    leads.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    return { leads, eventos, visitas };
  }

  if (entrou()) abrir();
})();
