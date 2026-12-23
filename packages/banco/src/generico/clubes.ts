import type { Clube } from "@newbras/data";
import { Rng } from "@newbras/engine";
import { cidadeCurta, cidadeLocal } from "./cidades";
import { palavrasDasCores, type Lingua } from "./cores";

/**
 * Clubes genéricos: a cidade e as cores, na língua do país ("Rio Rubro-Negro", "Milano Rossonero").
 * Quem conhece futebol reconhece, e nenhum nome é o de verdade. Os mais famosos que ficariam
 * iguais entre si (vários na mesma cidade, com as mesmas cores) têm o nome escolhido à mão.
 */
const A_MAO: Readonly<Record<string, string>> = {
  "bra-vasco": "Guanabara Alvinegro",
  "bra-sao-paulo": "São Paulo Tricolor",
  "bra-gremio": "Porto Alegre Azul",
  "bra-internacional": "Porto Alegre Rubro",
  "bra-bahia": "Salvador Tricolor",
  "bra-santa-cruz": "Recife Tricolor",
  "bra-santos": "Litoral Alvinegro",
  "eng-arsenal": "North London Red",
  "eng-tottenham": "North London White",
  "eng-chelsea": "West London Blue",
  "eng-fulham": "West London White",
  "eng-west-ham": "East London Claret",
  "eng-crystal-palace": "South London Blue",
  "eng-aston-villa": "Birmingham Claret",
  "eng-everton": "Merseyside Blue",
  "eng-liverpool": "Merseyside Red",
  "eng-manchester-city": "Manchester Blue",
  "eng-manchester-united": "Manchester Red",
  "eng-newcastle": "Tyneside",
  "eng-sunderland": "Wearside",
  "eng-leeds": "West Yorkshire",
  "eng-nottingham-forest": "Nottingham Red",
  "esp-real-madrid": "Madrid Blanco",
  "esp-valencia": "Valencia Turia",
  "ita-napoli": "Napoli Azzurro",
  "ita-sampdoria": "Genova Azzurro",
  "ger-gladbach": "Niederrhein",
  "tur-galatasaray": "İstanbul Avrupa",
  "tur-fenerbahce": "İstanbul Asya",
  "arg-boca-juniors": "Riachuelo Auriazul",
  "arg-river-plate": "Núñez Rojiblanco",
  "arg-san-lorenzo": "Boedo Azulgrana",
  "arg-velez-sarsfield": "Liniers Albiazul",
  "arg-huracan": "Parque Patricios",
  "arg-argentinos-juniors": "La Paternal Rojo",
  "arg-ferro-carril-oeste": "Caballito Verde",
  "arg-racing": "Avellaneda Celeste",
  "arg-independiente": "Avellaneda Rojo",
  "chi-universidad-de-chile": "Santiago Azul",
  "mex-america": "CDMX Auriazul",
  "mex-cruz-azul": "CDMX Albiazul",
  "mex-guadalajara": "Jalisco Rojiblanco",
  "mex-monterrey": "Nuevo León Albiazul",
  "mex-tigres": "Nuevo León Auriazul",
  "usa-la-galaxy": "Los Angeles Blue",
  "gre-paok": "Thessaloniki North",
};

const NEUTRAS: Readonly<Record<Lingua, readonly string[]>> = {
  pt: ["Esportivo", "Atlético", "União", "Operário", "Independente", "Ferroviário", "Central"],
  es: [
    "Deportivo",
    "Atlético",
    "Unión",
    "Sportivo",
    "Central",
    "Juventud",
    "Independiente",
    "Progreso",
    "Alianza",
    "Libertad",
    "Estrella",
    "Oriental",
  ],
  en: ["United", "Athletic", "City", "Rovers", "Town", "Albion", "Wanderers", "Rangers", "Stars"],
  fr: ["Olympique", "Union", "Stade", "Étoile", "Athlétic", "Avenir", "Racing"],
  de: ["Union", "Viktoria", "Concordia", "Sportfreunde", "Germania", "Fortuna"],
  it: ["Calcio", "Sportiva", "Virtus", "Unione", "Audace", "Olimpia"],
  nl: ["Sportclub", "Vooruit", "Eendracht", "Victoria", "Unitas"],
  tr: ["Gençlik", "İdman", "Belediye", "Yıldız", "Birlik"],
};

