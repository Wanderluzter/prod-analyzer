import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, X } from "lucide-react";
import { MODEL_OPTIONS, testKey } from "../api.js";
import { ErrorNote } from "./ui.jsx";

export default function Settings({ open, onClose, apiKey, setApiKey, remember, setRemember, model, setModel, theme, setTheme }) {
  const dialogRef = useRef(null);
  const [draft, setDraft] = useState(apiKey);
  const [show, setShow] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testError, setTestError] = useState(null);
  const custom = !MODEL_OPTIONS.some((m) => m.value === model);
  const [customModel, setCustomModel] = useState(custom ? model : "");

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      setDraft(apiKey);
      setTestResult(null);
      setTestError(null);
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open, apiKey]);

  const saveKey = () => {
    setApiKey(draft.trim());
  };

  const runTest = async () => {
    const k = draft.trim();
    if (!k) return;
    setTesting(true);
    setTestError(null);
    setTestResult(null);
    try {
      const r = await testKey(k);
      setTestResult(r);
      setApiKey(k);
    } catch (e) {
      setTestError(e.message);
    } finally {
      setTesting(false);
    }
  };

  return (
    <dialog ref={dialogRef} className="dialog" onClose={onClose} onCancel={onClose} aria-labelledby="settings-title">
      <div className="dialog-head">
        <h2 id="settings-title">
          <KeyRound size={18} /> Configurações
        </h2>
        <button className="icon-btn" onClick={onClose} aria-label="Fechar configurações">
          <X size={18} />
        </button>
      </div>

      <div className="field">
        <label htmlFor="api-key">Chave da OpenRouter</label>
        <div className="input-row">
          <input
            id="api-key"
            type={show ? "text" : "password"}
            autoComplete="off"
            spellCheck="false"
            value={draft}
            placeholder="sk-or-v1-..."
            onChange={(e) => setDraft(e.target.value)}
            onBlur={saveKey}
            onKeyDown={(e) => e.key === "Enter" && runTest()}
          />
          <button className="icon-btn bordered" onClick={() => setShow((s) => !s)} aria-label={show ? "Esconder chave" : "Mostrar chave"}>
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
          <button className="btn btn-primary" onClick={runTest} disabled={!draft.trim() || testing}>
            {testing ? <Loader2 size={16} className="spin" /> : null}
            Testar e usar
          </button>
        </div>
        {testResult && (
          <p className="ok-note">
            <CheckCircle2 size={14} /> Chave aceita{testResult.label ? ` (${testResult.label})` : ""}.
            {testResult.limitRemaining !== null ? ` Limite restante: US$ ${Number(testResult.limitRemaining).toFixed(2)}.` : ""}
          </p>
        )}
        {testError && <ErrorNote message={testError} />}
        <label className="check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Lembrar a chave neste navegador
        </label>
        <p className="hint">
          A chave vai direto do seu navegador para a OpenRouter. Sem marcar a opção acima, ela some quando você fecha a aba. Crie uma em{" "}
          <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">
            openrouter.ai/keys
          </a>
          . Cada pesquisa usa créditos da sua conta.
        </p>
      </div>

      <fieldset className="field">
        <legend>Modelo de pesquisa</legend>
        <div className="model-list">
          {MODEL_OPTIONS.map((m) => (
            <label key={m.value} className={`model-option${model === m.value ? " active" : ""}`}>
              <input type="radio" name="model" value={m.value} checked={model === m.value} onChange={() => setModel(m.value)} />
              <span>
                <strong>{m.label}</strong>
                <small>{m.hint}</small>
              </span>
            </label>
          ))}
          <label className={`model-option${custom ? " active" : ""}`}>
            <input type="radio" name="model" checked={custom} onChange={() => customModel && setModel(customModel)} />
            <span>
              <strong>Outro modelo</strong>
              <input
                className="inline-input"
                placeholder="ex: openai/gpt-4o-mini:online"
                value={customModel}
                onChange={(e) => {
                  setCustomModel(e.target.value);
                  if (e.target.value.trim()) setModel(e.target.value.trim());
                }}
              />
            </span>
          </label>
        </div>
        <p className="hint">Os modelos Sonar têm busca na web própria. Nos outros, o sufixo :online liga a busca da OpenRouter.</p>
      </fieldset>

      <fieldset className="field">
        <legend>Aparência</legend>
        <div className="segmented">
          {[
            ["system", "Automática"],
            ["dark", "Escura"],
            ["light", "Clara"],
          ].map(([v, l]) => (
            <button key={v} className={theme === v ? "active" : ""} onClick={() => setTheme(v)} aria-pressed={theme === v}>
              {l}
            </button>
          ))}
        </div>
      </fieldset>
    </dialog>
  );
}
