// Tudo fica no navegador de quem usa (localStorage). Nada vai para um servidor.
const PREFIX = "uplook:";

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    if (value === undefined || value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* navegador sem armazenamento: segue só em memória */
  }
}

// Alertas criados na versão antiga (Prod. Analyzer) ficavam na chave "alerts".
export function migrateLegacy() {
  try {
    if (localStorage.getItem(PREFIX + "alerts") !== null) return;
    const old = localStorage.getItem("alerts");
    if (old) localStorage.setItem(PREFIX + "alerts", old);
  } catch {
    /* ignora */
  }
}
