/**
 * Atributos dos jogadores. A força (o número que o Brasfoot mostra) é a média ponderada dos
 * atributos, com pesos que dependem da posição; as características são os 2 atributos mais altos.
 * O motor de partida usa os atributos: velocidade decide quem chega antes, chute de longe decide
 * quem arrisca de fora da área, resistência decide quem cansa, e assim por diante.
 */
import {
  CARACTERISTICAS_GOLEIRO,
  CARACTERISTICAS_LINHA,
  type Caracteristica,
  type Posicao,
} from "./football";
import type { PosicaoCampo } from "./funcoes";
import { hashTexto } from "./visual";

export type Atributo = Caracteristica;

/**
 * A data do banco: as idades usadas para montar os atributos dos jogadores sem atributos à mão
 * são as desta data (o banco reexporta como DATA_REFERENCIA). Muda junto com a atualização anual.
 */
export const DATA_DO_BANCO = "2026-07-01";

/** Idade completa numa data (as duas no formato AAAA-MM-DD). */
export function idadeNaData(nascimento: string, data: string): number {
  const anos = Number(data.slice(0, 4)) - Number(nascimento.slice(0, 4));
  return data.slice(5) < nascimento.slice(5) ? anos - 1 : anos;
}
export type Atributos = Partial<Record<Atributo, number>>;

/** Atributos de cada posição: goleiro tem os seus; os outros, os de linha. */
export function atributosDaPosicao(posicao: Posicao): readonly Atributo[] {
  return posicao === "G" ? CARACTERISTICAS_GOLEIRO : CARACTERISTICAS_LINHA;
}

/** Quanto cada atributo pesa na força, por posição. Atributo fora da lista não conta na força. */
export const PESOS: Readonly<Record<Posicao, Atributos>> = {
  // Calibrados em 01/12/2026 pela média de milhares de jogadores reais (a lista privada do dono
  // como régua; aqui ficam só os pesos, que são nossos), com três ajustes de bom senso: o
  // volante ainda pesa desarme e marcação no meio, o atacante ainda pesa cabeceio e o goleiro
  // ainda pesa a saída do gol.
  G: { reflexo: 5, colocacao: 4, saida: 0.7, reposicao: 0.3 },
  L: {
    desarme: 3.5,
    marcacao: 2,
    velocidade: 1.9,
    resistencia: 1.2,
    passe: 0.7,
    drible: 0.5,
    cruzamento: 0.4,
    forcaFisica: 0.2,
  },
  Z: {
    marcacao: 3.2,
    desarme: 2.9,
    forcaFisica: 2.1,
    cabeceio: 0.9,
    passe: 0.5,
    armacao: 0.2,
    velocidade: 0.1,
    drible: 0.1,
  },
  M: {
    passe: 2.5,
    armacao: 2.5,
    drible: 2.2,
    velocidade: 0.6,
    resistencia: 0.6,
    desarme: 0.6,
    forcaFisica: 0.4,
    marcacao: 0.4,
    chuteLonge: 0.3,
  },
  A: {
    finalizacao: 4.5,
    drible: 1.8,
    chuteLonge: 1.6,
    velocidade: 1.3,
    forcaFisica: 0.7,
    cabeceio: 0.5,
  },
};

/**
 * Atributos que não entram na força da posição, mas que o jogador costuma ter bem acima dos
 * outros: o meia que finaliza e cruza, o atacante que arma, o lateral que chuta de longe.
 * Sem isso, só os atacantes sabem fazer gol.
 */
export const SECUNDARIOS: Readonly<Record<Posicao, readonly Atributo[]>> = {
  G: [],
  L: ["chuteLonge", "finalizacao"],
  Z: ["passe", "chuteLonge"],
  M: ["finalizacao", "cruzamento"],
  A: ["armacao", "cruzamento"],
};

const limitar = (v: number) => Math.max(1, Math.min(100, Math.round(v)));

/** Força pela média ponderada dos atributos da posição. */
export function forcaDosAtributos(posicao: Posicao, atributos: Atributos): number {
  let soma = 0;
  let pesos = 0;
  for (const [a, p] of Object.entries(PESOS[posicao]) as [Atributo, number][]) {
    soma += (atributos[a] ?? 0) * p;
    pesos += p;
  }
  return limitar(soma / pesos);
}

