/**
 * Sub-atributos (os "detalhes" da ficha). Cada atributo do jogador se abre em 1 a 4 sub-atributos,
 * e a média simples deles bate com o atributo: aceleração e pique formam a velocidade, chute de
 * longe e força do chute formam o chute de longe, e assim por diante.
 *
 * Os 12 atributos de linha e os 5 de goleiro continuam a fonte: a força, a evolução, o mercado e os
 * salvamentos usam só eles. Os sub-atributos saem deles mais uma diferença fixa de cada jogador
 * (sorteada pelo id), ajustada pela posição e pela idade. Assim, quando o atributo evolui, os
 * sub-atributos evoluem juntos, e dois jogadores com a mesma velocidade podem ser um de arranque e
 * outro de pique.
 *
 * A frieza (personalidade) e as notas de bola parada também aparecem na ficha, mas saem do motor
 * (ver `detalhesDoJogador` em @newbras/engine).
 */
import { ALTURA_MEDIA, type Atributo, type Atributos } from "./atributos";
import type { CaracteristicaGoleiro, CaracteristicaLinha, Posicao } from "./football";
import { hashTexto } from "./visual";

/** De que se compõe cada atributo de linha. O primeiro de cada grupo é o principal. */
export const DETALHES_LINHA = {
  velocidade: ["aceleracao", "pique"],
  resistencia: ["folego", "recuperacao"],
  forcaFisica: ["forca", "impulsao", "agressividade"],
  finalizacao: ["finalizacao", "posicionamento", "voleio"],
  chuteLonge: ["chuteLonge", "forcaDoChute"],
  cabeceio: ["precisaoDeCabeca", "tempoDeBola"],
  drible: ["drible", "controle", "agilidade", "equilibrio"],
  passe: ["passeCurto", "passeLongo"],
  cruzamento: ["cruzamento", "efeito"],
  armacao: ["visao", "reacao"],
  desarme: ["desarme", "carrinho"],
  marcacao: ["marcacao", "interceptacao"],
} as const satisfies Record<CaracteristicaLinha, readonly string[]>;

/** De que se compõe cada atributo de goleiro. */
export const DETALHES_GOLEIRO = {
  reflexo: ["reflexo", "elasticidade"],
  colocacao: ["colocacao", "encaixe"],
  saida: ["saida"],
  penalti: ["penalti"],
  reposicao: ["reposicao"],
} as const satisfies Record<CaracteristicaGoleiro, readonly string[]>;

export type DetalheLinha = (typeof DETALHES_LINHA)[CaracteristicaLinha][number];
export type DetalheGoleiro = (typeof DETALHES_GOLEIRO)[CaracteristicaGoleiro][number];
/** Os que saem do motor: personalidade e notas de bola parada (a planilha pode cravar). */
export type DetalheDoMotor = "frieza" | "cobrancaDeFalta" | "batidaDePenalti";
export type Detalhe = DetalheLinha | DetalheGoleiro | DetalheDoMotor;
export type Detalhes = Partial<Record<Detalhe, number>>;

/** Todos os sub-atributos que a planilha pode cravar (linha, goleiro e os do motor). */
export const TODOS_OS_DETALHES = [
  ...new Set<Detalhe>([
    ...Object.values(DETALHES_LINHA).flat(),
    ...Object.values(DETALHES_GOLEIRO).flat(),
    "frieza",
    "cobrancaDeFalta",
    "batidaDePenalti",
  ]),
] as [Detalhe, ...Detalhe[]];

/** Os sub-atributos que valem para a posição, contando os do motor (o goleiro só tem frieza). */
export function detalhesCravaveis(posicao: Posicao): readonly Detalhe[] {
  return posicao === "G"
    ? [...detalhesDaPosicao("G"), "frieza"]
    : [...detalhesDaPosicao(posicao), "frieza", "cobrancaDeFalta", "batidaDePenalti"];
}

const GRUPOS = (posicao: Posicao): Readonly<Record<string, readonly string[]>> =>
  posicao === "G" ? DETALHES_GOLEIRO : DETALHES_LINHA;

/** Os sub-atributos de uma posição, na ordem da ficha. */
export function detalhesDaPosicao(posicao: Posicao): readonly Detalhe[] {
  return Object.values(GRUPOS(posicao)).flat() as Detalhe[];
}

