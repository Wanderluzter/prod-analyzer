import { useState, useEffect } from "react";
import {
  Search, Loader2, ExternalLink, TrendingUp, TrendingDown, Bell, Plus, Trash2,
  CheckCircle2, XCircle, FileSearch, AlertCircle, RefreshCw, Minus, X, ScrollText,
  Settings, BadgeCheck, KeyRound
} from "lucide-react";

// ---------------------------------------------------------------------------
// Design tokens — "case file" / market-ticker aesthetic
// ---------------------------------------------------------------------------
const C = {
  ink: "#12161C",
  panel: "#1B212A",
  panelRaised: "#212834",
  border: "#2B333F",
  borderSoft: "#232B36",
  text: "#ECEAE1",
  textDim: "#8D96A3",
  textFaint: "#5C6472",
  amber: "#F0A93B",
  green: "#3FCB8C",
  red: "#E2574C",
  paper: "#E9E6D8",
};

const fontImport =
  "@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600&display=swap');";

const MODEL_OPTIONS = [
  { value: "perplexity/sonar", label: "Perplexity Sonar (padrão, busca nativa)" },
  { value: "perplexity/sonar-pro", label: "Perplexity Sonar Pro (mais profundo)" },
  { value: "openai/gpt-4o:online", label: "GPT-4o :online" },
  { value: "anthropic/claude-3.7-sonnet:online", label: "Claude 3.7 Sonnet :online" },
];

// ---------------------------------------------------------------------------
// OpenRouter API helpers
// ---------------------------------------------------------------------------
const RESEARCH_SYSTEM = `Você é um assistente de pesquisa de produtos com acesso a busca na web. Para o produto informado, faça o seguinte:
1. Encontre preços atuais em pelo menos 3 lojas online confiáveis (prefira lojas do Brasil).
2. Encontre as especificações técnicas principais dando PRIORIDADE ao site OFICIAL do fabricante/marca do produto (não apenas em lojistas) — visite a página oficial do produto quando existir e use-a como fonte principal das specs. Informe em "specsSource" o nome e a URL do site oficial usado (se não encontrar um site oficial, deixe specsSource com strings vazias).
3. Resuma opiniões e reviews de usuários e especialistas.

Responda APENAS com um objeto JSON válido, sem markdown, sem crases, sem texto antes ou depois, seguindo EXATAMENTE este formato:
{"product":"nome normalizado do produto","priceRange":{"min":0,"max":0,"currency":"BRL"},"sources":[{"site":"nome da loja","price":"valor formatado","url":"https://..."}],"specs":{"chave curta":"valor"},"specsSource":{"site":"nome do fabricante/site oficial","url":"https://..."},"reviewSummary":{"score":0,"pros":["..."],"cons":["..."],"summary":"2-3 frases"},"verdict":"parecer final em 2-4 frases, direto e útil, dizendo para quem vale a pena"}

Regras: no máximo 5 itens em "sources", no máximo 8 em "specs", no máximo 4 cada em "pros"/"cons". "score" é de 0 a 10. Nunca invente URLs, preços, specs ou lojas — se não encontrar dado real, omita o item ou deixe listas/strings vazias. Seja conciso.`;

const ALERT_SYSTEM = `Busque na web o preço atual mais baixo disponível para o produto informado, em lojas online confiáveis (preferencialmente do Brasil).
Responda APENAS com um objeto JSON válido, sem markdown, sem texto antes ou depois, neste formato exato:
{"price":0,"currency":"BRL","source":"nome da loja","url":"https://..."}
Se não encontrar um preço real e confiável, retorne {"price":null,"currency":"BRL","source":"","url":""}. Nunca invente valores.`;