const NOME_INTEIRO: Readonly<Record<Lingua, readonly string[]>> = {
  pt: ["{c} Futebol Clube", "Esporte Clube {c}", "Associação {c} de Futebol", "{c} Esporte Clube"],
  es: ["Club {c}", "Club Deportivo {c}", "{c} Fútbol Club"],
  en: ["{c} Football Club"],
  fr: ["{c} Football Club", "Association Sportive {c}"],
  de: ["Fußballclub {c}", "Sportverein {c}"],
  it: ["Associazione Calcio {c}", "{c} Calcio"],
  nl: ["Voetbalclub {c}", "Sportvereniging {c}"],
  tr: ["{c} Spor Kulübü"],
};

/** Portugal e os países africanos de língua portuguesa dizem "desportivo". */
const EM_PORTUGAL = ["{c} Futebol Clube", "Clube Desportivo {c}", "Associação Desportiva {c}"];
const desportivo = (texto: string, pais: string) =>
  pais === "BRA" ? texto : texto.replace("Esportivo", "Desportivo");

/** Palavras de estádio por língua; "{c}" é a cidade. */
const ESTADIOS: Readonly<Record<Lingua, readonly string[]>> = {
  pt: [
    "Estádio Municipal de {c}",
    "Arena {c}",
    "Estádio Cidade de {c}",
    "Parque Esportivo {c}",
    "Estádio do Bosque, {c}",
    "Estádio da Ponte, {c}",
    "Estádio das Palmeiras, {c}",
    "Estádio da Estação, {c}",
    "Estádio do Sol, {c}",
    "Estádio da Serra, {c}",
  ],
  es: [
    "Estadio Municipal de {c}",
    "Estadio Ciudad de {c}",
    "Arena {c}",
    "Parque Deportivo {c}",
    "Estadio del Puente, {c}",
    "Estadio de la Estación, {c}",
    "Estadio del Bosque, {c}",
    "Estadio del Sol, {c}",
    "Estadio de los Olivos, {c}",
    "Estadio de la Loma, {c}",
  ],
  en: [
    "{c} Community Stadium",
    "{c} Arena",
    "{c} Sports Park",
    "Station Road, {c}",
    "Mill Lane, {c}",
    "Bridge End, {c}",
    "Orchard Park, {c}",
    "Meadow Ground, {c}",
    "Harbour Ground, {c}",
    "Hillside Park, {c}",
    "Garden Street, {c}",
    "Old Quarry, {c}",
  ],
  fr: [
    "Stade Municipal de {c}",
    "Arena de {c}",
    "Parc des Sports de {c}",
    "Stade du Pont, {c}",
    "Stade de la Gare, {c}",
    "Stade du Bois, {c}",
    "Stade des Tilleuls, {c}",
    "Stade de la Colline, {c}",
  ],
  de: [
    "Stadion {c}",
    "{c} Arena",
    "Sportpark {c}",
    "Stadion am Bahnhof, {c}",
    "Stadion an der Brücke, {c}",
    "Waldstadion {c}",
    "Lindenstadion {c}",
  ],
  it: [
    "Stadio Comunale di {c}",
    "Arena {c}",
    "Stadio del Ponte, {c}",
    "Stadio della Stazione, {c}",
    "Stadio dei Pini, {c}",
    "Stadio del Colle, {c}",
    "Campo Sportivo di {c}",
  ],
  nl: [
    "Stadion {c}",
    "{c} Arena",
    "Sportpark {c}",
    "Stadion aan de Brug, {c}",
    "Stadion De Linden, {c}",
    "Stadion Station, {c}",
  ],
  tr: [
    "{c} Şehir Stadı",
    "{c} Arena",
    "{c} Spor Parkı",
    "Köprü Stadı, {c}",
    "İstasyon Stadı, {c}",
    "Çınar Stadı, {c}",
    "Tepe Stadı, {c}",
    "Bahçe Stadı, {c}",
    "Kule Stadı, {c}",
    "Liman Stadı, {c}",
    "Meydan Stadı, {c}",
    "Zeytin Stadı, {c}",
  ],
};