/** Ordem dos atributos do mais alto para o mais baixo (empate: o que pesa mais na posição). */
function ordenados(posicao: Posicao, atributos: Atributos): Atributo[] {
  const lista = atributosDaPosicao(posicao);
  return [...lista].sort(
    (a, b) =>
      (atributos[b] ?? 0) - (atributos[a] ?? 0) ||
      (PESOS[posicao][b] ?? 0) - (PESOS[posicao][a] ?? 0) ||
      lista.indexOf(a) - lista.indexOf(b),
  );
}

/** Distância máxima entre o melhor e o segundo atributo para os dois virarem características. */
export const DISTANCIA_SEGUNDA_CARACTERISTICA = 8;

/**
 * Características: o atributo mais alto e, se estiver perto dele, o segundo.
 * Só uma característica = jogador limitado, como no Brasfoot.
 */
export function caracteristicasDosAtributos(
  posicao: Posicao,
  atributos: Atributos,
): [Atributo] | [Atributo, Atributo] {
  const [primeiro, segundo] = ordenados(posicao, atributos) as [Atributo, Atributo];
  return (atributos[segundo] ?? 0) >= (atributos[primeiro] ?? 0) - DISTANCIA_SEGUNDA_CARACTERISTICA
    ? [primeiro, segundo]
    : [primeiro];
}

/** Gerador pequeno e determinístico (mulberry32), para os atributos saírem sempre iguais. */
function sorteador(semente: string) {
  let s = hashTexto(semente);
  const proximo = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { entre: (min: number, max: number) => min + proximo() * (max - min) };
}

/**
 * Mexe nos atributos que pesam na força, um ponto por vez, até a força bater com o alvo.
 * Os atributos em `fixos` não mudam; nenhum atributo ajustado passa de `teto`.
 */
export function ajustarParaForca(
  posicao: Posicao,
  atributos: Atributos,
  alvo: number,
  fixos: ReadonlySet<Atributo> = new Set(),
  teto = 100,
): Atributos {
  const r: Atributos = { ...atributos };
  const ajustaveis = (Object.keys(PESOS[posicao]) as Atributo[])
    .filter((a) => !fixos.has(a))
    .sort((a, b) => (PESOS[posicao][b] ?? 0) - (PESOS[posicao][a] ?? 0));
  if (!ajustaveis.length) return r;
  // Passa pelos atributos em rodízio (do que mais pesa ao que menos pesa), um ponto por vez,
  // para o ajuste se espalhar e não achatar nem deformar o perfil.
  let indice = 0;
  let semMudar = 0;
  for (let i = 0; i < 4000 && semMudar < ajustaveis.length; i++) {
    const atual = forcaDosAtributos(posicao, r);
    if (atual === alvo) break;
    const passo = atual < alvo ? 1 : -1;
    const a = ajustaveis[indice % ajustaveis.length] as Atributo;
    indice++;
    const v = r[a] ?? 1;
    if (passo > 0 ? v < teto : v > 1) {
      r[a] = v + passo;
      semMudar = 0;
    } else semMudar++;
  }
  return r;
}

/** Força em que o perfil é montado, no máximo (ver `gerarAtributos`). */
export const TETO_DO_PERFIL = 92;

export interface PerfilAtributos {
  /** Semente estável (o id do jogador): o mesmo jogador sempre ganha os mesmos atributos. */
  semente: string;
  posicao: Posicao;
  forca: number;
  /** Características que o jogador deve ter (viram os atributos mais altos). */
  caracteristicas?: readonly Atributo[];
  /**
   * Valores fixos de atributos marcantes, na escala do auge (ex.: velocidade 99 do Bale). Abaixo
   * da base valem como fraqueza (velocidade 50 de um volante lento).
   */
  destaques?: Atributos;
  /** Força do auge: com ela, o perfil é montado no auge e reduzido para a força de hoje. */
  forcaAuge?: number;
  /**
   * Formato do perfil escrito à mão (o olheiro): os valores entram por cima do perfil da função,
   * mas, diferente dos destaques, o ajuste para a força ainda os move (todos juntos, mantendo as
   * distâncias). Já vêm na idade de hoje: a idade não mexe neles.
   */
  molde?: Atributos;
  /** Posição de campo principal (volante, ponta, centroavante...): escolhe o perfil da função. */
  posicaoCampo?: PosicaoCampo;
  /** Idade quando os atributos são montados: o veterano perde velocidade e fôlego. */
  idade?: number;
  /** Altura em cm (dos jogadores reais, do Wikidata): o alto cabeceia mais, o baixo dribla mais. */
  altura?: number;
}