/** O atributo de que o sub-atributo faz parte. */
export function atributoDoDetalhe(posicao: Posicao, d: Detalhe): Atributo | undefined {
  for (const [a, filhos] of Object.entries(GRUPOS(posicao)))
    if (filhos.includes(d)) return a as Atributo;
  return undefined;
}

/** Quanto cada sub-atributo se afasta do atributo, no máximo, antes do ajuste. */
const ESPALHAMENTO = 7;

/**
 * Tendência da posição: o atacante se posiciona melhor do que conclui de voleio, o zagueiro
 * cabeceia pelo tempo de bola, o lateral é mais arranque que pique. Somam zero em cada grupo.
 */
const DA_POSICAO: Readonly<Record<Posicao, Detalhes>> = {
  G: {},
  L: { aceleracao: 2, pique: -2, cruzamento: 1, efeito: -1, interceptacao: 1, marcacao: -1 },
  Z: {
    forca: 2,
    agressividade: 1,
    impulsao: -3,
    tempoDeBola: 2,
    precisaoDeCabeca: -2,
    carrinho: 1,
    desarme: -1,
    passeCurto: 2,
    passeLongo: -2,
  },
  M: { visao: 2, reacao: -2, passeCurto: 1, passeLongo: -1, controle: 2, agilidade: -2 },
  A: {
    posicionamento: 3,
    voleio: -2,
    finalizacao: -1,
    precisaoDeCabeca: 2,
    tempoDeBola: -2,
    forcaDoChute: 2,
    chuteLonge: -2,
  },
};

/**
 * A idade mexe dentro do grupo (a média continua a do atributo): depois dos 29 o arranque, a
 * agilidade e a recuperação caem mais que o resto; antes dos 23 a leitura de jogo (posicionamento,
 * visão, marcação) ainda está atrás.
 */
function daIdade(posicao: Posicao, idade: number | undefined): Detalhes {
  if (idade === undefined || posicao === "G") return {};
  const velho = Math.max(0, Math.min(8, idade - 29));
  const novo = Math.max(0, Math.min(5, 23 - idade));
  return {
    aceleracao: -velho,
    pique: velho,
    agilidade: -velho,
    controle: velho,
    recuperacao: -velho,
    folego: velho,
    posicionamento: -novo,
    finalizacao: novo,
    visao: -novo,
    reacao: novo,
    marcacao: -novo,
    interceptacao: novo,
  };
}

/**
 * A altura também mexe dentro do grupo: o alto salta mais e tem menos agilidade; o baixo é mais
 * ágil e equilibrado. Em relação à média da posição, com limite de 15 cm.
 */
function daAltura(posicao: Posicao, altura: number | undefined): Detalhes {
  if (altura === undefined || posicao === "G") return {};
  const d = Math.max(-15, Math.min(15, altura - ALTURA_MEDIA[posicao]));
  return {
    impulsao: 0.3 * d,
    forca: -0.15 * d,
    agressividade: -0.15 * d,
    agilidade: -0.3 * d,
    equilibrio: -0.1 * d,
    controle: 0.2 * d,
    drible: 0.2 * d,
  };
}

/** Número entre −1 e 1, sempre o mesmo para o mesmo texto. */
const sorteio = (texto: string) => (hashTexto(texto) / 4294967295) * 2 - 1;

/**
 * Os sub-atributos que saem dos atributos (sem frieza e bola parada). A média de cada grupo bate
 * com o atributo; só não bate quando o atributo está tão perto de 1 ou de 100 que não há espaço.
 */
