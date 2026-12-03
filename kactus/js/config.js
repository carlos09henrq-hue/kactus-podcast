/* ==========================================================
   CONFIGURAÇÃO DO SITE KACTUS
   Tudo que muda com frequência fica aqui: nomes, contatos,
   pacotes, agenda, convidados, números. Edite só este arquivo.
   Campos com null ou lista vazia simplesmente não aparecem
   (ou aparecem como "a definir"), sem quebrar o layout.
   ========================================================== */
window.KACTUS = {

  apresentador: {
    nome: "Nome do Apresentador",            // TODO: nome completo
    bio: "Apresentador do Kactus Podcast, diretor criativo e comunicador. Desenvolve projetos de comunicação, conteúdos e campanhas com influenciadores, e integra a bancada do Boa Tarde, Boa Tarde!, na TV Lupa 1.",
    funcoes: [
      "Apresentação do Kactus Podcast",
      "Direção criativa",
      "Projetos de comunicação",
      "Campanhas com influenciadores",
      "Produção audiovisual",
      "Bancada do Boa Tarde, Boa Tarde!",
      "Projetos digitais e de TV"
    ]
  },

  contato: {
    whatsapp: "",            // TODO: só números com DDI e DDD, ex.: "5586999999999"
    instagram: "",           // TODO: ex.: "https://instagram.com/kactuspodcast"
    email: "",               // TODO: ex.: "comercial@kactus.com.br"
    mensagemWhatsapp: "Oi! Vim pelo site do Kactus e quero divulgar minha marca."
  },

  /* Reprise do podcast na TV aberta. Deixe null até confirmar. */
  repriseTV: null,           // TODO: ex.: "Seg a sex, 23h30, na faixa Podcasts Lupa 1 do canal 8.1"

  plataformas: [             // só aparecem as que tiverem url
    { nome: "YouTube", url: "" },
    { nome: "Spotify", url: "" },
    { nome: "Instagram", url: "" },
    { nome: "TikTok", url: "" }
  ],

  /* Convidados do varal de cordel. foto = caminho da imagem (ex.: "assets/img/convidados/fulano.jpg").
     Enquanto a lista estiver vazia, o varal mostra capas de exemplo. */
  convidados: [],
  convidadosExemplo: 8,

  /* Cortes em vídeo: IDs do YouTube (o que vem depois de "v=" ou de "shorts/"). */
  cortes: [],

  /* Números do podcast (adicionar depois). Ex.: { valor: "120 mil", rotulo: "visualizações por mês", fonte: "YouTube Studio, out/2026" } */
  metricasKactus: [],

  /* Números do Grupo Lupa 1 (fonte: oportunidades.lupa1.tv, relatório de 04/11/2026) */
  lupa1: {
    destaques: [
      { valor: "83,6 mi", rotulo: "visualizações em 30 dias nas redes do grupo" },
      { valor: "+1,3 mi", rotulo: "seguidores nas redes do Lupa 1" },
      { valor: "1,37 mi", rotulo: "pessoas moram onde o canal 8.1 chega" },
      { valor: "78%", rotulo: "confiam na informação do Lupa 1*" }
    ],
    crescimento: [
      { rede: "Kwai", valor: 97 },
      { rede: "TikTok", valor: 108 },
      { rede: "YouTube", valor: 203 }
    ],
    esteira: [
      "canal 8.1 em Teresina e Timon",
      "83,6 milhões de visualizações em 30 dias",
      "+54% em um mês",
      "afiliada da TV A Crítica",
      "Boa Tarde, Boa Tarde! às 13h30",
      "14 cidades no sinal",
      "+1,3 milhão de seguidores"
    ],
    fonte: "relatório de redes do Grupo Lupa 1 de 04/11/2026, IBGE 2026 e *Pesquisa Grupo Lupa 1 (650 entrevistas em Teresina e Timon, out/2026, margem de 3,8 p.p.)."
  },

  categoriasProjetos: [
    { nome: "Direção criativa", texto: "Ideia, roteiro e conceito pra campanha ter cara própria." },
    { nome: "Produção audiovisual", texto: "Gravação, edição e cortes pensados pra rede social." },
    { nome: "Campanhas publicitárias", texto: "Do briefing à entrega, com a marca no centro da história." },
    { nome: "Campanhas com influenciadores", texto: "A pessoa certa falando da sua marca pro público certo." },
    { nome: "Eventos e apresentações", texto: "Palco, microfone e condução de evento." },
    { nome: "Conteúdos digitais", texto: "Série, quadro e formato pra manter a marca lembrada." },
    { nome: "Projetos especiais", texto: "O que não cabe em caixinha nenhuma." }
  ],
  /* Projetos do portfólio: { titulo, categoria (igual a um nome acima), descricao, imagem, link } */
  projetos: [],

  oportunidades: [
    "Patrocínio do Kactus", "Menção da marca", "Merchandising no estúdio",
    "Divulgação nas redes", "Produção audiovisual", "Ações presenciais",
    "Campanhas com influenciadores", "Cobertura de eventos", "Direção criativa",
    "Projeto sob medida"
  ],
  /* v2: o que entra em cada formato (aparece quando o formato está ativo). TEXTOS DE EXEMPLO: confirmar com o cliente */
  oportunidadesDetalhe: {
    "Patrocínio do Kactus": ["Marca na abertura", "Citação nos episódios", "Logo no cenário"],
    "Menção da marca": ["Fala do apresentador", "No episódio e nos cortes"],
    "Merchandising no estúdio": ["Produto na bancada", "Marca no cenário", "Prova ao vivo"],
    "Divulgação nas redes": ["Post no feed", "Stories", "Cortes com a marca"],
    "Produção audiovisual": ["Roteiro", "Gravação", "Edição pra rede social"],
    "Ações presenciais": ["Ativação em evento", "Kactus ao vivo"],
    "Campanhas com influenciadores": ["Escolha dos nomes", "Roteiro e entrega"],
    "Cobertura de eventos": ["Foto", "Reels", "Stories"],
    "Direção criativa": ["Conceito", "Roteiro", "Identidade da campanha"],
    "Projeto sob medida": ["Do jeito do seu negócio"]
  },

  /* Faixas de investimento mensal mostradas na pergunta 9, alinhadas aos preços dos pacotes (23/11/2026).
     entre = [pacote mínimo, pacote máximo] que essa faixa pode receber (0 = Broto, 1 = Mandacaru, 2 = Sertão Inteiro):
     começa no mínimo e sobe pro máximo quando a campanha é maior (região, todo mês, vários formatos, urgência).
     peso (0 a 3) entra na temperatura do lead no painel. */
  faixasInvestimento: [
    { rotulo: "Até R$ 2.500 por mês", peso: 0, entre: [0, 0] },
    { rotulo: "De R$ 2.500 a R$ 4.500", peso: 1, entre: [0, 1] },
    { rotulo: "De R$ 4.500 a R$ 7.000", peso: 2, entre: [1, 2] },
    { rotulo: "Acima de R$ 7.000", peso: 3, entre: [2, 2] },
    { rotulo: "Ainda não defini", peso: 1, entre: [1, 1] }
  ],

  /* PACOTES. preco = número (R$ por mês), mostrado como "investimento a partir de R$ X/mês".
     Valores definidos pelo Carlos em 23/11/2026. Itens ainda são os de exemplo. Com null aparece "valor a definir". */
  pacotes: [
    {
      id: "broto", nome: "Broto", frase: "pra sua marca começar a ser vista",
      preco: 2300,
      itens: ["Menção da marca nos episódios do mês", "Post de agradecimento nas redes do Kactus", "Sua logo na faixa de patrocinadores do site"]
    },
    {
      id: "mandacaru", nome: "Mandacaru", frase: "presença forte e constante",
      preco: 4500,
      itens: ["Tudo do Broto", "Merchandising no estúdio durante as gravações", "Corte patrocinado com a sua marca", "Stories e divulgação nas redes", "Relatório mensal de resultados"]
    },
    {
      id: "sertao", nome: "Sertão Inteiro", frase: "campanha completa, do podcast às ruas",
      preco: 7000,
      itens: ["Tudo do Mandacaru", "Campanha com influenciadores", "Produção de vídeos pra sua marca", "Ação presencial ou cobertura de evento", "Direção criativa dedicada"]
    }
  ],

  agenda: {
    diasSemana: [1, 2, 3, 4, 5],                 // 0 = domingo ... 6 = sábado
    horarios: ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"],
    diasAFrente: 14,
    antecedenciaHoras: 20,
    duracaoMin: 40,
    localPresencial: "Estúdio do Kactus, em Teresina (endereço enviado no WhatsApp)",   // TODO: confirmar
    online: "Google Meet (o link chega no seu WhatsApp)"                                 // TODO: confirmar
  },

  /* Patrocinadores atuais: { nome, logo: "assets/img/patrocinadores/x.png", url } */
  patrocinadores: [],

  /* Painel administrativo (PROTÓTIPO: essa senha fica no código e não é segura.
     Na fase 3 o login passa a ser feito pelo servidor). */
  admin: { senha: "kactus2026" },

  ga4: "",   // TODO: ID do Google Analytics 4, ex.: "G-XXXXXXX"
  creditos: "Desenvolvido por Carlos Bandeira"
};
