/**
 * Especialidades: habilidades de situação que saem dos sub-atributos (nunca são selo). Cada uma tem
 * nota (média ponderada de 2 ou 3 sub-atributos, o primeiro é o principal) e três níveis: bronze,
 * prata e ouro. Regras em docs/DECISOES.md ("Sub-atributos e especialidades").
 */
import type { Detalhe, Detalhes } from "./detalhes";
import type { Posicao } from "./football";

export const ESPECIALIDADES = [
  "matador",
  "chuteColocado",
  "bomba",
  "finalizacaoDePrimeira",
  "cabeceador",
  "cobradorDeFalta",
  "penaltiFrio",
  "enfiada",
  "lancador",
  "tabela",
  "cruzamentoPreciso",
  "batedorDeEscanteio",
  "drible",
  "dominio",
  "protegeABola",
  "conducao",
  "explosao",
  "velocista",
  "incansavel",
  "trombador",
  "donoDaArea",
  "desarmador",
  "carrinhoPreciso",
  "interceptacao",
  "marcacaoImplacavel",
  "bloqueio",
  "paredao",
  "maosSeguras",
  "goleiroDeSaida",
  "pegadorDePenalti",
  "goleiroArmador",
] as const;
export type Especialidade = (typeof ESPECIALIDADES)[number];

/** 1 bronze, 2 prata, 3 ouro. */
export type NivelEspecialidade = 1 | 2 | 3;
export type Especialidades = Partial<Record<Especialidade, NivelEspecialidade>>;

export interface DadosEspecialidade {
  /** Nome na tela, em português (a tradução entra na 16e, como os nomes das funções). */
  nome: string;
  /** O que faz no jogo, para a ficha (17c). */
  efeito: string;
  /** Sub-atributos e pesos; o primeiro é o principal. */
  pede: readonly (readonly [Detalhe, number])[];
  /** Só de goleiro (true) ou só de linha (false). */
  goleiro: boolean;
  /** Especialidades do adversário que tiram o efeito desta, nível por nível. */
  anuladaPor: readonly Especialidade[];
}

const L = false;
const G = true;