/** Altura média de cada posição, em cm (referência para os efeitos da altura). */
export const ALTURA_MEDIA: Readonly<Record<Posicao, number>> = {
  G: 189,
  Z: 186,
  L: 177,
  M: 178,
  A: 181,
};

const limitarEntre = (v: number, a: number) => Math.max(-a, Math.min(a, v));

/**
 * A altura mexe no perfil, em relação à média da posição: no jogador de linha, cada centímetro
 * acima vale perto de 1 ponto de cabeceio e meio de força física, e tira um pouco de drible e de
 * velocidade; no goleiro, ajuda colocação e saída e tira um pouco de reflexo. Com limites, para
 * a altura não decidir o jogador sozinha.
 */
export function efeitoDaAltura(posicao: Posicao, altura: number | undefined): Atributos {
  if (altura === undefined) return {};
  const d = altura - ALTURA_MEDIA[posicao];
  if (posicao === "G")
    return {
      colocacao: limitarEntre(0.4 * d, 6),
      saida: limitarEntre(0.5 * d, 6),
      reflexo: limitarEntre(-0.2 * d, 3),
    };
  return {
    cabeceio: limitarEntre(0.9 * d, 12),
    forcaFisica: limitarEntre(0.5 * d, 8),
    drible: limitarEntre(-0.35 * d, 6),
    velocidade: limitarEntre(-0.15 * d, 3),
  };
}

/**
 * Altura estimada de quem não tem altura conhecida: a média da posição, puxada pelo perfil (quem
 * cabeceia e tem força tende a ser alto, quem dribla tende a ser baixo) e uma variação fixa do
 * jogador. Sempre a mesma para o mesmo id.
 */
export function estimarAltura(semente: string, posicao: Posicao, atributos: Atributos): number {
  const variacao = ((hashTexto(`${semente}:altura`) % 1000) / 1000) * 10 - 5;
  let h = ALTURA_MEDIA[posicao] + variacao;
  if (posicao !== "G") {
    const vals = Object.values(atributos).filter((v): v is number => v !== undefined);
    const media = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 50;
    h +=
      0.2 * ((atributos.cabeceio ?? media) - media) +
      0.1 * ((atributos.forcaFisica ?? media) - media) -
      0.12 * ((atributos.drible ?? media) - media);
  }
  return Math.round(Math.max(160, Math.min(204, h)));
}

/** A altura do jogador: a real, quando se sabe; senão, a estimada. */
export function alturaDoJogador(j: {
  id: string;
  posicao: Posicao;
  atributos: Atributos;
  altura?: number | undefined;
}): { cm: number; estimada: boolean } {
  return j.altura !== undefined
    ? { cm: j.altura, estimada: false }
    : { cm: estimarAltura(j.id, j.posicao, j.atributos), estimada: true };
}

type Nivel = "principal" | "bom" | "medio" | "fraco";

/**
 * Perfil de cada função de linha: o volante desarma, marca e passa, mas não precisa ser veloz;
 * o ponta é veloz e dribla, mas não cabeceia. Atributo fora da lista fica "médio".
 */
const PERFIL_DA_FUNCAO: Readonly<
  Partial<Record<PosicaoCampo, { posicao: Posicao; niveis: Partial<Record<Atributo, Nivel>> }>>