const FRANCES_NA_BELGICA = new Set([
  "Bruxelas",
  "Charleroi",
  "La Louvière",
  "Liège",
  "Eupen",
  "Boussu",
  "Seraing",
  "Virton",
]);
const FRANCES_NA_SUICA = new Set([
  "Genebra",
  "Lausanne",
  "Sion",
  "Carouge",
  "Nyon",
  "Neuchâtel",
  "Yverdon-les-Bains",
]);

export function linguaDoClube(pais: string, grupo: string, cidade: string): Lingua {
  if (pais === "BEL") return FRANCES_NA_BELGICA.has(cidade) ? "fr" : "nl";
  if (pais === "SUI") {
    if (cidade === "Lugano") return "it";
    return FRANCES_NA_SUICA.has(cidade) ? "fr" : "de";
  }
  if (grupo === "pt-br" || grupo === "pt") return "pt";
  if (grupo === "es" || grupo === "es-am") return "es";
  if (pais === "TUR") return "tr";
  if (grupo === "fr" || grupo === "de" || grupo === "it" || grupo === "nl") return grupo;
  return "en";
}

/** Palavras que não distinguem um clube do outro ao comparar com os nomes reais. */
const SIGLAS = new Set(
  (
    "fc sc ec ac cf afc cd ca sv tsv fk sk nk if bk ff us as ss ud sd rc cr club clube futebol football " +
    "futbol fussball esporte sport calcio de do da del the e y and associacao atletica sociedade"
  ).split(" "),
);

/** O nome sem acento, sem siglas e sem ordem fixa: "Club Atlético X" e "X Atlético" são o mesmo. */
export function normal(nome: string): string {
  let n = normais.get(nome);
  if (n === undefined) normais.set(nome, (n = calcularNormal(nome)));
  return n;
}
const normais = new Map<string, string>();

function calcularNormal(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/ß/g, "ss")
    .split(/[^a-z0-9]+/)
    .filter((p) => p && !SIGLAS.has(p))
    .sort()
    .join(" ");
}

const LIMITE = 20;
const PROIBIDAS = new Set(
  "ASS SEX CUS CUM CUZ GAY FAG NIG FDP PQP VTC VSF KKK SSS NAZ JEW BUM TIT PUT FUK FUC PIN PAU CUL PIS XXX".split(
    " ",
  ),
);

function abreviacao(curto: string, usadas: Set<string>, real: string): string {
  const palavras = curto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/İ|ı/g, "I")
    .replace(/ß/g, "S")
    .replace(/Ø/g, "O")
    .replace(/Æ/g, "A")
    .replace(/Ł/g, "L")
    .replace(/Đ|Ð/g, "D")
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);
  const [a = "X", b = ""] = palavras;
  const u = palavras.at(-1) ?? "";
  const letras = palavras.join("");
  const opcoes = [
    palavras.length >= 3
      ? palavras
          .map((p) => p[0])
          .join("")
          .slice(0, 3)
      : "",
    b ? a.slice(0, 2) + u[0]! : a.slice(0, 3),
    b ? a[0]! + u.slice(0, 2) : "",
    a.slice(0, 3),
  ];
  for (let i = 1; i < letras.length; i++)
    for (let j = i + 1; j < letras.length; j++) opcoes.push(letras[0]! + letras[i]! + letras[j]!);
  for (let i = 0; i < 1296; i++)
    opcoes.push(letras[0]! + i.toString(36).toUpperCase().padStart(2, "0"));
  const livre = (o: string) => /^[A-Z0-9]{3}$/.test(o) && !usadas.has(o) && !PROIBIDAS.has(o);
  const escolhida = opcoes.find((o) => livre(o) && o !== real) ?? opcoes.find(livre)!;
  usadas.add(escolhida);
  return escolhida;
}