async function callOpenRouter(systemPrompt, userPrompt, apiKey, model) {
  if (!apiKey) {
    throw new Error("Configure sua chave da OpenRouter em Configurações (ícone de engrenagem) antes de pesquisar.");
  }
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": "https://claude.ai",
      "X-Title": "Dossie - Product Research MVP",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 1400,
    }),
  });
  if (!response.ok) {
    let detail = "";
    try {
      const errJson = await response.json();
      detail = errJson?.error?.message || "";
    } catch (e) {
      /* ignore */
    }
    throw new Error(`Falha na requisição à OpenRouter (${response.status})${detail ? ": " + detail : ""}`);
  }
  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error("Resposta vazia da OpenRouter.");
  return typeof content === "string" ? content : JSON.stringify(content);
}

function extractJSON(text) {
  if (!text) return null;
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch (e) {
    return null;
  }
}

async function researchProduct(name, apiKey, model) {
  const text = await callOpenRouter(RESEARCH_SYSTEM, `Produto: ${name}`, apiKey, model);
  const json = extractJSON(text);
  if (!json) throw new Error("Não foi possível interpretar a resposta da pesquisa.");
  return json;
}

async function checkPrice(name, apiKey, model) {
  const text = await callOpenRouter(ALERT_SYSTEM, `Produto: ${name}`, apiKey, model);
  const json = extractJSON(text);
  if (!json) throw new Error("Não foi possível interpretar a resposta do preço.");
  return json;
}

// ---------------------------------------------------------------------------
// Storage helpers (alerts persist across sessions — the API key never does)
// ---------------------------------------------------------------------------
async function loadAlerts() {
  try {
    const res = await window.storage.get("alerts", false);
    return res ? JSON.parse(res.value) : [];
  } catch (e) {
    return [];
  }
}
async function persistAlerts(alerts) {
  try {
    await window.storage.set("alerts", JSON.stringify(alerts), false);
  } catch (e) {
    console.error("Falha ao salvar alertas", e);
  }
}

function fmtBRL(v) {
  if (v === null || v === undefined || v === "") return "—";
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(/[^\d.,]/g, "").replace(",", "."));
  if (isNaN(n)) return String(v);
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function caseNumber(seed) {
  const d = new Date();
  return `Nº ${d.getFullYear()}-${String(seed % 999).padStart(3, "0")}`;
}

// ---------------------------------------------------------------------------
// Shared UI atoms
// ---------------------------------------------------------------------------
function ScoreStamp({ score }) {
  const s = typeof score === "number" ? score : 0;
  const color = s >= 7 ? C.green : s >= 4.5 ? C.amber : C.red;
  const label = s >= 7 ? "RECOMENDADO" : s >= 4.5 ? "COM RESSALVAS" : "NÃO RECOMENDADO";
  return (
    <div
      style={{
        border: `2px solid ${color}`,
        borderRadius: "9999px",
        width: 108,
        height: 108,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        transform: "rotate(-6deg)",
        color,
        flexShrink: 0,
        background: "rgba(255,255,255,0.02)",
      }}
    >
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 28, fontWeight: 600, lineHeight: 1 }}>
        {s.toFixed(1)}
      </div>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 8, letterSpacing: 1, marginTop: 4, textAlign: "center", padding: "0 6px" }}>
        {label}
      </div>
    </div>
  );
}

function TickerStrip({ sources }) {
  if (!sources || sources.length === 0) {
    return (
      <div style={{ color: C.textFaint, fontSize: 13, fontFamily: "'IBM Plex Mono', monospace", padding: "10px 0" }}>
        nenhuma fonte de preço encontrada
      </div>
    );
  }
  return (
    <div style={{ display: "flex", gap: 10, overflowX: "auto", padding: "4px 0 10px" }}>
      {sources.map((s, i) => (
        <a
          key={i}
          href={s.url || "#"}
          target="_blank"
          rel="noreferrer"
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: C.panelRaised,
            border: `1px solid ${C.border}`,
            borderRadius: 8,
            padding: "8px 12px",
            textDecoration: "none",
            color: C.text,
          }}
        >
          <span style={{ fontSize: 12, color: C.textDim, fontFamily: "Inter, sans-serif" }}>{s.site || "loja"}</span>
          <span style={{ fontSize: 14, fontFamily: "'IBM Plex Mono', monospace", color: C.amber, fontWeight: 600 }}>
            {s.price || "—"}
          </span>
          {s.url ? <ExternalLink size={12} color={C.textFaint} /> : null}
        </a>
      ))}
    </div>
  );
}

