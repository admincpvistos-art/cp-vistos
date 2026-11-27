/**
 * Mapas PT (formulário do cliente) → valores EN do CEAC/DS-160.
 * A UI do cliente permanece em português; o painel staff e o Transfer usam estes valores.
 */

export function maritalStatusCeac(value?: string | null): string {
  const key = normalizeKey(value);
  if (!key) return "";
  if (key.includes("casad")) return "Married";
  if (key.includes("uniao") || key.includes("estavel")) {
    return "Common Law Marriage";
  }
  if (key.includes("parceiro") || key.includes("domestico")) {
    return "Civil Union/Domestic Partnership";
  }
  if (key.includes("solteir")) return "Single";
  if (key.includes("viuv")) return "Widowed";
  if (key.includes("divorci")) return "Divorced";
  if (key.includes("separad")) return "Separated";
  return value?.trim() ?? "";
}

export function occupationCeac(value?: string | null): string {
  const key = normalizeKey(value);
  if (!key) return "";
  if (key.includes("empresario") || key.includes("proprietario")) return "BUSINESS";
  if (key.includes("contratado") || key.includes("clt") || key.includes("pj")) return "EMPLOYED";
  if (key.includes("autonomo")) return "SELF EMPLOYED";
  if (key.includes("estudante")) return "STUDENT";
  if (key.includes("nao trabalho") || key === "naotrabalho") return "NOT EMPLOYED";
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
  if (key.includes("outra empresa") || key.includes("other company")) return "Other Company";
  return value?.trim() ?? "";
}

/** Status nos EUA (pais / parentes) → enums CEAC. */
export function usStatusCeac(value?: string | null): string {
  const key = normalizeKey(value);
  if (!key) return "";
  if (key.includes("cidadao") || key.includes("citizen")) return "U.S. CITIZEN";
  if (key.includes("residente") || key.includes("lpr") || key.includes("permanent")) {
    return "U.S. LEGAL PERMANENT RESIDENT (LPR)";
  }
  if (key.includes("nao imigrante") || key.includes("nonimmigrant") || key.includes("non-immigrant")) {
    return "NONIMMIGRANT";
  }
  if (key.includes("outro") || key.includes("nao sei") || key.includes("don't know") || key.includes("dont know")) {
    return "OTHER/I DON'T KNOW";
  }
  return value?.trim() ?? "";
}

/**
 * Relação (parente / acompanhante / pagador / contato).
 * CEAC immediate relatives: SPOUSE | FIANCÉ/FIANCÉE | CHILD | SIBLING
 */
export function relationshipCeac(value?: string | null): string {
  const key = normalizeKey(value);
  if (!key) return "";
  if (key.includes("conjug") || key.includes("espos") || key.includes("marid") || key === "spouse") {
    return "SPOUSE";
  }
  if (key.includes("noiv") || key.includes("fiance") || key.includes("fiancé")) {
    return "FIANCÉ/FIANCÉE";
  }
  if (key.includes("filho") || key.includes("filha") || key.includes("child") || key.includes("son") || key.includes("daughter")) {
    return "CHILD";
  }
  if (key.includes("irmao") || key.includes("irma") || key.includes("sibling") || key.includes("brother") || key.includes("sister")) {
    return "SIBLING";
  }
  if (key.includes("pai") || key.includes("mae") || key.includes("parent") || key.includes("father") || key.includes("mother")) {
    return "PARENT";
  }
  if (key.includes("amigo") || key.includes("friend")) return "FRIEND";
  if (key.includes("negocio") || key.includes("business") || key.includes("associado")) {
    return "BUSINESS ASSOCIATE";
  }
  if (key.includes("empregador") || key.includes("employer")) return "EMPLOYER";
  if (key.includes("outro parente") || key.includes("other relative")) return "OTHER RELATIVE";
  if (key.includes("outro") || key === "other") return "OTHER";
  return value?.trim() ?? "";
}