/** Troca nome, nome curto, abreviação e estádio de todos os clubes. O id não muda. */
export function clubesGenericos(
  clubes: readonly Clube[],
  grupoDoPais: ReadonlyMap<string, string>,
): Clube[] {
  const reais = new Set(clubes.flatMap((c) => [normal(c.nome), normal(c.nomeCurto)]));
  const estadiosReais = new Set(clubes.map((c) => normal(c.estadio.nome)));
  const usados = new Set<string>();
  const naCidade = new Map<string, number>();
  for (const c of clubes) {
    const k = `${c.pais}:${c.cidade}`;
    naCidade.set(k, (naCidade.get(k) ?? 0) + 1);
  }
  const abrevs = new Map<string, Set<string>>();
  const estadios = new Map<string, string>();
  const novos = new Map<string, Clube>();
  const aceita = (n: string) =>
    n.length <= LIMITE && !usados.has(normal(n)) && !reais.has(normal(n));

  const nomear = (c: Clube): string => {
    const aMao = A_MAO[c.id];
    if (aMao && aceita(aMao)) return aMao;
    const lingua = linguaDoClube(c.pais, grupoDoPais.get(c.pais) ?? "en", c.cidade);
    const local = cidadeLocal(c.cidade, c.pais);
    const curta = apelido(cidadeCurta(local), c.pais);
    const cidades = [
      ...new Set([curta === "Rio" || curta.length < 4 ? curta : local, curta, minima(curta)]),
    ];
    const rng = new Rng(`generico:${c.id}`);
    const cores = palavrasDasCores(lingua, c.cores.primaria, c.cores.secundaria);
    const giro = rng.int(0, NEUTRAS[lingua].length - 1);
    const neutras = NEUTRAS[lingua].map((_, i, l) => desportivo(l[(i + giro) % l.length]!, c.pais));

    const mae = c.filialDe ? novos.get(c.filialDe) : undefined;
    if (mae) {
      const sufixo = lingua === "de" ? "II" : "B";
      const base = [
        mae.nomeCurto,
        ...cidades.flatMap((x) => cores.map((y) => `${x} ${y}`)),
        ...cidades,
      ];
      const filial = base.map((x) => `${x} ${sufixo}`).find(aceita);
      if (filial) return filial;
    }

    const opcoes: string[] = [];
    // Único clube da cidade, com um nome que não a cita: a cidade sozinha já diz quem é.
    const unico = naCidade.get(`${c.pais}:${c.cidade}`) === 1;
    const cita = normal(c.nome).includes(normal(curta));
    if (unico && !cita) opcoes.push(...cidades.filter((x) => !/^.\. /.test(x)));
    // Nos menores, metade ganha uma palavra comum em vez da cor, para a tabela não ficar repetida.
    const corPrimeiro = c.reputacao >= 3 || rng.next() < 0.55;
    const comCor = cores.flatMap((y) => cidades.map((x) => `${x} ${y}`));
    const comNeutra = neutras
      .filter((y) => !local.includes(y))
      .flatMap((y) => cidades.map((x) => `${x} ${y}`));
    opcoes.push(
      ...(corPrimeiro ? [...comCor, ...comNeutra] : [comNeutra[0]!, ...comCor, ...comNeutra]),
    );
    for (const y of cores) for (const z of neutras) opcoes.push(`${curta} ${z} ${y}`);
    for (let n = 2; n < 40; n++) opcoes.push(`${minima(curta)} ${n}`);
    const achado = opcoes.find(aceita);
    if (!achado) throw new Error(`Sem nome genérico para ${c.id} (${c.cidade})`);
    return achado;
  };

  // Os maiores escolhem primeiro; as filiais, depois da principal.
  const ordem = [...clubes].sort(
    (a, b) =>
      Number(Boolean(a.filialDe)) - Number(Boolean(b.filialDe)) ||
      Number(Boolean(A_MAO[b.id])) - Number(Boolean(A_MAO[a.id])) ||
      b.reputacao - a.reputacao ||
      b.nivel - a.nivel ||
      (a.id < b.id ? -1 : 1),
  );
  const estadiosUsados = new Set<string>();
  for (const c of ordem) {
    const lingua = linguaDoClube(c.pais, grupoDoPais.get(c.pais) ?? "en", c.cidade);
    const rng = new Rng(`generico-extra:${c.id}`);
    const curto = nomear(c);
    usados.add(normal(curto));
    const doPais = abrevs.get(c.pais) ?? new Set<string>();
    abrevs.set(c.pais, doPais);

    // Clubes que dividem o estádio continuam dividindo.
    const chave = `${c.pais}:${c.cidade}:${c.estadio.nome}`;
    let estadio = estadios.get(chave);
    if (!estadio) {
      const local = cidadeLocal(c.cidade, c.pais);
      const modelos = ESTADIOS[lingua];
      const giro = rng.int(0, modelos.length - 1);
      const livre = (x: string) =>
        !estadiosUsados.has(`${c.pais}:${normal(x)}`) && !estadiosReais.has(normal(x));
      const lista = modelos.map((_, i, l) =>
        desportivo(l[(i + giro) % l.length]!, c.pais).replace("{c}", local),
      );
      estadio = lista.find(livre);
      for (let n = 2; !estadio; n++) estadio = lista.map((x) => `${x} ${n}`).find(livre);
      estadios.set(chave, estadio);
      estadiosUsados.add(`${c.pais}:${normal(estadio)}`);
    }
    novos.set(c.id, {
      ...c,
      nome: nomeInteiro(rng, lingua, c.pais, curto),
      nomeCurto: curto,
      abreviacao: abreviacao(curto, doPais, c.abreviacao),
      estadio: { ...c.estadio, nome: estadio },
    });
  }
  return clubes.map((c) => novos.get(c.id)!);
}