function SpecsTable({ specs, specsSource }) {
  const entries = specs ? Object.entries(specs) : [];
  return (
    <div>
      {specsSource?.site ? (
        <a
          href={specsSource.url || "#"}
          target="_blank"
          rel="noreferrer"
          style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, color: C.green, textDecoration: "none", marginBottom: 8, fontFamily: "'IBM Plex Mono', monospace" }}
        >
          <BadgeCheck size={12} /> fonte oficial: {specsSource.site}
        </a>
      ) : (
        <div style={{ fontSize: 11, color: C.textFaint, marginBottom: 8, fontFamily: "'IBM Plex Mono', monospace" }}>
          fonte oficial não localizada
        </div>
      )}
      {entries.length === 0 ? (
        <div style={{ color: C.textFaint, fontSize: 13 }}>sem especificações encontradas</div>
      ) : (
        entries.map(([k, v], i) => (
          <div
            key={k}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              padding: "7px 0",
              borderTop: i === 0 ? "none" : `1px dashed ${C.borderSoft}`,
            }}
          >
            <span style={{ fontSize: 12.5, color: C.textDim, fontFamily: "Inter, sans-serif" }}>{k}</span>
            <span style={{ fontSize: 12.5, color: C.text, fontFamily: "'IBM Plex Mono', monospace", textAlign: "right" }}>{v}</span>
          </div>
        ))
      )}
    </div>
  );
}

function ProsCons({ pros = [], cons = [] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div>
        <div style={{ fontSize: 11, letterSpacing: 1, color: C.green, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 6 }}>PRÓS</div>
        {pros.length === 0 && <div style={{ color: C.textFaint, fontSize: 12 }}>—</div>}
        {pros.map((p, i) => (
          <div key={i} style={{ display: "flex", gap: 6, fontSize: 12.5, color: C.text, marginBottom: 4 }}>
            <CheckCircle2 size={14} color={C.green} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{p}</span>
          </div>
        ))}
      </div>
      <div>
        <div style={{ fontSize: 11, letterSpacing: 1, color: C.red, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 6 }}>CONTRAS</div>
        {cons.length === 0 && <div style={{ color: C.textFaint, fontSize: 12 }}>—</div>}
        {cons.map((p, i) => (
          <div key={i} style={{ display: "flex", gap: 6, fontSize: 12.5, color: C.text, marginBottom: 4 }}>
            <XCircle size={14} color={C.red} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{p}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorBox({ message }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-start", background: "rgba(226,87,76,0.08)", border: `1px solid ${C.red}`, borderRadius: 8, padding: 12 }}>
      <AlertCircle size={16} color={C.red} style={{ flexShrink: 0, marginTop: 1 }} />
      <span style={{ fontSize: 13, color: C.text }}>{message}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Product dossier card (used by Research & Compare)
// ---------------------------------------------------------------------------
function DossierCard({ data, caseId }) {
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
        <div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: C.textFaint, letterSpacing: 1 }}>
            {caseNumber(caseId)}
          </div>
          <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 20, fontWeight: 700, color: C.text, margin: "2px 0 0" }}>
            {data.product}
          </h3>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: C.amber, marginTop: 4 }}>
            {data.priceRange && (data.priceRange.min || data.priceRange.max)
              ? `${fmtBRL(data.priceRange.min)} – ${fmtBRL(data.priceRange.max)}`
              : "faixa de preço indisponível"}
          </div>
        </div>
        <ScoreStamp score={data.reviewSummary?.score} />
      </div>

      <div style={{ borderTop: `1px solid ${C.borderSoft}`, marginTop: 12, paddingTop: 8 }}>
        <div style={{ fontSize: 11, letterSpacing: 1, color: C.textFaint, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 2 }}>
          PREÇOS ENCONTRADOS
        </div>
        <TickerStrip sources={data.sources} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 6 }}>
        <div>
          <div style={{ fontSize: 11, letterSpacing: 1, color: C.textFaint, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 8 }}>
            ESPECIFICAÇÕES
          </div>
          <SpecsTable specs={data.specs} specsSource={data.specsSource} />
        </div>
        <div>
          <div style={{ fontSize: 11, letterSpacing: 1, color: C.textFaint, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 8 }}>
            REVIEWS &amp; OPINIÕES
          </div>
          <p style={{ fontSize: 12.5, color: C.textDim, marginBottom: 10, lineHeight: 1.5 }}>{data.reviewSummary?.summary}</p>
          <ProsCons pros={data.reviewSummary?.pros} cons={data.reviewSummary?.cons} />
        </div>
      </div>

      <div
        style={{
          marginTop: 16,
          background: C.paper,
          color: "#1B1B18",
          borderRadius: 8,
          padding: "12px 14px",
          fontFamily: "'Space Grotesk', sans-serif",
        }}
      >
        <div style={{ fontSize: 10.5, letterSpacing: 1.5, fontWeight: 700, opacity: 0.6, marginBottom: 4 }}>PARECER DO DOSSIÊ</div>
        <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>{data.verdict}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab: Pesquisar
