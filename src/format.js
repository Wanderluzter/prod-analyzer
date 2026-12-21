export function fmtBRL(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function relTime(iso) {
  if (!iso) return "";
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora há pouco";
  if (diff < 3600) return `há ${Math.round(diff / 60)} min`;
  if (diff < 86400) return `há ${Math.round(diff / 3600)} h`;
  const days = Math.round(diff / 86400);
  return days === 1 ? "ontem" : `há ${days} dias`;
}

export function scoreTone(s) {
  if (s === null || s === undefined) return { tone: "muted", label: "Sem nota" };
  if (s >= 7) return { tone: "good", label: "Recomendado" };
  if (s >= 4.5) return { tone: "warn", label: "Com ressalvas" };
  return { tone: "bad", label: "Não recomendado" };
}

export function dossierAsText(d) {
  const lines = [
    `${d.product}${d.brand ? ` (${d.brand})` : ""}`,
    `Faixa de preço: ${fmtBRL(d.priceRange.min)} a ${fmtBRL(d.priceRange.max)}`,
    d.reviewSummary.score !== null ? `Nota: ${d.reviewSummary.score.toFixed(1)}/10` : "",
    "",
    "Preços:",
    ...d.sources.map((s) => `- ${s.site}: ${fmtBRL(s.price)}${s.url ? ` (${s.url})` : ""}`),
    "",
    "Especificações:",
    ...Object.entries(d.specs).map(([k, v]) => `- ${k}: ${v}`),
    "",
    d.reviewSummary.pros.length ? `Prós: ${d.reviewSummary.pros.join("; ")}` : "",
    d.reviewSummary.cons.length ? `Contras: ${d.reviewSummary.cons.join("; ")}` : "",
    "",
    `Parecer: ${d.verdict}`,
    d.sample ? "\n(Exemplo com dados fictícios)" : "\nPesquisado com Uplook",
  ];
  return lines.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n").trim();
}