export function detalhesDosAtributos(
  semente: string,
  posicao: Posicao,
  atributos: Atributos,
  idade?: number,
  altura?: number,
  fixos: Detalhes = {},
): Detalhes {
  const r: Detalhes = {};
  const tendencia = DA_POSICAO[posicao];
  const idadeAjuste = daIdade(posicao, idade);
  const alturaAjuste = daAltura(posicao, altura);
  for (const [a, filhos] of Object.entries(GRUPOS(posicao)) as [Atributo, readonly Detalhe[]][]) {
    const pai = atributos[a];
    if (pai === undefined) continue;
    // Cravados (vindos de planilha) ficam como estão; os outros do grupo fecham a média com o pai.
    const livres = filhos.filter((d) => fixos[d] === undefined);
    for (const d of filhos) if (fixos[d] !== undefined) r[d] = fixos[d];
    if (!livres.length) {
      // Grupo todo cravado: se o atributo mudou depois (evolução), os cravados andam juntos.
      const delta = Math.round(pai - filhos.reduce((s, d) => s + fixos[d]!, 0) / filhos.length);
      if (delta) for (const d of filhos) r[d] = Math.max(1, Math.min(100, fixos[d]! + delta));
      continue;
    }
    const alvo = pai * filhos.length - filhos.reduce((s, d) => s + (fixos[d] ?? 0), 0);
    if (livres.length === 1) {
      r[livres[0]!] = Math.max(1, Math.min(100, Math.round(alvo)));
      continue;
    }
    // Diferença de cada um: sorteio do jogador + posição + idade + altura, com soma zero.
    const brutos = livres.map(
      (d) =>
        sorteio(`${semente}:detalhe:${d}`) * ESPALHAMENTO +
        (tendencia[d] ?? 0) +
        (idadeAjuste[d] ?? 0) +
        (alturaAjuste[d] ?? 0),
    );
    const media = brutos.reduce((s, v) => s + v, 0) / brutos.length;
    const base = alvo / livres.length;
    const valores = brutos.map((v) => Math.max(1, Math.min(100, Math.round(base + v - media))));
    // Arredondamento e limites: acerta um ponto por vez, a soma do grupo bate com o atributo.
    let falta = Math.round(alvo) - valores.reduce((s, v) => s + v, 0);
    for (let i = 0; falta !== 0 && i < 4 * livres.length * 20; i++) {
      const k = i % livres.length;
      const v = valores[k]!;
      if (falta > 0 && v < 100) {
        valores[k] = v + 1;
        falta--;
      } else if (falta < 0 && v > 1) {
        valores[k] = v - 1;
        falta++;
      }
    }
    livres.forEach((d, k) => (r[d] = valores[k]!));
  }
  return r;
}

/**
 * O atributo que sai dos sub-atributos informados (planilha): a média dos que vieram. Grupo sem
 * nenhum informado fica de fora.
 */
export function atributosDosDetalhes(posicao: Posicao, detalhes: Detalhes): Atributos {
  const r: Atributos = {};
  for (const [a, filhos] of Object.entries(GRUPOS(posicao)) as [Atributo, readonly Detalhe[]][]) {
    const vindos = filhos.map((d) => detalhes[d]).filter((v): v is number => v !== undefined);
    if (vindos.length) r[a] = Math.round(vindos.reduce((s, v) => s + v, 0) / vindos.length);
  }
  return r;
}

/** As 6 notas do cartão. */
export const NOTAS_LINHA = ["VEL", "FIN", "PAS", "DRI", "DEF", "FIS"] as const;
export const NOTAS_GOLEIRO = ["ELA", "ENC", "REP", "REF", "SAI", "COL"] as const;
export type NotaDoCartao = (typeof NOTAS_LINHA)[number] | (typeof NOTAS_GOLEIRO)[number];

/** Quanto cada sub-atributo pesa em cada nota do cartão (os pesos de cada nota somam 1). */
export const COMPOSICAO_DAS_NOTAS: Readonly<
  Record<NotaDoCartao, Readonly<Partial<Record<Detalhe, number>>>>
> = {
  VEL: { aceleracao: 0.45, pique: 0.55 },
  FIN: {
    finalizacao: 0.3,
    posicionamento: 0.2,
    chuteLonge: 0.15,
    forcaDoChute: 0.15,
    voleio: 0.1,
    precisaoDeCabeca: 0.05,
    batidaDePenalti: 0.05,
  },
  PAS: {
    passeCurto: 0.35,
    passeLongo: 0.2,
    visao: 0.2,
    cruzamento: 0.15,
    efeito: 0.05,
    cobrancaDeFalta: 0.05,
  },
  DRI: {
    drible: 0.3,
    controle: 0.25,
    agilidade: 0.15,
    equilibrio: 0.1,
    reacao: 0.1,
    frieza: 0.1,
  },
  DEF: {
    marcacao: 0.3,
    desarme: 0.25,
    interceptacao: 0.2,
    carrinho: 0.15,
    tempoDeBola: 0.1,
  },
  FIS: { forca: 0.35, folego: 0.25, agressividade: 0.2, impulsao: 0.1, recuperacao: 0.1 },
  ELA: { elasticidade: 1 },
  ENC: { encaixe: 1 },
  REP: { reposicao: 1 },
  REF: { reflexo: 0.85, penalti: 0.15 },
  SAI: { saida: 1 },
  COL: { colocacao: 1 },
};

