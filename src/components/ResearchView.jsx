import { useEffect, useRef, useState } from "react";
import { ArrowRight, Clock, KeyRound, Search, Sparkles, Square, Trash2 } from "lucide-react";
import { researchProduct } from "../api.js";
import { relTime } from "../format.js";
import { SAMPLE_DOSSIERS } from "../sample.js";
import Dossier from "./Dossier.jsx";
import { ErrorNote, SkeletonDossier } from "./ui.jsx";

const IDEAS = ["Sony WH-1000XM5", "iPhone 16", "Air fryer Philips Walita", "Kindle Paperwhite", "Monitor LG UltraGear 27"];
const STEPS = ["procurando lojas e preços", "abrindo o site oficial da marca", "lendo avaliações", "escrevendo o parecer"];

export default function ResearchView({ apiKey, model, history, setHistory, current, setCurrent, onNeedKey, onCompare, onAlert, onCopy }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!loading) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 4500);
    return () => clearInterval(t);
  }, [loading]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = async (name = query) => {
    const q = name.trim();
    if (!q || loading) return;
    if (!apiKey) {
      onNeedKey();
      return;
    }
    setQuery(q);
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const data = await researchProduct(q, { apiKey, model, signal: controller.signal });
      setCurrent(data);
      setHistory((h) => [data, ...h.filter((d) => d.query.toLowerCase() !== q.toLowerCase())].slice(0, 12));
    } catch (e) {
      if (e.name !== "AbortError") setError(e);
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const cancel = () => abortRef.current?.abort();

  const showSample = () => {
    setError(null);
    setCurrent(SAMPLE_DOSSIERS[0]);
  };

  return (
    <div className="view">
      <form
        className="search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <Search size={18} className="search-icon" aria-hidden="true" />
        <label htmlFor="q" className="sr-only">
          Produto para pesquisar
        </label>
        <input
          id="q"
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Qual produto você quer conhecer antes de comprar?"
          autoComplete="off"
          disabled={loading}
        />
        {loading ? (
          <button type="button" className="btn btn-ghost" onClick={cancel}>
            <Square size={14} /> Parar
          </button>
        ) : (
          <button type="submit" className="btn btn-primary" disabled={!query.trim()}>
            Pesquisar <ArrowRight size={16} />
          </button>
        )}
      </form>

      {!loading && !current && (
        <div className="chips" aria-label="Sugestões">
          {IDEAS.map((i) => (
            <button key={i} className="chip" onClick={() => (apiKey ? run(i) : setQuery(i))}>
              {i}
            </button>
          ))}
        </div>
      )}

      {error && (
        <ErrorNote
          message={error.message}
          onClose={() => setError(null)}
          action={
            ["auth", "nokey", "model", "credits"].includes(error.kind) ? (
              <button className="btn btn-ghost small" onClick={onNeedKey}>
                Abrir configurações
              </button>
            ) : (
              <button className="btn btn-ghost small" onClick={() => run()}>
                Tentar de novo
              </button>
            )
          }
        />
      )}

      {loading && <SkeletonDossier label={`Pesquisando “${query}”: ${STEPS[step]}…`} />}

      {!loading && current && (
        <>
          {current.sample && (
            <div className="sample-banner">
              <Sparkles size={16} />
              <span>Este é um exemplo com produto e lojas fictícios, para você ver como fica.</span>
              {!apiKey && (
                <button className="btn btn-ghost small" onClick={onNeedKey}>
                  <KeyRound size={14} /> Conectar minha chave
                </button>
              )}
            </div>
          )}
          <Dossier data={current} onCompare={onCompare} onAlert={onAlert} onCopy={onCopy} />
        </>
      )}

      {!loading && !current && !apiKey && (
        <section className="welcome card">
          <h2>Pesquise antes de comprar</h2>
          <p>
            O Uplook procura o produto na web e monta um dossiê: preços em várias lojas, ficha técnica tirada do site oficial da marca, o que as avaliações dizem e uma nota de 0 a 10 com parecer.
          </p>
          <ol className="how">
            <li>
              <strong>1</strong> Conecte sua chave da OpenRouter (fica só no seu navegador)
            </li>
            <li>
              <strong>2</strong> Digite um produto
            </li>
            <li>
              <strong>3</strong> Compare opções e crie alertas de preço
            </li>
          </ol>
          <div className="welcome-actions">
            <button className="btn btn-primary" onClick={onNeedKey}>
              <KeyRound size={16} /> Conectar minha chave
            </button>
            <button className="btn btn-ghost" onClick={showSample}>
              <Sparkles size={16} /> Ver um exemplo
            </button>
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="history">
          <div className="history-head">
            <h3 className="section-title">
              <Clock size={14} /> Pesquisas recentes
            </h3>
            <button className="link-btn" onClick={() => setHistory([])}>
              <Trash2 size={13} /> limpar
            </button>
          </div>
          <ul>
            {history.map((d) => (
              <li key={d.query}>
                <button className={current?.query === d.query && !current?.sample ? "active" : ""} onClick={() => setCurrent(d)}>
                  <span>{d.product}</span>
                  <small>{relTime(d.fetchedAt)}</small>
                </button>
              </li>
            ))}
          </ul>
          <p className="hint">Abrir uma pesquisa recente não gasta créditos. Para preços atualizados, pesquise de novo.</p>
        </section>
      )}
    </div>
  );
}
