import { useEffect, useState } from "react";
import { Bell, BellRing, ExternalLink, Loader2, Minus, RefreshCw, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { checkPrice, toNumber } from "../api.js";
import { fmtBRL, relTime } from "../format.js";
import { Empty, ErrorNote } from "./ui.jsx";

function Status({ a }) {
  if (a.status === "below")
    return (
      <span className="status good">
        <TrendingDown size={14} /> abaixo do alvo
      </span>
    );
  if (a.status === "above")
    return (
      <span className="status bad">
        <TrendingUp size={14} /> {fmtBRL(a.lastPrice - a.targetPrice)} acima do alvo
      </span>
    );
  if (a.status === "error")
    return (
      <span className="status bad">
        <Minus size={14} /> não deu para verificar{a.error ? `: ${a.error}` : ""}
      </span>
    );
  if (a.status === "unknown")
    return (
      <span className="status muted">
        <Minus size={14} /> preço não encontrado
      </span>
    );
  return (
    <span className="status muted">
      <Minus size={14} /> ainda não verificado
    </span>
  );
}

export default function AlertsView({ apiKey, model, alerts, setAlerts, draft, setDraft, onNeedKey }) {
  const [checking, setChecking] = useState(new Set());
  const [formError, setFormError] = useState(null);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");

  useEffect(() => {
    if (draft) {
      setName(draft.name || "");
      setTarget(draft.target ? String(Math.floor(draft.target * 0.9)) : "");
      setDraft(null);
    }
  }, [draft, setDraft]);

  const addAlert = (e) => {
    e.preventDefault();
    setFormError(null);
    const t = toNumber(target);
    if (!name.trim()) return setFormError("Diga qual produto acompanhar.");
    if (!t || t <= 0) return setFormError("Informe um preço-alvo, por exemplo 1.499,90.");
    setAlerts((list) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productName: name.trim(),
        targetPrice: t,
        createdAt: new Date().toISOString(),
        lastChecked: null,
        lastPrice: null,
        lastSource: null,
        lastUrl: null,
        status: "unchecked",
      },
      ...list,
    ]);
    setName("");
    setTarget("");
  };

  const check = async (a) => {
    if (!apiKey) return onNeedKey();
    setChecking((s) => new Set(s).add(a.id));
    try {
      const res = await checkPrice(a.productName, { apiKey, model });
      const status = res.price === null ? "unknown" : res.price <= a.targetPrice ? "below" : "above";
      setAlerts((list) =>
        list.map((x) =>
          x.id === a.id ? { ...x, lastChecked: new Date().toISOString(), lastPrice: res.price, lastSource: res.source || null, lastUrl: res.url, status, error: null } : x
        )
      );
    } catch (e) {
      setAlerts((list) => list.map((x) => (x.id === a.id ? { ...x, status: "error", error: e.message, lastChecked: new Date().toISOString() } : x)));
    } finally {
      setChecking((s) => {
        const n = new Set(s);
        n.delete(a.id);
        return n;
      });
    }
  };

  const checkAll = async () => {
    if (!apiKey) return onNeedKey();
    for (const a of alerts) await check(a);
  };

  const below = alerts.filter((a) => a.status === "below").length;

  return (
    <div className="view">
      <form className="card alert-form" onSubmit={addAlert}>
        <h3 className="section-title">Novo alerta de preço</h3>
        <div className="alert-fields">
          <div className="field grow">
            <label htmlFor="alert-name">Produto</label>
            <input id="alert-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="ex: Kindle Paperwhite" />
          </div>
          <div className="field">
            <label htmlFor="alert-target">Avisar abaixo de (R$)</label>
            <input id="alert-target" className="mono" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="1.499,90" />
          </div>
          <button type="submit" className="btn btn-primary">
            <Bell size={16} /> Criar alerta
          </button>
        </div>
        {formError && <ErrorNote message={formError} onClose={() => setFormError(null)} />}
        <p className="hint">Os alertas ficam salvos neste navegador. A verificação acontece quando você clica em verificar, não em segundo plano.</p>
      </form>

      {alerts.length === 0 ? (
        <Empty icon={BellRing} title="Nenhum alerta ainda">
          <p>Crie um aqui ou use “Avisar quando baixar” num dossiê. O preço-alvo já vem sugerido 10% abaixo do menor preço encontrado.</p>
        </Empty>
      ) : (
        <>
          <div className="alerts-head">
            <span>
              {alerts.length} {alerts.length === 1 ? "alerta" : "alertas"}
              {below > 0 && <strong className="good"> · {below} abaixo do alvo</strong>}
            </span>
            <button className="btn btn-ghost small" onClick={checkAll} disabled={checking.size > 0}>
              <RefreshCw size={14} className={checking.size ? "spin" : ""} /> Verificar todos
            </button>
          </div>
          <ul className="alerts">
            {alerts.map((a) => (
              <li key={a.id} className={`card alert status-${a.status}`}>
                <div className="alert-main">
                  <strong>{a.productName}</strong>
                  <div className="alert-meta">
                    alvo <span className="mono">{fmtBRL(a.targetPrice)}</span>
                    {a.lastPrice !== null && a.lastPrice !== undefined && (
                      <>
                        {" · "}agora <span className="mono strong">{fmtBRL(a.lastPrice)}</span>
                        {a.lastSource && ` em ${a.lastSource}`}
                      </>
                    )}
                    {a.lastChecked && <span className="muted"> · {relTime(a.lastChecked)}</span>}
                  </div>
                  <Status a={a} />
                </div>
                <div className="alert-actions">
                  {a.lastUrl && (
                    <a className="icon-btn bordered" href={a.lastUrl} target="_blank" rel="noopener noreferrer" aria-label={`Abrir oferta de ${a.productName}`}>
                      <ExternalLink size={16} />
                    </a>
                  )}
                  <button className="btn btn-ghost small" onClick={() => check(a)} disabled={checking.has(a.id)}>
                    {checking.has(a.id) ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />} Verificar
                  </button>
                  <button className="icon-btn bordered" onClick={() => setAlerts((l) => l.filter((x) => x.id !== a.id))} aria-label={`Apagar alerta de ${a.productName}`}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