/**
 * Os sub-atributos de cada nota do cartão, na ordem da ficha. Cada sub-atributo de linha está em
 * uma nota só; no goleiro, a defesa de pênalti entra no reflexo e a frieza fica de fora.
 */
export function detalhesDaNota(n: NotaDoCartao): Detalhe[] {
  return Object.keys(COMPOSICAO_DAS_NOTAS[n]) as Detalhe[];
}

/** As 6 notas do cartão, das que a posição usa. Sub-atributo que falta conta como 1. */
export function notasDoCartao(posicao: Posicao, detalhes: Detalhes): Record<NotaDoCartao, number> {
  const lista = posicao === "G" ? NOTAS_GOLEIRO : NOTAS_LINHA;
  const r = {} as Record<NotaDoCartao, number>;
  for (const n of lista) {
    let soma = 0;
    for (const [d, p] of Object.entries(COMPOSICAO_DAS_NOTAS[n]) as [Detalhe, number][])
      soma += (detalhes[d] ?? 1) * p;
    r[n] = Math.max(1, Math.min(99, Math.round(soma)));
  }
  return r;
}

/** Coluna da planilha de cada nota do cartão. */
export const COLUNA_DA_NOTA: Readonly<Record<NotaDoCartao, string>> = {
  VEL: "nota_vel",
  FIN: "nota_fin",
  PAS: "nota_pas",
  DRI: "nota_dri",
  DEF: "nota_def",
  FIS: "nota_fis",
  ELA: "nota_ela",
  ENC: "nota_enc",
  REP: "nota_rep",
  REF: "nota_ref",
  SAI: "nota_sai",
  COL: "nota_col",
};

const DO_MOTOR: ReadonlySet<Detalhe> = new Set(["frieza", "cobrancaDeFalta", "batidaDePenalti"]);

/**
 * Sub-atributos que fecham as notas do cartão pedidas: parte do perfil do jogador (`base`, que já
 * traz função, idade e altura) e desloca os sub-atributos de cada nota até a nota bater. Cada
 * sub-atributo de linha está numa nota só, então uma nota não mexe na outra. Frieza e notas de
 * bola parada não são mexidas (saem do jogo).
 */
export function detalhesDasNotas(
  posicao: Posicao,
  base: Detalhes,
  notas: Partial<Record<NotaDoCartao, number>>,
): Detalhes {
  const r: Detalhes = {};
  const validos = new Set(detalhesDaPosicao(posicao));
  for (const d of validos) if (base[d] !== undefined) r[d] = base[d];
  const lista = posicao === "G" ? NOTAS_GOLEIRO : NOTAS_LINHA;
  for (const n of lista) {
    const alvo = notas[n];
    if (alvo === undefined) continue;
    const pesos = Object.entries(COMPOSICAO_DAS_NOTAS[n]) as [Detalhe, number][];
    const moveis = pesos.filter(([d]) => validos.has(d) && !DO_MOTOR.has(d));
    if (!moveis.length) continue;
    // Até 4 rodadas: o limite de 1 a 100 pode segurar um sub-atributo, e os outros compensam.
    for (let rodada = 0; rodada < 4; rodada++) {
      const somaPesos = moveis.reduce((s, [, p]) => s + p, 0);
      const atual = moveis.reduce((s, [d, p]) => s + (r[d] ?? 50) * p, 0) / somaPesos;
      const delta = alvo - atual;
      if (Math.abs(delta) < 0.5) break;
      for (const [d] of moveis) r[d] = Math.max(1, Math.min(100, Math.round((r[d] ?? 50) + delta)));
    }
  }
  return r;
}
