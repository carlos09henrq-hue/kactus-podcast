/* ==========================================================
   PERGUNTAS DO DIAGNÓSTICO (usadas pela aba 2 e pelo painel)
   Pra mudar uma pergunta ou opção, mude aqui. As faixas de
   investimento vêm de config.js.
   ========================================================== */
(function () {
  const C = window.KACTUS;
  window.KPERGUNTAS = [
    {
      id: "empresa", titulo: "PRA COMEÇAR, me CONTA da SUA EMPRESA", colunas: true,
      campos: [
        { tipo: "text", nome: "empresa", rotulo: "Nome da empresa", obrig: true, placeholder: "Padaria Pão de Ouro", auto: "organization" },
        { tipo: "text", nome: "segmento", rotulo: "Segmento", obrig: true, placeholder: "alimentação, saúde, moda…", lista: ["Alimentação", "Saúde", "Moda e beleza", "Educação", "Construção", "Varejo", "Serviços", "Automotivo", "Agronegócio", "Tecnologia", "Eventos"] },
        { tipo: "text", nome: "cidade", rotulo: "Cidade", obrig: true, placeholder: "Teresina", auto: "address-level2" },
        { tipo: "text", nome: "instagram", rotulo: "Instagram ou site", placeholder: "@suaempresa" },
        { tipo: "unica", nome: "atendimento", rotulo: "Como vocês atendem?", obrig: true, largo: true, opcoes: ["Presencial", "Digital", "Os dois"] }
      ]
    },
    {
      id: "quem", titulo: "QUEM é QUE CUIDA do MARKETING aí HOJE?",
      campos: [{ tipo: "unica", nome: "quemCuida", obrig: true, cartoes: true, opcoes: ["Eu mesmo, no corre do dia a dia", "Uma pessoa da minha equipe", "Uma agência", "Um freelancer", "Ninguém, tá parado"] }]
    },
    {
      id: "satisfacao",
      titulo: r => /^Ninguém/.test(r.quemCuida || "") ? "E SEM NINGUÉM CUIDANDO, o QUE MAIS FAZ FALTA?"
        : r.quemCuida === "Uma agência" ? "E com a AGÊNCIA, TÁ GOSTANDO do RESULTADO?"
        : "E aí, TÁ GOSTANDO do RESULTADO?",
      ajuda: r => /^Ninguém/.test(r.quemCuida || "") ? "Escolha até 3." : "",
      campos: r => /^Ninguém/.test(r.quemCuida || "")
        ? [{ tipo: "multi", nome: "faltas", max: 3, obrig: true, opcoes: ["Não sei por onde começar", "Falta tempo", "Já tentei e não deu certo", "Medo de gastar e não ver retorno", "Não achei gente de confiança"], outro: true }]
        : [
          { tipo: "escala", nome: "satisfacao", rotulo: "De 0 a 10, quanto você tá satisfeito?", obrig: true },
          { tipo: "multi", nome: "incomodos", rotulo: "E o que mais incomoda?", obrig: true, opcoes: ["Não vejo resultado", "Custa caro pelo que entrega", "Demora pra responder", "Conteúdo genérico, sem a cara da marca", "Não entende meu negócio", "Só posta, não tem estratégia", "Não recebo relatório", "Nada, tá tudo certo"], outro: true }
        ]
    },
    {
      id: "dor", titulo: "O QUE TÁ te DANDO MAIS APERREIO HOJE?", ajuda: "Escolha até 3.",
      campos: [{ tipo: "multi", nome: "dores", max: 3, obrig: true, opcoes: ["Invisto e não vejo retorno", "Pouca gente conhece minha marca", "Poucos clientes novos", "Vendas paradas", "Não sei o que postar", "Concorrência aparecendo mais que eu", "Imagem da marca fraca", "Falta tempo pra cuidar disso"], outro: true }]
    },
    {
      id: "consequencia", titulo: "SE NADA MUDAR no PRÓXIMO ANO, o QUE ACONTECE?",
      campos: [{ tipo: "unica", nome: "consequencia", obrig: true, cartoes: true, opcoes: ["Perco espaço pra concorrência", "Fico do mesmo tamanho", "Vou ter que cortar custos", "Dá pra segurar, mas quero crescer", "Vixe, prefiro nem pensar"] }]
    },
    {
      id: "visao", titulo: "DAQUI a 5 ANOS, ONDE você QUER VER SUA EMPRESA?",
      campos: [{ tipo: "unica", nome: "visao5anos", obrig: true, cartoes: true, opcoes: ["Referência na minha cidade", "Referência no Piauí e região", "Com novas unidades ou filiais", "Vendendo pro Brasil todo", "Marca conhecida e respeitada"], outro: true }]
    },
    {
      id: "objetivos", titulo: "E AGORA, o QUE você QUER ALCANÇAR?", ajuda: "Pode marcar mais de uma.",
      campos: [{ tipo: "multi", nome: "objetivos", obrig: true, opcoes: ["Tornar minha marca mais conhecida", "Atrair novos clientes", "Aumentar as vendas", "Melhorar minha presença digital", "Divulgar uma inauguração", "Lançar um produto", "Divulgar um evento", "Fortalecer minha imagem"], outro: true }]
    },
    {
      id: "formatos", titulo: "COMO você IMAGINA DIVULGAR?", ajuda: "Pode marcar mais de uma.",
      campos: [
        { tipo: "multi", nome: "formatos", obrig: true, opcoes: ["Quero minha marca mencionada", "Quero anunciar no Kactus", "Quero conteúdo pras redes sociais", "Quero campanha com influenciadores", "Quero ações presenciais", "Quero uma campanha especial", "Ainda não sei qual formato é melhor"] },
        { tipo: "area", nome: "marketingIdeal", rotulo: "Conta um pouco: como seria o marketing dos sonhos pra sua marca?", placeholder: "Quero que o povo lembre da minha loja quando pensar em…" }
      ]
    },
    {
      id: "plano", titulo: "Bora planejar?",
      campos: () => [
        { tipo: "unica", nome: "inicio", rotulo: "Quando quer começar?", obrig: true, opcoes: ["Agora, este mês", "No próximo mês", "Daqui a 2 ou 3 meses", "Ainda tô vendo"] },
        { tipo: "unica", nome: "continuidade", rotulo: "A campanha seria…", obrig: true, opcoes: ["Pontual, pra uma ação", "Contínua, todo mês", "Ainda não sei"] },
        { tipo: "unica", nome: "regiao", rotulo: "Que região quer alcançar?", obrig: true, opcoes: ["Minha cidade", "Teresina e região", "Piauí todo", "Nordeste", "Brasil"] },
        { tipo: "unica", nome: "investimento", rotulo: "Tem uma previsão de investimento por mês?", obrig: true, opcoes: C.faixasInvestimento.map(f => f.rotulo) }
      ]
    },
    {
      id: "contato", titulo: "POR ÚLTIMO: COMO a GENTE te ENCONTRA?", colunas: true, botao: "Ver minha estratégia",
      campos: [
        { tipo: "text", nome: "nome", rotulo: "Seu nome", obrig: true, placeholder: "Maria da Silva", auto: "name" },
        { tipo: "tel", nome: "whatsapp", rotulo: "WhatsApp", obrig: true, placeholder: "(86) 9 9999-9999", auto: "tel" },
        { tipo: "email", nome: "email", rotulo: "E-mail", obrig: true, placeholder: "voce@empresa.com.br", auto: "email", largo: true },
        { tipo: "unica", nome: "melhorHorario", rotulo: "Melhor horário pra falar com você", largo: true, opcoes: ["Manhã", "Tarde", "Noite"] },
        { tipo: "unica", nome: "preferenciaReuniao", rotulo: "Prefere conversar como?", obrig: true, largo: true, opcoes: ["Presencial", "Online"] },
        { tipo: "aceite", nome: "consentimento", obrig: true, largo: true }
      ]
    }
  ];
})();