// ---------------------------------------------------------------------------
function ResearchTab({ apiKey, model }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [seed, setSeed] = useState(1);

  const run = async () => {
    if (!query.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await researchProduct(query.trim(), apiKey, model);
      setResult(data);
      setSeed((s) => s + 1);
    } catch (e) {
      setError(e.message || "Erro ao pesquisar o produto.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", gap: 8 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={16} color={C.textFaint} style={{ position: "absolute", left: 12, top: 13 }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && run()}
            placeholder="ex: iPhone 15, cafeteira Nespresso Vertuo, Sony WH-1000XM5..."
            style={{
              width: "100%",
              background: C.panel,
              border: `1px solid ${C.border}`,
              borderRadius: 8,
              padding: "12px 12px 12px 36px",
              color: C.text,
              fontFamily: "Inter, sans-serif",
              fontSize: 14,
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
        <button
          onClick={run}
          disabled={loading || !query.trim()}
          style={{
            background: C.amber,
            color: "#1B1B18",
            border: "none",
            borderRadius: 8,
            padding: "0 20px",
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 700,
            fontSize: 14,
            cursor: loading || !query.trim() ? "not-allowed" : "pointer",
            opacity: loading || !query.trim() ? 0.5 : 1,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <FileSearch size={16} />}
          {loading ? "Investigando..." : "Abrir dossiê"}
        </button>
      </div>

      {loading && (
        <div style={{ color: C.textDim, fontSize: 13, fontFamily: "'IBM Plex Mono', monospace" }}>
          buscando preços, especificações (inclusive no site oficial da marca) e reviews na web...
        </div>
      )}
      {error && <ErrorBox message={error} />}
      {result && <DossierCard data={result} caseId={seed} />}
      {!loading && !error && !result && (
        <div style={{ color: C.textFaint, fontSize: 13, padding: "30px 0", textAlign: "center" }}>
          Digite um produto acima para abrir um dossiê com preços, ficha técnica e reviews.
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab: Comparar (2 a 6 produtos)
// ---------------------------------------------------------------------------
const MAX_COMPARE = 6;

function CompareTab({ apiKey, model }) {
  const [inputs, setInputs] = useState(["", "", ""]);
  const [results, setResults] = useState([]); // {loading, error, data}
  const [running, setRunning] = useState(false);

  const setInput = (i, v) => {
    const next = [...inputs];
    next[i] = v;
    setInputs(next);
  };
  const addInput = () => inputs.length < MAX_COMPARE && setInputs([...inputs, ""]);
  const removeInput = (i) => setInputs(inputs.filter((_, idx) => idx !== i));

  const run = async () => {
    const names = inputs.map((s) => s.trim()).filter(Boolean);
    if (names.length < 2 || running) return;
    setRunning(true);
    setResults(names.map(() => ({ loading: true, error: null, data: null })));
    const settled = await Promise.all(
      names.map(async (name) => {
        try {
          const data = await researchProduct(name, apiKey, model);
          return { loading: false, error: null, data };
        } catch (e) {
          return { loading: false, error: e.message || "Erro ao pesquisar.", data: null };
        }
      })
    );
    setResults(settled);
    setRunning(false);
  };

  const validResults = results.filter((r) => r.data);
  const allSpecKeys = Array.from(new Set(validResults.flatMap((r) => Object.keys(r.data.specs || {}))));
  const activeNames = inputs.map((s) => s.trim()).filter(Boolean);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {inputs.map((v, i) => (
          <div key={i} style={{ display: "flex", gap: 8 }}>
            <input
              value={v}
              onChange={(e) => setInput(i, e.target.value)}
              placeholder={`Produto ${i + 1}`}
              style={{
                flex: 1,
                background: C.panel,
                border: `1px solid ${C.border}`,
                borderRadius: 8,
                padding: "10px 12px",
                color: C.text,
                fontFamily: "Inter, sans-serif",
                fontSize: 14,
                outline: "none",
              }}
            />
            {inputs.length > 2 && (
              <button
                onClick={() => removeInput(i)}
                style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 8, padding: "0 10px", color: C.textFaint, cursor: "pointer" }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {inputs.length < MAX_COMPARE ? (
            <button
              onClick={addInput}
              style={{ display: "flex", alignItems: "center", gap: 6, background: "transparent", border: `1px dashed ${C.border}`, borderRadius: 8, padding: "8px 12px", color: C.textDim, fontSize: 13, cursor: "pointer" }}
            >
              <Plus size={14} /> adicionar produto
            </button>
          ) : (
            <span style={{ fontSize: 12, color: C.textFaint, fontFamily: "'IBM Plex Mono', monospace" }}>
              limite de {MAX_COMPARE} produtos por comparação
            </span>
          )}
          <button
            onClick={run}
            disabled={running || activeNames.length < 2}
            style={{
              marginLeft: "auto",
              background: C.amber,
              color: "#1B1B18",
              border: "none",
              borderRadius: 8,
              padding: "0 18px",
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 700,
              fontSize: 14,
              cursor: running ? "not-allowed" : "pointer",
              opacity: running || activeNames.length < 2 ? 0.5 : 1,
              display: "flex",
              alignItems: "center",
              gap: 8,
              height: 38,
            }}
          >
            {running ? <Loader2 size={16} className="animate-spin" /> : <ScrollText size={16} />}
            {running ? `Comparando ${activeNames.length}...` : `Comparar ${activeNames.length || ""}`}
          </button>
        </div>
      </div>

      {results.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(results.length, 3)}, 1fr)`, gap: 14 }}>
          {results.map((r, i) => (
            <div key={i}>
              {r.loading && (
                <div style={{ color: C.textDim, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
                  pesquisando "{activeNames[i]}"...
                </div>
              )}
              {r.error && <ErrorBox message={r.error} />}
            </div>
          ))}
        </div>
      )}

      {validResults.length >= 2 && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: validResults.length * 170 + 140, borderCollapse: "collapse", fontFamily: "Inter, sans-serif" }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: "8px 10px", fontSize: 11, letterSpacing: 1, color: C.textFaint, fontFamily: "'IBM Plex Mono', monospace", borderBottom: `1px solid ${C.border}` }}>
                  CRITÉRIO
                </th>
                {validResults.map((r, i) => (
                  <th key={i} style={{ textAlign: "left", padding: "8px 10px", fontSize: 14, color: C.text, fontFamily: "'Space Grotesk', sans-serif", borderBottom: `1px solid ${C.border}` }}>
                    {r.data.product}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: "8px 10px", fontSize: 12.5, color: C.textDim, borderBottom: `1px dashed ${C.borderSoft}` }}>Faixa de preço</td>
                {validResults.map((r, i) => (
                  <td key={i} style={{ padding: "8px 10px", fontSize: 13, color: C.amber, fontFamily: "'IBM Plex Mono', monospace", borderBottom: `1px dashed ${C.borderSoft}` }}>
                    {fmtBRL(r.data.priceRange?.min)} – {fmtBRL(r.data.priceRange?.max)}
                  </td>
                ))}
              </tr>
              <tr>
                <td style={{ padding: "8px 10px", fontSize: 12.5, color: C.textDim, borderBottom: `1px dashed ${C.borderSoft}` }}>Nota geral</td>
                {validResults.map((r, i) => {
                  const s = r.data.reviewSummary?.score ?? 0;
                  const color = s >= 7 ? C.green : s >= 4.5 ? C.amber : C.red;
                  return (
                    <td key={i} style={{ padding: "8px 10px", fontSize: 13, color, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, borderBottom: `1px dashed ${C.borderSoft}` }}>
                      {s.toFixed(1)}/10
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td style={{ padding: "8px 10px", fontSize: 12.5, color: C.textDim, borderBottom: `1px dashed ${C.borderSoft}` }}>Specs oficiais</td>
                {validResults.map((r, i) => (
                  <td key={i} style={{ padding: "8px 10px", fontSize: 11.5, borderBottom: `1px dashed ${C.borderSoft}` }}>
                    {r.data.specsSource?.site ? (
                      <a href={r.data.specsSource.url || "#"} target="_blank" rel="noreferrer" style={{ color: C.green, textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
                        <BadgeCheck size={12} /> {r.data.specsSource.site}
                      </a>
                    ) : (
                      <span style={{ color: C.textFaint }}>não localizada</span>
                    )}
                  </td>
                ))}
              </tr>
              {allSpecKeys.map((key) => (
                <tr key={key}>
                  <td style={{ padding: "8px 10px", fontSize: 12.5, color: C.textDim, borderBottom: `1px dashed ${C.borderSoft}` }}>{key}</td>
                  {validResults.map((r, i) => (
                    <td key={i} style={{ padding: "8px 10px", fontSize: 12.5, color: C.text, fontFamily: "'IBM Plex Mono', monospace", borderBottom: `1px dashed ${C.borderSoft}` }}>
                      {r.data.specs?.[key] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td style={{ padding: "8px 10px", fontSize: 12.5, color: C.textDim }}>Parecer</td>
                {validResults.map((r, i) => (
                  <td key={i} style={{ padding: "8px 10px", fontSize: 12, color: C.textDim, maxWidth: 240 }}>
                    {r.data.verdict}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {results.length === 0 && (
        <div style={{ color: C.textFaint, fontSize: 13, padding: "30px 0", textAlign: "center" }}>
          Adicione de 2 a {MAX_COMPARE} produtos para comparar preços, especificações e notas lado a lado.
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab: Alertas
// ---------------------------------------------------------------------------
function AlertsTab({ apiKey, model }) {
  const [alerts, setAlerts] = useState([]);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [checkingId, setCheckingId] = useState(null);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    loadAlerts().then((a) => {
      setAlerts(a);
      setReady(true);
    });
  }, []);

  const persist = async (next) => {
    setAlerts(next);
    await persistAlerts(next);
  };

  const addAlert = async () => {
    setFormError(null);
    const t = parseFloat(target.replace(",", "."));
    if (!name.trim()) return setFormError("Informe o nome do produto.");
    if (isNaN(t) || t <= 0) return setFormError("Informe um preço-alvo válido.");
    const alert = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productName: name.trim(),
      targetPrice: t,
      currency: "BRL",
      createdAt: new Date().toISOString(),
      lastChecked: null,
      lastPrice: null,
      lastSource: null,
      lastUrl: null,
      status: "unchecked",
    };
    await persist([alert, ...alerts]);
    setName("");
    setTarget("");
  };

  const removeAlert = async (id) => {
    await persist(alerts.filter((a) => a.id !== id));
  };

  const runCheck = async (id) => {
    setCheckingId(id);
    try {
      const a = alerts.find((x) => x.id === id);
      const res = await checkPrice(a.productName, apiKey, model);
      const price = res.price;
      const status = price === null || price === undefined ? "unknown" : price <= a.targetPrice ? "below" : "above";
      const next = alerts.map((x) =>
        x.id === id
          ? {
              ...x,
              lastChecked: new Date().toISOString(),
              lastPrice: price,
              lastSource: res.source || null,
              lastUrl: res.url || null,
              status,
            }
          : x
      );
      await persist(next);
    } catch (e) {
      const next = alerts.map((x) => (x.id === id ? { ...x, status: "error", lastChecked: new Date().toISOString() } : x));
      await persist(next);
    } finally {
      setCheckingId(null);
    }
  };

  const statusBadge = (a) => {
    if (a.status === "below")
      return (
        <span style={{ display: "flex", alignItems: "center", gap: 6, color: C.green, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
          <TrendingDown size={14} /> abaixo do alvo
        </span>
      );
    if (a.status === "above")
      return (
        <span style={{ display: "flex", alignItems: "center", gap: 6, color: C.red, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
          <TrendingUp size={14} /> acima do alvo
        </span>
      );
    if (a.status === "error")
      return (
        <span style={{ display: "flex", alignItems: "center", gap: 6, color: C.red, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
          <AlertCircle size={14} /> erro ao verificar
        </span>
      );
    if (a.status === "unknown")
      return (
        <span style={{ display: "flex", alignItems: "center", gap: 6, color: C.textFaint, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
          <Minus size={14} /> preço não encontrado
        </span>
      );
    return (
      <span style={{ display: "flex", alignItems: "center", gap: 6, color: C.textFaint, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
        <Minus size={14} /> não verificado ainda
      </span>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16 }}>
        <div style={{ fontSize: 11, letterSpacing: 1, color: C.textFaint, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 10 }}>
          NOVO ALERTA
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="nome do produto"
            style={{ flex: 2, minWidth: 180, background: C.panelRaised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 12px", color: C.text, fontSize: 14, outline: "none" }}
          />
          <input
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="preço-alvo (ex: 1499.90)"
            style={{ flex: 1, minWidth: 140, background: C.panelRaised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 12px", color: C.text, fontSize: 14, fontFamily: "'IBM Plex Mono', monospace", outline: "none" }}
          />
          <button
            onClick={addAlert}
            style={{ display: "flex", alignItems: "center", gap: 6, background: C.amber, color: "#1B1B18", border: "none", borderRadius: 8, padding: "0 16px", fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 14, cursor: "pointer" }}
          >
            <Bell size={14} /> Criar alerta
          </button>
        </div>
        {formError && <div style={{ color: C.red, fontSize: 12, marginTop: 8 }}>{formError}</div>}
      </div>

      {!ready && <div style={{ color: C.textFaint, fontSize: 13 }}>carregando alertas salvos...</div>}

      {ready && alerts.length === 0 && (
        <div style={{ color: C.textFaint, fontSize: 13, padding: "20px 0", textAlign: "center" }}>
          Nenhum alerta criado ainda. Defina um produto e um preço-alvo acima.
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {alerts.map((a) => (
          <div key={a.id} style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, color: C.text, fontWeight: 600 }}>{a.productName}</div>
              <div style={{ fontSize: 12, color: C.textDim, marginTop: 2 }}>
                alvo: <span style={{ color: C.amber, fontFamily: "'IBM Plex Mono', monospace" }}>{fmtBRL(a.targetPrice)}</span>
                {a.lastPrice !== null && a.lastPrice !== undefined && (
                  <>
                    {" · "}último preço: <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: C.text }}>{fmtBRL(a.lastPrice)}</span>
                    {a.lastSource && ` (${a.lastSource})`}
                  </>
                )}
              </div>
              <div style={{ marginTop: 6 }}>{statusBadge(a)}</div>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {a.lastUrl && (
                <a href={a.lastUrl} target="_blank" rel="noreferrer" style={{ color: C.textFaint }}>
                  <ExternalLink size={16} />
                </a>
              )}
              <button
                onClick={() => runCheck(a.id)}
                disabled={checkingId === a.id}
                style={{ display: "flex", alignItems: "center", gap: 6, background: "transparent", border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 12px", color: C.text, fontSize: 12.5, cursor: "pointer" }}
              >
                {checkingId === a.id ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                verificar agora
              </button>
              <button
                onClick={() => removeAlert(a.id)}
                style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", color: C.textFaint, cursor: "pointer" }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings panel (OpenRouter key + model)
// ---------------------------------------------------------------------------
function SettingsPanel({ apiKey, setApiKey, model, setModel }) {
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 16, marginBottom: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <KeyRound size={14} color={C.amber} />
        <span style={{ fontSize: 11, letterSpacing: 1, color: C.textFaint, fontFamily: "'IBM Plex Mono', monospace" }}>OPENROUTER</span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="sk-or-v1-..."
          style={{ flex: 2, minWidth: 200, background: C.panelRaised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "9px 12px", color: C.text, fontSize: 13, fontFamily: "'IBM Plex Mono', monospace", outline: "none" }}
        />
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          style={{ flex: 1, minWidth: 220, background: C.panelRaised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "9px 12px", color: C.text, fontSize: 13, outline: "none" }}
        >
          {MODEL_OPTIONS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </div>
      <div style={{ fontSize: 11.5, color: C.textFaint, marginTop: 8, lineHeight: 1.5 }}>
        Sua chave fica só na memória desta aba — nunca é salva. Crie uma em{" "}
        <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer" style={{ color: C.amber }}>
          openrouter.ai/keys
        </a>
        . Os modelos "Sonar" da Perplexity têm busca web nativa; os demais usam o sufixo <code>:online</code> da OpenRouter.
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// App shell
// ---------------------------------------------------------------------------
export default function App() {
  const [tab, setTab] = useState("research");
  const [showSettings, setShowSettings] = useState(true);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(MODEL_OPTIONS[0].value);

  const tabs = [
    { id: "research", label: "Pesquisar", icon: Search },
    { id: "compare", label: "Comparar", icon: ScrollText },
    { id: "alerts", label: "Alertas", icon: Bell },
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.ink, color: C.text, fontFamily: "Inter, sans-serif" }}>
      <style>{`
        ${fontImport}
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input::placeholder { color: ${C.textFaint}; }
        table { font-size: 13px; }
        ::-webkit-scrollbar { height: 6px; width: 6px; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 3px; }
      `}</style>

      <div style={{ maxWidth: 920, margin: "0 auto", padding: "36px 20px 60px" }}>
        <header style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 20, borderBottom: `1px solid ${C.border}`, paddingBottom: 18 }}>
          <div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 2, color: C.amber }}>ARQUIVO DE PESQUISA</div>
            <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 30, fontWeight: 700, margin: "4px 0 0" }}>Dossiê</h1>
          </div>
          <button
            onClick={() => setShowSettings((s) => !s)}
            style={{ display: "flex", alignItems: "center", gap: 6, background: "transparent", border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 12px", color: C.textDim, fontSize: 12.5, cursor: "pointer" }}
          >
            <Settings size={14} /> Configurações
          </button>
        </header>

        {showSettings && <SettingsPanel apiKey={apiKey} setApiKey={setApiKey} model={model} setModel={setModel} />}

        <nav style={{ display: "flex", gap: 6, marginBottom: 24 }}>
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  background: active ? C.panelRaised : "transparent",
                  border: `1px solid ${active ? C.border : "transparent"}`,
                  borderRadius: 8,
                  padding: "9px 14px",
                  color: active ? C.text : C.textDim,
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontWeight: 600,
                  fontSize: 13.5,
                  cursor: "pointer",
                }}
              >
                <Icon size={15} color={active ? C.amber : C.textFaint} />
                {t.label}
              </button>
            );
          })}
        </nav>

        {tab === "research" && <ResearchTab apiKey={apiKey} model={model} />}
        {tab === "compare" && <CompareTab apiKey={apiKey} model={model} />}
        {tab === "alerts" && <AlertsTab apiKey={apiKey} model={model} />}
      </div>
    </div>
  );
}