export const DADOS_ESPECIALIDADE: Readonly<Record<Especialidade, DadosEspecialidade>> = {
  matador: {
    nome: "Matador",
    efeito: "Chute dentro da área mais no alvo e mais perigoso",
    pede: [
      ["finalizacao", 0.5],
      ["posicionamento", 0.3],
      ["frieza", 0.2],
    ],
    goleiro: L,
    anuladaPor: ["bloqueio", "paredao"],
  },
  chuteColocado: {
    nome: "Chute colocado",
    efeito: "Chute da entrada da área mais preciso",
    pede: [
      ["finalizacao", 0.45],
      ["efeito", 0.35],
      ["visao", 0.2],
    ],
    goleiro: L,
    anuladaPor: ["paredao"],
  },
  bomba: {
    nome: "Bomba",
    efeito: "Chute de fora da área mais forte, e arrisca mais de longe",
    pede: [
      ["forcaDoChute", 0.55],
      ["chuteLonge", 0.45],
    ],
    goleiro: L,
    anuladaPor: ["bloqueio", "maosSeguras"],
  },
  finalizacaoDePrimeira: {
    nome: "Finalização de primeira",
    efeito: "Chute logo depois do passe ou do cruzamento",
    pede: [
      ["voleio", 0.5],
      ["reacao", 0.3],
      ["finalizacao", 0.2],
    ],
    goleiro: L,
    anuladaPor: ["marcacaoImplacavel"],
  },
  cabeceador: {
    nome: "Cabeceador",
    efeito: "Cabeçada no alvo e disputa pelo alto no ataque",
    pede: [
      ["precisaoDeCabeca", 0.45],
      ["tempoDeBola", 0.35],
      ["impulsao", 0.2],
    ],
    goleiro: L,
    anuladaPor: ["donoDaArea", "goleiroDeSaida"],
  },
  cobradorDeFalta: {
    nome: "Cobrador de falta",
    efeito: "Falta direta mais perigosa",
    pede: [
      ["cobrancaDeFalta", 0.5],
      ["efeito", 0.3],
      ["forcaDoChute", 0.2],
    ],
    goleiro: L,
    anuladaPor: ["paredao"],
  },
  penaltiFrio: {
    nome: "Pênalti frio",
    efeito: "Pênalti e disputa de pênaltis",
    pede: [
      ["batidaDePenalti", 0.6],
      ["frieza", 0.4],
    ],
    goleiro: L,
    anuladaPor: ["pegadorDePenalti"],
  },
  enfiada: {
    nome: "Enfiada",
    efeito: "Passe em profundidade mais preciso, e tenta mais",
    pede: [
      ["visao", 0.5],
      ["passeCurto", 0.25],
      ["passeLongo", 0.25],
    ],
    goleiro: L,
    anuladaPor: ["interceptacao"],
  },
  lancador: {
    nome: "Lançador",
    efeito: "Lançamento e inversão de jogo",
    pede: [
      ["passeLongo", 0.55],
      ["visao", 0.3],
      ["forcaDoChute", 0.15],
    ],
    goleiro: L,
    anuladaPor: ["interceptacao"],
  },
  tabela: {
    nome: "Tabela",
    efeito: "Passe sob pressão",
    pede: [
      ["passeCurto", 0.5],
      ["controle", 0.25],
      ["reacao", 0.25],
    ],
    goleiro: L,
    anuladaPor: ["desarmador"],
  },
  cruzamentoPreciso: {
    nome: "Cruzamento preciso",
    efeito: "Cruzamento chega mais no alvo",
    pede: [
      ["cruzamento", 0.6],
      ["efeito", 0.4],
    ],
    goleiro: L,
    anuladaPor: ["donoDaArea"],
  },
  batedorDeEscanteio: {
    nome: "Batedor de escanteio",
    efeito: "Escanteio mais perigoso",
    pede: [
      ["cruzamento", 0.45],
      ["efeito", 0.35],
      ["visao", 0.2],
    ],
    goleiro: L,
    anuladaPor: ["donoDaArea"],
  },
  drible: {
    nome: "Drible",
    efeito: "Um contra um, e tenta mais",
    pede: [
      ["drible", 0.5],
      ["agilidade", 0.3],
      ["equilibrio", 0.2],
    ],
    goleiro: L,
    anuladaPor: ["marcacaoImplacavel", "carrinhoPreciso"],
  },
  dominio: {
    nome: "Domínio",
    efeito: "Recebe sob pressão e perde menos a bola",
    pede: [
      ["controle", 0.6],
      ["reacao", 0.4],
    ],
    goleiro: L,
    anuladaPor: ["desarmador"],
  },
  protegeABola: {
    nome: "Protege a bola",
    efeito: "Segura a bola contra o bote",
    pede: [
      ["forca", 0.4],
      ["equilibrio", 0.35],
      ["controle", 0.25],
    ],
    goleiro: L,
    anuladaPor: ["trombador"],
  },
  conducao: {
    nome: "Condução",
    efeito: "Corre com a bola perdendo pouca velocidade",
    pede: [
      ["pique", 0.4],
      ["drible", 0.35],
      ["aceleracao", 0.25],
    ],
    goleiro: L,
    anuladaPor: ["marcacaoImplacavel"],
  },
  explosao: {
    nome: "Explosão",
    efeito: "Arranque nos primeiros metros",
    pede: [
      ["aceleracao", 0.65],
      ["agilidade", 0.35],
    ],
    goleiro: L,
    anuladaPor: ["marcacaoImplacavel"],
  },
  velocista: {
    nome: "Velocista",
    efeito: "Velocidade máxima um pouco maior",
    pede: [
      ["pique", 0.65],
      ["aceleracao", 0.35],
    ],
    goleiro: L,
    anuladaPor: [],
  },
  incansavel: {
    nome: "Incansável",
    efeito: "Cansa menos no jogo e se recupera mais rápido",
    pede: [
      ["folego", 0.6],
      ["recuperacao", 0.4],
    ],
    goleiro: L,
    anuladaPor: [],
  },
  trombador: {
    nome: "Trombador",
    efeito: "Disputa de corpo",
    pede: [
      ["forca", 0.5],
      ["agressividade", 0.25],
      ["equilibrio", 0.25],
    ],
    goleiro: L,
    anuladaPor: ["protegeABola"],
  },
  donoDaArea: {
    nome: "Dono da área",
    efeito: "Disputa pelo alto na defesa",
    pede: [
      ["impulsao", 0.4],
      ["marcacao", 0.35],
      ["forca", 0.25],
    ],
    goleiro: L,
    anuladaPor: ["cabeceador"],
  },
  desarmador: {
    nome: "Desarmador",
    efeito: "Desarme em pé que acerta mais e faz menos falta",
    pede: [
      ["desarme", 0.5],
      ["forca", 0.25],
      ["reacao", 0.25],
    ],
    goleiro: L,
    anuladaPor: ["dominio", "tabela", "protegeABola"],
  },
  carrinhoPreciso: {
    nome: "Carrinho preciso",
    efeito: "Carrinho que acerta mais e faz menos falta",
    pede: [
      ["carrinho", 0.6],
      ["desarme", 0.4],
    ],
    goleiro: L,
    anuladaPor: ["drible"],
  },
  interceptacao: {
    nome: "Interceptação",
    efeito: "Corta passe e lançamento",
    pede: [
      ["interceptacao", 0.5],
      ["marcacao", 0.25],
      ["reacao", 0.25],
    ],
    goleiro: L,
    anuladaPor: ["enfiada", "lancador"],
  },
  marcacaoImplacavel: {
    nome: "Marcação implacável",
    efeito: "Um contra um na defesa",
    pede: [
      ["marcacao", 0.5],
      ["aceleracao", 0.25],
      ["agilidade", 0.25],
    ],
    goleiro: L,
    anuladaPor: ["drible", "explosao"],
  },
  bloqueio: {
    nome: "Bloqueio",
    efeito: "Bloqueia mais chutes",
    pede: [
      ["marcacao", 0.45],
      ["agressividade", 0.3],
      ["impulsao", 0.25],
    ],
    goleiro: L,
    anuladaPor: ["matador", "bomba"],
  },
  paredao: {
    nome: "Paredão",
    efeito: "Defesa difícil",
    pede: [
      ["reflexo", 0.55],
      ["elasticidade", 0.45],
    ],
    goleiro: G,
    anuladaPor: ["chuteColocado", "matador"],
  },
  maosSeguras: {
    nome: "Mãos seguras",
    efeito: "Segura mais a bola e dá menos rebote",
    pede: [
      ["encaixe", 0.6],
      ["colocacao", 0.4],
    ],
    goleiro: G,
    anuladaPor: ["bomba"],
  },
  goleiroDeSaida: {
    nome: "Goleiro de saída",
    efeito: "Fecha o um contra um e sai bem no cruzamento",
    pede: [
      ["saida", 0.6],
      ["colocacao", 0.4],
    ],
    goleiro: G,
    anuladaPor: ["cabeceador"],
  },
  pegadorDePenalti: {
    nome: "Pegador de pênalti",
    efeito: "Pênalti e disputa de pênaltis",
    pede: [
      ["penalti", 0.6],
      ["reflexo", 0.4],
    ],
    goleiro: G,
    anuladaPor: ["penaltiFrio"],
  },
  goleiroArmador: {
    nome: "Goleiro armador",
    efeito: "Reposição longa e precisa, que puxa o contra-ataque",
    pede: [
      ["reposicao", 0.75],
      ["frieza", 0.25],
    ],
    goleiro: G,
    anuladaPor: ["interceptacao"],
  },
};

