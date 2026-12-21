import { useState } from "react";
import { BadgeCheck, GitCompareArrows, Loader2, Plus, RotateCw, Sparkles, Trophy, X } from "lucide-react";
import { researchProduct } from "../api.js";
import { fmtBRL, scoreTone } from "../format.js";
import { SAMPLE_COMPARE, SAMPLE_DOSSIERS } from "../sample.js";
import { Empty, ErrorNote } from "./ui.jsx";

export const MAX_COMPARE = 6;
const FRESH_MS = 6 * 60 * 60 * 1000;

export default function CompareView({ apiKey, model, items, setItems, history, setHistory, onNeedKey }) {
  const [draft, setDraft] = useState("");
  const [results, setResults] = useState({}); // query -> {status, data, error}
  const [running, setRunning] = useState(false);
  const [sample, setSample] = useState(false);

  const add = (name) => {
    const v = name.trim();
    if (!v || items.length >= MAX_COMPARE || items.some((i) => i.toLowerCase() === v.toLowerCase())) return;
    setItems([...items, v]);
    setDraft("");
  };
  const remove = (name) => setItems(items.filter((i) => i !== name));

  const cached = (q) => {
    const d = history.find((h) => h.query.toLowerCase() === q.toLowerCase());
    return d && Date.now() - new Date(d.fetchedAt).getTime() < FRESH_MS ? d : null;
  };

  const run = async () => {
    if (items.length < 2 || running) return;
    if (!apiKey) return onNeedKey();
    setSample(false);
    setRunning(true);
    const start = {};
    items.forEach((q) => {
      const c = cached(q);
      start[q] = c ? { status: "done", data: c } : { status: "loading" };
    });
    setResults(start);
    await Promise.all(
      items
        .filter((q) => start[q].status === "loading")
        .map(async (q) => {
          try {
            const data = await researchProduct(q, { apiKey, model });
            setResults((r) => ({ ...r, [q]: { status: "done", data } }));
            setHistory((h) => [data, ...h.filter((d) => d.query.toLowerCase() !== q.toLowerCase())].slice(0, 12));
          } catch (e) {
            setResults((r) => ({ ...r, [q]: { status: "error", error: e.message } }));
          }
        })
    );
    setRunning(false);
  };

  const showSample = () => {
    setItems(SAMPLE_COMPARE);
    setResults(Object.fromEntries(SAMPLE_DOSSIERS.map((d) => [d.query, { status: "done", data: d }])));
    setSample(true);
  };

  const done = items.map((q) => results[q]?.data).filter(Boolean);
  const specKeys = Array.from(new Set(done.flatMap((d) => Object.keys(d.specs))));
  const minPrices = done.map((d) => d.priceRange.min).filter(Boolean);
  const bestPrice = minPrices.length ? Math.min(...minPrices) : null;
  const scores = done.map((d) => d.reviewSummary.score).filter((s) => s !== null);
  const bestScore = scores.length ? Math.max(...scores) : null;

  return (
    <div className="view">
      <div className="card compare-builder">
        <label htmlFor="cmp" className="section-title">
          Produtos para comparar ({items.length}/{MAX_COMPARE})
        </label>
        <div className="token-input">
          {items.map((i) => (
            <span key={i} className="token">
              {i}
              <button onClick={() => remove(i)} aria-label={`Tirar ${i} da comparação`} disabled={running}>
                <X size={12} />
              </button>
            </span>
          ))}
          {items.length < MAX_COMPARE && (
            <input
              id="cmp"
              value={draft}
              placeholder={items.length === 0 ? "Digite um produto e aperte Enter" : "Adicionar outro"}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  add(draft);
                }
                if (e.key === "Backspace" && !draft && items.length) remove(items[items.length - 1]);
              }}
              disabled={running}
            />
          )}
          {draft.trim() && (
            <button className="icon-btn" onClick={() => add(draft)} aria-label="Adicionar produto">
              <Plus size={16} />
            </button>
          )}
        </div>
        <div className="builder-actions">
          <span className="hint">Produtos pesquisados nas últimas 6 horas são reaproveitados sem gastar créditos.</span>
          <button className="btn btn-primary" onClick={run} disabled={running || items.length < 2}>
            {running ? <Loader2 size={16} className="spin" /> : <GitCompareArrows size={16} />}
            {running ? "Comparando…" : items.length < 2 ? "Adicione 2 ou mais" : `Comparar ${items.length}`}
          </button>
        </div>
      </div>

      {sample && (
        <div className="sample-banner">
          <Sparkles size={16} />
          <span>Comparação de exemplo com produtos e lojas fictícios.</span>
        </div>
      )}

      {items.some((q) => results[q] && results[q].status !== "done") && (
        <ul className="progress-list">
          {items.map((q) => {
            const r = results[q];
            if (!r || r.status === "done") return null;
            return (
              <li key={q} className={r.status}>
                {r.status === "loading" ? <Loader2 size={14} className="spin" /> : <X size={14} />}
                <span>{q}</span>
                {r.status === "error" && <small>{r.error}</small>}
              </li>
            );
          })}
        </ul>
      )}

      {done.length >= 2 ? (
        <div className="card table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col" className="sticky">
                  Critério
                </th>
                {done.map((d) => (
                  <th key={d.query} scope="col">
                    {d.product}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className="sticky">
                  Menor preço
                </th>
                {done.map((d) => (
                  <td key={d.query} className={`mono ${d.priceRange.min && d.priceRange.min === bestPrice ? "winner" : ""}`}>
                    {d.priceRange.min && d.priceRange.min === bestPrice && <Trophy size={13} aria-label="Melhor preço" />} {fmtBRL(d.priceRange.min)}
                    {d.sources[0]?.site && <small>{d.sources[0].site}</small>}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="sticky">
                  Nota
                </th>
                {done.map((d) => {
                  const s = d.reviewSummary.score;
                  return (
                    <td key={d.query} className={`mono tone-text-${scoreTone(s).tone} ${s !== null && s === bestScore ? "winner" : ""}`}>
                      {s !== null && s === bestScore && <Trophy size={13} aria-label="Melhor nota" />} {s === null ? "—" : `${s.toFixed(1)}/10`}
                      <small>{scoreTone(s).label}</small>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row" className="sticky">
                  Melhor para
                </th>
                {done.map((d) => (
                  <td key={d.query}>{d.bestFor || "—"}</td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="sticky">
                  Fonte oficial
                </th>
                {done.map((d) => (
                  <td key={d.query}>
                    {d.specsSource.site ? (
                      <span className="official">
                        <BadgeCheck size={13} /> {d.specsSource.site}
                      </span>
                    ) : (
                      <span className="muted">não encontrada</span>
                    )}
                  </td>
                ))}
              </tr>
              {specKeys.map((k) => {
                const values = done.map((d) => d.specs[k] ?? "—");
                const differs = new Set(values).size > 1;
                return (
                  <tr key={k} className={differs ? "differs" : ""}>
                    <th scope="row" className="sticky">
                      {k}
                    </th>
                    {values.map((v, i) => (
                      <td key={i} className="mono">
                        {v}
                      </td>
                    ))}
                  </tr>
                );
              })}
              <tr>
                <th scope="row" className="sticky">
                  Parecer
                </th>
                {done.map((d) => (
                  <td key={d.query} className="verdict-cell">
                    {d.verdict}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className="hint table-hint">Linhas destacadas são as especificações em que os produtos diferem.</p>
        </div>
      ) : (
        !running &&
        Object.keys(results).length === 0 && (
          <Empty icon={GitCompareArrows} title="Compare de 2 a 6 produtos lado a lado">
            <p>Preço, nota, perfil de comprador e cada especificação numa tabela só, com o melhor de cada linha marcado.</p>
            <button className="btn btn-ghost" onClick={showSample}>
              <Sparkles size={16} /> Ver comparação de exemplo
            </button>
          </Empty>
        )
      )}

      {!running && done.length > 0 && done.length < 2 && Object.keys(results).length > 0 && (
        <ErrorNote
          message="Só um produto voltou com dados. Tente de novo ou troque o produto que falhou."
          action={
            <button className="btn btn-ghost small" onClick={run}>
              <RotateCw size={14} /> Tentar de novo
            </button>
          }
        />
      )}
    </div>
  );
}