> = {
  ZAG: {
    posicao: "Z",
    niveis: {
      marcacao: "principal",
      desarme: "principal",
      cabeceio: "principal",
      forcaFisica: "principal",
      passe: "bom",
      resistencia: "bom",
      drible: "fraco",
      cruzamento: "fraco",
      finalizacao: "fraco",
    },
  },
  LD: {
    posicao: "L",
    niveis: {
      velocidade: "principal",
      resistencia: "principal",
      cruzamento: "principal",
      marcacao: "bom",
      desarme: "bom",
      passe: "bom",
      drible: "bom",
      finalizacao: "fraco",
      cabeceio: "fraco",
    },
  },
  VOL: {
    posicao: "M",
    niveis: {
      desarme: "principal",
      marcacao: "principal",
      passe: "principal",
      resistencia: "principal",
      forcaFisica: "bom",
      armacao: "bom",
      chuteLonge: "bom",
      cruzamento: "fraco",
      finalizacao: "fraco",
    },
  },
  MC: {
    posicao: "M",
    niveis: {
      passe: "principal",
      armacao: "principal",
      resistencia: "principal",
      desarme: "bom",
      chuteLonge: "bom",
      drible: "bom",
      marcacao: "bom",
      cabeceio: "fraco",
    },
  },
  MEI: {
    posicao: "M",
    niveis: {
      armacao: "principal",
      passe: "principal",
      drible: "principal",
      chuteLonge: "bom",
      finalizacao: "bom",
      velocidade: "bom",
      desarme: "fraco",
      marcacao: "fraco",
      forcaFisica: "fraco",
      cabeceio: "fraco",
    },
  },
  MD: {
    posicao: "M",
    niveis: {
      cruzamento: "principal",
      velocidade: "principal",
      resistencia: "principal",
      drible: "bom",
      passe: "bom",
      armacao: "bom",
      cabeceio: "fraco",
      forcaFisica: "fraco",
    },
  },
  PD: {
    posicao: "A",
    niveis: {
      velocidade: "principal",
      drible: "principal",
      finalizacao: "bom",
      cruzamento: "bom",
      passe: "bom",
      chuteLonge: "bom",
      desarme: "fraco",
      marcacao: "fraco",
      cabeceio: "fraco",
      forcaFisica: "fraco",
    },
  },
  SA: {
    posicao: "A",
    niveis: {
      finalizacao: "principal",
      drible: "principal",
      armacao: "principal",
      passe: "bom",
      chuteLonge: "bom",
      velocidade: "bom",
      desarme: "fraco",
      marcacao: "fraco",
      cruzamento: "fraco",
    },
  },
  CA: {
    posicao: "A",
    niveis: {
      finalizacao: "principal",
      cabeceio: "principal",
      forcaFisica: "principal",
      velocidade: "bom",
      drible: "bom",
      chuteLonge: "bom",
      desarme: "fraco",
      marcacao: "fraco",
      cruzamento: "fraco",
    },
  },
};
const PERFIL_COMPLETO: typeof PERFIL_DA_FUNCAO = {
  ...PERFIL_DA_FUNCAO,
  LE: PERFIL_DA_FUNCAO.LD!,
  ME: PERFIL_DA_FUNCAO.MD!,
  PE: PERFIL_DA_FUNCAO.PD!,
};

/** Quanto abaixo da base fica cada nível (mínimo e máximo sorteados). */
const DISTANCIA_DO_NIVEL: Readonly<Record<Nivel, readonly [number, number]>> = {
  principal: [-5, 4],
  bom: [2, 10],
  medio: [8, 18],
  fraco: [16, 30],
};

/**
 * A idade ao montar os atributos: depois dos 29, velocidade (2,5 por ano), resistência (1,5) e
 * drible (0,5) caem; antes dos 21, força física, armação e marcação ainda estão atrás. O ajuste
 * para a força devolve os pontos aos outros atributos, então o veterano fica mais técnico.
 */
function efeitoDaIdade(idade: number | undefined): Atributos {
  // Acima de 42 não é jogador em atividade (lenda, planilha antiga): o perfil fica o do auge.
  if (idade === undefined || idade > 42) return {};
  const velho = Math.max(0, Math.min(8, idade - 29));
  const novo = Math.max(0, Math.min(4, 21 - idade));
  return {
    velocidade: -2.5 * velho,
    resistencia: -1.5 * velho,
    drible: -0.5 * velho,
    forcaFisica: -2 * novo,
    armacao: -1.5 * novo,
    marcacao: -1 * novo,
  };
}

/**
 * Monta atributos coerentes com a força, a posição e as características.
 * Os atributos que pesam na posição ficam em volta da força; os que não pesam, abaixo;
 * as características, acima de todos.
 */
