/** As cores do clube em palavras, na língua do país: é o que deixa o clube genérico reconhecível. */

export type Familia =
  | "preto"
  | "branco"
  | "cinza"
  | "vermelho"
  | "grena"
  | "laranja"
  | "amarelo"
  | "verde"
  | "celeste"
  | "azul"
  | "roxo"
  | "rosa";

export type Lingua = "pt" | "es" | "en" | "fr" | "de" | "it" | "nl" | "tr";

/** Família de uma cor "#RRGGBB". */
export function familia(cor: string): Familia {
  const n = Number.parseInt(cor.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const croma = max - min;
  const luz = (max + min) / 2;
  if (max < 0.2) return "preto";
  if (min > 0.88) return "branco";
  if (croma < 0.12) return luz > 0.8 ? "branco" : luz < 0.22 ? "preto" : "cinza";
  let h = max === r ? ((g - b) / croma) % 6 : max === g ? (b - r) / croma + 2 : (r - g) / croma + 4;
  h = (h * 60 + 360) % 360;
  if (h < 14 || h >= 335) {
    if (luz > 0.75) return "rosa";
    return max < 0.7 ? "grena" : "vermelho";
  }
  // Dourado fosco (o "ouro" do LAFC) é ouro, não laranja.
  if (h >= 30 && h < 50 && croma < 0.5 && luz > 0.45) return "amarelo";
  if (h < 40) return max < 0.55 ? "grena" : "laranja";
  if (h < 70) return "amarelo";
  if (h < 170) return "verde";
  if (h < 255) return luz > 0.58 || (h < 205 && luz > 0.42) ? "celeste" : "azul";
  if (h < 300) return "roxo";
  return max < 0.6 ? "grena" : "rosa";
}

/** Uma cor só. Preto e branco sozinhos ficam de fora: viram nome só em par. */
const UMA: Readonly<Record<Lingua, Partial<Record<Familia, string>>>> = {
  pt: {
    vermelho: "Rubro",
    grena: "Grená",
    laranja: "Laranja",
    amarelo: "Dourado",
    verde: "Verde",
    celeste: "Celeste",
    azul: "Azul",
    roxo: "Violeta",
    rosa: "Rosa",
    cinza: "Prata",
  },
  es: {
    vermelho: "Rojo",
    grena: "Granate",
    laranja: "Naranja",
    amarelo: "Dorado",
    verde: "Verde",
    celeste: "Celeste",
    azul: "Azul",
    roxo: "Violeta",
    rosa: "Rosa",
    cinza: "Plata",
  },
  en: {
    vermelho: "Red",
    grena: "Claret",
    laranja: "Orange",
    amarelo: "Gold",
    verde: "Green",
    celeste: "Sky Blue",
    azul: "Blue",
    roxo: "Purple",
    rosa: "Pink",
    cinza: "Silver",
  },
  fr: {
    vermelho: "Rouge",
    grena: "Grenat",
    laranja: "Orange",
    amarelo: "Or",
    verde: "Vert",
    celeste: "Ciel",
    azul: "Bleu",
    roxo: "Violet",
    rosa: "Rose",
    cinza: "Argent",
  },
  de: {
    vermelho: "Rot",
    grena: "Weinrot",
    laranja: "Orange",
    amarelo: "Gold",
    verde: "Grün",
    celeste: "Hellblau",
    azul: "Blau",
    roxo: "Violett",
    rosa: "Rosa",
    cinza: "Silber",
  },
  it: {
    vermelho: "Rosso",
    grena: "Granata",
    laranja: "Arancio",
    amarelo: "Giallo",
    verde: "Verde",
    celeste: "Celeste",
    azul: "Azzurro",
    roxo: "Viola",
    rosa: "Rosa",
    cinza: "Argento",
  },
  nl: {
    vermelho: "Rood",
    grena: "Bordeaux",
    laranja: "Oranje",
    amarelo: "Geel",
    verde: "Groen",
    celeste: "Lichtblauw",
    azul: "Blauw",
    roxo: "Paars",
    rosa: "Roze",
    cinza: "Zilver",
  },
  tr: {
    vermelho: "Kırmızı",
    grena: "Bordo",
    laranja: "Turuncu",
    amarelo: "Sarı",
    verde: "Yeşil",
    celeste: "Gök Mavi",
    azul: "Mavi",
    roxo: "Mor",
    rosa: "Pembe",
    cinza: "Gümüş",
  },
};

/** Pares de cores; a chave é "familia+familia" em ordem alfabética. */
const PAR: Readonly<Record<Lingua, Readonly<Record<string, string>>>> = {
  pt: {
    "branco+preto": "Alvinegro",
    "preto+vermelho": "Rubro-Negro",
    "branco+vermelho": "Alvirrubro",
    "branco+verde": "Alviverde",
    "azul+branco": "Alviazul",
    "branco+celeste": "Alviceleste",
    "amarelo+preto": "Aurinegro",
    "amarelo+verde": "Auriverde",
    "amarelo+azul": "Aurianil",
    "azul+vermelho": "Rubro-Anil",
    "amarelo+vermelho": "Rubro-Áureo",
    "preto+verde": "Verdinegro",
    "verde+vermelho": "Rubroverde",
    "grena+verde": "Tricolor",
  },
  es: {
    "branco+preto": "Albinegro",
    "preto+vermelho": "Rojinegro",
    "branco+vermelho": "Rojiblanco",
    "branco+verde": "Verdiblanco",
    "azul+branco": "Albiazul",
    "branco+celeste": "Albiceleste",
    "amarelo+preto": "Aurinegro",
    "amarelo+verde": "Auriverde",
    "amarelo+azul": "Auriazul",
    "azul+vermelho": "Azulgrana",
    "azul+grena": "Azulgrana",
    "amarelo+vermelho": "Rojigualdo",
    "preto+verde": "Verdinegro",
    "azul+preto": "Azulinegro",
  },
  en: {},
  fr: {
    "branco+preto": "Noir et Blanc",
    "preto+vermelho": "Rouge et Noir",
    "branco+vermelho": "Rouge et Blanc",
    "branco+verde": "Vert et Blanc",
    "azul+branco": "Bleu et Blanc",
    "branco+celeste": "Ciel et Blanc",
    "amarelo+verde": "Jaune et Vert",
    "amarelo+azul": "Jaune et Bleu",
    "azul+vermelho": "Rouge et Bleu",
    "amarelo+vermelho": "Rouge et Or",
    "amarelo+preto": "Jaune et Noir",
  },
  de: {
    "branco+preto": "Schwarz-Weiß",
    "preto+vermelho": "Rot-Schwarz",
    "branco+vermelho": "Rot-Weiß",
    "branco+verde": "Grün-Weiß",
    "azul+branco": "Blau-Weiß",
    "amarelo+preto": "Schwarzgelb",
    "amarelo+azul": "Blau-Gelb",
    "amarelo+vermelho": "Rot-Gelb",
    "azul+vermelho": "Rot-Blau",
    "azul+preto": "Blau-Schwarz",
    "branco+roxo": "Violett-Weiß",
  },
  it: {
    "branco+preto": "Bianconero",
    "preto+vermelho": "Rossonero",
    "branco+vermelho": "Biancorosso",
    "branco+verde": "Biancoverde",
    "azul+branco": "Biancoazzurro",
    "branco+celeste": "Biancoceleste",
    "amarelo+preto": "Giallonero",
    "amarelo+verde": "Gialloverde",
    "amarelo+azul": "Gialloblù",
    "azul+vermelho": "Rossoblù",
    "azul+grena": "Rossoblù",
    "amarelo+vermelho": "Giallorosso",
    "amarelo+grena": "Giallorosso",
    "azul+preto": "Nerazzurro",
    "preto+verde": "Neroverde",
  },
  nl: {
    "branco+preto": "Zwart-Wit",
    "preto+vermelho": "Rood-Zwart",
    "branco+vermelho": "Rood-Wit",
    "branco+verde": "Groen-Wit",
    "azul+branco": "Blauw-Wit",
    "azul+preto": "Blauw-Zwart",
    "amarelo+preto": "Geel-Zwart",
    "amarelo+azul": "Geel-Blauw",
    "amarelo+verde": "Groen-Geel",
    "amarelo+vermelho": "Geel-Rood",
    "azul+vermelho": "Rood-Blauw",
    "branco+roxo": "Paars-Wit",
  },
  tr: {
    "branco+preto": "Siyah-Beyaz",
    "branco+vermelho": "Kırmızı-Beyaz",
    "branco+verde": "Yeşil-Beyaz",
    "azul+branco": "Mavi-Beyaz",
    "amarelo+azul": "Sarı-Mavi",
    "amarelo+vermelho": "Sarı-Kırmızı",
    "preto+vermelho": "Kırmızı-Siyah",
    "celeste+grena": "Bordo-Mavi",
  },
};

/** Como dizer as cores do clube, da forma mais marcante para a mais simples. */
export function palavrasDasCores(lingua: Lingua, primaria: string, secundaria: string): string[] {
  const a = familia(primaria);
  const b = familia(secundaria);
  const saida: string[] = [];
  const par = PAR[lingua][[a, b].sort().join("+")];
  if (par) saida.push(par);
  for (const f of [a, b]) {
    const uma = UMA[lingua][f];
    if (uma && !saida.includes(uma)) saida.push(uma);
  }
  return saida;
}