/** País/nacionalidade PT → nome EN usado nos dropdowns CEAC. */
export function countryCeac(value?: string | null): string {
  const raw = value?.trim() ?? "";
  if (!raw) return "";
  const key = normalizeKey(raw);
  if (COUNTRY_EN[key]) return COUNTRY_EN[key];
  // Já em inglês / desconhecido: devolve upper CEAC-style
  if (/^[a-z\s'.()-]+$/i.test(raw) && !/[áàâãéêíóôõúç]/i.test(raw)) {
    return raw.toUpperCase();
  }
  return raw;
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
  else if (unitRaw.startsWith("mes") || unitRaw.startsWith("month")) unit = "Month(s)";
  else if (unitRaw.startsWith("ano") || unitRaw.startsWith("year")) unit = "Year(s)";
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

/** Chaves normalizadas (sem acento) → rótulo EN do CEAC. */
const COUNTRY_EN: Record<string, string> = {
  afeganistao: "AFGHANISTAN",
  albania: "ALBANIA",
  argelia: "ALGERIA",
  andorra: "ANDORRA",
  angola: "ANGOLA",
  argentina: "ARGENTINA",
  armenia: "ARMENIA",
  australia: "AUSTRALIA",
  austria: "AUSTRIA",
  azerbaijao: "AZERBAIJAN",
  bahamas: "BAHAMAS",
  bahrein: "BAHRAIN",
  bangladesh: "BANGLADESH",
  barbados: "BARBADOS",
  bielorrussia: "BELARUS",
  belgica: "BELGIUM",
  belize: "BELIZE",
  benin: "BENIN",
  butao: "BHUTAN",
  bolivia: "BOLIVIA",
  "bosnia e herzegovina": "BOSNIA-HERZEGOVINA",
  botswana: "BOTSWANA",
  brasil: "BRAZIL",
  brazil: "BRAZIL",
  brunei: "BRUNEI",
  bulgaria: "BULGARIA",
  "burkina faso": "BURKINA FASO",
  burundi: "BURUNDI",
  "cabo verde": "CAPE VERDE",
  camboja: "CAMBODIA",
  camaroes: "CAMEROON",
  canada: "CANADA",
  chade: "CHAD",
  chile: "CHILE",
  china: "CHINA",
  colombia: "COLOMBIA",
  comores: "COMOROS",
  congo: "CONGO",
  "costa rica": "COSTA RICA",
  croacia: "CROATIA",
  cuba: "CUBA",
  chipre: "CYPRUS",
  "republica tcheca": "CZECH REPUBLIC",
  dinamarca: "DENMARK",
  djibuti: "DJIBOUTI",
  dominica: "DOMINICA",
  "republica dominicana": "DOMINICAN REPUBLIC",
  equador: "ECUADOR",
  egito: "EGYPT",
  "el salvador": "EL SALVADOR",
  "guine equatorial": "EQUATORIAL GUINEA",
  eritreia: "ERITREA",
  estonia: "ESTONIA",
  essuatini: "ESWATINI",
  etiopia: "ETHIOPIA",
  fiji: "FIJI",
  finlandia: "FINLAND",
  franca: "FRANCE",
  gabao: "GABON",
  gambia: "GAMBIA",
  georgia: "GEORGIA",
  alemanha: "GERMANY",
  gana: "GHANA",
  grecia: "GREECE",
  granada: "GRENADA",
  guatemala: "GUATEMALA",
  guine: "GUINEA",
  "guine-bissau": "GUINEA-BISSAU",
  guiana: "GUYANA",
  haiti: "HAITI",
  honduras: "HONDURAS",
  hungria: "HUNGARY",
  islandia: "ICELAND",
  india: "INDIA",
  indonesia: "INDONESIA",
  ira: "IRAN",
  iraque: "IRAQ",
  irlanda: "IRELAND",
  israel: "ISRAEL",
  italia: "ITALY",
  jamaica: "JAMAICA",
  japao: "JAPAN",
  jordania: "JORDAN",
  cazaquistao: "KAZAKHSTAN",
  quenia: "KENYA",
  kiribati: "KIRIBATI",
  "coreia do norte": "KOREA, DEMOCRATIC REPUBLIC OF (NORTH)",
  "coreia do sul": "KOREA, REPUBLIC OF (SOUTH)",
  kosovo: "KOSOVO",
  kuwait: "KUWAIT",
  quirguistao: "KYRGYZSTAN",
  laos: "LAOS",
  letonia: "LATVIA",
  libano: "LEBANON",
  lesoto: "LESOTHO",
  liberia: "LIBERIA",
  libia: "LIBYA",
  liechtenstein: "LIECHTENSTEIN",
  lituania: "LITHUANIA",
  luxemburgo: "LUXEMBOURG",
  madagascar: "MADAGASCAR",
  malawi: "MALAWI",
  malasia: "MALAYSIA",
  maldivas: "MALDIVES",
  mali: "MALI",
  malta: "MALTA",
  "ilhas marshall": "MARSHALL ISLANDS",
  mauritania: "MAURITANIA",
  mauricio: "MAURITIUS",
  mexico: "MEXICO",
  micronesia: "MICRONESIA",
  moldavia: "MOLDOVA",
  monaco: "MONACO",
  mongolia: "MONGOLIA",
  montenegro: "MONTENEGRO",
  marrocos: "MOROCCO",
  mocambique: "MOZAMBIQUE",
  "mianmar (birmania)": "BURMA",
  mianmar: "BURMA",
  namibia: "NAMIBIA",
  nauru: "NAURU",
  nepal: "NEPAL",
  "paises baixos": "NETHERLANDS",
  "nova zelandia": "NEW ZEALAND",
  nicaragua: "NICARAGUA",
  niger: "NIGER",
  nigeria: "NIGERIA",
  "macedonia do norte": "NORTH MACEDONIA",
  noruega: "NORWAY",
  oma: "OMAN",
  paquistao: "PAKISTAN",
  palau: "PALAU",
  palestina: "PALESTINIAN AUTHORITY",
  panama: "PANAMA",
  "papua-nova guine": "PAPUA NEW GUINEA",
  paraguai: "PARAGUAY",
  peru: "PERU",
  filipinas: "PHILIPPINES",
  polonia: "POLAND",
  portugal: "PORTUGAL",
  catar: "QATAR",
  romania: "ROMANIA",
  russia: "RUSSIA",
  ruanda: "RWANDA",
  "sao cristovao e nevis": "SAINT KITTS AND NEVIS",
  "santa lucia": "SAINT LUCIA",
  "sao vicente e granadinas": "SAINT VINCENT AND THE GRENADINES",
  samoa: "SAMOA",
  "san marino": "SAN MARINO",
  "sao tome e principe": "SAO TOME AND PRINCIPE",
  "arabia saudita": "SAUDI ARABIA",
  senegal: "SENEGAL",
  servia: "SERBIA",
  seychelles: "SEYCHELLES",
  "serra leoa": "SIERRA LEONE",
  cingapura: "SINGAPORE",
  eslovaquia: "SLOVAKIA",
  eslovenia: "SLOVENIA",
  "ilhas salomao": "SOLOMON ISLANDS",
  somalia: "SOMALIA",
  "africa do sul": "SOUTH AFRICA",
  espanha: "SPAIN",
  "sri lanka": "SRI LANKA",
  sudao: "SUDAN",
  suriname: "SURINAME",
  suecia: "SWEDEN",
  suica: "SWITZERLAND",
  siria: "SYRIA",
  taiwan: "TAIWAN",
  tajiquistao: "TAJIKISTAN",
  tanzania: "TANZANIA",
  tailandia: "THAILAND",
  "timor-leste": "TIMOR-LESTE",
  togo: "TOGO",
  tonga: "TONGA",
  "trinidad e tobago": "TRINIDAD AND TOBAGO",
  tunisia: "TUNISIA",
  turquia: "TURKEY",
  turcomenistao: "TURKMENISTAN",
  tuvalu: "TUVALU",
  uganda: "UGANDA",
  ucrania: "UKRAINE",
  "emirados arabes unidos": "UNITED ARAB EMIRATES",
  "reino unido": "UNITED KINGDOM",
  "estados unidos": "UNITED STATES OF AMERICA",
  eua: "UNITED STATES OF AMERICA",
  usa: "UNITED STATES OF AMERICA",
  uruguai: "URUGUAY",
  uzbequistao: "UZBEKISTAN",
  vanuatu: "VANUATU",
  vaticano: "VATICAN CITY",
  venezuela: "VENEZUELA",
  vietna: "VIETNAM",
  iemen: "YEMEN",
  zambia: "ZAMBIA",
  zimbabue: "ZIMBABWE",
};
