import { AlertCircle, X } from "lucide-react";
import { fmtBRL, scoreTone } from "../format.js";

export function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" className="logo-bg" />
      <circle cx="14" cy="17" r="7" fill="none" className="logo-stroke" strokeWidth="2.6" />
      <path d="M19 12 25 6M20 6h5v5" fill="none" className="logo-stroke" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ScoreRing({ score, size = 96 }) {
  const { tone, label } = scoreTone(score);
  const r = 40;
  const circ = 2 * Math.PI * r;
  const pct = score === null || score === undefined ? 0 : score / 10;
  return (
    <div className={`score-ring tone-${tone}`} style={{ width: size }} role="img" aria-label={score === null ? "Sem nota" : `Nota ${score.toFixed(1)} de 10, ${label}`}>
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <circle cx="50" cy="50" r={r} className="ring-track" />
        <circle cx="50" cy="50" r={r} className="ring-value" strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)} />
      </svg>
      <div className="score-ring-text">
        <strong>{score === null || score === undefined ? "—" : score.toFixed(1)}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

// Faixa de preço com um ponto para cada loja.
export function PriceBar({ sources, min, max }) {
  const priced = sources.filter((s) => s.price !== null);
  if (priced.length < 2 || !min || !max || max <= min) return null;
  return (
    <div className="price-bar" aria-hidden="true">
      <div className="price-bar-track" />
      {priced.map((s, i) => {
        const left = ((s.price - min) / (max - min)) * 100;
        return <span key={i} className={`price-dot${i === 0 ? " best" : ""}`} style={{ left: `${Math.max(0, Math.min(100, left))}%` }} title={`${s.site}: ${fmtBRL(s.price)}`} />;
      })}
      <div className="price-bar-labels">
        <span>{fmtBRL(min)}</span>
        <span>{fmtBRL(max)}</span>
      </div>
    </div>
  );
}

export function ErrorNote({ message, onClose, action }) {
  return (
    <div className="error-note" role="alert">
      <AlertCircle size={18} />
      <span>{message}</span>
      {action}
      {onClose && (
        <button className="icon-btn" onClick={onClose} aria-label="Fechar aviso">
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="empty">
      {Icon && <Icon size={28} />}
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function SkeletonDossier({ label }) {
  return (
    <div className="card dossier skeleton" aria-busy="true" aria-live="polite">
      <div className="sk-line w40" />
      <div className="sk-line w70 tall" />
      <div className="sk-chips">
        <span /> <span /> <span />
      </div>
      <div className="sk-grid">
        <div>
          <div className="sk-line" /> <div className="sk-line" /> <div className="sk-line w70" />
        </div>
        <div>
          <div className="sk-line" /> <div className="sk-line w70" /> <div className="sk-line" />
        </div>
      </div>
      <p className="sk-label">{label}</p>
    </div>
  );
}
