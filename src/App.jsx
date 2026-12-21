import { useCallback, useEffect, useState } from "react";
import { Bell, GitCompareArrows, KeyRound, Search, Settings as SettingsIcon } from "lucide-react";
import { MODEL_OPTIONS } from "./api.js";
import { dossierAsText } from "./format.js";
import { load, migrateLegacy, save } from "./storage.js";
import AlertsView from "./components/AlertsView.jsx";
import CompareView, { MAX_COMPARE } from "./components/CompareView.jsx";
import ResearchView from "./components/ResearchView.jsx";
import Settings from "./components/Settings.jsx";
import { Logo } from "./components/ui.jsx";

migrateLegacy();

function usePersisted(key, initial) {
  const [value, setValue] = useState(() => load(key, initial));
  useEffect(() => save(key, value), [key, value]);
  return [value, setValue];
}

const TABS = [
  { id: "research", label: "Pesquisar", icon: Search },
  { id: "compare", label: "Comparar", icon: GitCompareArrows },
  { id: "alerts", label: "Alertas", icon: Bell },
];

export default function App() {
  const [tab, setTab] = useState("research");
  const [remember, setRemember] = usePersisted("rememberKey", false);
  const [apiKey, setApiKeyState] = useState(() => (load("rememberKey", false) ? load("apiKey", "") : ""));
  const [model, setModel] = usePersisted("model", MODEL_OPTIONS[0].value);
  const [theme, setTheme] = usePersisted("theme", "system");
  const [history, setHistory] = usePersisted("history", []);
  const [alerts, setAlerts] = usePersisted("alerts", []);
  const [compareItems, setCompareItems] = usePersisted("compare", []);
  const [current, setCurrent] = useState(null);
  const [alertDraft, setAlertDraft] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // A chave só vai para o armazenamento se a pessoa pediu.
  useEffect(() => save("apiKey", remember && apiKey ? apiKey : null), [remember, apiKey]);
  const setApiKey = useCallback((k) => setApiKeyState(k), []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const openSettings = () => setSettingsOpen(true);

  const handleCompare = (d) => {
    setCompareItems((items) => (items.some((i) => i.toLowerCase() === d.query.toLowerCase()) || items.length >= MAX_COMPARE ? items : [...items, d.query]));
    setTab("compare");
    setToast(`${d.product} entrou na comparação. Adicione outro produto.`);
  };

  const handleAlert = (d) => {
    setAlertDraft({ name: d.product, target: d.priceRange.min });
    setTab("alerts");
  };

  const handleCopy = async (d) => {
    try {
      await navigator.clipboard.writeText(dossierAsText(d));
      setToast("Resumo copiado.");
    } catch {
      setToast("Não deu para copiar neste navegador.");
    }
  };

  const belowCount = alerts.filter((a) => a.status === "below").length;

  return (
    <div className="app">
      <a href="#main" className="skip-link">
        Pular para o conteúdo
      </a>
      <header className="topbar">
        <div className="brand">
          <Logo />
          <div>
            <h1>Uplook</h1>
            <p>pesquise antes de comprar</p>
          </div>
        </div>
        <div className="topbar-actions">
          <button className={`key-pill ${apiKey ? "on" : ""}`} onClick={openSettings} aria-label={apiKey ? "Chave conectada. Abrir configurações" : "Conectar chave da OpenRouter"}>
            <KeyRound size={14} />
            <span>{apiKey ? "chave conectada" : "conectar chave"}</span>
          </button>
          <button className="icon-btn bordered" onClick={openSettings} aria-label="Configurações">
            <SettingsIcon size={18} />
          </button>
        </div>
      </header>

      <nav className="tabs" role="tablist" aria-label="Seções">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          const badge = t.id === "compare" ? compareItems.length : t.id === "alerts" ? belowCount || alerts.length : 0;
          return (
            <button key={t.id} role="tab" aria-selected={active} className={active ? "active" : ""} onClick={() => setTab(t.id)}>
              <Icon size={16} />
              {t.label}
              {badge > 0 && <span className={`badge ${t.id === "alerts" && belowCount ? "good" : ""}`}>{badge}</span>}
            </button>
          );
        })}
      </nav>

      <main id="main">
        {tab === "research" && (
          <ResearchView
            apiKey={apiKey}
            model={model}
            history={history}
            setHistory={setHistory}
            current={current}
            setCurrent={setCurrent}
            onNeedKey={openSettings}
            onCompare={handleCompare}
            onAlert={handleAlert}
            onCopy={handleCopy}
          />
        )}
        {tab === "compare" && (
          <CompareView apiKey={apiKey} model={model} items={compareItems} setItems={setCompareItems} history={history} setHistory={setHistory} onNeedKey={openSettings} />
        )}
        {tab === "alerts" && (
          <AlertsView apiKey={apiKey} model={model} alerts={alerts} setAlerts={setAlerts} draft={alertDraft} setDraft={setAlertDraft} onNeedKey={openSettings} />
        )}
      </main>

      <footer className="footer">
        Uplook usa modelos com busca na web pela OpenRouter. Preços e dados vêm da web e podem mudar: confira na loja antes de comprar.
      </footer>

      <Settings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiKey={apiKey}
        setApiKey={setApiKey}
        remember={remember}
        setRemember={setRemember}
        model={model}
        setModel={setModel}
        theme={theme}
        setTheme={setTheme}
      />

      <div className="toast-region" aria-live="polite">
        {toast && <div className="toast">{toast}</div>}
      </div>
    </div>
  );
}