/** Nota de corte de cada nível (índice 1 bronze, 2 prata, 3 ouro). */
export const CORTE_DO_NIVEL: readonly [number, number, number, number] = [0, 69, 81, 90];
/** Para perder um nível, a nota cai esta distância abaixo do corte (sem pisca-pisca). */
export const MARGEM_PARA_PERDER = 2;
/** O sub-atributo principal pode ficar até isto abaixo do corte. */
export const FOLGA_DO_PRINCIPAL = 4;
/** No máximo três especialidades em ouro por jogador. */
export const MAXIMO_DE_OUROS = 3;
/**
 * No máximo seis especialidades por jogador: ficam as de nota mais alta, as que marcam o estilo
 * dele. Sem o limite, o craque de atributos altos em tudo teria quase todas, e elas deixariam de
 * dizer alguma coisa (no FC, os melhores têm de 6 a 8 PlayStyles).
 */
export const MAXIMO_DE_ESPECIALIDADES = 6;

/** Especialidades possíveis na posição. */
export function especialidadesDaPosicao(posicao: Posicao): Especialidade[] {
  return ESPECIALIDADES.filter((e) => DADOS_ESPECIALIDADE[e].goleiro === (posicao === "G"));
}

/** Nota da especialidade (média ponderada dos sub-atributos que ela pede). */
export function notaDaEspecialidade(e: Especialidade, detalhes: Detalhes): number {
  let soma = 0;
  let pesos = 0;
  for (const [d, p] of DADOS_ESPECIALIDADE[e].pede) {
    soma += (detalhes[d] ?? 0) * p;
    pesos += p;
  }
  return pesos ? soma / pesos : 0;
}