export function gerarAtributos(p: PerfilAtributos): Atributos {
  // O perfil é montado numa força de no máximo 92: acima disso não sobra espaço para os
  // destaques ficarem acima do resto. Depois ele é escalado para a força de hoje.
  const base = Math.min(TETO_DO_PERFIL, Math.max(p.forca, p.forcaAuge ?? 0));
  const rng = sorteador(`${p.semente}:atributos`);
  const lista = atributosDaPosicao(p.posicao);
  const caracteristicas = (p.caracteristicas ?? []).filter((c) => lista.includes(c));
  const destaques = p.destaques ?? {};
  const r: Atributos = {};

  const funcao = p.posicaoCampo ? PERFIL_COMPLETO[p.posicaoCampo] : undefined;
  const perfil = funcao?.posicao === p.posicao ? funcao.niveis : undefined;
  for (const a of lista) {
    if (perfil) {
      const [min, max] = DISTANCIA_DO_NIVEL[perfil[a] ?? "medio"];
      r[a] = limitar(base - rng.entre(min, max));
      continue;
    }
    const peso = PESOS[p.posicao][a] ?? 0;
    r[a] = limitar(
      peso
        ? base + rng.entre(-7, 5)
        : SECUNDARIOS[p.posicao].includes(a)
          ? base - rng.entre(3, 14)
          : base - rng.entre(8, 26),
    );
  }

  // Características acima dos outros atributos; com só uma, a segunda fica longe.
  const c1 = caracteristicas[0];
  const c2 = caracteristicas[1];
  // Com uma característica só, ela se destaca mais: o resto precisa caber 9 pontos abaixo dela.
  const folga = caracteristicas.length === 1 ? rng.entre(12, 16) : rng.entre(6, 12);
  const topo = Math.min(99, Math.round(base + folga));
  if (c1) r[c1] = topo;
  // A segunda fica perto da primeira e sempre acima da força, para caber o resto abaixo dela.
  if (c2) r[c2] = Math.min(topo, Math.max(base + 2, topo - Math.round(rng.entre(0, 6))));
  for (const [a, v] of Object.entries(destaques) as [Atributo, number][])
    if (lista.includes(a)) r[a] = limitar(v);

  const marcados = new Set<Atributo>([
    ...caracteristicas,
    ...(Object.keys(destaques) as Atributo[]),
  ]);
  // Destaque abaixo da base é fraqueza (a velocidade de um volante lento): não vira teto do resto.
  const menorMarcado = Math.min(
    ...[...marcados].filter((a) => (r[a] ?? 100) >= base).map((a) => r[a] ?? 100),
    101,
  );
  let teto = marcados.size
    ? menorMarcado - (caracteristicas.length === 1 ? DISTANCIA_SEGUNDA_CARACTERISTICA + 1 : 1)
    : 100;
  // Força muito alta não cabe abaixo de uma característica só: aí o teto encosta nela.
  if (teto < base + 2) teto = Math.max(teto, menorMarcado - 1);
  if (teto < base) teto = 100;
  for (const a of lista) if (!marcados.has(a)) r[a] = Math.min(r[a] ?? 1, teto);
  // A idade vale até para as características (o veterano rápido já não é tão rápido); só os
  // destaques escritos à mão ficam como estão.
  const molde = p.molde ?? {};
  const efeitos: Atributos[] = [efeitoDaAltura(p.posicao, p.altura)];
  if (p.posicao !== "G") efeitos.push(efeitoDaIdade(p.idade));
  for (const efeito of efeitos)
    for (const [a, d] of Object.entries(efeito) as [Atributo, number][])
      if (d && r[a] !== undefined && destaques[a] === undefined && molde[a] === undefined)
        r[a] = limitar(r[a] + d);
  for (const [a, v] of Object.entries(molde) as [Atributo, number][])
    if (lista.includes(a) && !marcados.has(a)) r[a] = limitar(v);

  const atributos = ajustarParaForca(p.posicao, r, base, marcados, teto);
  return base === p.forca ? atributos : escalarAtributos(p.posicao, atributos, p.forca);
}

/** Muda a força mantendo o perfil: todos os atributos sobem ou descem na mesma proporção. */
export function escalarAtributos(
  posicao: Posicao,
  atributos: Atributos,
  novaForca: number,
): Atributos {
  const atual = forcaDosAtributos(posicao, atributos);
  if (atual === novaForca) return { ...atributos };
  const fator = novaForca / Math.max(1, atual);
  const r: Atributos = {};
  for (const a of atributosDaPosicao(posicao)) r[a] = limitar((atributos[a] ?? 1) * fator);
  // As características ficam paradas no acerto fino, para continuarem no topo.
  const fixos = new Set<Atributo>(caracteristicasDosAtributos(posicao, r));
  const ajustado = ajustarParaForca(posicao, r, novaForca, fixos);
  return forcaDosAtributos(posicao, ajustado) === novaForca
    ? ajustado
    : ajustarParaForca(posicao, ajustado, novaForca);
}
