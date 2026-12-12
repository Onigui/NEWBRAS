/**
 * Notícias com cara de jornal (17h): cada notícia vira uma matéria, com editoria, veículo, horário e
 * o clube de que fala, e as mais importantes viram manchete. Perfis de imprensa de vários países
 * comentam na rede, cada um no seu tom. Veículos e perfis são fictícios, nunca marcas reais.
 *
 * Nada aqui é guardado: tudo sai da notícia e da semente da carreira, então a mesma carreira mostra
 * sempre o mesmo jornal.
 */
import { marcar } from "@newbras/textos";
import type { Clube } from "@newbras/data";
import type { Carreira, Mundo, Noticia } from "./carreira";
import { diasEntre } from "./datas";
import { VEICULOS } from "./imprensa";

export type Editoria =
  "resultados" | "mercado" | "elenco" | "clube" | "premios" | "selecao" | "boatos" | "agenda";

export interface Materia {
  noticia: Noticia;
  editoria: Editoria;
  veiculo: string;
  /** Horário da publicação (HH:MM). */
  hora: string;
  /** Importância para a capa (maior = manchete). */
  peso: number;
  /** Clube de que a matéria fala, quando dá para saber. */
  clube?: string;
  /** Tom: boa ou má notícia para o clube do técnico (neutra quando não dá para saber). */
  tom: "boa" | "ma" | "neutra";
}