/** A cidade em até 11 letras, para sobrar espaço para a cor ("Bandar Seri Begawan" → "Bandar Seri"). */
function minima(cidade: string): string {
  // "San Sebastián" não pode virar "San": o santo fica abreviado.
  const santo = /^(?:San|São|Santa|Santo|Santiago|Saint|Sint|Sankt|St\.)[ -](.+)$/.exec(cidade);
  if (santo && !cidade.startsWith("Santiago"))
    return `S. ${santo[1]!.split(/[ -]/)[0]}`.slice(0, 13);
  // Palavras que sozinhas não dizem que cidade é ("Puerto Cabello" → "P. Cabello").
  const comum =
    /^(?:Puerto|Porto|Port(?! of)|Villa|Vila|Nova|Novo|Nueva|New|Campo|Monte|Mount|Fort|Las|Los|La|El|Al|Ar|Borgo|Ciudad|Madinat ash|Cape) (.+)$/.exec(
      cidade,
    );
  if (comum && cidade.length > 11) return `${cidade[0]}. ${comum[1]!.split(" ")[0]}`.slice(0, 13);
  let c = "";
  for (const p of cidade.split(" ")) {
    if (c && c.length + p.length + 1 > 11) break;
    c = c ? `${c} ${p}` : p;
  }
  c = c.replace(/\s(?:de|del|do|da|am|the|el|la)$/i, "");
  return c.length > 13 ? c.split("-")[0]!.slice(0, 13) : c;
}

function nomeInteiro(rng: Rng, lingua: Lingua, pais: string, curto: string): string {
  const modelos = lingua === "pt" && pais !== "BRA" ? EM_PORTUGAL : NOME_INTEIRO[lingua];
  const modelo = rng.pick(modelos);
  // "Club Deportivo Mendoza Deportivo" não.
  const repete = modelo.split(" ").some((p) => p.length > 4 && curto.includes(p));
  return (repete ? modelos[0]! : modelo).replace("{c}", curto);
}

/** Cidades grandes que têm apelido curto conhecido. */
function apelido(cidade: string, pais: string): string {
  if (pais === "BRA" && cidade === "Belo Horizonte") return "BH";
  if (pais === "ARG" && cidade === "Buenos Aires") return "B. Aires";
  if (pais === "MEX" && cidade === "Ciudad") return "CDMX";
  return cidade;
}
