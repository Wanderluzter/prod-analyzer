import { BadgeCheck, Bell, CheckCircle2, Copy, ExternalLink, GitCompareArrows, Trophy, XCircle } from "lucide-react";
import { fmtBRL, relTime } from "../format.js";
import { PriceBar, ScoreRing } from "./ui.jsx";

export default function Dossier({ data, onCompare, onAlert, onCopy }) {
  const best = data.sources.find((s) => s.price !== null);
  const specs = Object.entries(data.specs);
  return (
    <article className="card dossier" aria-label={`Dossiê de ${data.product}`}>
      <header className="dossier-head">
        <div className="dossier-title">
          <div className="eyebrow">
            {[data.category, data.brand].filter(Boolean).join(" · ") || "Dossiê"}
            {data.sample ? <span className="tag tag-warn">exemplo fictício</span> : <span className="muted"> · {relTime(data.fetchedAt)}</span>}
          </div>
          <h2>{data.product}</h2>
          <div className="price-range">
            {data.priceRange.min ? (
              <>
                <span className="mono big">{fmtBRL(data.priceRange.min)}</span>
                {data.priceRange.max && data.priceRange.max !== data.priceRange.min && <span className="muted mono"> até {fmtBRL(data.priceRange.max)}</span>}
              </>
            ) : (
              <span className="muted">faixa de preço indisponível</span>
            )}
          </div>
          {data.bestFor && <p className="best-for">Melhor para {data.bestFor}</p>}
        </div>
        <ScoreRing score={data.reviewSummary.score} />
      </header>

      <div className="dossier-actions">
        {onCompare && (
          <button className="btn btn-ghost" onClick={() => onCompare(data)}>
            <GitCompareArrows size={16} /> Comparar com outro
          </button>
        )}
        {onAlert && (
          <button className="btn btn-ghost" onClick={() => onAlert(data)}>
            <Bell size={16} /> Avisar quando baixar
          </button>
        )}
        {onCopy && (
          <button className="btn btn-ghost" onClick={() => onCopy(data)}>
            <Copy size={16} /> Copiar resumo
          </button>
        )}
      </div>

      <section className="section">
        <h3 className="section-title">Onde comprar</h3>
        {data.sources.length === 0 ? (
          <p className="muted">Nenhuma loja com preço encontrada.</p>
        ) : (
          <>
            <PriceBar sources={data.sources} min={data.priceRange.min} max={data.priceRange.max} />
            <ul className="stores">
              {data.sources.map((s, i) => {
                const inner = (
                  <>
                    <span className="store-name">
                      {s === best && <Trophy size={14} aria-label="Menor preço" />}
                      {s.site}
                    </span>
                    <span className="store-price mono">{fmtBRL(s.price)}</span>
                    {s.url && <ExternalLink size={14} className="muted" aria-hidden="true" />}
                  </>
                );
                return (
                  <li key={i} className={s === best ? "best" : ""}>
                    {s.url ? (
                      <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.site}, ${fmtBRL(s.price)}, abre em nova aba`}>
                        {inner}
                      </a>
                    ) : (
                      <div>{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <div className="dossier-grid">
        <section className="section">
          <h3 className="section-title">Ficha técnica</h3>
          {data.specsSource.site ? (
            data.specsSource.url ? (
              <a className="official" href={data.specsSource.url} target="_blank" rel="noopener noreferrer">
                <BadgeCheck size={14} /> fonte oficial: {data.specsSource.site}
              </a>
            ) : (
              <span className="official">
                <BadgeCheck size={14} /> fonte oficial: {data.specsSource.site}
              </span>
            )
          ) : (
            <span className="official none">site oficial não encontrado, dados de lojas</span>
          )}
          {specs.length === 0 ? (
            <p className="muted">Sem especificações encontradas.</p>
          ) : (
            <dl className="specs">
              {specs.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd className="mono">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <section className="section">
          <h3 className="section-title">O que dizem</h3>
          {data.reviewSummary.summary && <p className="review-summary">{data.reviewSummary.summary}</p>}
          <div className="pros-cons">
            <ul aria-label="Prós">
              {data.reviewSummary.pros.map((p, i) => (
                <li key={i} className="pro">
                  <CheckCircle2 size={16} aria-hidden="true" /> {p}
                </li>
              ))}
            </ul>
            <ul aria-label="Contras">
              {data.reviewSummary.cons.map((p, i) => (
                <li key={i} className="con">
                  <XCircle size={16} aria-hidden="true" /> {p}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {data.verdict && (
        <section className="verdict">
          <h3>Parecer</h3>
          <p>{data.verdict}</p>
        </section>
      )}
    </article>
  );
}
