// Chamadas à OpenRouter. A chave é sempre a do próprio usuário.

export const MODEL_OPTIONS = [
  { value: "perplexity/sonar", label: "Perplexity Sonar", hint: "padrão, rápido, busca nativa" },
  { value: "perplexity/sonar-pro", label: "Perplexity Sonar Pro", hint: "vai mais fundo nos sites oficiais" },
  { value: "openai/gpt-4o:online", label: "GPT-4o online", hint: "busca da OpenRouter" },
  { value: "anthropic/claude-sonnet-4.5:online", label: "Claude Sonnet 4.5 online", hint: "busca da OpenRouter" },
];

const ENDPOINT = "https://openrouter.ai/api/v1";

const RESEARCH_SYSTEM = `Você é um assistente de pesquisa de produtos com acesso a busca na web. Para o produto informado:
1. Encontre preços atuais em pelo menos 3 lojas online confiáveis (prefira lojas do Brasil).
2. Encontre as especificações técnicas principais dando PRIORIDADE ao site OFICIAL do fabricante. Informe em "specsSource" o nome e a URL do site oficial usado (strings vazias se não encontrar).
3. Resuma opiniões e reviews de usuários e especialistas.

Responda APENAS com um objeto JSON válido, sem markdown, sem crases, sem texto antes ou depois, exatamente neste formato:
{"product":"nome normalizado","brand":"marca","category":"categoria curta","priceRange":{"min":0,"max":0,"currency":"BRL"},"sources":[{"site":"loja","price":0,"url":"https://..."}],"specs":{"chave curta":"valor"},"specsSource":{"site":"site oficial","url":"https://..."},"reviewSummary":{"score":0,"pros":["..."],"cons":["..."],"summary":"2-3 frases"},"verdict":"parecer em 2-4 frases dizendo para quem vale a pena","bestFor":"perfil de comprador em poucas palavras"}

Regras: "price" é número em reais (ex: 1499.9). No máximo 5 itens em "sources", 8 em "specs" e 4 em "pros" e "cons". "score" vai de 0 a 10. Nunca invente URLs, preços, specs ou lojas: se não encontrar dado real, omita o item ou deixe vazio. Seja conciso.`;

const ALERT_SYSTEM = `Busque na web o menor preço atual do produto informado em lojas online confiáveis (de preferência do Brasil).
Responda APENAS com JSON válido, sem markdown, neste formato:
{"price":0,"currency":"BRL","source":"loja","url":"https://..."}
Se não encontrar um preço real e confiável, retorne {"price":null,"currency":"BRL","source":"","url":""}. Nunca invente valores.`;

export class ApiError extends Error {
  constructor(message, kind = "generic") {
    super(message);
    this.kind = kind;
  }
}

function friendlyStatus(status, detail) {
  if (status === 401) return new ApiError("A OpenRouter recusou a chave. Confira se ela foi colada inteira.", "auth");
  if (status === 402) return new ApiError("A conta da OpenRouter está sem créditos para esse modelo.", "credits");
  if (status === 404) return new ApiError("Esse modelo não existe mais na OpenRouter. Escolha outro nas configurações.", "model");
  if (status === 429) return new ApiError("Muitas pesquisas seguidas. Espere alguns segundos e tente de novo.", "rate");
  return new ApiError(`A OpenRouter respondeu com erro ${status}${detail ? `: ${detail}` : ""}.`);
}

async function chat(systemPrompt, userPrompt, { apiKey, model, signal }) {
  if (!apiKey) throw new ApiError("Conecte sua chave da OpenRouter para pesquisar.", "nokey");
  let response;
  try {
    response = await fetch(`${ENDPOINT}/chat/completions`, {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "https://uplook.app",
        "X-Title": "Uplook",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 1600,
        temperature: 0.2,
      }),
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError("Sem conexão com a OpenRouter. Verifique sua internet.", "network");
  }
  if (!response.ok) {
    let detail = "";
    try {
      detail = (await response.json())?.error?.message || "";
    } catch {
      /* sem corpo */
    }
    throw friendlyStatus(response.status, detail);
  }
  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new ApiError("A resposta veio vazia. Tente de novo.");
  return typeof content === "string" ? content : JSON.stringify(content);
}