/** Valor do sub-atributo principal. */
export function principalDaEspecialidade(e: Especialidade, detalhes: Detalhes): number {
  const [d] = DADOS_ESPECIALIDADE[e].pede[0] ?? [];
  return d ? (detalhes[d] ?? 0) : 0;
}

function nivelPela(nota: number, principal: number, folga: number): number {
  let n = 0;
  for (const k of [1, 2, 3] as const) {
    const corte = (CORTE_DO_NIVEL[k] ?? 999) - folga;
    if (nota >= corte && principal >= corte - FOLGA_DO_PRINCIPAL) n = k;
  }
  return n;
}

/**
 * Especialidades do jogador a partir dos sub-atributos de base. Com as anteriores, ganha o nível
 * só ao passar do corte e perde só ao cair `MARGEM_PARA_PERDER` abaixo dele. Ficam as seis de
 * nota mais alta, e o ouro nas três primeiras; as outras viram prata.
 */
export function especialidadesDosDetalhes(
  posicao: Posicao,
  detalhes: Detalhes,
  anteriores?: Especialidades,
): Especialidades {
  const niveis: { e: Especialidade; n: number; nota: number }[] = [];
  for (const e of especialidadesDaPosicao(posicao)) {
    const nota = notaDaEspecialidade(e, detalhes);
    const principal = principalDaEspecialidade(e, detalhes);
    let n = nivelPela(nota, principal, 0);
    const antes = anteriores?.[e] ?? 0;
    // Mantém o nível que tinha enquanto não cair abaixo da margem.
    if (antes > n) n = Math.max(n, Math.min(antes, nivelPela(nota, principal, MARGEM_PARA_PERDER)));
    if (n > 0) niveis.push({ e, n, nota });
  }
  niveis.sort((a, b) => b.nota - a.nota);
  const ficam = niveis.slice(0, MAXIMO_DE_ESPECIALIDADES);
  const ouros = ficam.filter((x) => x.n === 3);
  for (const x of ouros.slice(MAXIMO_DE_OUROS)) x.n = 2;
  const r: Especialidades = {};
  for (const x of ficam) r[x.e] = x.n as NivelEspecialidade;
  return r;
}

/** Quanto falta (na nota) para o próximo nível; undefined se já é ouro. */
export function faltaParaProximoNivel(
  e: Especialidade,
  detalhes: Detalhes,
  nivel: number,
): { nivel: NivelEspecialidade; nota: number; principal: number } | undefined {
  if (nivel >= 3) return undefined;
  const proximo = (nivel + 1) as NivelEspecialidade;
  const corte = CORTE_DO_NIVEL[proximo] ?? 999;
  return {
    nivel: proximo,
    nota: Math.max(0, Math.ceil(corte - notaDaEspecialidade(e, detalhes))),
    principal: Math.max(
      0,
      Math.ceil(corte - FOLGA_DO_PRINCIPAL - principalDaEspecialidade(e, detalhes)),
    ),
  };
}
