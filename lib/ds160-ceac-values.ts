/**
 * Mapas PT (formulário do cliente) → valores EN do CEAC/DS-160.
 * A UI do cliente permanece em português; o painel staff e o Transfer usam estes valores.
 */

export function maritalStatusCeac(value?: string | null): string {
  const key = normalizeKey(value);
  if (!key) return "";
  if (key.includes("casad")) return "Married";
  if (key.includes("uniao") || key.includes("união") || key.includes("estavel") || key.includes("estável")) {
    return "Common Law Marriage";
  }
  if (key.includes("parceiro") || key.includes("domestico") || key.includes("doméstico")) {
    return "Civil Union/Domestic Partnership";
  }
  if (key.includes("solteir")) return "Single";
  if (key.includes("viuv") || key.includes("víuv")) return "Widowed";
  if (key.includes("divorci")) return "Divorced";
  if (key.includes("separad")) return "Separated";
  return value?.trim() ?? "";
}

export function occupationCeac(value?: string | null): string {
  const key = normalizeKey(value);
  if (!key) return "";
  if (key.includes("empresario") || key.includes("proprietario") || key.includes("empresário")) {
    return "BUSINESS";
  }
  if (key.includes("contratado") || key.includes("clt") || key.includes("pj")) {
    return "EMPLOYED";
  }
  if (key.includes("autonomo") || key.includes("autônomo")) return "SELF EMPLOYED";
  if (key.includes("estudante")) return "STUDENT";
  if (key.includes("nao trabalho") || key.includes("não trabalho") || key === "naotrabalho") {
    return "NOT EMPLOYED";
  }
  if (key.includes("aposentad")) return "RETIRED";
  if (key.includes("outro")) return "OTHER";
  return value?.trim() ?? "";
}

export function payerCeac(value?: string | null): string {
  const key = normalizeKey(value);
  if (!key) return "";
  if (key.includes("eu mesmo") || key === "self") return "Self";
  if (key.includes("outra pessoa") || key.includes("other person")) return "Other Person";
  if (key.includes("empregador") || key.includes("employer")) return "Present Employer";
  if (key.includes("outra empresa") || key.includes("company") || key.includes("other company")) {
    return "Other Company";
  }
  return value?.trim() ?? "";
}

/** "15 Dia(s)" | "2 Mês(es)" | "1 Ano(s)" | "3 Semana(s)" → { number, unit EN } */
export function parseLengthOfStay(raw?: string | null): { number: string; unit: string } {
  const text = (raw ?? "").trim();
  if (!text) return { number: "", unit: "" };
  const match = text.match(/^(\d+)\s*(.+)$/i);
  if (!match) return { number: "", unit: text };
  const number = match[1];
  const unitRaw = normalizeKey(match[2]);
  let unit = match[2].trim();
  if (unitRaw.startsWith("dia") || unitRaw.startsWith("day")) unit = "Day(s)";
  else if (unitRaw.startsWith("semana") || unitRaw.startsWith("week")) unit = "Week(s)";
  else if (unitRaw.startsWith("mes") || unitRaw.startsWith("mês") || unitRaw.startsWith("month")) {
    unit = "Month(s)";
  } else if (unitRaw.startsWith("ano") || unitRaw.startsWith("year")) unit = "Year(s)";
  return { number, unit };
}

/** Endereço BR → Line 1 (rua + nº) e Line 2 (complemento + bairro). */
export function streetLines(parts: {
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  district?: string | null;
}): { line1: string; line2: string } {
  const line1 = [parts.street, parts.number]
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(", ")
    .toUpperCase();
  const line2 = [parts.complement, parts.district]
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(", ")
    .toUpperCase();
  return { line1, line2 };
}

function normalizeKey(value?: string | null) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