export function extractJSON(text) {
  if (!text) return null;
  const cleaned = text.replace(/```(?:json)?/gi, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function chatJSON(system, user, opts) {
  const first = extractJSON(await chat(system, user, opts));
  if (first) return first;
  // Uma segunda tentativa, mais firme, antes de desistir.
  const retry = extractJSON(await chat(system, `${user}\n\nResponda somente com o objeto JSON, sem nenhum outro texto.`, opts));
  if (retry) return retry;
  throw new ApiError("Não consegui entender a resposta do modelo. Tente de novo ou troque de modelo.");
}

export function toNumber(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  let s = String(v).replace(/[^\d.,]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

export function safeUrl(u) {
  if (!u || typeof u !== "string") return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

// Deixa a resposta do modelo num formato previsível para a interface.
export function normalizeDossier(raw, query) {
  const sources = (Array.isArray(raw?.sources) ? raw.sources : [])
    .map((s) => ({ site: String(s?.site || "Loja").slice(0, 60), price: toNumber(s?.price), url: safeUrl(s?.url) }))
    .filter((s) => s.site)
    .sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  const prices = sources.map((s) => s.price).filter((p) => p !== null);
  const min = toNumber(raw?.priceRange?.min) ?? (prices.length ? Math.min(...prices) : null);
  const max = toNumber(raw?.priceRange?.max) ?? (prices.length ? Math.max(...prices) : null);
  const specs = raw?.specs && typeof raw.specs === "object" ? raw.specs : {};
  const score = toNumber(raw?.reviewSummary?.score);
  return {
    query,
    product: String(raw?.product || query),
    brand: raw?.brand ? String(raw.brand) : "",
    category: raw?.category ? String(raw.category) : "",
    priceRange: { min: min || null, max: max || null },
    sources,
    specs: Object.fromEntries(Object.entries(specs).slice(0, 10).map(([k, v]) => [String(k), String(v)])),
    specsSource: { site: raw?.specsSource?.site ? String(raw.specsSource.site) : "", url: safeUrl(raw?.specsSource?.url) },
    reviewSummary: {
      score: score === null ? null : Math.max(0, Math.min(10, score)),
      pros: (raw?.reviewSummary?.pros || []).map(String).slice(0, 5),
      cons: (raw?.reviewSummary?.cons || []).map(String).slice(0, 5),
      summary: raw?.reviewSummary?.summary ? String(raw.reviewSummary.summary) : "",
    },
    verdict: raw?.verdict ? String(raw.verdict) : "",
    bestFor: raw?.bestFor ? String(raw.bestFor) : "",
    fetchedAt: new Date().toISOString(),
  };
}

export async function researchProduct(name, opts) {
  const raw = await chatJSON(RESEARCH_SYSTEM, `Produto: ${name}`, opts);
  return normalizeDossier(raw, name);
}

export async function checkPrice(name, opts) {
  const raw = await chatJSON(ALERT_SYSTEM, `Produto: ${name}`, opts);
  return { price: toNumber(raw?.price), source: raw?.source ? String(raw.source) : "", url: safeUrl(raw?.url) };
}

// Confere a chave sem gastar créditos.
export async function testKey(apiKey) {
  let res;
  try {
    res = await fetch(`${ENDPOINT}/key`, { headers: { Authorization: `Bearer ${apiKey}` } });
  } catch {
    throw new ApiError("Sem conexão com a OpenRouter.", "network");
  }
  if (!res.ok) throw friendlyStatus(res.status);
  const data = (await res.json())?.data || {};
  return { label: data.label || "", limitRemaining: data.limit_remaining ?? null, usage: data.usage ?? null };
}
