// Dossiês de exemplo com produtos e lojas FICTÍCIOS, para quem ainda não conectou uma chave.
// Nada aqui é preço real.
const base = { fetchedAt: "2026-12-21T12:00:00.000Z", sample: true };

export const SAMPLE_DOSSIERS = [
  {
    ...base,
    query: "Fone Aurora ANC 2",
    product: "Fone Aurora ANC 2",
    brand: "Aurora (fictícia)",
    category: "Fone sem fio",
    priceRange: { min: 1299.9, max: 1689 },
    sources: [
      { site: "Loja Exemplo A", price: 1299.9, url: null },
      { site: "Loja Exemplo B", price: 1349, url: null },
      { site: "Loja Exemplo C", price: 1499.99, url: null },
      { site: "Loja Exemplo D", price: 1689, url: null },
    ],
    specs: {
      "Cancelamento de ruído": "Ativo, 3 níveis",
      Bateria: "Até 32 h (ANC ligado)",
      Conexão: "Bluetooth 5.3, multiponto",
      Codecs: "SBC, AAC, LDAC",
      Peso: "248 g",
      Carregamento: "USB-C, 10 min = 5 h",
    },
    specsSource: { site: "aurora.exemplo", url: null },
    reviewSummary: {
      score: 8.4,
      pros: ["Cancelamento de ruído forte para o preço", "Bateria longa", "Conecta em dois aparelhos ao mesmo tempo"],
      cons: ["Esquenta a orelha em uso longo", "App com poucos ajustes de equalização"],
      summary: "Avaliações elogiam o silêncio em ônibus e escritório e a bateria que dura a semana. As críticas mais comuns falam do conforto depois de algumas horas.",
    },
    verdict: "Vale para quem viaja ou trabalha em lugar barulhento e quer bateria longa sem pagar preço de topo de linha. Quem prioriza conforto por muitas horas deve experimentar antes.",
    bestFor: "quem trabalha em lugar barulhento",
  },
  {
    ...base,
    query: "Fone Brisa Pro",
    product: "Fone Brisa Pro",
    brand: "Brisa (fictícia)",
    category: "Fone sem fio",
    priceRange: { min: 1890, max: 2199 },
    sources: [
      { site: "Loja Exemplo B", price: 1890, url: null },
      { site: "Loja Exemplo A", price: 1999, url: null },
      { site: "Loja Exemplo E", price: 2199, url: null },
    ],
    specs: {
      "Cancelamento de ruído": "Ativo, adaptativo",
      Bateria: "Até 30 h (ANC ligado)",
      Conexão: "Bluetooth 5.3, multiponto",
      Codecs: "SBC, AAC",
      Peso: "250 g",
      Carregamento: "USB-C, 3 min = 3 h",
    },
    specsSource: { site: "brisa.exemplo", url: null },
    reviewSummary: {
      score: 8.9,
      pros: ["Muito confortável", "Chamadas com voz limpa", "Som equilibrado"],
      cons: ["Mais caro", "Sem codec de alta resolução"],
      summary: "O conforto é o ponto mais citado, junto com a qualidade das chamadas. O preço é a principal queixa.",
    },
    verdict: "A melhor escolha para quem passa o dia em chamadas e quer conforto. Quem só ouve música pode economizar com um modelo mais barato.",
    bestFor: "quem passa o dia em chamadas",
  },
  {
    ...base,
    query: "Fone Ritmo Lite",
    product: "Fone Ritmo Lite",
    brand: "Ritmo (fictícia)",
    category: "Fone sem fio",
    priceRange: { min: 449.9, max: 599 },
    sources: [
      { site: "Loja Exemplo C", price: 449.9, url: null },
      { site: "Loja Exemplo A", price: 499, url: null },
      { site: "Loja Exemplo D", price: 599, url: null },
    ],
    specs: {
      "Cancelamento de ruído": "Básico",
      Bateria: "Até 40 h (ANC desligado)",
      Conexão: "Bluetooth 5.2",
      Codecs: "SBC, AAC",
      Peso: "210 g",
      Carregamento: "USB-C",
    },
    specsSource: { site: "", url: null },
    reviewSummary: {
      score: 6.8,
      pros: ["Leve", "Preço baixo", "Bateria longa com ANC desligado"],
      cons: ["Cancelamento de ruído fraco", "Sem multiponto", "Acabamento simples"],
      summary: "Bom custo-benefício para o dia a dia. Quem espera silêncio de verdade se decepciona.",
    },
    verdict: "Bom para ouvir música em casa ou na academia gastando pouco. Para voo ou transporte público, os modelos com cancelamento melhor compensam a diferença.",
    bestFor: "quem quer gastar pouco",
  },
];

export const SAMPLE_COMPARE = SAMPLE_DOSSIERS.map((d) => d.query);
