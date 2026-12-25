/**
 * O nome que a pessoa escolhe: obrigatório e sem ofensa. Vale para o técnico de um novo jogo e, no
 * futuro, para o online, onde os outros veem.
 *
 * Duas listas, para não barrar nome de verdade: `PALAVRAS` só pega a palavra inteira ("puta" não
 * pega "Putin", "nazi" não pega "Nazário") e `TRECHOS` pega em qualquer lugar, e os piores,
 * até com o nome juntado ("Oscar Alho"). Sobrenomes comuns de duplo sentido (Pinto, Dick, Rola) passam.
 */
export type ProblemaNoNome = "vazio" | "curto" | "longo" | "caracteres" | "ofensivo";

export const NOME_MINIMO = 2;
export const NOME_MAXIMO = 30;

/** Disfarces comuns: número ou símbolo no lugar da letra, e letras russas iguais às nossas. */
const DISFARCE: Readonly<Record<string, string>> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "8": "b",
  "9": "g",
  "@": "a",
  $: "s",
  "!": "i",
  "|": "i",
  "€": "e",
  "£": "l",
  "+": "t",
  "*": "",
  а: "a",
  е: "e",
  о: "o",
  р: "p",
  с: "c",
  у: "y",
  х: "x",
  к: "k",
  і: "i",
  м: "m",
  т: "t",
  ß: "ss",
  ø: "o",
  æ: "ae",
  ı: "i",
  ł: "l",
};

const lista = (s: string) => s.trim().split(/\s+/);

const PALAVRAS: ReadonlySet<string> = new Set(
  lista(`
  cu cus cuzao cuzoes cuzinho puta putas puto putos putinha putona putao putaria piranha vadia
  vagabunda vagaba quenga rapariga meretriz prostituta porra merda merdas merdinha bosta
  bostinha cagao cagada cagar mijo mijao foda fodas foder fodeu fodido fodida fode fodao pica picas
  piroca pirocas pirocudo rolas roludo pau pauzudo pinto pintudo penis pene xota xoxota xana xereca
  xereta buceta bucetas boceta racha teta tetas peito peitos peituda bunda bundas bundao anus anal
  punheta punheteiro siririca boquete boqueteira gozar gozada gozo tesao tesudo tesuda transar sexo
  porno suruba orgia broxa corno corna chifrudo viado viados viadinho veado bicha bichinha boiola
  baitola sapatao traveco macaco macaca crioulo crioula retardado retardada mongol mongoloide
  estupro estuprador estuprar pedofilo pedofilia nazi nazis nazista fascista racista suicidio
  terrorista fdp vsf vtnc vtnq pqp tnc krl krlh crl pnc arrombado arrombada otario otaria idiota
  imbecil cretino babaca desgraca desgracado
  fuck fucker fucking fuk shit shitty cunt cunts dickhead cock cocks pussy ass asses asshole arse
  bitch bitches whore whores slut sluts bastard wank wanker twat tits titties boobs boob vagina
  cum cumshot porn sex sexy blowjob handjob dildo jizz nigga niggas nigger niggers negroid fag fags
  faggot dyke tranny retard rape raper rapist pedo pedophile paedo kkk isis
  mierda pendejo pendeja verga vergas polla pollas cono chocho chinga chingar chingada chingon
  joder jodete follar culo culos cabron cabrona cabrones maricon marica maricones zorra perra
  ojete gilipollas pajero pajera pija pijas concha putita putito mamada mamon huevon violador
  satan satanas demonio
  `),
);
// Estes estão na lista de duplo sentido, mas são sobrenomes e apelidos de muita gente.
const DE_VERDADE = lista("pinto pau xereta racha peito mongol demonio concha macaca pija");

/** Proibidos em qualquer pedaço de uma palavra. */
const TRECHOS = lista(`
  caralho karalho bucetuda bucetinha xoxota xereca punheta piroca putaria putinha fodase fodasse
  fodido cuzao arrombado viadinho estuprador pedofil hitler nazista mussolini fuck motherf asshole
  dickhead blowjob nigger nigga faggot pussy whore pornhub gilipollas hijueputa malparido
`);
/** Proibidos também com as palavras juntadas (só os que nenhum nome e sobrenome formam sem querer). */
const JUNTOS = lista(`
  caralho karalho vaisefoder vaitomarno tomarnocu filhodaputa filhadaputa putaquepariu hijodeputa
  binladen motherfuck chingatumadre cubeludo
`);

/** Minúsculas, sem acento e sem disfarce; `*` e afins somem. */
function limpar(nome: string): string {
  return [...nome.normalize("NFKD").toLowerCase()]
    .map((c) => DISFARCE[c] ?? c)
    .join("")
    .replace(/\p{M}/gu, "");
}
/** "puuuta" vira "puta" (e "carro" vira "caro": serve só para comparar com a lista). */
const semRepetir = (s: string) => s.replace(/(.)\1+/gu, "$1");

const palavras = new Set([...PALAVRAS].filter((p) => !DE_VERDADE.includes(p)));
const palavrasCurtas = new Set([...palavras].map(semRepetir));

export function nomeOfensivo(nome: string): boolean {
  const limpo = limpar(nome);
  const partes = limpo.split(/[^\p{L}]+/u).filter(Boolean);
  // "p u t a" e "p.u.t.a": letras soltas em sequência formam uma palavra só.
  const soltas: string[] = [];
  let junta = "";
  for (const p of [...partes, ""]) {
    if (p.length === 1) junta += p;
    else {
      if (junta.length > 2) soltas.push(junta);
      junta = "";
    }
  }
  const ruim = (p: string) =>
    palavras.has(p) ||
    // Só conta a repetição de quem repetiu três vezes ou mais ("Cuu" não; "putaaa" sim).
    (/(.)\1\1/u.test(p) && palavrasCurtas.has(semRepetir(p)));
  if ([...partes, ...soltas].some(ruim)) return true;
  const contem = (p: string, trechos: readonly string[]) =>
    trechos.some((x) => p.includes(x)) ||
    (/(.)\1\1/u.test(p) && trechos.some((x) => semRepetir(p).includes(semRepetir(x))));
  return [...partes, ...soltas].some((p) => contem(p, TRECHOS)) || contem(partes.join(""), JUNTOS);
}

/** O que há de errado com o nome (null: pode usar). */
export function conferirNome(nome: string): ProblemaNoNome | null {
  const n = nome.trim();
  if (!n) return "vazio";
  if (n.length > NOME_MAXIMO) return "longo";
  // Antes dos caracteres: "p#t@" é ofensa, não erro de digitação.
  if (nomeOfensivo(n)) return "ofensivo";
  if (!/^[\p{L}\p{M}' ’.-]+$/u.test(n)) return "caracteres";
  if ([...n].filter((c) => /\p{L}/u.test(c)).length < NOME_MINIMO) return "curto";
  return null;
}