/** Hash simples e estável de um texto. */
function hash(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const REGRAS: readonly [Editoria, RegExp][] = [
  [
    "agenda",
    /^convite para excursão|^dia de jogo|^começa a temporada|^termina a |^fechamento do mês/,
  ],
  ["boatos", /vazad|boato|sondag|especula|na mira|bastidores|^melou/],
  ["premios", /melhor do mundo|prêmio|premi|bola de|artilheir|revelação|técnico do ano|seleção da/],
  ["selecao", /seleç|convoca|copa do mundo|eliminatória|federação/],
  [
    "mercado",
    /contrat|vendid|venda|emprest|transfer|proposta|reforç|janela|rescis|livre|leilão|chega do|negoci|cláusula/,
  ],
  [
    "elenco",
    /lesã|lesion|machuc|suspens|suspenso|cartões|base|promovid|renov|aposent|moral|humor|capitão|braçadeira|treino|briga|evolu/,
  ],
  [
    "clube",
    /diretoria|torcida|estádio|patrocín|caixa|dívida|bancári|ingresso|demit|coletiva|imprensa|renda|técnico/,
  ],
  [
    "resultados",
    /venceu|vitória|derrota|empate|goleada|título|campeã|campeão|rebaix|acesso|classific|eliminad|placar|gol/,
  ],
];

/** A editoria de uma notícia, pelo tipo e pelo texto. */
export function editoriaDa(n: Noticia): Editoria {
  const texto = n.texto.toLowerCase();
  for (const [editoria, regra] of REGRAS) if (regra.test(texto)) return editoria;
  if (n.tipo === "jogo") return "resultados";
  if (n.tipo === "elenco") return "elenco";
  if (n.tipo === "carreira") return "clube";
  return "agenda";
}

const PESO: Record<Editoria, number> = {
  premios: 6,
  resultados: 5,
  boatos: 5,
  mercado: 4,
  selecao: 4,
  clube: 3,
  elenco: 2,
  agenda: 1,
};

function tomDa(n: Noticia): Materia["tom"] {
  const texto = n.texto.toLowerCase();
  if (
    /demit|derrota|perdeu|rebaix|eliminad|cobra|bronca|ignorad|lesion|lesão|saiu cara|quebr/.test(
      texto,
    )
  )
    return "ma";
  if (/campeã|campeão|título|vitória|venceu|acesso|festa|elogi|em alta|chega|conquist/.test(texto))
    return "boa";
  return "neutra";
}

/** Clubes pelo nome curto e pelo nome, para achar o escudo de uma matéria. */
const POR_NOME = new WeakMap<readonly Clube[], Map<string, string>>();
function clubesPorNome(clubes: readonly Clube[]): Map<string, string> {
  let m = POR_NOME.get(clubes);
  if (!m) {
    m = new Map();
    for (const c of clubes) {
      if (!m.has(c.nomeCurto)) m.set(c.nomeCurto, c.id);
      if (!m.has(c.nome)) m.set(c.nome, c.id);
    }
    POR_NOME.set(clubes, m);
  }
  return m;
}

/** As matérias do jornal, da mais nova para a mais antiga. */
export function materias(
  c: Carreira,
  mundo: Pick<Mundo, "clubes" | "clube">,
  limite = 60,
): Materia[] {
  const nomes = mundo.clubes ? clubesPorNome(mundo.clubes) : new Map<string, string>();
  const nosso = mundo.clube(c.clube)?.nomeCurto;
  return c.noticias.slice(0, limite).map((noticia, i) => {
    const h = hash(`${c.semente}:${noticia.data}:${noticia.texto}:${i}`);
    const editoria = editoriaDa(noticia);
    // Placar de jogo do técnico ("{casa} {gc} x {gf} {fora}"): o tom sai do resultado.
    const p = noticia.params ?? {};
    const lado = p.casa === nosso ? "casa" : p.fora === nosso ? "fora" : null;
    const diferenca = (a: unknown, b: unknown) =>
      typeof a === "number" && typeof b === "number" ? (lado === "casa" ? 1 : -1) * (a - b) : 0;
    const saldo = lado ? diferenca(p.gc, p.gf) || diferenca(p.pc, p.pf) : null;
    const citado = Object.entries(p)
      .filter(([k]) => /clube|adversario|time|campeao|casa|fora/.test(k))
      .map(([, v]) => nomes.get(String(v)))
      .find((x): x is string => !!x);
    const clube =
      (lado ? c.clube : citado) ??
      (editoria === "elenco" || editoria === "clube" || editoria === "mercado"
        ? c.clube
        : undefined);
    // Publicado entre 7h e 23h59, mais tarde quanto mais para baixo no dia.
    const minuto = 7 * 60 + (h % (17 * 60));
    const hora = `${String(Math.floor(minuto / 60)).padStart(2, "0")}:${String(minuto % 60).padStart(2, "0")}`;
    return {
      noticia,
      editoria,
      veiculo: VEICULOS[h % VEICULOS.length] ?? VEICULOS[0]!,
      hora,
      peso: PESO[editoria] + (clube === c.clube ? 2 : 0),
      ...(clube ? { clube } : {}),
      tom: saldo === null ? tomDa(noticia) : saldo > 0 ? "boa" : saldo < 0 ? "ma" : "neutra",
    };
  });
}

/** A manchete: a matéria mais importante dos últimos dias (empate: a mais nova). */
export function manchete(lista: readonly Materia[]): Materia | undefined {
  const dataMaisNova = lista[0]?.noticia.data;
  if (!dataMaisNova) return undefined;
  const recentes = lista.filter(
    (m) => m.editoria !== "agenda" && diasEntre(m.noticia.data, dataMaisNova) <= 7,
  );
  return recentes.reduce<Materia | undefined>((a, m) => (!a || m.peso > a.peso ? m : a), undefined);
}

/** Perfil fictício de imprensa na rede, com o tom do país. */
export interface Perfil {
  id: string;
  nome: string;
  arroba: string;
  pais: string;
}

export const PERFIS: readonly Perfil[] = [
  { id: "resenha", nome: "Resenha do Boleiro", arroba: "@resenhadoboleiro", pais: "BRA" },
  { id: "terrace", nome: "Terrace Talk", arroba: "@terracetalkfc", pais: "ENG" },
  { id: "rondo", nome: "El Rondo", arroba: "@elrondo_futbol", pais: "ESP" },
  { id: "calcio", nome: "Calcio al Bar", arroba: "@calcioalbar", pais: "ITA" },
  { id: "stammtisch", nome: "Stammtisch Fußball", arroba: "@stammtisch_fb", pais: "GER" },
  { id: "tribuna", nome: "La Tribuna Popular", arroba: "@latribunapop", pais: "ARG" },
];

type Gatilho = "boa" | "ma" | "mercado" | "premio" | "boato";

/** Segunda fala para vitória e derrota, para a rede não repetir a mesma frase. */
const OUTRAS: Record<string, Partial<Record<Gatilho, () => { texto: string }>>> = {
  resenha: {
    boa: () => marcar("Ninguém para o {clube}! Já pode encomendar a faixa? 😅", {}),
    ma: () => marcar("Resultado ruim do {clube}. Hora de o técnico mexer nesse time.", {}),
  },
  terrace: {
    boa: () => marcar("O {clube} jogou como time grande hoje. Belíssima atuação.", {}),
    ma: () => marcar("Desastre total do {clube}. As manchetes de amanhã vão doer.", {}),
  },
  rondo: {
    boa: () => marcar("Pressão pós-perda e paciência com a bola: o {clube} entendeu o jogo.", {}),
    ma: () => marcar("Sem largura e sem profundidade, o {clube} ficou previsível.", {}),
  },
  calcio: {
    boa: () => marcar("Uma vitória com alma! O {clube} faz a torcida sonhar.", {}),
    ma: () => marcar("O {clube} decepciona. Os torcedores merecem respeito!", {}),
  },
  stammtisch: {
    boa: () => marcar("{clube}: plano cumprido. Três pontos merecidos.", {}),
    ma: () => marcar("{clube}: desempenho abaixo do esperado. Análise necessária.", {}),
  },
  tribuna: {
    boa: () => marcar("¡Qué equipo! O {clube} joga com o coração na ponta da chuteira.", {}),
    ma: () => marcar("Vergonha! O {clube} precisa honrar essa camisa.", {}),
  },
};

/** O que cada perfil diz, no tom do seu país (o texto é traduzido ao mostrar). */
const FALAS: Record<string, Record<Gatilho, () => { texto: string }>> = {
  resenha: {
    boa: () => marcar("QUE FASE DO {clube}!!! Quem segura esse time? 🔥", {}),
    ma: () => marcar("Tá feio, hein, {clube}. A torcida não merece isso não.", {}),
    mercado: () => marcar("Mercado mexendo no {clube}. Vai dar liga ou vai dar ruim?", {}),
    premio: () => marcar("Reconhecimento merecido. O futebol brasileiro agradece!", {}),
    boato: () => marcar("Me contaram aqui no grupo... será? 👀", {}),
  },
  terrace: {
    boa: () => marcar("Scenes! O {clube} está voando e ninguém consegue parar.", {}),
    ma: () => marcar("Noite pra esquecer do {clube}. Alguém precisa responder por isso.", {}),
    mercado: () => marcar("Negócio fechado no {clube}. Dinheiro bem gasto ou loucura?", {}),
    premio: () =>
      marcar("Prêmio dado. Os rankings nunca agradam todo mundo, mas esse é justo.", {}),
    boato: () => marcar("Exclusivo, mas pegue com uma pitada de sal.", {}),
  },
  rondo: {
    boa: () =>
      marcar("O {clube} domina pela ocupação dos espaços. Muito trabalho tático por trás.", {}),
    ma: () => marcar("O {clube} perdeu as linhas no meio. Faltou ataque posicional.", {}),
    mercado: () => marcar("A peça encaixa no modelo do {clube}? Os números dizem que sim.", {}),
    premio: () => marcar("Um prêmio que fala de regularidade, não só de momentos.", {}),
    boato: () => marcar("Fontes próximas falam em conversas iniciais. Nada fechado.", {}),
  },
  calcio: {
    boa: () => marcar("Bellissimo! O {clube} joga com o coração e com a cabeça.", {}),
    ma: () => marcar("Tragédia esportiva para o {clube}. Uma noite que pesa na alma.", {}),
    mercado: () => marcar("Mercado: o {clube} se mexe em silêncio, como os grandes fazem.", {}),
    premio: () => marcar("Que emoção! O talento sempre encontra o seu palco.", {}),
    boato: () => marcar("Sussurros nos corredores... o mercado nunca dorme.", {}),
  },
  stammtisch: {
    boa: () => marcar("{clube}: eficiência e disciplina. Resultado lógico.", {}),
    ma: () => marcar("{clube}: erros evitáveis. Precisa corrigir já no próximo treino.", {}),
    mercado: () => marcar("Contratação do {clube}: idade, valor e contrato fazem sentido.", {}),
    premio: () => marcar("Prêmio coerente com os números da temporada.", {}),
    boato: () => marcar("Sem confirmação oficial. Aguardamos.", {}),
  },
  tribuna: {
    boa: () => marcar("¡Vamos! O {clube} tem garra. Assim se joga futebol!", {}),
    ma: () => marcar("Que dor... o {clube} não pode jogar desse jeito. Falta raça!", {}),
    mercado: () => marcar("Bomba no mercado! O {clube} vai atrás de reforço.", {}),
    premio: () => marcar("O futebol sul-americano merece mais reconhecimento como esse.", {}),
    boato: () => marcar("Dizem por aí... e quando o rio soa, é porque leva água.", {}),
  },
};

export interface Post {
  perfil: Perfil;
  texto: string;
  params: Readonly<Record<string, string | number>>;
  hora: string;
  data: string;
  curtidas: number;
}

/**
 * Posts da rede: os perfis reagem às matérias do clube do técnico (resultados, mercado, prêmios e
 * boatos), no máximo um por matéria, cada um no seu tom.
 */
export function postsDaRede(
  c: Carreira,
  mundo: Pick<Mundo, "clube">,
  lista: readonly Materia[],
  limite = 12,
): Post[] {
  const nomeDoClube = mundo.clube(c.clube)?.nomeCurto ?? "";
  const posts: Post[] = [];
  for (const m of lista) {
    if (posts.length >= limite) break;
    const gatilho: Gatilho | null =
      m.editoria === "boatos"
        ? "boato"
        : m.editoria === "premios"
          ? "premio"
          : m.editoria === "mercado" && m.clube === c.clube && m.tom !== "ma"
            ? "mercado"
            : m.editoria === "resultados" && m.tom !== "neutra"
              ? m.tom
              : null;
    if (!gatilho) continue;
    const h = hash(`${c.semente}:post:${m.noticia.data}:${m.noticia.texto}`);
    // Nem toda matéria vira post (2 em cada 3).
    if (h % 3 === 0) continue;
    const perfil = PERFIS[h % PERFIS.length]!;
    const outra = OUTRAS[perfil.id]?.[gatilho];
    const fala = (outra && (h >>> 8) % 2 ? outra : FALAS[perfil.id]![gatilho])();
    const [hh, mm] = m.hora.split(":").map(Number) as [number, number];
    const depois = Math.min(23 * 60 + 59, hh * 60 + mm + 5 + (h % 90));
    posts.push({
      perfil,
      texto: fala.texto,
      params: { clube: nomeDoClube },
      data: m.noticia.data,
      hora: `${String(Math.floor(depois / 60)).padStart(2, "0")}:${String(depois % 60).padStart(2, "0")}`,
      curtidas: 20 + (h % 4800),
    });
  }
  return posts;
}
