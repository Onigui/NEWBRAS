/**
 * Motor em tempo real (17p), etapa 2: a partida. Junta a física, as disputas, o movimento sem a
 * bola pela tática e a personalidade numa partida de 10 minutos de jogo de verdade (600 s em
 * passos de 0,1 s), que o relógio mostra como 90 minutos. Cada jogador decide na hora em que
 * precisa: quem está com a bola escolhe entre passar, conduzir, driblar, cruzar e chutar pelos
 * atributos, pela tática e pelo jeito dele; sem a bola, cada um vai para o seu lugar, pressiona,
 * corta o passe ou disputa.
 *
 * Etapa 3: bola parada e regras — pênalti, barreira, escanteio com gente na área, lateral com a
 * mão, tiro de meta, tiro livre indireto, vantagem, cartões e expulsão, cobrança rápida, bola ao
 * chão depois de lesão, os 8 segundos do goleiro (escanteio para o adversário), recuo que o
 * goleiro não pega com a mão, cabeceio e substituições na parada.
 *
 * Ainda fora do jogo: a calibração dos números é a etapa 4 e a troca é a etapa 5. Toda sorte
 * passa pelo `Rng` (mesma semente, mesma partida).
 */
import {
  DADOS_ESPECIALIDADE,
  detalhesDosAtributos,
  type Detalhes,
  type Especialidade,
  type Especialidades,
  type PapelEmCampo,
} from "@newbras/data";
import type { InstrucoesIndividuais } from "../partida/individuais";
import { comportamentoComIndividuais } from "./individuais";
import {
  CHANCE_HUMOR,
  EFEITO_HUMOR,
  type Desempate,
  type FormatoDoJogo,
  type Humor,
  MAPA_COLUNAS,
  MAPA_LINHAS,
  type JogadorPartida,
  type LadoCampo,
  type PasseGravado,
  type TimePartida,
} from "../partida/tipos";
import {
  CHANCE_DIA_ILUMINADO,
  EFEITO_DIA_ILUMINADO,
  ESP_POR_NIVEL,
  PUXADA_POR_NIVEL,
  VANTAGEM_MANDO,
  especialidadesDoJogador,
} from "../partida/motor";
import { papelNaVaga, vagasDaEscalacao } from "../partida/escalacao";
import { escalaDoFormato } from "../partida/formatos";
import { frieza, notaDeCobranca } from "../partida/cobrancas";
import { FORMACOES, type Formacao, type Vaga } from "../partida/formacoes";
import { casarVagas } from "../partida/previa";
import { COMPORTAMENTO, type Comportamento } from "../partida/funcoes";
import {
  type BatidaDeEscanteio,
  type EspecialComBola,
  type EspecialSemBola,
  normalizarTatica,
  type Instrucoes,
  perfilDasInstrucoes,
  type PerfilTatico,
  type Tatica,
} from "../partida/tatica";
import { Rng } from "../rng";
import {
  arrancada,
  cabeceioDividido,
  chanceDeVencer,
  conducao,
  desarme,
  dribleUmContraUm,
  impedido,
  organizacaoDaZaga,
  tempoDeReacao,
  type Valencias,
} from "./duelos";
import {
  ALCANCE_DE_ALTURA,
  bolaPeloAlto,
  interceptacao,
  cansar,
  corpoDoJogador,
  fatorDoCansaco,
  forcaDoPasseRasteiro,
  GRAVIDADE,
  moverBola,
  moverCorpo,
  PASSO,
  quemChegaPrimeiro,
  tempoAte,
  type Bola,
  type Corpo,
  type Ritmo,
  VELOCIDADE_DO_RITMO,
  type Vetor,
} from "./fisica";
import { alvoSemBola, COMPRIMENTO, LARGURA, ritmoAte, type Fase } from "./forma";
import {
  alcanceDaDefesa,
  caminhoDoChute,
  distanciaDaMao,
  gestoDaDefesa,
  ladoDaBarreira,
  lugarDoGoleiro,
  lugarDoGoleiroNaFalta,
  tempoDeReagir,
  tempoNoChao,
  type GestoDoGoleiro,
  type NotasDoGoleiro,
  type PlanoDeDefesa,
  type Voo,
} from "./goleiro";
import { personalidade, type Personalidade } from "./personalidade";

/** Segundos de jogo na tela por tempo (2 tempos de 5 minutos = 90 do relógio). */
export const SEGUNDOS_POR_TEMPO = 300;
/** Segundos de jogo de cada período, sem acréscimos: 45 minutos e, na prorrogação, 15. */
const SEGUNDOS_DO_PERIODO: Record<1 | 2 | 3 | 4, number> = { 1: 300, 2: 300, 3: 100, 4: 100 };
/** Minuto do relógio em que cada período começa. */
const MINUTO_INICIAL: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 45, 3: 90, 4: 105, 5: 120 };
/** O relógio corre nove vezes mais rápido que a ação (10 minutos valem 90). */
export const RELOGIO = 9;
const MEIO_X = COMPRIMENTO / 2;
const MEIO_Y = LARGURA / 2;
/** O gol: traves em y = 34 ± 3,66, travessão a 2,44 m. */
const MEIA_BOCA = 3.66;
const TRAVESSAO = 2.44;
/** Substituições por time (regra atual). */
export const MAX_TROCAS = 5;
/** Quanto tempo quem sofreu a falta fica no chão (segundos de jogo). */
const TEMPO_NO_CHAO = 2;
/**
 * O perfil tático de cada conjunto de instruções, guardado fora da partida (a previsão copia a
 * partida inteira, e um cache dentro dela quebrava a cópia).
 */
const PERFIS = new WeakMap<Instrucoes, PerfilTatico>();
/** Quanto o adversário se afasta do goleiro que está com a bola nas mãos (metros). */
const LONGE_DO_GOLEIRO = 6;

export type TipoDeCobranca =
  "saida" | "lateral" | "escanteio" | "meta" | "falta" | "indireto" | "penalti" | "bola-ao-chao";

/** O que cada jogador fez na partida (para as notas e a tela depois do jogo). */
export interface FeitosDoJogador {
  gols: number;
  golsContra: number;
  assistencias: number;
  chutes: number;
  chutesNoGol: number;
  passes: number;
  passesCertos: number;
  passesDecisivos: number;
  dribles: number;
  desarmes: number;
  interceptacoes: number;
  faltas: number;
  faltasSofridas: number;
  defesas: number;
  golsSofridos: number;
  /** Metros percorridos. */
  distancia: number;
  /** Segundos do relógio (desde o começo) em que entrou e saiu (null = ainda em campo). */
  entrouEm: number;
  saiuEm: number | null;
}

const feitosVazios = (entrouEm: number): FeitosDoJogador => ({
  gols: 0,
  golsContra: 0,
  assistencias: 0,
  chutes: 0,
  chutesNoGol: 0,
  passes: 0,
  passesCertos: 0,
  passesDecisivos: 0,
  dribles: 0,
  desarmes: 0,
  interceptacoes: 0,
  faltas: 0,
  faltasSofridas: 0,
  defesas: 0,
  golsSofridos: 0,
  distancia: 0,
  entrouEm,
  saiuEm: null,
});

/** Chance de gol do chute (xG): distância, ângulo do gol visto de onde sai e o tipo. */
export function xgDoChute(q: Vetor, tipo: "jogo" | "falta" | "cabeca" | "penalti"): number {
  if (tipo === "penalti") return 0.76;
  const dx = Math.max(0.5, COMPRIMENTO - q.x);
  const dy = Math.abs(q.y - MEIO_Y);
  let angulo = Math.atan2(2 * MEIA_BOCA * dx, dx * dx + dy * dy - MEIA_BOCA * MEIA_BOCA);
  if (angulo < 0) angulo += Math.PI;
  let v = 1 / (1 + Math.exp(-(-2.3 + 2.4 * angulo - 0.045 * Math.hypot(dx, dy))));
  if (tipo === "cabeca") v *= 0.6;
  if (tipo === "falta") v = Math.min(v, 0.08);
  return Math.round(Math.max(0.01, Math.min(0.95, v)) * 1000) / 1000;
}

export interface Jogador {
  id: string;
  /** Os dados do jogador (para mudar de vaga e de função durante o jogo). */
  dados: JogadorPartida;
  feitos: FeitosDoJogador;
  nome: string;
  lado: LadoCampo;
  /** Índice na lista de 22 (casa de 0 a 10, fora de 11 a 21). */
  i: number;
  goleiro: boolean;
  posicao: JogadorPartida["posicao"];
  vaga: Vaga;
  papel: PapelEmCampo;
  /** Como joga: a função com as instruções individuais por cima. */
  comp: Comportamento;
  /** Instruções individuais do técnico (até 3). */
  ind: InstrucoesIndividuais;
  /** Especialidades com o nível (1 bronze, 2 prata, 3 ouro). */
  esp: Especialidades;
  v: Valencias;
  /** Outros sub-atributos usados nas decisões (passe, chute, goleiro). */
  d: Detalhes;
  p: Personalidade;
  corpo: Corpo;
  folego: number;
  recuperacao: number;
  /** Até quando fica sem conseguir agir (depois de perder uma disputa, de cair). */
  atordoadoAte: number;
  amarelos: number;
  expulso: boolean;
  lesionado: boolean;
  /** Humor do dia (visível) e o raro dia iluminado (escondido). */
  humor: Humor;
  iluminado: boolean;
  /**
   * Confiança do momento, de -1 a 1: sobe com o drible que dá certo, o gol e a defesa; desce com
   * a bola perdida e o chute torto; volta devagar para zero.
   */
  confianca: number;
  /** Para onde vai e a que velocidade (m/s), já firmes: a cabeça não muda dez vezes por segundo. */
  rumo: Vetor | null;
  passada: number;
  /** O goleiro no ar ou no chão, depois de se jogar (null quando está de pé). */
  voo: Voo | null;
}

/** O que o jogador faz na bola (só para a tela: não muda a partida). */
export type TipoDeGesto =
  | GestoDoGoleiro
  | "passe"
  | "chute"
  | "lateral"
  | "cabeceio"
  | "disputa"
  | "dominio"
  | "desarme"
  | "carrinho"
  | "desarmado"
  /** Sofreu a falta: cai (com `ate`, quando levanta) ou só desequilibra, na vantagem. */
  | "derrubado"
  | "drible"
  | "driblado"
  | "bloqueio"
  | "barreira"
  | "reposicao"
  | "chutao";

/**
 * Um gesto com a hora exata do toque na bola e o ponto em que ela está. A tela começa a animação
 * antes, para o pé, a cabeça ou a mão chegar na bola nesse instante.
 */
export interface GestoTR {
  /** Ordem de saída (a tela sabe quais já viu). */
  n: number;
  tipo: TipoDeGesto;
  i: number;
  /** Quando toca na bola (segundos da partida). */
  t: number;
  /** A bola nesse instante. */
  x: number;
  y: number;
  z: number;
  /** Para onde a bola vai (o corpo olha para lá). */
  para?: Vetor;
  /** O adversário da disputa. */
  outro?: number;
  /** No goleiro: quando sai do lugar, até quando fica no chão, para que lado foi e se tocou na bola. */
  desde?: number;
  ate?: number;
  lado?: -1 | 0 | 1;
  toca?: boolean;
  /** Ficou com a bola nas mãos. */
  segura?: boolean;
}

export type TipoDeEventoTR =
  | "inicio"
  | "gol"
  | "gol-contra"
  | "chute-fora"
  | "chute-trave"
  | "bloqueio"
  | "penalti-perdido"
  | "acrescimo"
  | "reinicio"
  | "fim-tempo-normal"
  | "inicio-prorrogacao"
  | "disputa-penaltis"
  | "chute"
  | "defesa"
  | "fora"
  | "falta"
  | "impedimento"
  | "escanteio"
  | "lateral"
  | "tiro-de-meta"
  | "desarme"
  | "drible"
  | "penalti"
  | "cartao-amarelo"
  | "cartao-vermelho"
  | "vantagem"
  | "lesao"
  | "bola-ao-chao"
  | "oito-segundos"
  | "substituicao"
  | "intervalo"
  | "fim";

export interface EventoTR {
  /** Segundo de jogo (0 a 600, mais acréscimos e prorrogação) e minuto do relógio. */
  t: number;
  minuto: number;
  /** Período (1 e 2; 3 e 4 na prorrogação; 5 na disputa de pênaltis). */
  periodo: 1 | 2 | 3 | 4 | 5;
  /** Segundos do relógio desde o começo do período. */
  segundo: number;
  /** Minuto de acréscimo, quando o lance foi depois do tempo regulamentar. */
  acrescimo?: number;
  tipo: TipoDeEventoTR;
  lado: LadoCampo;
  jogador?: string;
  /** Na substituição: quem entra (`jogador` é quem sai). */
  entra?: string;
  /** Segundo jogador: quem deu a assistência, quem sofreu a falta, o goleiro que defendeu. */
  outro?: string;
  /** Onde foi o lance (o chute sai daqui). */
  x?: number;
  y?: number;
  /** Chance de gol do chute (xG); nos acréscimos, os minutos; na disputa, 1 = convertido. */
  valor?: number;
  /** Onde a bola do chute terminou. */
  destino?: { x: number; y: number };
  penalti?: boolean;
  /** Placar logo depois do lance. */
  placar?: readonly [number, number];
  /** A especialidade que decidiu o lance (gol, trave, defesa, bloqueio, pênalti perdido). */
  especialidade?: { jogador: string; nome: Especialidade; nivel: number };
}

export interface EstatisticasTR {
  gols: number;
  chutes: number;
  chutesNoGol: number;
  passes: number;
  passesCertos: number;
  /** Cruzamentos à parte dos passes (como nas estatísticas de verdade). */
  cruzamentos: number;
  cruzamentosCertos: number;
  faltas: number;
  escanteios: number;
  impedimentos: number;
  desarmes: number;
  dribles: number;
  amarelos: number;
  vermelhos: number;
  penaltis: number;
  /** Chance de gol somada dos chutes (xG). */
  xg: number;
  /** Dribles tentados (os certos ficam em `dribles`). */
  driblesTentados: number;
  interceptacoes: number;
  defesas: number;
  substituicoes: number;
  /** Bolas roubadas no campo do adversário. */
  recuperacoesNoAtaque: number;
  /** Soma e contagem da altura da linha de zagueiros e laterais (para a média). */
  linhaSoma: number;
  linhaVezes: number;
  /** Segundos com a bola. */
  posse: number;
}

const estatisticasVazias = (): EstatisticasTR => ({
  gols: 0,
  chutes: 0,
  chutesNoGol: 0,
  passes: 0,
  passesCertos: 0,
  cruzamentos: 0,
  cruzamentosCertos: 0,
  faltas: 0,
  escanteios: 0,
  impedimentos: 0,
  desarmes: 0,
  dribles: 0,
  amarelos: 0,
  vermelhos: 0,
  penaltis: 0,
  xg: 0,
  driblesTentados: 0,
  interceptacoes: 0,
  defesas: 0,
  substituicoes: 0,
  recuperacoesNoAtaque: 0,
  linhaSoma: 0,
  linhaVezes: 0,
  posse: 0,
});

/** O que a tela precisa a cada passo. */
export interface QuadroTR {
  t: number;
  minuto: number;
  periodo: 1 | 2 | 3 | 4 | 5;
  acrescimo?: number;
  /** x e y de cada um dos 22, na ordem dos índices. */
  posicoes: number[];
  bola: [number, number, number];
  dono: number | null;
  placar: [number, number];
  /** Quem está em campo (o expulso sai). */
  emCampo: boolean[];
  /** O goleiro está com a bola nas mãos. */
  maos: boolean;
  /** Quem está na barreira, com a falta armada. */
  barreira?: number[];
}

/** Quanto rende quem joga machucado (técnica, marcação e passada), como no motor de lances. */
const NO_SACRIFICIO = 0.6;

/** Quem vai para onde na bola parada. */
interface Arranjo {
  /** Escanteio e falta cruzada: quem sobe para cabecear (3 a 6). */
  cabeceadores: Jogador[];
  /** Marcação individual: o marcador k fica com o cabeceador k. */
  marcadores: Jogador[];
  /** Marcação por zona: cada um num lugar fixo (`zonaLugar`). */
  zona: Jogador[];
  zonaLugar: number[];
  barreira: Jogador[];
  /** Batida curta: quem vem buscar perto da bandeira. */
  curto: Jogador[];
  /** Na entrada da área esperando o rebote. */
  rebote: Jogador[];
  /** Guardando o contra-ataque. */
  atras: Jogador[];
  /** Da defesa, quem fica na frente para o contra-ataque (0 a 2). */
  naFrente: Jogador[];
  /** Na falta cruzada, todo mundo uns metros mais longe do gol. */
  recuo: number;
}

function arranjoVazio(): Arranjo {
  return {
    cabeceadores: [],
    marcadores: [],
    zona: [],
    zonaLugar: [],
    barreira: [],
    curto: [],
    rebote: [],
    atras: [],
    naFrente: [],
    recuo: 0,
  };
}

interface Time {
  lado: LadoCampo;
  jogadores: Jogador[];
  inst: Instrucoes;
  /** A tática inteira: instruções, especiais, bola parada e formação sem a bola. */
  tatica: Tatica;
  /** As vagas de cada um na formação sem a bola (refeitas quando a formação muda). */
  semBola: { chave: string; vagas: Map<number, Vaga> } | null;
  /** Quando foi a última falta tática (no máximo uma a cada 8 minutos de relógio). */
  ultimaFaltaTatica: number;
  est: EstatisticasTR;
  reservas: JogadorPartida[];
  /** O dia do time: dia (escondido), mando, moral e ajuste. */
  forma: number;
  /** O grito do técnico valendo: multiplica o rendimento e as faltas. */
  grito: { fator: number; faltas: number } | null;
  /** Cobradores escolhidos pelo técnico (o primeiro em campo bate). */
  cobradores: TimePartida["cobradores"];
  /** Marcação individual: o nosso `marcador` segue o `alvo` deles sem a bola. */
  marcacao: { alvo: string; marcador: string } | null;
  /** Instruções individuais de todo o elenco (quem entra já vem com as dele). */
  individuais: Record<string, InstrucoesIndividuais>;
  trocas: number;
  pedidas: { sai: string; entra: string }[];
}

export interface OpcoesTempoReal {
  semente: string;
  casa: TimePartida;
  fora: TimePartida;
  /** Times que trocam sozinhos (cansados e lesionados), como o computador. */
  trocasAutomaticas?: LadoCampo[];
  /** Campo neutro: ninguém tem a vantagem de jogar em casa. */
  neutro?: boolean;
  /** Mata-mata: pênaltis direto ou prorrogação e depois pênaltis, se empatar. */
  desempate?: Desempate;
  /** Jogo de volta: gols da ida, na ordem [casa, fora] deste jogo. */
  agregado?: readonly [number, number];
  /** Guarda o mapa de calor de cada jogador e os passes do jogo (não muda o resultado). */
  gravarMapas?: boolean;
  /** Coletivo em campo reduzido (5 contra 5, 8 contra 8...): medidas, impedimento e tempo. */
  formato?: FormatoDoJogo;
}

/**
 * O dia de cada jogador, como no motor de lances: o humor (o dia ruim pesa mais do que o dia bom
 * ajuda), o raro dia iluminado (escondido) e, para o time todo, o dia do time (±6%, escondido), o
 * mando de campo e a moral. Multiplica as notas, sem aproximá-las de uma média: o craque continua
 * craque, e num dia bom pode decidir o jogo sozinho.
 */
function aplicarDia(d: Detalhes, fator: number): Detalhes {
  const r: Record<string, number> = {};
  for (const [k, n] of Object.entries(d as Record<string, number>))
    r[k] = typeof n === "number" ? Math.max(1, Math.min(100, n * fator)) : n;
  return r as Detalhes;
}

/**
 * Nível da especialidade no lance (0 a 3): o do jogador menos o da melhor especialidade do
 * adversário direto que anula esta (a mesma regra do motor de lances).
 */
export function nivelDaEspecialidade(
  meu: Especialidades,
  e: Especialidade,
  contra?: Especialidades,
): number {
  const n = meu[e] ?? 0;
  if (!n) return 0;
  let tira = 0;
  if (contra)
    for (const x of DADOS_ESPECIALIDADE[e].anuladaPor) tira = Math.max(tira, contra[x] ?? 0);
  return Math.max(0, n - tira);
}

/** Quanto a confiança do momento (de -1 a 1) muda o que o jogador tenta (±10%). */
const EFEITO_DA_CONFIANCA = 0.1;

/**
 * Os ajustes da calibração (etapa 4), todos num lugar: com eles, uma partida de 10 minutos entre
 * times iguais tem os números de um jogo de verdade (gols, chutes, faltas, escanteios,
 * impedimentos e cartões).
 */
export const CALIBRAGEM = {
  /** Multiplica a vontade de chutar de quem está em posição. */
  chute: 2.0,
  /** Multiplica o erro de pontaria. */
  erroDoChute: 1.75,
  /**
   * Chance de falta (puxão, calço) a mais quando o bote chega junto e não ganha (0,8 desde o bote
   * único sobre quem tem a bola, que tirou umas quatro faltas por jogo).
   */
  faltaNoBote: 0.8,
  /** Multiplica a procura pela bola em profundidade. */
  profundidade: 0.18,
  /** Quantos metros além da linha o passador sem visão ainda acha que está em condição. */
  leituraDoPassador: 4,
  /** Chance de o cruzamento ser travado por quem está colado. */
  cruzamentoTravado: 0.45,
  /** Chance de o defensor cortar, na própria área, o passe do adversário. */
  corteNaArea: 0.8,
  /** Multiplica o erro do passe. */
  erroDoPasse: 0.5,
  /** Chance de cruzar de quem chega pelo lado no último terço com gente na área. */
  cruzamento: 0.9,
  /** Folga (s) com que o companheiro precisa chegar antes do adversário para o passe sair. */
  folgaDoPasse: 0.75,
  /** Quanto vale, no último terço, o passe para quem está aberto. */
  abrirOJogo: 0.35,
  /** Chance de o chute bloqueado ir para escanteio. */
  escanteioNoBloqueio: 0.85,
  /** Chance de a bola espalmada pelo goleiro ir para escanteio. */
  escanteioNaEspalmada: 0.85,
  /** Chance de o corte de cabeça perto da linha de fundo desviar para escanteio. */
  escanteioNoCorte: 0.85,
  /** Facilidade de dominar a bola (somada à disputa entre controle e força da bola). */
  dominio: 2,
  /** Quanto o passe em profundidade é evitado por quem não gosta de arriscar. */
  riscoDaProfundidade: 0.08,
  /** Multiplica a chance de o goleiro encaixar (o resto ele espalma). */
  encaixe: 0.85,
  /** Chance de a bola desarmada perto da própria linha de fundo sair para escanteio. */
  escanteioNoDesarme: 0.75,
  /** Segundos de vantagem de quem corre na bola em profundidade (sai antes, a zaga reage). */
  largadaNaProfundidade: 0.7,
  /** Multiplica o alcance do mergulho do goleiro. */
  mergulho: 0.88,
  /** Alcance do goleiro parado (m), antes da colocação. */
  bracoDoGoleiro: 0.75,
  /**
   * Firmeza das mãos quando o goleiro chega na bola (base da disputa). Com o goleiro que se joga
   * (23/12), quem decide é se ele chega: 1,6 dá uns 2,8 gols por jogo, com uns 20% de aproveitamento
   * dentro da área e 8% de longe.
   */
  defesa: 1.6,
  /** Chance de o chute resvalar em quem estava no caminho e não travou. */
  desvio: 0.5,
  /** Chance de, na própria área, o defensor tirar o pé e não fazer a falta. */
  cuidadoNaArea: 0.3,
  /** Chance de o juiz dar vermelho (e não amarelo) na chance clara de gol impedida. */
  vermelhoNaChanceClara: 0.45,
  /** Quanto o time procura, no ataque, os seus melhores jogadores (o craque pede a bola). */
  procurarOCraque: 0.4,
  /** Quanto quem lê mal o jogo erra ao achar o passe livre (s, por ponto de visão que falta). */
  leituraDoPasse: 1.4,
  /** Distância (m) de onde quem marca já tenta o bote. */
  alcanceDoBote: 1.6,
};

/** O arremesso: a bola sai das mãos, por cima da cabeça, e cai no ponto depois de `tempo`. */
function bolaDasMaos(de: Vetor, para: Vetor, tempo: number): Bola {
  const b = bolaPeloAlto(de, para, tempo);
  return { ...b, z: 1.9, vz: b.vz - 1.9 / tempo };
}

const nota = (d: Detalhes, k: string, padrao = 50) => (d as Record<string, number>)[k] ?? padrao;

function valencias(d: Detalhes): Valencias {
  const n = (k: string) => nota(d, k);
  return {
    aceleracao: n("aceleracao"),
    pique: n("pique"),
    forca: n("forca"),
    impulsao: n("impulsao"),
    agressividade: n("agressividade"),
    drible: n("drible"),
    controle: n("controle"),
    agilidade: n("agilidade"),
    equilibrio: n("equilibrio"),
    desarme: n("desarme"),
    carrinho: n("carrinho"),
    marcacao: n("marcacao"),
    interceptacao: n("interceptacao"),
    reacao: n("reacao"),
    precisaoDeCabeca: n("precisaoDeCabeca"),
    tempoDeBola: n("tempoDeBola"),
  };
}

/** Uma partida do motor em tempo real. */
export class PartidaTempoReal {
  readonly rng: Rng;
  readonly times: Record<LadoCampo, Time>;
  readonly todos: Jogador[] = [];
  /** Quem saiu de campo numa troca (para as estatísticas de quem jogou). */
  readonly saidos: Jogador[] = [];
  readonly eventos: EventoTR[] = [];
  bola: Bola = { x: MEIO_X, y: MEIO_Y, z: 0, vx: 0, vy: 0, vz: 0, efeito: 0 };
  /** Segundo de jogo (0 a 600). */
  t = 0;
  periodo: 1 | 2 | 3 | 4 | 5 = 1;
  /** Segundo de jogo em que o período atual começou. */
  private inicioDoPeriodo = 0;
  /** Minutos de acréscimo do período, dados no fim do tempo regulamentar. */
  acrescimo: number | null = null;
  /** Placar da disputa de pênaltis, se houve. */
  penaltis: [number, number] | null = null;
  private readonly desempate: Desempate;
  /** Coletivo: o formato e quantos metros de verdade vale um metro do quadro. */
  readonly formato: FormatoDoJogo | null;
  readonly escala: number;
  /** Jogadores de cada time (11, ou 5 e 8 no coletivo). */
  readonly porTime: number;
  private readonly agregado: readonly [number, number];
  placar: [number, number] = [0, 0];
  /** Quem está com a bola no pé (índice) ou null com a bola solta/viajando. */
  dono: number | null = null;
  /** Último time a tocar (para lateral, escanteio e tiro de meta) e quem tocou por último. */
  ultimoToque: LadoCampo = "casa";
  ultimoJogador: number | null = null;
  /** Time com a posse (a bola pode estar viajando num passe dele). */
  posse: LadoCampo = "casa";
  /** Até quando a bola fica parada (reinício). */
  private paradaAte = 0;
  /** A cobrança que vai sair quando a parada terminar. */
  cobranca: { tipo: TipoDeCobranca; lado: LadoCampo; ponto: Vetor; cobrador: number } | null = null;
  /** O cobrador vai andando até a bola (antes aparecia nela de uma vez): onde ele para e desde quando. */
  private ateABola: { lugar: Vetor; desde: number } | null = null;
  /** Quem vai para onde na bola parada (escanteio, falta cruzada e barreira). */
  private arranjo: Arranjo = arranjoVazio();
  /** Quem tocou curto e saiu para receber de volta (a tabela): até quando e para onde. */
  private tabelas = new Map<number, { ate: number; alvo: Vetor }>();
  /** Depois do gol: até quando a comemoração vai e quem sofreu (sai jogando). */
  private posGol: { ate: number; sofreu: LadoCampo } | null = null;
  /** Quando a bola parada foi armada (a espera pelo arranjo tem limite). */
  private armadaEm = 0;
  /** Desde quando o goleiro está com a bola nas mãos (os 8 segundos). */
  maosDesde: number | null = null;
  /** Lateral, tiro de meta e escanteio não têm impedimento. */
  private semImpedimento = false;
  /** Cartões da vantagem, mostrados na próxima parada. */
  private cartoesPendentes: { j: Jogador; tipo: "amarelo" | "vermelho" }[] = [];
  /** Quando entram as substituições pedidas (1 s depois de a bola parar). */
  private trocasEm: number | null = null;
  private readonly trocasAutomaticas: Set<LadoCampo>;
  /** Substituições permitidas por time. */
  maxTrocas = MAX_TROCAS;

  /** Liga ou desliga as trocas automáticas (lesionados e cansados) de um time. */
  trocarSozinho(lado: LadoCampo, sim: boolean): void {
    if (sim) this.trocasAutomaticas.add(lado);
    else this.trocasAutomaticas.delete(lado);
  }
  /** O pênalti batido: se o goleiro defende e para onde ele pula. */
  private penalti: { defende: boolean; mergulho: Vetor } | null = null;
  /** A defesa do chute em andamento. */
  private defesa: PlanoDeDefesa | null = null;
  /** O goleiro que saiu do gol para buscar o cruzamento: onde e até quando. */
  private saiuNoCruzamento: { g: number; ponto: Vetor; ate: number } | null = null;
  /** Quanto do passo a bola ainda anda (o toque no meio do passo). */
  private restoDoPasso: number | null = null;
  /** A bola que saiu de campo, só para a tela: rola até as placas antes de aparecer na cobrança. */
  private saindo: { bola: Bola; ate: number } | null = null;
  /** Os gestos dos últimos segundos (para a tela). */
  gestos: GestoTR[] = [];
  private numeroDoGesto = 0;

  private gesto(j: Jogador, tipo: TipoDeGesto, extra: Partial<GestoTR> = {}): GestoTR {
    if (this.gestos.length > 120) this.gestos.splice(0, 60);
    const b = this.bola;
    const g: GestoTR = {
      n: this.numeroDoGesto++,
      tipo,
      i: j.i,
      t: this.t,
      x: b.x,
      y: b.y,
      z: b.z,
      ...extra,
    };
    this.gestos.push(g);
    return g;
  }

  /** Passe em andamento: para quem (para o impedimento e a estatística). */
  private passe: {
    de: number;
    para: number;
    cruzamento?: boolean;
    /** Bola nas costas da zaga: quem corre para ela tenta dominar na corrida. */
    profundidade?: boolean;
  } | null = null;
  /** Até quando quem tem a bola não sofre outro bote (um bote por vez). */
  private boteNoDonoAte = 0;
  /** Quando o dono decide de novo. */
  private decideEm = 0;
  /** Quando cada defensor pode tentar outro desarme. */
  private proximoBote = new Map<number, number>();
  /** Da última vez que a posse mudou (transição: quem precisa chegar vai no pique). */
  private posseMudouEm = 0;
  terminada = false;
  /** Contagens internas para a calibração (etapa 4): tipos de passe, impedimentos, gols. */
  contagens: Record<string, number> = {};
  private d(k: string): void {
    this.contagens[k] = (this.contagens[k] ?? 0) + 1;
  }

  /** Sorteio do dia de cada um, à parte, para não mexer no resto da partida. */
  private readonly rngDoDia: Rng;
  /** Sorteio da lesão muscular (do cansaço), também à parte. */
  private readonly rngDoCorpo: Rng;
  private readonly neutro: boolean;

  constructor(opcoes: OpcoesTempoReal) {
    this.rng = new Rng(`tr:${opcoes.semente}`);
    this.rngDoDia = new Rng(`tr:${opcoes.semente}:dia`);
    this.rngDoCorpo = new Rng(`tr:${opcoes.semente}:corpo`);
    this.neutro = !!opcoes.neutro;
    this.desempate = opcoes.desempate ?? "nenhum";
    this.formato = opcoes.formato ?? null;
    this.escala = this.formato ? escalaDoFormato(this.formato) : 1;
    this.porTime = vagasDaEscalacao(opcoes.casa.escalacao).length;
    this.agregado = opcoes.agregado ?? [0, 0];
    if (opcoes.gravarMapas) {
      this.calor = {};
      this.passesGravados = [];
    }
    this.trocasAutomaticas = new Set(opcoes.trocasAutomaticas ?? []);
    this.times = {
      casa: this.montar("casa", opcoes.casa),
      fora: this.montar("fora", opcoes.fora),
    };
    this.todos.push(...this.times.casa.jogadores, ...this.times.fora.jogadores);
    this.evento("inicio", "casa");
    this.saidaDeBola("casa");
  }

  private montar(lado: LadoCampo, dados: TimePartida): Time {
    const dia = 1 + Math.max(-0.12, Math.min(0.12, this.rngDoDia.normal(0, 0.06)));
    const mando = lado === "casa" && !this.neutro ? 1 + VANTAGEM_MANDO : 1;
    const moral = 1 + ((Math.max(0, Math.min(100, dados.moral ?? 50)) - 50) / 50) * 0.03;
    const forma = dia * mando * moral * (dados.ajuste ?? 1);
    const vagas = vagasDaEscalacao(dados.escalacao);
    const tatica = normalizarTatica(dados.tatica);
    const porId = new Map(dados.jogadores.map((j) => [j.id, j]));
    const jogadores: Jogador[] = [];
    dados.escalacao.titulares.forEach((id, k) => {
      const j = porId.get(id);
      const vaga = vagas[k];
      if (!j || !vaga) return;
      jogadores.push(
        this.criar(
          j,
          vaga,
          lado,
          k,
          dados.escalacao.papeis?.[k] ?? null,
          forma,
          dados.individuais?.[j.id],
        ),
      );
    });
    return {
      lado,
      jogadores,
      inst: tatica.instrucoes,
      tatica,
      semBola: null,
      ultimaFaltaTatica: -Infinity,
      est: estatisticasVazias(),
      reservas: dados.escalacao.reservas.flatMap((id) => {
        const j = porId.get(id);
        return j ? [j] : [];
      }),
      forma,
      grito: null,
      cobradores: dados.cobradores,
      marcacao: dados.marcacaoIndividual ?? null,
      individuais: { ...(dados.individuais ?? {}) },
      trocas: 0,
      pedidas: [],
    };
  }

  private criar(
    j: JogadorPartida,
    vaga: Vaga,
    lado: LadoCampo,
    k: number,
    escolhido: PapelEmCampo | null,
    formaDoTime: number,
    ind: InstrucoesIndividuais = {},
  ): Jogador {
    const humores = Object.entries(CHANCE_HUMOR) as [Humor, number][];
    const humor = j.humor ?? this.rngDoDia.weighted(humores, ([, p]) => p)[0];
    const iluminado = this.rngDoDia.chance(CHANCE_DIA_ILUMINADO);
    const fator =
      formaDoTime * (1 + EFEITO_HUMOR[humor]) * (iluminado ? 1 + EFEITO_DIA_ILUMINADO : 1);
    const base = detalhesDosAtributos(
      j.id,
      j.posicao,
      j.atributos,
      undefined,
      undefined,
      j.detalhes ?? {},
    );
    // A frieza e as notas de cobrança (cravadas na ficha ou calculadas, como no motor de lances).
    const d = aplicarDia(
      {
        ...base,
        frieza: base.frieza ?? j.frieza ?? frieza(j.id),
        cobrancaDeFalta: base.cobrancaDeFalta ?? notaDeCobranca(j, "faltas"),
        batidaDePenalti: base.batidaDePenalti ?? notaDeCobranca(j, "penaltis"),
      },
      fator,
    );
    const v = valencias(d);
    const papel = papelNaVaga(j, vaga, escolhido);
    const esp = j.especialidades ?? especialidadesDoJogador(j);
    // Especialidades do corpo: o velocista corre um pouco mais, a explosão arranca melhor.
    const corpo = corpoDoJogador({ x: MEIO_X, y: MEIO_Y }, v.pique, v.aceleracao);
    // No coletivo, a velocidade fica em metros do quadro (campo menor, a corrida vale mais).
    corpo.maxima *= (1 + ESP_POR_NIVEL * (esp.velocista ?? 0)) / this.escala;
    corpo.aceleracao *= (1 + 2 * ESP_POR_NIVEL * (esp.explosao ?? 0)) / this.escala;
    return {
      id: j.id,
      dados: j,
      feitos: feitosVazios(Math.round(this.t * RELOGIO)),
      nome: j.nome,
      lado,
      i: (lado === "casa" ? 0 : this.porTime) + k,
      goleiro: vaga.posicao === "G",
      posicao: j.posicao,
      vaga,
      papel,
      comp: comportamentoComIndividuais(COMPORTAMENTO[papel.funcao], ind),
      ind,
      esp,
      v,
      d,
      p: personalidade(j.id, {
        drible: v.drible,
        agilidade: v.agilidade,
        finalizacao: nota(d, "finalizacao"),
        chuteLonge: nota(d, "chuteLonge"),
        visao: nota(d, "visao"),
        passeLongo: nota(d, "passeLongo"),
        marcacao: v.marcacao,
        folego: nota(d, "folego"),
        pique: v.pique,
        posicionamento: nota(d, "posicionamento"),
        reacao: v.reacao,
      }),
      corpo: { ...corpo, energia: (j.condicao ?? 100) / 100 },
      // O incansável gasta menos e se recupera mais rápido.
      folego: Math.min(100, nota(d, "folego") * (1 + 2 * ESP_POR_NIVEL * (esp.incansavel ?? 0))),
      recuperacao: Math.min(
        100,
        nota(d, "recuperacao") * (1 + 2 * ESP_POR_NIVEL * (esp.incansavel ?? 0)),
      ),
      atordoadoAte: 0,
      amarelos: 0,
      expulso: false,
      lesionado: false,
      humor,
      iluminado,
      confianca: 0,
      rumo: null,
      passada: 0,
      voo: null,
    };
  }

  /** Põe o jogador numa vaga, com a função que cabe nela e as instruções individuais. */
  definirPapel(j: Jogador, vaga: Vaga, escolhido: PapelEmCampo | null): void {
    j.vaga = vaga;
    j.papel = papelNaVaga(j.dados, vaga, escolhido);
    j.comp = comportamentoComIndividuais(COMPORTAMENTO[j.papel.funcao], j.ind);
    j.goleiro = vaga.posicao === "G";
  }

  definirIndividuais(j: Jogador, ind: InstrucoesIndividuais): void {
    j.ind = ind;
    j.comp = comportamentoComIndividuais(COMPORTAMENTO[j.papel.funcao], ind);
  }

  // ---------------------------------------------------------------- especialidades

  /** A especialidade que pesou na ação de cada jogador (para a tela mostrar no lance). */
  private espUsada = new Map<string, { nome: Especialidade; nivel: number }>();

  /**
   * Nível da especialidade no lance (0 a 3): o do jogador menos o da melhor especialidade do
   * adversário direto que anula esta (a mesma regra do motor de lances).
   */
  private nivelEsp(j: Jogador, e: Especialidade, contra?: Jogador | null): number {
    return nivelDaEspecialidade(j.esp, e, contra?.esp);
  }

  /** Multiplicador do valor usado no lance (vale a mais forte das que cabem nele). */
  private espNoLance(
    j: Jogador,
    es: Especialidade | readonly Especialidade[],
    contra?: Jogador | null,
  ): number {
    let melhor: { nome: Especialidade; nivel: number } | null = null;
    for (const e of typeof es === "string" ? [es] : es) {
      const nivel = this.nivelEsp(j, e, contra);
      if (nivel > 0 && (!melhor || nivel > melhor.nivel)) melhor = { nome: e, nivel };
    }
    if (!melhor) return 1;
    this.espUsada.set(j.id, melhor);
    return 1 + ESP_POR_NIVEL * melhor.nivel;
  }

  /** Puxada na decisão: a jogada da especialidade fica 10% mais provável por nível. */
  private puxa(j: Jogador, e: Especialidade): number {
    return 1 + PUXADA_POR_NIVEL * this.nivelEsp(j, e);
  }

  /** As valências com algumas notas multiplicadas pela especialidade do lance. */
  private comEsp(
    v: Valencias,
    j: Jogador,
    es: Especialidade | readonly Especialidade[],
    chaves: readonly (keyof Valencias)[],
    contra?: Jogador | null,
  ): Valencias {
    const m = this.espNoLance(j, es, contra);
    if (m === 1) return v;
    const nova = { ...v };
    for (const k of chaves) nova[k] = Math.min(110, nova[k] * m);
    return nova;
  }

  private especialidadeDe(j: Jogador | undefined): EventoTR["especialidade"] | undefined {
    const e = j ? this.espUsada.get(j.id) : undefined;
    return e && j ? { jogador: j.id, ...e } : undefined;
  }

  /** Muda a confiança do momento (de -1 a 1). */
  private confiar(j: Jogador | undefined, delta: number): void {
    if (j) j.confianca = Math.max(-1, Math.min(1, j.confianca + delta));
  }

  /** O quanto o jogador desequilibra no ataque agora (0 a 1): finalização, drible, controle, visão. */
  private craque(j: Jogador): number {
    const n = (k: string) => nota(j.d, k);
    return (
      ((n("finalizacao") + n("drible") + n("controle") + n("visao")) / 400) * this.noMomento(j)
    );
  }

  /** Quanto o jogador demora para sair no corte de um passe do adversário (s). */
  private reacaoAoPasse(j: Jogador): number {
    return (
      (0.1 + 0.4 * (1 - (j.v.reacao + j.v.interceptacao) / 200)) *
      (1 - 0.08 * (j.esp.interceptacao ?? 0))
    );
  }

  /** O jogador agora: a confiança do momento muda o que ele tenta. */
  private noMomento(j: Jogador): number {
    return (
      (1 + EFEITO_DA_CONFIANCA * j.confianca) *
      (this.times[j.lado].grito?.fator ?? 1) *
      // Jogando machucado, rende 60% (como no motor de lances).
      (j.lesionado ? NO_SACRIFICIO : 1)
    );
  }

  /** As valências de quem tenta a jogada, com a confiança do momento. */
  private valenciasNoMomento(j: Jogador): Valencias {
    const m = this.noMomento(j);
    const tec = fatorDoCansaco(j.corpo.energia).tecnica;
    if (m === 1 && tec === 1) return j.v;
    const v = { ...j.v };
    for (const k of ["drible", "controle", "agilidade", "equilibrio", "precisaoDeCabeca"] as const)
      v[k] = Math.min(100, v[k] * m * tec);
    const dor = j.lesionado ? NO_SACRIFICIO : 1;
    for (const k of ["desarme", "marcacao", "interceptacao", "reacao"] as const)
      v[k] = v[k] * tec * dor;
    return v;
  }

  // ---------------------------------------------------------------- campo e quadros

  /** O time ataca para x crescente? (a casa no 1º tempo; troca no intervalo). */
  private atacaParaDireita(lado: LadoCampo): boolean {
    return (lado === "casa") === (this.periodo === 1 || this.periodo === 3);
  }

  /** Ponto do campo no quadro do time (atacando para x crescente) e de volta (é o mesmo cálculo). */
  private q(lado: LadoCampo, p: Vetor): Vetor {
    return this.atacaParaDireita(lado)
      ? { x: p.x, y: p.y }
      : { x: COMPRIMENTO - p.x, y: LARGURA - p.y };
  }

  private outro(lado: LadoCampo): LadoCampo {
    return lado === "casa" ? "fora" : "casa";
  }

  /** O gol que o time ataca, no campo. */
  private golQueAtaca(lado: LadoCampo): Vetor {
    return this.q(lado, { x: COMPRIMENTO, y: MEIO_Y });
  }

  private evento(
    tipo: TipoDeEventoTR,
    lado: LadoCampo,
    jogador?: Jogador,
    extra: Partial<EventoTR> = {},
  ): EventoTR {
    const r = this.relogio;
    const e: EventoTR = {
      t: this.t,
      minuto: r.minuto,
      periodo: r.periodo,
      segundo: r.segundo,
      ...(r.acrescimo ? { acrescimo: r.acrescimo } : {}),
      tipo,
      lado,
      ...(jogador ? { jogador: jogador.id } : {}),
      ...extra,
    };
    this.eventos.push(e);
    return e;
  }

  /**
   * O relógio: período, minuto (1 a 45 no 1º tempo, 46 a 90 no 2º, mais os acréscimos) e os
   * segundos de relógio desde o começo do período.
   */
  get relogio(): {
    periodo: 1 | 2 | 3 | 4 | 5;
    minuto: number;
    segundo: number;
    acrescimo?: number;
  } {
    const p = this.periodo;
    const segundo = Math.round((this.t - this.inicioDoPeriodo) * RELOGIO);
    if (p === 5) return { periodo: 5, minuto: 120, segundo };
    const regulamentar = this.duracaoDoPeriodo(p) * RELOGIO;
    const base = this.minutoInicial(p);
    if (segundo < regulamentar)
      return { periodo: p, minuto: base + Math.floor(segundo / 60) + 1, segundo };
    return {
      periodo: p,
      minuto: base + regulamentar / 60,
      segundo,
      acrescimo: Math.floor((segundo - regulamentar) / 60) + 1,
    };
  }

  quadro(): QuadroTR {
    const posicoes: number[] = [];
    for (const j of this.todos) posicoes.push(j.corpo.pos.x, j.corpo.pos.y);
    const r = this.relogio;
    const fora = this.saindo?.bola;
    const b = fora ?? this.bola;
    return {
      t: this.t,
      minuto: r.minuto,
      periodo: r.periodo,
      ...(r.acrescimo ? { acrescimo: r.acrescimo } : {}),
      posicoes,
      bola: [b.x, b.y, b.z],
      dono: fora ? null : this.dono,
      placar: [...this.placar],
      emCampo: this.todos.map((j) => !j.expulso),
      maos: this.maosDesde !== null,
      ...(this.cobranca?.tipo === "falta" && this.arranjo.barreira.length
        ? { barreira: this.arranjo.barreira.map((j) => j.i) }
        : {}),
    };
  }

  // ---------------------------------------------------------------- reinícios

  /** Todos nos lugares da formação, no próprio campo, e a bola no meio com quem sai. */
  /**
   * Depois do gol: a bola morre no fundo da rede (no máximo 1,8 m atrás da linha, entre as traves e
   * abaixo do travessão) e os jogadores andam de volta para o seu campo.
   */
  private passoNaComemoracao(): void {
    const b = this.bola;
    const linha = b.x > MEIO_X ? COMPRIMENTO : 0;
    const fundo = linha === 0 ? -1.8 : COMPRIMENTO + 1.8;
    moverBola(b, PASSO, this.escala);
    const passou = linha === 0 ? b.x < fundo : b.x > fundo;
    if (passou) {
      b.x = fundo;
      b.vx = 0;
      b.vy *= 0.3;
      b.vz = Math.min(0, b.vz);
    }
    if (Math.abs(b.y - MEIO_Y) > MEIA_BOCA - 0.15) {
      b.y = MEIO_Y + Math.sign(b.y - MEIO_Y) * (MEIA_BOCA - 0.15);
      b.vy = 0;
    }
    if (b.z > TRAVESSAO - 0.15) {
      b.z = TRAVESSAO - 0.15;
      b.vz = 0;
    }
    // A rede segura: a bola perde velocidade.
    b.vx *= 0.85;
    b.vy *= 0.85;
    this.moverTodos(true);
    for (const j of this.todos)
      if (!j.expulso) cansar(j.corpo, j.folego, j.recuperacao, PASSO, this.escala, 0.5);
    this.t = Math.round((this.t + PASSO) * 10) / 10;
    this.verificarFimDoPeriodo(true);
  }

  private saidaDeBola(lado: LadoCampo): void {
    this.posGol = null;
    for (const j of this.todos) {
      if (j.expulso) continue;
      const base = { x: Math.min(j.vaga.x * 0.48, MEIO_X - 1.5), y: j.vaga.y };
      j.corpo.pos = this.q(j.lado, base);
      j.corpo.vel = { x: 0, y: 0 };
      j.voo = null;
      j.rumo = null;
    }
    const quem =
      this.times[lado].jogadores.find((j) => j.vaga.posicao === "A") ??
      this.times[lado].jogadores.at(-1)!;
    quem.corpo.pos = this.q(lado, { x: MEIO_X - 0.5, y: MEIO_Y });
    this.limparLance();
    this.bola = { x: MEIO_X, y: MEIO_Y, z: 0, vx: 0, vy: 0, vz: 0, efeito: 0 };
    this.darBola(quem);
    this.paradaAte = this.t + 1.5;
    this.cobranca = { tipo: "saida", lado, ponto: { x: MEIO_X, y: MEIO_Y }, cobrador: quem.i };
    this.arranjo = arranjoVazio();
    this.aplicarCartoesPendentes();
    this.agendarTrocas();
  }

  private limparLance(): void {
    this.desistirDaDefesa();
    this.tabelas.clear();
    this.chute = null;
    this.penalti = null;
    this.defesa = null;
    this.saiuNoCruzamento = null;
    this.passe = null;
    this.maosDesde = null;
    this.semImpedimento = false;
    this.ateABola = null;
  }

  /** A área de pênalti do time (a que ele defende). */
  private naArea(lado: LadoCampo, p: Vetor, folga = 0): boolean {
    const q = this.q(lado, p);
    return q.x < 16.5 + folga && Math.abs(q.y - MEIO_Y) < 20.16 + folga;
  }

  /**
   * Bola parada num ponto para o time cobrar. Quem cobra depende do lance: o goleiro no tiro de
   * meta, o melhor finalizador no pênalti, o melhor cruzador no escanteio, o melhor chutador na
   * falta perto do gol; nos outros, o mais perto. Os adversários ficam a 9,15 m (4 m na bola ao
   * chão, 2 m no lateral).
   */
  private reinicio(lado: LadoCampo, ponto: Vetor, tipo: TipoDeCobranca, espera = 2): void {
    this.limparLance();
    this.bola = { x: ponto.x, y: ponto.y, z: 0, vx: 0, vy: 0, vz: 0, efeito: 0 };
    const quem = this.cobradorPara(lado, ponto, tipo);
    const atras = this.atacaParaDireita(lado) ? -0.6 : 0.6;
    // Lateral e escanteio se cobram de fora do campo (é regra): o cobrador fica do lado de fora da
    // linha, e a bola na linha.
    const lugar =
      tipo === "lateral"
        ? { x: ponto.x, y: ponto.y < MEIO_Y ? -0.5 : LARGURA + 0.5 }
        : tipo === "escanteio"
          ? {
              x: ponto.x < MEIO_X ? -0.5 : COMPRIMENTO + 0.5,
              y: ponto.y < MEIO_Y ? -0.5 : LARGURA + 0.5,
            }
          : { x: ponto.x + atras, y: ponto.y };
    // Perto da bola (até 20 m), o cobrador vai correndo até ela (antes era posto na bola de uma
    // vez, e na tela ele deslizava pelo campo). Mais longe, é posto lá: o tempo morto não gasta o
    // relógio (cada segundo de jogo vale nove no relógio), e a tela mostra ele surgindo no lugar.
    const longe = dist(quem.corpo.pos, lugar);
    const vaiAte = longe > 0.8 && longe <= 20;
    if (!vaiAte) {
      quem.corpo.pos = lugar;
      quem.corpo.vel = { x: 0, y: 0 };
      quem.rumo = null;
    }
    // Os adversários perto da bola saem andando até a distância (antes eram empurrados de uma vez):
    // é o `alvoNaParada` que leva cada um, e a cobrança espera eles chegarem.
    if (vaiAte) {
      this.dono = null;
      this.ateABola = { lugar, desde: this.t };
    } else {
      this.darBola(quem);
      this.ateABola = null;
    }
    this.cobranca = { tipo, lado, ponto: { ...ponto }, cobrador: quem.i };
    this.armadaEm = this.t;
    this.montarArranjo();
    // Escanteio, barreira e pênalti esperam todos chegarem ao lugar (correndo, até 12 s).
    let chegada = 0;
    for (const j of this.todos) {
      if (j.expulso) continue;
      const alvo = this.alvoNaParada(j);
      if (alvo) chegada = Math.max(chegada, 1.2 + dist(j.corpo.pos, alvo) / 5);
    }
    this.paradaAte = this.t + Math.max(espera, Math.min(12, chegada));
    this.aplicarCartoesPendentes();
    this.agendarTrocas();
  }

  private cobradorPara(lado: LadoCampo, ponto: Vetor, tipo: TipoDeCobranca): Jogador {
    const time = this.times[lado].jogadores;
    const goleiro = time.find((j) => j.goleiro);
    const naLinha = time.filter((j) => !j.goleiro);
    // Só sobrou o goleiro (expulsões e lesões): ele cobra.
    const linha = naLinha.length ? naLinha : time;
    const melhor = (f: (j: Jogador) => number) =>
      linha.reduce((a, b) => (f(b) > f(a) ? b : a), linha[0]!);
    // Os cobradores do técnico: bate o primeiro da lista que estiver em campo.
    const cobradores = this.times[lado].cobradores;
    const escolhido = (lista?: readonly string[]) =>
      lista?.map((id) => time.find((j) => j.id === id)).find((j) => !!j);
    if (tipo === "meta" && goleiro) return goleiro;
    if (tipo === "bola-ao-chao" && goleiro && this.naArea(lado, ponto)) return goleiro;
    if (tipo === "penalti")
      return escolhido(cobradores?.penaltis) ?? melhor((j) => nota(j.d, "batidaDePenalti"));
    if (tipo === "escanteio")
      return (
        escolhido(cobradores?.escanteios) ??
        melhor((j) => nota(j.d, "cruzamento") + nota(j.d, "efeito"))
      );
    if (tipo === "falta" && dist(ponto, this.golQueAtaca(lado)) < 32)
      return escolhido(cobradores?.faltas) ?? melhor((j) => nota(j.d, "cobrancaDeFalta"));
    return this.maisPerto(lado, ponto, false);
  }

  /**
   * Falta pelo lado, perto da área, que o time cobra cruzando (bola parada "cruzar"): arma a área
   * como num escanteio, uns metros mais longe do gol.
   */
  private faltaCruzada(c: { tipo: TipoDeCobranca; lado: LadoCampo; ponto: Vetor }): boolean {
    if (c.tipo !== "falta") return false;
    const q = this.q(c.lado, c.ponto);
    return (
      q.x > 72 &&
      Math.abs(q.y - MEIO_Y) >= 16 &&
      this.times[c.lado].tatica.bolaParada.faltaLateral === "cruzar"
    );
  }

  /**
   * Bola parada armada pela tática de cada time (17c, agora no motor em tempo real). Escanteio e
   * falta cruzada: sobem os melhores de cabeça (quantos a bola parada pede, de 3 a 6), dois ficam
   * na entrada da área para o rebote e o resto guarda o contra-ataque; na batida curta, um vai
   * buscar perto da bandeira. A defesa marca individual (um em cada), por zona (seis lugares fixos)
   * ou misto, e deixa até dois na frente esperando o contra-ataque. Falta perto do gol: a barreira.
   */
  private montarArranjo(): void {
    const c = this.cobranca!;
    const cabeceio = (j: Jogador) => j.v.precisaoDeCabeca + j.v.impulsao;
    const porCabeceio = (a: Jogador, b: Jogador) => cabeceio(b) - cabeceio(a);
    const atacantes = this.times[c.lado].jogadores.filter((j) => !j.goleiro && j.i !== c.cobrador);
    let defensores = this.times[this.outro(c.lado)].jogadores.filter((j) => !j.goleiro);
    this.arranjo = arranjoVazio();
    if (c.tipo === "falta" || c.tipo === "indireto") {
      const d = dist(c.ponto, this.golQueAtaca(c.lado));
      const n = d < 20 ? 5 : d < 25 ? 4 : d < 30 ? 3 : d < 34 ? 2 : 0;
      const centro = this.centroDaBarreira();
      this.arranjo.barreira = [...defensores]
        .sort((a, b) => dist(a.corpo.pos, centro) - dist(b.corpo.pos, centro))
        .slice(0, n);
      defensores = defensores.filter((j) => !this.arranjo.barreira.includes(j));
    }
    const lateral = this.faltaCruzada(c);
    // Falta pelo lado para rolar curto: um companheiro vem buscar perto da bola.
    const qp = this.q(c.lado, c.ponto);
    if (c.tipo === "falta" && !lateral && qp.x > 72 && Math.abs(qp.y - MEIO_Y) >= 16) {
      const curto = [...atacantes].sort(
        (a, b) => dist(a.corpo.pos, c.ponto) - dist(b.corpo.pos, c.ponto),
      )[0];
      if (curto) this.arranjo.curto = [curto];
      return;
    }
    if (c.tipo !== "escanteio" && !lateral) return;
    const bp = this.times[c.lado].tatica.bolaParada;
    const bpDefesa = this.times[this.outro(c.lado)].tatica.bolaParada;
    // Sobem os bons de cabeça, mas quem está muito longe (não chegaria a tempo) fica: cada segundo
    // de jogo vale nove no relógio, e a cobrança não espera o zagueiro atravessar o campo.
    const area = this.golQueAtaca(c.lado);
    const sobe = (j: Jogador) => cabeceio(j) - 4 * Math.max(0, dist(j.corpo.pos, area) - 35);
    const ordem = [...atacantes].sort((a, b) => sobe(b) - sobe(a));
    const quantos = lateral ? Math.min(bp.naArea, 4) : bp.naArea;
    this.arranjo.cabeceadores = ordem.slice(0, quantos);
    let resto = ordem.slice(quantos);
    if (c.tipo === "escanteio" && bp.batida === "curta" && resto.length) {
      const curto = [...resto].sort(
        (a, b) => dist(a.corpo.pos, c.ponto) - dist(b.corpo.pos, c.ponto),
      )[0]!;
      this.arranjo.curto = [curto];
      resto = resto.filter((j) => j !== curto);
    }
    // Os dois que chutam melhor de fora ficam na entrada da área; o resto, atrás.
    const porChute = [...resto].sort((a, b) => nota(b.d, "chuteLonge") - nota(a.d, "chuteLonge"));
    this.arranjo.rebote = porChute.slice(0, 2);
    this.arranjo.atras = porChute.slice(2);
    this.arranjo.recuo = lateral ? 5 : 0;
    // Defesa: os mais adiantados ficam na frente; dos outros, os melhores de cabeça marcam.
    const naFrente = [...defensores]
      .sort((a, b) => b.vaga.x - a.vaga.x)
      .slice(0, bpDefesa.naFrente);
    this.arranjo.naFrente = naFrente;
    const marcam = defensores.filter((j) => !naFrente.includes(j)).sort(porCabeceio);
    const n = this.arranjo.cabeceadores.length;
    const individuais =
      bpDefesa.marcacao === "individual" ? n : bpDefesa.marcacao === "mista" ? Math.min(n, 3) : 0;
    this.arranjo.marcadores = marcam.slice(0, individuais);
    this.arranjo.zonaLugar =
      bpDefesa.marcacao === "zona"
        ? [0, 1, 2, 3, 4, 5]
        : bpDefesa.marcacao === "mista"
          ? [0, 3, 5]
          : [0];
    this.arranjo.zona = marcam.slice(individuais, individuais + this.arranjo.zonaLugar.length);
  }

  private centroDaBarreira(): Vetor {
    const c = this.cobranca!;
    const meio = this.golQueAtaca(c.lado);
    // A barreira cobre a trave mais perto; o outro canto é do goleiro.
    const gol = { x: meio.x, y: meio.y + ladoDaBarreira(c.ponto, meio.y) * 1.4 };
    const d = dist(c.ponto, gol) || 1;
    return {
      x: c.ponto.x + ((gol.x - c.ponto.x) / d) * 9.15,
      y: c.ponto.y + ((gol.y - c.ponto.y) / d) * 9.15,
    };
  }

  /** Onde cada um fica na bola parada (null: segue a tática). */
  /**
   * O cobrador chegou na bola: fica com ela. Enquanto não chega, a cobrança espera (no máximo
   * 12 s; passou disso, ele é posto na bola).
   */
  private cobradorChegou(): void {
    const c = this.cobranca;
    const a = this.ateABola;
    if (!c || !a) return;
    const j = this.todos[c.cobrador]!;
    const chegou = dist(j.corpo.pos, a.lugar) < 0.6;
    if (chegou || j.expulso || this.t - a.desde > 6) {
      j.corpo.pos = { ...a.lugar };
      j.corpo.vel = { x: 0, y: 0 };
      this.ateABola = null;
      this.bola = { x: c.ponto.x, y: c.ponto.y, z: 0, vx: 0, vy: 0, vz: 0, efeito: 0 };
      if (!j.expulso) this.darBola(j);
      this.paradaAte = Math.max(this.paradaAte, this.t + 0.5);
    } else if (this.t >= this.paradaAte - PASSO) this.paradaAte = this.t + PASSO * 2;
  }

  /**
   * Escanteio e falta cruzada só saem com quem sobe para cabecear (e quem marca) no lugar: antes
   * a cobrança saía na hora marcada e o time chegava atrasado na área. No máximo 12 s.
   */
  private esperarArranjo(): void {
    const c = this.cobranca;
    if (!c || this.t - this.armadaEm > 12 || this.t < this.paradaAte - PASSO) return;
    // O juiz só deixa cobrar com o adversário na distância (e fora da área no tiro de meta).
    const raio = this.raioDaCobranca(c.tipo);
    const foraDaRegra = this.times[this.outro(c.lado)].jogadores.some(
      (o) =>
        !o.expulso &&
        !(o.goleiro && c.tipo !== "meta") &&
        (dist(o.corpo.pos, c.ponto) < raio - 0.1 ||
          (c.tipo === "meta" && this.naArea(c.lado, o.corpo.pos, 0.8)) ||
          o.corpo.pos.x < 0.2 ||
          o.corpo.pos.x > COMPRIMENTO - 0.2),
    );
    // No pênalti, ninguém além do batedor e do goleiro na área nem na meia-lua (dos dois times).
    const naAreaDoPenalti =
      c.tipo === "penalti" &&
      this.todos.some((o) => {
        if (o.expulso || o.goleiro || o.i === c.cobrador) return false;
        const q = this.q(c.lado, o.corpo.pos);
        return (
          (q.x > COMPRIMENTO - 16.5 && Math.abs(q.y - MEIO_Y) < 20.16) ||
          dist(o.corpo.pos, c.ponto) < 9.15
        );
      });
    const armada = c.tipo === "escanteio" || this.faltaCruzada(c);
    const faltam =
      naAreaDoPenalti ||
      (armada &&
        [...this.arranjo.cabeceadores, ...this.arranjo.marcadores, ...this.arranjo.curto].some(
          (j) => {
            if (j.expulso) return false;
            const alvo = this.alvoNaParada(j);
            return !!alvo && dist(j.corpo.pos, alvo) > 2.5;
          },
        ));
    // A espera pela distância é curta (até 4 s depois de armar): quem está perto sai no pique, e
    // a cobrança não fica parada o tempo todo esperando (cada segundo de jogo vale nove no relógio).
    // (No tiro de meta, até 5 s: ninguém do adversário fica dentro da área.)
    // (Até 4 s: quem caiu no lance ainda está levantando; no tiro de meta e na falta, até 6 s; no escanteio,
    // que já espera a área armada, até 10 s.)
    const limite = c.tipo === "escanteio" || c.tipo === "meta" ? 10 : c.tipo === "lateral" ? 4 : 7;
    if ((foraDaRegra && this.t - this.armadaEm < limite) || faltam)
      this.paradaAte = this.t + PASSO * 2;
  }

  /** A distância que o adversário guarda da bola em cada cobrança (metros). */
  private raioDaCobranca(tipo: TipoDeCobranca): number {
    return tipo === "bola-ao-chao" ? 4 : tipo === "lateral" ? 2 : 9.15;
  }

  /** O lugar de cada um na bola parada, já dentro da regra (null: segue a tática). */
  private alvoNaParada(j: Jogador): Vetor | null {
    const lugar = this.lugarNaParada(j) ?? this.foraDoGol(j);
    if (lugar) return this.respeitar(j, lugar);
    const aqui = this.respeitar(j, j.corpo.pos);
    return aqui === j.corpo.pos ? null : aqui;
  }

  /**
   * O ponto mais perto de `alvo` que a regra da cobrança permite: o adversário na distância da bola
   * e fora da área no tiro de meta; na saída, cada time no seu campo. (Antes só quem já estava
   * dentro saía, e o lugar da tática o chamava de volta: ele ficava indo e vindo na linha da área.)
   */
  private respeitar(j: Jogador, alvo: Vetor): Vetor {
    const c = this.cobranca;
    if (!c || j.goleiro || j.i === c.cobrador) return alvo;
    if (c.tipo === "saida") {
      const q = this.q(j.lado, alvo);
      if (q.x > MEIO_X - 0.6) alvo = this.q(j.lado, { x: MEIO_X - 0.6, y: q.y });
    }
    if (j.lado === c.lado) return alvo;
    if (c.tipo === "meta" && this.naArea(c.lado, alvo, 1.2)) {
      const q = this.q(c.lado, alvo);
      // Sai pela frente da área (ou pelo lado, se já está mais perto dele).
      const peloLado = Math.abs(q.y - MEIO_Y) > 15 && q.x < 14;
      alvo = this.q(c.lado, {
        x: peloLado ? Math.max(1, q.x) : 18.5,
        y: peloLado ? MEIO_Y + Math.sign(q.y - MEIO_Y) * 22.5 : q.y,
      });
    }
    const raio = this.raioDaCobranca(c.tipo);
    const d = dist(alvo, c.ponto);
    if (d >= raio) return alvo;
    // Em cima da bola: sai para o lado do próprio gol.
    const meu = this.q(j.lado, { x: 0, y: MEIO_Y });
    const n = dist(meu, c.ponto) || 1;
    const u =
      d > 0.6
        ? { x: (alvo.x - c.ponto.x) / d, y: (alvo.y - c.ponto.y) / d }
        : { x: (meu.x - c.ponto.x) / n, y: (meu.y - c.ponto.y) / n };
    return {
      x: Math.max(0.5, Math.min(COMPRIMENTO - 0.5, c.ponto.x + u.x * (raio + 0.4))),
      y: Math.max(0.5, Math.min(LARGURA - 0.5, c.ponto.y + u.y * (raio + 0.4))),
    };
  }

  /** Com o jogo parado ninguém fica dentro do gol nem atrás da linha de fundo: volta para o campo. */
  private foraDoGol(j: Jogador): Vetor | null {
    const { x, y } = j.corpo.pos;
    if (j.goleiro || (x > 1.2 && x < COMPRIMENTO - 1.2)) return null;
    const dentro = x < MEIO_X ? 1 : -1;
    const base = x < MEIO_X ? 0 : COMPRIMENTO;
    // Entre as traves, sai pela frente; do lado de fora, contorna a trave.
    return { x: base + dentro * 7, y: y + (y < MEIO_Y ? -1 : 1) * 3 };
  }

  private lugarNaParada(j: Jogador): Vetor | null {
    const c = this.cobranca;
    if (c && j.i === c.cobrador && this.ateABola) return this.ateABola.lugar;
    if (!c || j.i === c.cobrador) return null;
    const A = c.lado;
    const ataca = j.lado === A;
    const q = this.q(A, j.corpo.pos);
    if (c.tipo === "penalti") {
      if (j.goleiro) return ataca ? null : this.q(A, { x: COMPRIMENTO - 0.3, y: MEIO_Y });
      // Fora da área e da meia-lua, atrás da linha da bola.
      return this.q(A, { x: Math.max(66, Math.min(q.x, 84)), y: q.y });
    }
    if (c.tipo === "falta" && ataca && this.arranjo.curto.includes(j)) {
      // Rolar curto: uns 6 m da bola, para o lado do meio do campo.
      const p = this.q(A, c.ponto);
      return this.q(A, { x: p.x - 3, y: p.y + (p.y < MEIO_Y ? 6 : -6) });
    }
    const armada = c.tipo === "escanteio" || this.faltaCruzada(c);
    if (armada) {
      const perto = this.q(A, c.ponto).y < MEIO_Y ? -1 : 1;
      const recuo = this.arranjo.recuo;
      if (ataca) {
        if (j.goleiro) return null;
        const lugares = [
          { x: 101.5, y: MEIO_Y + perto * 3.5 },
          { x: 100.5, y: MEIO_Y - perto * 3 },
          { x: 95, y: MEIO_Y },
          { x: 97, y: MEIO_Y - perto * 6 },
          { x: 92, y: MEIO_Y + perto * 5 },
          { x: 99, y: MEIO_Y + perto * 0.5 },
        ];
        const k = this.arranjo.cabeceadores.indexOf(j);
        if (k >= 0) return this.q(A, { x: lugares[k]!.x - recuo, y: lugares[k]!.y });
        if (this.arranjo.curto.includes(j)) {
          // A opção curta: uns 8 m da bandeira, para tocar e cruzar de outro ângulo.
          const p = this.q(A, c.ponto);
          return this.q(A, { x: p.x - 7, y: p.y - perto * 5 });
        }
        const r = this.arranjo.rebote.indexOf(j);
        if (r >= 0) return this.q(A, { x: 83 - recuo, y: MEIO_Y + (r === 0 ? 8 : -8) });
        const t = this.arranjo.atras.indexOf(j);
        if (t >= 0) {
          // Quem fica atrás guarda o contra-ataque: mais atrás se o adversário deixou gente na
          // frente.
          const fundo = this.arranjo.naFrente.length ? 40 : 50;
          const n = this.arranjo.atras.length;
          return this.q(A, { x: fundo, y: MEIO_Y + (t - (n - 1) / 2) * 14 });
        }
        return null;
      }
      if (j.goleiro) return this.q(A, { x: COMPRIMENTO - 0.6, y: MEIO_Y + perto * 0.8 });
      const f = this.arranjo.naFrente.indexOf(j);
      if (f >= 0) {
        // Na frente, perto do meio-campo, esperando o contra-ataque.
        const n = this.arranjo.naFrente.length;
        return this.q(A, { x: 50, y: MEIO_Y + (f - (n - 1) / 2) * 16 });
      }
      const k = this.arranjo.marcadores.indexOf(j);
      const marcado = this.arranjo.cabeceadores[k];
      // Individual: cada marcador fica entre o seu atacante e o gol.
      if (marcado && !marcado.expulso) {
        const p = this.q(A, marcado.corpo.pos);
        return this.q(A, { x: Math.min(104.5, p.x + 0.8), y: p.y });
      }
      // Zona: lugares fixos (primeira trave, pequena área, marca do pênalti, segunda trave).
      const z = this.arranjo.zona.indexOf(j);
      if (z >= 0) {
        const zonas = [
          { x: 104.3, y: MEIO_Y + perto * 3.4 },
          { x: 100, y: MEIO_Y + perto * 2 },
          { x: 100, y: MEIO_Y - perto * 2.5 },
          { x: 99.5, y: MEIO_Y },
          { x: 104.3, y: MEIO_Y - perto * 3.4 },
          { x: 94, y: MEIO_Y },
        ];
        const lugar = zonas[this.arranjo.zonaLugar[z]!]!;
        return this.q(A, { x: lugar.x - recuo * 0.6, y: lugar.y });
      }
      return null;
    }
    if ((c.tipo === "falta" || c.tipo === "indireto") && !ataca) {
      const k = this.arranjo.barreira.indexOf(j);
      if (k < 0) return null;
      const centro = this.centroDaBarreira();
      const dx = centro.x - c.ponto.x;
      const dy = centro.y - c.ponto.y;
      const n = Math.hypot(dx, dy) || 1;
      // A barreira cobre o canto do lado da bola; o goleiro fica com o outro.
      const golY = this.golQueAtaca(A).y;
      const ladoDaBola = Math.sign(c.ponto.y - golY) || 1;
      const sinal = Math.sign((dx / n) * ladoDaBola) || 1;
      const ux = (-dy / n) * sinal;
      const uy = (dx / n) * sinal;
      const passo = (k - (this.arranjo.barreira.length - 1) / 2) * 0.65 + 0.5;
      return { x: centro.x + ux * passo, y: centro.y + uy * passo };
    }
    return null;
  }

  private maisPerto(lado: LadoCampo, p: Vetor, comGoleiro: boolean): Jogador {
    let melhor = this.times[lado].jogadores[0]!;
    let dm = Infinity;
    for (const j of this.times[lado].jogadores) {
      if (j.goleiro && !comGoleiro) continue;
      const d = Math.hypot(j.corpo.pos.x - p.x, j.corpo.pos.y - p.y);
      if (d < dm) {
        dm = d;
        melhor = j;
      }
    }
    return melhor;
  }

  private darBola(j: Jogador, maos = false): void {
    this.defesa = null;
    this.saiuNoCruzamento = null;
    // Domina a bola que chega (nas mãos do goleiro, o gesto sai na defesa).
    if (!maos && Math.hypot(this.bola.vx, this.bola.vy) > 2 && this.dono === null)
      this.gesto(j, "dominio", {
        para: { x: j.corpo.pos.x - this.bola.vx, y: j.corpo.pos.y - this.bola.vy },
      });
    this.maosDesde = maos ? this.t : null;
    this.recebeuEm = this.t;
    this.alturaNaRecepcao = this.bola.z;
    if (this.posse !== j.lado) this.posseMudouEm = this.t;
    this.dono = j.i;
    this.posse = j.lado;
    this.ultimoToque = j.lado;
    this.ultimoJogador = j.i;
    this.passe = null;
    // Quem acabou de dominar olha o jogo um instante (os que leem melhor, menos). Com o marcador
    // em cima, joga rápido, de primeira ou num toque (antes esperava o mesmo tempo e era desarmado).
    this.decideEm =
      this.t +
      (0.25 + tempoDeReacao(j.v) * 1.4) *
        (1 - 0.6 * this.pressaoEm(j)) *
        // Ritmo: o rápido joga mais rápido; o lento pensa mais.
        (1 - 0.15 * this.times[j.lado].inst.ritmo);
    this.bola.vx = 0;
    this.bola.vy = 0;
    this.bola.vz = 0;
    // A bola dominada no alto não aparece no pé: ela cai (ver `acomodar`), e só com ela no chão ele joga.
    if (maos) this.bola.z = Math.min(1.8, this.bola.z);
    else if (this.bola.z > 0.25)
      this.decideEm = Math.max(this.decideEm, this.t + Math.sqrt((2 * this.bola.z) / GRAVIDADE));
    const dx = this.bola.x - j.corpo.pos.x;
    const dy = this.bola.y - j.corpo.pos.y;
    const d = Math.hypot(dx, dy);
    this.ladoDoPe = d > 0.15 && d < 2 ? { x: dx / d, y: dy / d } : null;
  }

  /** De que lado do corpo a bola está, para quem recebeu parado (null: na frente, rumo ao gol). */
  private ladoDoPe: Vetor | null = null;

  /**
   * A bola com quem conduz: vai para o pé (meio metro à frente dele) rolando, e do alto cai com a
   * gravidade. (Antes ela aparecia no pé no mesmo instante, viesse do peito ou de um metro de lado.)
   */
  private acomodar(j: Jogador): void {
    const b = this.bola;
    // Nas mãos do goleiro: vem para o peito dele.
    if (this.maosDesde !== null) {
      const k = 0.35;
      b.x += j.corpo.vel.x * PASSO;
      b.y += j.corpo.vel.y * PASSO;
      const lado = this.atacaParaDireita(j.lado) ? 0.3 : -0.3;
      b.x += (j.corpo.pos.x + lado - b.x) * k;
      b.y += (j.corpo.pos.y - b.y) * k;
      b.z += (1.1 - b.z) * k;
      return;
    }
    const v = Math.hypot(j.corpo.vel.x, j.corpo.vel.y);
    if (v > 0.6) this.ladoDoPe = { x: j.corpo.vel.x / v, y: j.corpo.vel.y / v };
    const f = this.ladoDoPe ?? { x: this.atacaParaDireita(j.lado) ? 1 : -1, y: 0 };
    // Acompanha o corpo e vai chegando no pé, sem passar de uns 6 m/s em relação a ele.
    b.x += j.corpo.vel.x * PASSO;
    b.y += j.corpo.vel.y * PASSO;
    const dx = j.corpo.pos.x + f.x * 0.5 - b.x;
    const dy = j.corpo.pos.y + f.y * 0.5 - b.y;
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      b.x += dx;
      b.y += dy;
    } else if (d > 0) {
      const k = Math.min(1, Math.max(0.08, Math.min(0.6, d * 0.5)) / d);
      b.x += dx * k;
      b.y += dy * k;
    }
    if (b.z > 0 || b.vz > 0) {
      b.vz -= GRAVIDADE * PASSO;
      b.z += b.vz * PASSO;
      if (b.z <= 0) {
        b.z = 0;
        // Amortecida: quica baixinho.
        b.vz = b.vz < -3 ? -b.vz * 0.28 : 0;
      }
    }
  }

  // ---------------------------------------------------------------- o passo

  /**
   * O corte para escanteio: na tela a bola vai do corpo de quem cortou para trás da linha de fundo,
   * por fora do gol (antes ela aparecia direto na bandeirinha).
   */
  private mandarParaFora(defende: LadoCampo, de: Vetor, z: number): void {
    const q = this.q(defende, de);
    const lado = q.y < MEIO_Y ? -1 : 1;
    const alvo = this.q(defende, {
      x: -1,
      y: MEIO_Y + lado * Math.max(MEIA_BOCA + 1.5, Math.abs(q.y - MEIO_Y) + 1),
    });
    const tempo = Math.max(0.4, dist(de, alvo) / 18);
    this.saindo = {
      bola: {
        x: de.x,
        y: de.y,
        z,
        vx: (alvo.x - de.x) / tempo,
        vy: (alvo.y - de.y) / tempo,
        vz: 2.5,
        efeito: 0,
      },
      ate: this.t + tempo + 0.6,
    };
  }

  /** A bola que saiu bate nas placas de publicidade (uns 3,5 m da linha) e morre ali. */
  private rolarParaFora(parado: boolean): void {
    if (!this.saindo) return;
    // (No passo em que ela sai, `parado` ainda é o de antes.)
    if ((!parado && this.t >= this.paradaAte) || this.t >= this.saindo.ate) {
      this.saindo = null;
      return;
    }
    const b = this.saindo.bola;
    moverBola(b, PASSO, this.escala);
    const foraX = b.x < -3.5 || b.x > COMPRIMENTO + 3.5;
    const foraY = b.y < -3.5 || b.y > LARGURA + 3.5;
    if (foraX) {
      b.x = b.x < 0 ? -3.5 : COMPRIMENTO + 3.5;
      b.vx *= -0.2;
    }
    if (foraY) {
      b.y = b.y < 0 ? -3.5 : LARGURA + 3.5;
      b.vy *= -0.2;
    }
  }

  /** Avança `segundos` de jogo (em passos de 0,1 s). */
  avancar(segundos: number): void {
    const passos = Math.round(segundos / PASSO);
    for (let k = 0; k < passos && !this.terminada; k++) this.passo();
  }

  private passo(): void {
    if (this.posGol && this.t >= this.posGol.ate) this.saidaDeBola(this.posGol.sofreu);
    if (this.posGol) return this.passoNaComemoracao();
    if (this.trocasEm !== null && this.t >= this.trocasEm) this.fazerTrocas();
    this.cobradorChegou();
    this.esperarArranjo();
    const parado = this.t < this.paradaAte;
    if (!parado) {
      if (this.cobranca) this.cobrar();
      else if (this.dono !== null && this.maosDesde !== null && this.t - this.maosDesde > 8)
        this.oitoSegundos(this.todos[this.dono]!);
      else if (this.dono !== null) this.agirComBola(this.todos[this.dono]!);
      else if (!this.resolverDefesa()) this.bolaSolta();
    }
    this.moverTodos(parado);
    this.rolarParaFora(parado);
    if (this.dono !== null && this.cobranca?.cobrador === this.dono) {
      // Com a cobrança armada, a bola fica no lugar dela (no lateral e no escanteio, o cobrador
      // está do lado de fora da linha).
      this.bola.x = this.cobranca.ponto.x;
      this.bola.y = this.cobranca.ponto.y;
      this.bola.z = 0;
    } else if (this.dono !== null) {
      // A bola vai no pé de quem conduz, meio metro à frente.
      const j = this.todos[this.dono]!;
      this.acomodar(j);
      this.times[j.lado].est.posse += PASSO;
    } else if (!parado) {
      moverBola(this.bola, this.restoDoPasso ?? PASSO, this.escala);
      this.verificarSaida();
    }
    this.restoDoPasso = null;
    for (const j of this.todos) {
      if (j.expulso) continue;
      // A função cansa diferente (o ala que sobe e desce cansa mais que o zagueiro).
      cansar(
        j.corpo,
        j.folego,
        j.recuperacao,
        PASSO,
        this.escala,
        this.esforcoDaTatica(j.lado) * j.comp.desgaste,
      );
      // Lesão muscular: o cansaço e o risco (posição, idade, físico, fragilidade e recaída) pesam
      // inteiros, como no motor de lances.
      if (
        !j.lesionado &&
        !parado &&
        this.rngDoCorpo.chance(6e-6 * (j.dados.risco ?? 1) * (1.2 - (j.corpo.energia ?? 1)) ** 2)
      ) {
        if (this.cobranca === null) this.pararPorLesao(j);
        else this.lesionar(j);
      }
      j.feitos.distancia += Math.hypot(j.corpo.vel.x, j.corpo.vel.y) * PASSO * this.escala;
      if (this.calor) this.esquentar(j);
      // A confiança volta devagar para zero (meia-vida de uns 4 minutos de jogo).
      j.confianca *= 0.9997;
    }
    // A altura da linha de zagueiros e laterais, uma vez por segundo.
    if (Math.round(this.t * 10) % 10 === 0)
      for (const lado of ["casa", "fora"] as const) {
        const linha = this.times[lado].jogadores.filter(
          (j) => j.vaga.posicao === "Z" || j.vaga.posicao === "L",
        );
        if (!linha.length) continue;
        const est = this.times[lado].est;
        est.linhaSoma += linha.reduce((t, j) => t + this.q(lado, j.corpo.pos).x, 0) / linha.length;
        est.linhaVezes++;
      }
    this.t = Math.round((this.t + PASSO) * 10) / 10;
    this.verificarFimDoPeriodo(parado);
  }

  /**
   * Fim do tempo regulamentar: o quarto árbitro mostra os acréscimos (gols, trocas, cartões e
   * lesões do período). Acabados os acréscimos, com a bola parada ou longe do gol, o juiz apita
   * (pênalti, escanteio e falta perto da área armados saem antes do apito).
   */
  private verificarFimDoPeriodo(parado: boolean): void {
    if (this.periodo === 5 || this.terminada) return;
    const noPeriodo = this.t - this.inicioDoPeriodo;
    const regulamentar = this.duracaoDoPeriodo(this.periodo);
    if (this.acrescimo === null && noPeriodo >= regulamentar) {
      this.acrescimo = this.calcularAcrescimo();
      // A placa sobe no último minuto regulamentar, não no primeiro do acréscimo.
      if (this.acrescimo > 0)
        delete this.evento("acrescimo", "casa", undefined, { valor: this.acrescimo }).acrescimo;
    }
    if (this.acrescimo === null || noPeriodo < regulamentar + (this.acrescimo * 60) / RELOGIO)
      return;
    if (parado && this.cobranca && ["penalti", "escanteio", "falta"].includes(this.cobranca.tipo))
      return;
    // Com o chute no ar (ou o goleiro ainda no chão com a bola), espera o lance acabar.
    if ((this.chute && this.t - this.chute.em < 3) || this.todos.some((j) => j.voo)) return;
    // Não apita no meio de um ataque perigoso (até um minuto a mais).
    const passou = noPeriodo - regulamentar - (this.acrescimo * 60) / RELOGIO;
    if (!parado && this.dono !== null && passou < 60 / RELOGIO) {
      const j = this.todos[this.dono]!;
      if (this.q(j.lado, j.corpo.pos).x > 75) return;
    }
    this.encerrarPeriodo();
  }

  /** Segundos de jogo do período (no coletivo, os minutos do formato). */
  private duracaoDoPeriodo(p: 1 | 2 | 3 | 4): number {
    const f = this.formato;
    return f ? (f.minutosPorTempo * 60) / RELOGIO : SEGUNDOS_DO_PERIODO[p];
  }

  /** Minuto do relógio em que o período começa. */
  private minutoInicial(p: 1 | 2 | 3 | 4 | 5): number {
    const m = this.formato?.minutosPorTempo;
    return m ? (p === 1 ? 0 : p === 2 ? m : 2 * m) : MINUTO_INICIAL[p];
  }

  private calcularAcrescimo(): number {
    // No coletivo, o técnico apita na hora.
    if (this.formato) return 0;
    const doPeriodo = this.eventos.filter((e) => e.periodo === this.periodo);
    const peso = doPeriodo.reduce((soma, e) => {
      if (e.tipo === "gol" || e.tipo === "gol-contra" || e.tipo === "substituicao")
        return soma + 0.5;
      if (e.tipo === "lesao" || e.tipo === "cartao-vermelho") return soma + 1;
      if (e.tipo === "cartao-amarelo") return soma + 0.25;
      return soma;
    }, 0);
    const curto = this.periodo >= 3;
    return Math.max(
      curto ? 0 : 1,
      Math.min(curto ? 3 : 7, Math.round((curto ? 0 : 1) + peso + this.rngDoDia.float(0, 1))),
    );
  }

  private novoPeriodo(p: 1 | 2 | 3 | 4 | 5): void {
    this.periodo = p;
    this.inicioDoPeriodo = this.t;
    this.acrescimo = null;
  }

  /** No intervalo (e antes da prorrogação), todos recuperam parte da energia e dá para trocar. */
  private descanso(fracao: number): void {
    for (const j of this.todos)
      j.corpo.energia = Math.min(1, (j.corpo.energia ?? 1) + fracao * (0.5 + j.recuperacao / 100));
    this.trocasAutomaticasAgora();
    for (const lado of ["casa", "fora"] as const)
      if (this.times[lado].pedidas.length) this.trocasEm = this.t;
    if (this.trocasEm !== null) this.fazerTrocas();
  }

  private encerrarPeriodo(): void {
    // Jogo de volta: o empate que conta é o do placar agregado.
    const [ac, af] = this.agregado;
    const empate = this.placar[0] + ac === this.placar[1] + af;
    if (this.periodo === 1 || this.periodo === 3) {
      this.evento("intervalo", "casa");
      this.descanso(this.periodo === 1 ? 0.12 : 0.04);
      this.novoPeriodo(this.periodo === 1 ? 2 : 4);
      this.evento("reinicio", "casa");
      this.saidaDeBola("fora");
      return;
    }
    if (this.periodo === 2 && empate && this.desempate === "prorrogacao") {
      this.evento("fim-tempo-normal", "casa");
      this.descanso(0.06);
      this.novoPeriodo(3);
      this.evento("inicio-prorrogacao", "casa");
      this.saidaDeBola("casa");
      return;
    }
    if (empate && this.desempate !== "nenhum") this.disputaDePenaltis();
    this.terminada = true;
    this.evento("fim", "casa", undefined, { placar: [...this.placar] });
  }

  /**
   * Disputa de pênaltis: cinco para cada lado (para antes se não der mais para alcançar) e depois
   * as alternadas. Batem os melhores finalizadores; a chance vem do batedor contra o goleiro.
   */
  private disputaDePenaltis(): void {
    this.novoPeriodo(5);
    this.limparLance();
    const placar: [number, number] = [0, 0];
    // A fila: os cobradores de pênalti do técnico, na ordem, e depois os melhores finalizadores.
    const fila = (lado: LadoCampo) => {
      const emCampo = this.times[lado].jogadores;
      const escolhidos = (this.times[lado].cobradores?.penaltis ?? [])
        .map((id) => emCampo.find((j) => j.id === id))
        .filter((j): j is Jogador => !!j);
      const resto = emCampo
        .filter((j) => !escolhidos.includes(j))
        .sort((a, b) => nota(b.d, "batidaDePenalti") - nota(a.d, "batidaDePenalti"));
      return [...escolhidos, ...resto];
    };
    const filas = { casa: fila("casa"), fora: fila("fora") };
    const cobrar = (lado: LadoCampo, n: number) => {
      const batedores = filas[lado];
      const batedor = batedores[n % Math.max(1, batedores.length)];
      if (!batedor) return;
      const g = this.times[this.outro(lado)].jogadores.find((o) => o.goleiro);
      const goleiro = g ? 0.7 * nota(g.d, "penalti") + 0.3 * nota(g.d, "reflexo") : 30;
      const chance = Math.max(
        0.5,
        Math.min(
          0.95,
          0.75 +
            (nota(batedor.d, "batidaDePenalti") - 70) / 300 +
            // Na disputa, o peso da hora: a frieza conta mais que no pênalti do jogo.
            (nota(batedor.d, "frieza") - 50) / 500 -
            (goleiro - 70) / 300 +
            0.03 * this.nivelEsp(batedor, "penaltiFrio", g) -
            (g ? 0.03 * this.nivelEsp(g, "pegadorDePenalti", batedor) : 0),
        ),
      );
      const convertido = this.rngDoDia.chance(chance);
      if (convertido) placar[lado === "casa" ? 0 : 1]++;
      this.evento("disputa-penaltis", lado, batedor, {
        valor: convertido ? 1 : 0,
        placar: [...placar],
      });
    };
    for (let n = 0; n < 5; n++) {
      cobrar("casa", n);
      if (placar[0] > placar[1] + (5 - n) || placar[1] > placar[0] + (5 - n - 1)) break;
      cobrar("fora", n);
      if (placar[0] > placar[1] + (5 - n - 1) || placar[1] > placar[0] + (5 - n - 1)) break;
    }
    for (let n = 5; placar[0] === placar[1] && n < 60; n++) {
      cobrar("casa", n);
      cobrar("fora", n);
    }
    this.penaltis = placar;
  }

  // ---------------------------------------------------------------- sem a bola

  /** Quem vai na bola solta, quem pressiona e quem marca quem: a escolha do passo de antes pesa. */
  private ia: Record<LadoCampo, number> = { casa: -1, fora: -1 };
  private pressionavam: ReadonlySet<number> = new Set();
  private marcava = new Map<number, number>();

  private moverTodos(parado: boolean): void {
    const bola = { x: this.bola.x, y: this.bola.y };
    const transicao = this.t - this.posseMudouEm < 3;
    // Quem vai na bola solta: o de cada time que chega primeiro.
    const caca = new Set<number>();
    if (this.dono === null && !parado) {
      for (const lado of ["casa", "fora"] as const) {
        // No passe, quem vai é quem o passe procurou; quem passou não corre atrás da própria bola.
        if (this.passe && this.todos[this.passe.para]!.lado === lado) {
          caca.add(this.passe.para);
          continue;
        }
        // No passe do adversário, cada um só sai para cortar depois de reagir (quem tem reação e
        // interceptação boas sai antes).
        const passeDeles = !!this.passe && this.todos[this.passe.de]!.lado !== lado;
        const candidatos = this.times[lado].jogadores.filter(
          (j) =>
            !j.voo &&
            !(j.i === this.ultimoJogador && this.t - this.bateuEm < (j.goleiro ? 0.3 : 1.2)) &&
            !(passeDeles && this.t - this.bateuEm < this.reacaoAoPasse(j)),
        );
        const r = quemChegaPrimeiro(
          candidatos.map((j) => j.corpo),
          this.bola,
          4,
          this.escala,
        );
        if (r) {
          // Quem já ia na bola continua, se não chega bem depois do outro.
          const outro = candidatos.find((j) => j.i === this.ia[lado]);
          const dele =
            outro && candidatos[r.indice] !== outro
              ? quemChegaPrimeiro([outro.corpo], this.bola, 4, this.escala)
              : null;
          const vai = dele && dele.tempo <= r.tempo + 0.25 ? outro! : candidatos[r.indice]!;
          caca.add(vai.i);
          this.ia[lado] = vai.i;
        }
        // A sobra perto do gol: o goleiro também vai, se chega antes do adversário.
        const g = candidatos.find((j) => j.goleiro);
        if (g && !caca.has(g.i) && !this.chute) {
          const dele = quemChegaPrimeiro([g.corpo], this.bola, 1.5, this.escala);
          const q = dele && this.q(lado, dele.ponto);
          if (dele && q && q.x < 9 && Math.abs(q.y - MEIO_Y) < 11) {
            const rival = quemChegaPrimeiro(
              this.times[this.outro(lado)].jogadores
                .filter((o) => !o.expulso && o.atordoadoAte <= this.t)
                .map((o) => o.corpo),
              this.bola,
              1.5,
              this.escala,
            );
            if (!rival || dele.tempo <= rival.tempo) caca.add(g.i);
          }
        }
      }
    }
    const dono = this.dono !== null ? this.todos[this.dono]! : null;
    for (const lado of ["casa", "fora"] as const) {
      const time = this.times[lado];
      const fase: Fase = this.posse === lado ? "ataque" : "defesa";
      const bolaQ = this.q(lado, bola);
      const linha = this.linhaDoAdversario(lado);
      // Bola descoberta: o adversário com ela, livre (ninguém a 3 m), passou da pressão e está do
      // meio dele para a frente.
      const descoberta =
        !!dono &&
        dono.lado !== lado &&
        !dono.goleiro &&
        this.q(dono.lado, dono.corpo.pos).x > 40 &&
        !time.jogadores.some((o) => !o.expulso && dist(o.corpo.pos, dono.corpo.pos) < 3);
      // Quem pressiona quem está com a bola (o mais perto; com pressão pesada, dois).
      const pressionam = new Set<number>();
      // Dobra nas pontas: a bola aberta no nosso campo é a armadilha combinada.
      const dobra =
        this.especial(lado, "dobra-nas-pontas") && bolaQ.x < 75 && Math.abs(bolaQ.y - MEIO_Y) > 14;
      // O gás do time (a energia média de quem corre): sem ele, a pressão não se sustenta. O bloco
      // alto cai uns metros, o homem a mais na pressão não sobe e o cansado não chega no pique.
      // (Antes, quem pressionava o jogo todo terminava pressionando igual: não custava nada.)
      const gas = this.gasDoTime(lado);
      const semGas = (j: Jogador) => (j.corpo.energia ?? 1) < 0.45;
      // Com a bola nas mãos do goleiro não há pressão: ninguém pode disputar com ele.
      const goleiroComAMao = !!dono && this.maosDesde !== null;
      if (dono && dono.lado !== lado && !parado && !goleiroComAMao) {
        // A pressão leva um instante para reagir ao passe: no primeiro meio segundo, só quem já
        // estava perto sai em cima de quem recebeu (tocar rápido escapa da pressão).
        const reagindo = this.t - this.recebeuEm < 0.5;
        // Na dobra, quem dobra já sai antes (não precisa reagir ao passe).
        const perto = [...time.jogadores]
          .filter((j) => !j.goleiro)
          // Na contrapressão, quem já está correndo para a bola não precisa reagir de novo: sai em
          // cima de quem recebe num raio bem maior.
          .filter(
            (j) =>
              !reagindo ||
              dist(j.corpo.pos, dono.corpo.pos) <
                ((transicao && this.perfil(lado).aoPerder === 1) || dobra ? 12 : 4),
          )
          .sort((a, b) => {
            // Pressionar mais (ou segurar a posição) muda quem sai na pressão.
            const peso = (x: Jogador) =>
              (x.ind.pressao === 1 ? 0.7 : x.ind.pressao === -1 ? 1.6 : 1) *
              (this.pressionavam.has(x.i) ? 0.75 : 1);
            return (
              dist(a.corpo.pos, dono.corpo.pos) * peso(a) -
              dist(b.corpo.pos, dono.corpo.pos) * peso(b)
            );
          });
        // Quantos saem na pressão: leve, um; pesada, dois; muito pesada, três (antes a pesada
        // punha um só, como a leve).
        const base = time.inst.pressao === "leve" ? 1 : time.inst.pressao === "pesada" ? 2 : 3;
        // Ao perder a bola: a contrapressão põe mais dois na bola nos primeiros segundos; o
        // recompor deixa um só e o resto volta para o lugar.
        const aoPerder = transicao ? this.perfil(lado).aoPerder : 0;
        let quantos = aoPerder === -1 ? 1 : base;
        // O bloco também: o alto sobe mais um na pressão com a bola no campo deles; o baixo espera
        // (um só na bola) quando ela ainda está longe do nosso gol (como no motor de lances).
        const perfil = this.perfil(lado);
        if (aoPerder !== -1) {
          if (perfil.pressionaNoAlto && bolaQ.x > MEIO_X && gas > 0.55)
            quantos = Math.min(3, quantos + 1);
          else if (perfil.esperaNoCampo && bolaQ.x > 65) quantos = 1;
        }
        // Especiais sem a bola: dobra nas pontas (bola aberta no nosso campo, mais um em cima) e
        // pressão no goleiro (com a bola nos pés dele, dois saem em cima).
        if (dobra) {
          quantos = Math.min(3, quantos + 1);
          this.d("dobra");
        }
        if (this.especial(lado, "pressionar-goleiro") && dono.goleiro)
          quantos = Math.max(quantos, 2);
        for (const j of perto.slice(0, quantos)) pressionam.add(j.i);
        // Os dois a mais da contrapressão são os que estavam perto da bola (até 12 m): quem está
        // longe segue para o lugar, senão o time inteiro se desmonta atrás da bola.
        if (aoPerder === 1)
          for (const j of perto.slice(quantos, quantos + 2))
            if (dist(j.corpo.pos, dono.corpo.pos) < 12 && !semGas(j)) pressionam.add(j.i);
      }
      if (dono && dono.lado !== lado) this.pressionavam = pressionam;
      const naArea =
        fase === "defesa" && !parado ? this.marcarNaArea(lado, bolaQ, pressionam) : null;
      // O goleiro deles com a bola (ou indo bater o tiro de meta).
      const goleiroDeles =
        dono?.goleiro && dono.lado !== lado
          ? dono
          : this.cobranca?.tipo === "meta" && this.cobranca.lado !== lado
            ? this.todos[this.cobranca.cobrador]!
            : null;
      // Contrapressão: nos primeiros segundos depois de perder a bola, quem está perto encaixa nas
      // opções de passe de quem recuperou (a bola não sai, e o bote vem).
      const fechaSaida =
        goleiroDeles && this.especial(lado, "pressionar-goleiro")
          ? this.fecharSaida(lado, goleiroDeles, pressionam, parado)
          : dono && dono.lado !== lado && !parado && transicao && this.perfil(lado).aoPerder === 1
            ? this.fecharSaida(lado, dono, pressionam, false, true)
            : null;
      for (const j of time.jogadores) {
        if (j.voo) {
          this.voar(j);
          continue;
        }
        if (j.i === this.dono) continue;
        if (j.atordoadoAte > this.t) {
          moverCorpo(j.corpo, j.corpo.pos, "parado", PASSO, this.escala);
          continue;
        }
        let alvo: Vetor;
        let ritmo: Ritmo | number;
        // O que não espera: a bola, o chute, a pressão em cima de quem tem a bola.
        let urgente = false;
        const naParada = parado ? this.alvoNaParada(j) : null;
        // A formação sem a bola: defendendo (passados 2 s da perda) e nos primeiros 3 s depois de
        // recuperar (o time leva um tempo para trocar de desenho).
        const desde = this.t - this.posseMudouEm;
        const vagaSemBola =
          (fase === "defesa" && desde > 2) || (fase === "ataque" && desde < 3)
            ? this.vagaSemBola(j)
            : null;
        if (naParada) {
          alvo = naParada;
          const falta = dist(j.corpo.pos, naParada);
          // O adversário fora da regra (dentro da distância ou na área no tiro de meta) sai no pique.
          const c = this.cobranca;
          const foraDaRegra =
            !!c &&
            j.lado !== c.lado &&
            (dist(j.corpo.pos, c.ponto) < this.raioDaCobranca(c.tipo) ||
              (c.tipo === "meta" && this.naArea(c.lado, j.corpo.pos, 0.8)));
          urgente = foraDaRegra;
          ritmo =
            (foraDaRegra && falta > 0.8) || falta > 18
              ? "pique"
              : falta < 0.25
                ? 0
                : Math.min(6, 0.9 + falta * 1.5);
        } else if (j.goleiro && this.defesa?.g === j.i) {
          // O chute saiu: até reagir, ele fica onde está.
          alvo = j.corpo.pos;
          ritmo = "parado";
        } else if (j.goleiro && this.chuteContra(j)) {
          alvo = this.destinoDoChute(j);
          ritmo = "pique";
          urgente = true;
        } else if (
          j.goleiro &&
          this.saiuNoCruzamento?.g === j.i &&
          this.t < this.saiuNoCruzamento.ate
        ) {
          alvo = this.saiuNoCruzamento.ponto;
          ritmo = "pique";
          urgente = true;
        } else if (caca.has(j.i)) {
          const r = quemChegaPrimeiro([j.corpo], this.bola, 4, this.escala);
          alvo = r ? r.ponto : bola;
          ritmo = "pique";
          urgente = true;
        } else if (pressionam.has(j.i) && dono) {
          // Pressiona entre quem tem a bola e o próprio gol.
          const meu = this.q(lado, { x: 0, y: MEIO_Y });
          const dx = meu.x - dono.corpo.pos.x;
          const dy = meu.y - dono.corpo.pos.y;
          const n = Math.hypot(dx, dy) || 1;
          alvo = { x: dono.corpo.pos.x + (dx / n) * 1.1, y: dono.corpo.pos.y + (dy / n) * 1.1 };
          urgente = true;
          ritmo = 3.5 + 2.5 * Math.max(0, Math.min(1, (dist(j.corpo.pos, dono.corpo.pos) - 6) / 4));
          if (
            !semGas(j) &&
            (time.inst.pressao === "muito-pesada" ||
              (transicao && this.perfil(lado).aoPerder !== -1) ||
              // Na dobra, os dois chegam no pique (trotando, o ponta conduzindo escapava).
              dobra)
          )
            ritmo = "pique";
        } else {
          const q = alvoSemBola(
            vagaSemBola ?? j.vaga,
            j.comp,
            time.inst,
            {
              fase,
              bola: bolaQ,
              linhaDoAdversario: linha,
              bolaDescoberta: descoberta,
              contraAtaque: this.recuperouAgora(lado) && this.perfil(lado).aoRecuperar === 1,
              especiais: time.tatica.especiais,
              gas,
            },
            {
              id: j.id,
              p: j.p,
              t: this.t,
            },
          );
          // O goleiro que sai bem fecha o ângulo mais longe do gol (com a bola perto da área); o que
          // sai mal fica mais na linha.
          const perigoNoGol = j.goleiro && bolaQ.x < 40 && !(dono && dono.lado === lado);
          if (perigoNoGol) {
            const naFalta =
              this.cobranca?.tipo === "falta" &&
              this.arranjo.barreira.length > 0 &&
              !this.faltaCruzada(this.cobranca)
                ? lugarDoGoleiroNaFalta(bolaQ, MEIO_Y, nota(j.d, "colocacao"))
                : null;
            const lugar =
              naFalta ??
              lugarDoGoleiro(
                bolaQ,
                MEIO_Y,
                MEIA_BOCA,
                nota(j.d, "saida"),
                !!dono && !parado && this.sozinhoParaOGol(dono),
              );
            q.x = lugar.x;
            q.y = lugar.y;
          }
          // Sem voltar para marcar: fica na frente esperando o contra-ataque.
          if (fase === "defesa" && !j.goleiro && j.ind.voltar === false) q.x = Math.max(q.x, 66);
          // Três na frente: os três mais adiantados não voltam, esperando o contra-ataque.
          else if (fase === "defesa" && this.naFrenteDosTres(j)) q.x = Math.max(q.x, 64);
          // Pivô: sai da linha deles e vem receber de costas, entre a zaga e o meio-campo deles.
          if (
            fase === "ataque" &&
            this.especial(lado, "pivo") &&
            this.pivoDo(lado) === j &&
            bolaQ.x < linha - 8
          )
            q.x = Math.min(q.x, linha - 6);
          alvo = this.q(lado, q);
          // Pressão no goleiro: cada um encaixa numa opção curta dele (entre o goleiro e quem
          // receberia).
          const saida = fechaSaida?.get(j.i);
          if (saida) alvo = saida;
          // Marcação individual: segue o alvo, entre ele e o nosso gol.
          const m = this.marcacaoDoTime(lado);
          if (fase === "defesa" && m && m.marcador === j.id && !parado) {
            const alvoDeles = this.times[this.outro(lado)].jogadores.find((o) => o.id === m.alvo);
            if (alvoDeles) {
              const meuGol = this.q(lado, { x: 0, y: MEIO_Y });
              const dx = meuGol.x - alvoDeles.corpo.pos.x;
              const dy = meuGol.y - alvoDeles.corpo.pos.y;
              const n = Math.hypot(dx, dy) || 1;
              const folga = 0.9 / this.perfil(lado).colado;
              alvo = {
                x: alvoDeles.corpo.pos.x + (dx / n) * folga,
                y: alvoDeles.corpo.pos.y + (dy / n) * folga,
              };
            }
          }
          // Com a bola perto do nosso gol, quem chega na área tem marcador (antes a defesa só
          // guardava a zona, e o atacante recebia livre na área).
          const marcado = naArea?.get(j.i);
          if (marcado) {
            const meuGol = this.q(lado, { x: 0, y: MEIO_Y });
            const dx = meuGol.x - marcado.corpo.pos.x;
            const dy = meuGol.y - marcado.corpo.pos.y;
            const n = Math.hypot(dx, dy) || 1;
            // A pressão do time decide o quanto cola: leve, a 1,4 m; muito pesada, a 1 m.
            const folga = 0.77 / this.perfil(lado).colado;
            alvo = {
              x: marcado.corpo.pos.x + (dx / n) * folga,
              y: marcado.corpo.pos.y + (dy / n) * folga,
            };
          }
          // A inteligência sem a bola (cresce com os atributos): no ataque, quem está marcado se
          // desmarca e quem tocou curto sai para receber de volta (a tabela); na defesa, quem não
          // tem marcação definida acompanha o atacante mais perto da sua zona.
          let correndo = false;
          if (!parado && !marcado && !saida && !(m && m.marcador === j.id)) {
            const mexer = this.semBolaInteligente(j, alvo, fase, linha);
            alvo = mexer.alvo;
            correndo = mexer.correndo;
          }
          ritmo = parado
            ? Math.min(3.5, ritmoAte(dist(j.corpo.pos, alvo), true))
            : (marcado || correndo) && dist(j.corpo.pos, alvo) > 3
              ? "pique"
              : ritmoAte(dist(j.corpo.pos, alvo), transicao);
          // O goleiro se ajeita sem parar, com a bola perto: passos curtos ou correndo, se está longe.
          if (perigoNoGol) {
            const falta = dist(j.corpo.pos, alvo) * this.escala;
            ritmo = falta < 0.25 ? 0 : 1 + falta * 2.4;
          }
          // Quem sobe para fechar a saída do goleiro vai correndo (chega antes da cobrança).
          if (saida && dist(j.corpo.pos, alvo) > 2) ritmo = "correr";
        }
        // O goleiro com a bola nas mãos: o adversário se afasta (não pode atrapalhar a reposição).
        // (Também com o jogo parado sem cobrança, como na espera de uma substituição.)
        if (goleiroComAMao && dono && dono.lado !== lado && !(parado && this.cobranca)) {
          const d = dist(alvo, dono.corpo.pos);
          if (d < LONGE_DO_GOLEIRO) {
            const campo = this.q(lado, { x: 0, y: MEIO_Y });
            const dx = d > 0.5 ? alvo.x - dono.corpo.pos.x : campo.x - dono.corpo.pos.x;
            const dy = d > 0.5 ? alvo.y - dono.corpo.pos.y : campo.y - dono.corpo.pos.y;
            const n = Math.hypot(dx, dy) || 1;
            alvo = {
              x: dono.corpo.pos.x + (dx / n) * LONGE_DO_GOLEIRO,
              y: dono.corpo.pos.y + (dy / n) * LONGE_DO_GOLEIRO,
            };
            // Quem ficou entre o goleiro e a linha de fundo sai para o campo (antes era empurrado
            // para fora do campo e ficava parado colado na linha, ao lado do goleiro).
            if (alvo.x < 1 || alvo.x > COMPRIMENTO - 1) {
              const cx = campo.x - dono.corpo.pos.x;
              const cy = campo.y - dono.corpo.pos.y;
              const cn = Math.hypot(cx, cy) || 1;
              alvo = {
                x: dono.corpo.pos.x + (cx / cn) * LONGE_DO_GOLEIRO,
                y: dono.corpo.pos.y + (cy / cn) * LONGE_DO_GOLEIRO + (dy >= 0 ? 3 : -3),
              };
            }
          }
          // Perto demais, sai correndo, mesmo que o lugar dele já esteja fora do raio (andando, o
          // goleiro que vem para a frente o alcançava).
          if (dist(j.corpo.pos, dono.corpo.pos) < LONGE_DO_GOLEIRO - 1) ritmo = "correr";
        }
        if (parado && !naParada) alvo = this.respeitar(j, alvo);
        this.irPara(j, alvo, ritmo, urgente);
        this.dentro(j.corpo);
      }
    }
    if (dono?.voo) {
      // Agarrou no chão: levanta antes de andar com a bola.
    } else if (dono && !parado && this.maosDesde !== null) {
      // Com a bola nas mãos, o goleiro anda até a frente da área para repor.
      const q = this.q(dono.lado, dono.corpo.pos);
      moverCorpo(
        dono.corpo,
        this.q(dono.lado, { x: Math.min(14.5, q.x + 3), y: q.y }),
        "andar",
        PASSO,
        this.escala,
      );
    } else if (dono && !parado) this.conduzir(dono);
    else if (dono) moverCorpo(dono.corpo, dono.corpo.pos, "parado", PASSO, this.escala);
  }

  /** O perfil das instruções do time (o mesmo do motor de lances). */
  private perfil(lado: LadoCampo): PerfilTatico {
    const inst = this.times[lado].inst;
    let p = PERFIS.get(inst);
    if (!p) {
      p = perfilDasInstrucoes(inst);
      PERFIS.set(inst, p);
    }
    return p;
  }

  /** Troca a tática do time (o técnico mudou alguma coisa no meio do jogo). */
  definirTatica(lado: LadoCampo, tatica: Tatica): void {
    const t = normalizarTatica(tatica);
    const time = this.times[lado];
    time.tatica = t;
    time.inst = t.instrucoes;
    time.semBola = null;
  }

  /** O time joga com esta instrução especial? */
  private especial(lado: LadoCampo, e: EspecialComBola | EspecialSemBola): boolean {
    const esp = this.times[lado].tatica.especiais;
    return (esp.comBola as string[]).includes(e) || (esp.semBola as string[]).includes(e);
  }

  /**
   * A vaga de cada um na formação sem a bola (ataca num 4-3-3 e defende num 4-5-1): cada vaga casa
   * com a mais perto da outra formação. Sem formação sem a bola, null (defende na própria).
   */
  private vagaSemBola(j: Jogador): Vaga | null {
    const time = this.times[j.lado];
    const nome = time.tatica.formacaoSemBola;
    const destino = nome ? FORMACOES[nome as Formacao] : undefined;
    if (!destino) return null;
    const emCampo = time.jogadores.filter((o) => !o.expulso);
    const chave = `${nome}|${emCampo.map((o) => `${o.i}:${o.vaga.x},${o.vaga.y}`).join(";")}`;
    if (!time.semBola || time.semBola.chave !== chave) {
      const casadas = casarVagas(
        emCampo.map((o) => o.vaga),
        destino,
      );
      const vagas = new Map<number, Vaga>();
      emCampo.forEach((o, k) => {
        const v = casadas[k];
        if (v) vagas.set(o.i, v);
      });
      time.semBola = { chave, vagas };
    }
    return time.semBola.vagas.get(j.i) ?? null;
  }

  /** O time acabou de recuperar a bola (até 4 s): a instrução "ao recuperar" vale. */
  private recuperouAgora(lado: LadoCampo): boolean {
    return this.posse === lado && this.t - this.posseMudouEm < 4;
  }

  /**
   * O quanto a tática cansa (multiplica o gasto de energia): pressionar e defender adiantado
   * custam fôlego; o bloco baixo e o ritmo lento poupam (o desgaste do perfil tático). Antes a
   * pressão alta não cansava mais que o resto, e não tinha preço.
   */
  private esforcoDaTatica(lado: LadoCampo): number {
    // Mudar de desenho a cada troca de posse cansa um pouco mais.
    return this.perfil(lado).desgaste * (this.times[lado].tatica.formacaoSemBola ? 1.1 : 1);
  }

  /**
   * A marcação individual do time: a do técnico (pré-jogo ou ao vivo) manda; sem ela, com "marcar o
   * craque", o melhor marcador (marcação mais desarme) cola no jogador mais forte do adversário.
   */
  private marcacaoDoTime(lado: LadoCampo): { alvo: string; marcador: string } | null {
    const time = this.times[lado];
    if (time.marcacao) return time.marcacao;
    if (!this.especial(lado, "marcar-o-craque")) return null;
    let marcador: Jogador | null = null;
    for (const o of time.jogadores)
      if (
        !o.goleiro &&
        (!marcador || o.v.marcacao + o.v.desarme > marcador.v.marcacao + marcador.v.desarme)
      )
        marcador = o;
    let craque: Jogador | null = null;
    for (const o of this.times[this.outro(lado)].jogadores)
      if (!o.goleiro && (!craque || o.dados.forca > craque.dados.forca)) craque = o;
    return marcador && craque ? { alvo: craque.id, marcador: marcador.id } : null;
  }

  /** Com o pivô armado, ele segura a bola de costas: força e equilíbrio rendem 15% a mais. */
  private pivoSegura(j: Jogador, v: Valencias): Valencias {
    if (!this.especial(j.lado, "pivo") || this.pivoDo(j.lado) !== j) return v;
    return { ...v, forca: v.forca * 1.15, equilibrio: v.equilibrio * 1.15 };
  }

  /** O pivô: o atacante que segura a bola de costas (bom no alto e forte). */
  private pivoDo(lado: LadoCampo): Jogador | null {
    let melhor: Jogador | null = null;
    let nota = -1;
    for (const a of this.times[lado].jogadores) {
      if (a.goleiro || a.vaga.posicao !== "A") continue;
      const n = a.v.precisaoDeCabeca + a.v.impulsao + a.v.forca;
      if (n > nota) {
        nota = n;
        melhor = a;
      }
    }
    return melhor;
  }

  /**
   * Pressão no goleiro: com a bola com o goleiro deles, os nossos atacantes e meias encaixam nas
   * opções curtas dele (quem está a até 35 m), cada um no mais perto, a 2 m do receptor do lado do
   * goleiro. No tiro de meta, todo mundo fora da área.
   */
  private fecharSaida(
    lado: LadoCampo,
    goleiro: Jogador,
    pressionam: ReadonlySet<number>,
    parado: boolean,
    /** Contrapressão: fecha as opções perto (até 20 m) com quem está perto da bola (até 15 m). */
    contra = false,
  ): Map<number, Vetor> {
    // No tiro de meta (e com a bola nas mãos dele) quem está dentro da área não pode ser marcado:
    // fecham-se primeiro as opções de fora.
    const naAreaDele = (o: Jogador) => this.naArea(goleiro.lado, o.corpo.pos);
    const restrito = parado || this.maosDesde !== null;
    const opcoes = this.times[goleiro.lado].jogadores
      .filter(
        (o) =>
          !o.goleiro &&
          o !== goleiro &&
          dist(o.corpo.pos, goleiro.corpo.pos) < (contra ? 20 : 35) &&
          !(restrito && !contra && naAreaDele(o)),
      )
      .sort((a, b) => dist(a.corpo.pos, goleiro.corpo.pos) - dist(b.corpo.pos, goleiro.corpo.pos));
    const livres = this.times[lado].jogadores.filter(
      (j) =>
        !j.goleiro &&
        !pressionam.has(j.i) &&
        (contra
          ? dist(j.corpo.pos, goleiro.corpo.pos) < 15
          : j.vaga.posicao === "A" || j.vaga.posicao === "M"),
    );
    const mapa = new Map<number, Vetor>();
    for (const o of opcoes) {
      let melhor: Jogador | null = null;
      for (const j of livres)
        if (
          !mapa.has(j.i) &&
          (!melhor || dist(j.corpo.pos, o.corpo.pos) < dist(melhor.corpo.pos, o.corpo.pos))
        )
          melhor = j;
      if (!melhor) break;
      const dx = goleiro.corpo.pos.x - o.corpo.pos.x;
      const dy = goleiro.corpo.pos.y - o.corpo.pos.y;
      const n = Math.hypot(dx, dy) || 1;
      let ponto = { x: o.corpo.pos.x + (dx / n) * 2, y: o.corpo.pos.y + (dy / n) * 2 };
      if (restrito && !contra) {
        // Fora da área do goleiro no tiro de meta (e longe dele com a bola nas mãos).
        const q = this.q(lado, ponto);
        if (Math.abs(q.y - MEIO_Y) < 20.5) q.x = Math.min(q.x, 88);
        ponto = this.q(lado, q);
      }
      mapa.set(melhor.i, ponto);
    }
    return mapa;
  }

  /** Com "três na frente", os três mais adiantados da formação ficam esperando o contra-ataque. */
  private naFrenteDosTres(j: Jogador): boolean {
    if (j.goleiro || !this.especial(j.lado, "tres-na-frente")) return false;
    const frente = this.times[j.lado].jogadores
      .filter((o) => !o.goleiro)
      .sort((a, b) => b.vaga.x - a.vaga.x)
      .slice(0, 3);
    return frente.includes(j);
  }

  /**
   * Marcação na área: com a bola a menos de 35 m do nosso gol, cada atacante perto da área (até
   * 22 m do gol) ganha o defensor livre mais perto (até 15 m), do mais perigoso ao menos. Quem
   * pressiona a bola, quem tem a ordem de ficar na frente e o goleiro ficam de fora. Mais gente
   * atrás (bloco baixo) marca mais gente; com o time adiantado, sobra atacante livre.
   */
  private marcarNaArea(
    lado: LadoCampo,
    bolaQ: Vetor,
    pressionam: ReadonlySet<number>,
  ): Map<number, Jogador> | null {
    if (bolaQ.x > 35) return null;
    const individual = this.marcacaoDoTime(lado);
    const atacantes = this.times[this.outro(lado)].jogadores
      .filter((o) => {
        if (o.goleiro || o.expulso || o.i === this.dono || o.id === individual?.alvo) return false;
        const q = this.q(lado, o.corpo.pos);
        return q.x < 22 && Math.abs(q.y - MEIO_Y) < 22;
      })
      .sort((a, b) => this.q(lado, a.corpo.pos).x - this.q(lado, b.corpo.pos).x);
    if (!atacantes.length) return null;
    // A marcação individual do técnico vale mais: o marcador e o alvo dele ficam de fora.
    const livres = this.times[lado].jogadores.filter(
      (j) =>
        !j.goleiro &&
        !j.expulso &&
        !pressionam.has(j.i) &&
        j.atordoadoAte <= this.t &&
        j.ind.voltar !== false &&
        !this.naFrenteDosTres(j) &&
        j.id !== individual?.marcador,
    );
    const mapa = new Map<number, Jogador>();
    for (const a of atacantes) {
      let melhor: Jogador | null = null;
      let d = 15;
      for (const j of livres) {
        if (mapa.has(j.i)) continue;
        const dj = dist(j.corpo.pos, a.corpo.pos) * (this.marcava.get(j.i) === a.i ? 0.7 : 1);
        if (dj < d) {
          d = dj;
          melhor = j;
        }
      }
      if (melhor) mapa.set(melhor.i, a);
    }
    for (const j of this.times[lado].jogadores) this.marcava.delete(j.i);
    for (const [j, a] of mapa) this.marcava.set(j, a.i);
    return mapa;
  }

  /**
   * O jogador vai para o lugar com a cabeça firme: quem se posiciona muda de rumo e de passada aos
   * poucos (uns 0,3 s para reagir), e quem vai na bola responde na hora. (Antes cada passo de um
   * décimo refazia a escolha do zero, e ele corria, freava e corria de novo sem sair do lugar.)
   */
  private irPara(j: Jogador, alvo: Vetor, ritmo: Ritmo | number, urgente: boolean): void {
    const maxima = j.corpo.maxima * this.escala;
    const quer =
      ritmo === "pique"
        ? maxima
        : Math.min(maxima, typeof ritmo === "number" ? ritmo : VELOCIDADE_DO_RITMO[ritmo]);
    if (urgente || !j.rumo) {
      j.rumo = { ...alvo };
      j.passada = quer;
    } else {
      j.rumo.x += (alvo.x - j.rumo.x) * 0.3;
      j.rumo.y += (alvo.y - j.rumo.y) * 0.3;
      j.passada += Math.max(-0.5, Math.min(0.7, quer - j.passada));
    }
    moverCorpo(j.corpo, j.rumo, j.passada, PASSO, this.escala);
  }

  private dentro(c: Corpo): void {
    c.pos.x = Math.max(-1, Math.min(COMPRIMENTO + 1, c.pos.x));
    c.pos.y = Math.max(-1, Math.min(LARGURA + 1, c.pos.y));
  }

  /** Linha de impedimento do adversário (o penúltimo deles), no quadro do time. */
  private linhaDoAdversario(lado: LadoCampo): number {
    const xs = this.times[this.outro(lado)].jogadores
      .map((o) => this.q(lado, o.corpo.pos).x)
      .sort((a, b) => b - a);
    return Math.max(MEIO_X, xs[1] ?? MEIO_X, this.q(lado, this.bola).x);
  }

  // ---------------------------------------------------------------- com a bola

  /** Para onde quem conduz leva a bola: frente e longe de quem chega. */
  private destinoDaConducao(j: Jogador, livre = false): Vetor {
    const q = this.q(j.lado, j.corpo.pos);
    // Sozinho, vai reto para o gol.
    if (this.sozinhoParaOGol(j)) {
      const n = Math.hypot(COMPRIMENTO - q.x, MEIO_Y - q.y) || 1;
      return this.q(j.lado, {
        x: q.x + ((COMPRIMENTO - q.x) / n) * 8,
        y: q.y + ((MEIO_Y - q.y) / n) * 8,
      });
    }
    let vx = 1;
    // Quanto puxa para o meio vem da função: o ponta segue aberto, o ponta invertido corta.
    const corta = (j.comp.corta[0] + j.comp.corta[1]) / 2;
    let vy = (MEIO_Y - q.y) * 0.05 * corta;
    for (const o of this.times[this.outro(j.lado)].jogadores) {
      const oq = this.q(j.lado, o.corpo.pos);
      const d = Math.hypot(oq.x - q.x, oq.y - q.y);
      if (d < 7 && oq.x > q.x - 1) {
        vx -= ((oq.x - q.x) / d) * (7 - d) * 0.12;
        vy -= ((oq.y - q.y) / d) * (7 - d) * 0.18;
      }
    }
    const n = Math.hypot(vx, vy) || 1;
    // Com o campo livre, o ponto fica 8 m à frente: com 4 m, quem arrancava freava para "chegar"
    // a cada passo e não passava de uns 6 m/s (o pique e a especialidade Condução não apareciam).
    const passo = livre ? 8 : 4;
    return this.q(j.lado, {
      x: Math.min(COMPRIMENTO - 1, q.x + (vx / n) * passo),
      y: Math.max(1.5, Math.min(LARGURA - 1.5, q.y + (vy / n) * passo)),
    });
  }

  private conduzir(j: Jogador): void {
    const c = conducao(j.v);
    const corpo: Corpo = {
      ...j.corpo,
      maxima:
        (c.maxima * (1 + ESP_POR_NIVEL * (j.esp.conducao ?? 0)) * this.perfil(j.lado).conducao) /
        this.escala,
      aceleracao: c.aceleracao / this.escala,
    };
    const livre = this.rumoLivre(j);
    moverCorpo(
      corpo,
      this.destinoDaConducao(j, livre),
      livre ? "pique" : "correr",
      PASSO,
      this.escala,
    );
    j.corpo.pos = corpo.pos;
    j.corpo.vel = corpo.vel;
    this.dentro(j.corpo);
  }

  /**
   * O jogador sem a bola pensa (17p, inteligência): no ataque, se desmarca do marcador colado (o
   * bem posicionado, ágil e de visão abre mais espaço) e, depois de tocar curto, sai para receber
   * de volta, sem ficar impedido (quem lê a linha para no limite); na defesa, sem marcação
   * definida, acompanha o atacante que entra na sua zona, entre ele e o gol (o bom marcador cola
   * mais). Devolve o alvo novo e se vai no pique.
   */
  private semBolaInteligente(
    j: Jogador,
    alvo: Vetor,
    fase: "ataque" | "defesa",
    linha: number,
  ): { alvo: Vetor; correndo: boolean } {
    if (j.goleiro) return { alvo, correndo: false };
    const deles = this.times[this.outro(j.lado)].jogadores;
    if (fase === "ataque") {
      // A tabela: tocou curto e saiu para receber.
      const tabela = this.tabelas.get(j.i);
      if (tabela && this.t < tabela.ate) {
        const q = this.q(j.lado, tabela.alvo);
        const limite = linha - 0.5 + (1 - j.p.leituraDaLinha) * 2;
        return { alvo: this.q(j.lado, { x: Math.min(q.x, limite), y: q.y }), correndo: true };
      }
      // O pivô não foge do marcador: ele quer o contato para segurar de costas.
      if (this.especial(j.lado, "pivo") && this.pivoDo(j.lado) === j)
        return { alvo, correndo: false };
      // O desmarque: o marcador colado (até 4 m) empurra para o espaço.
      let marcador: Jogador | null = null;
      let perto = 4;
      for (const o of deles) {
        if (o.goleiro) continue;
        const d = dist(o.corpo.pos, j.corpo.pos);
        if (d < perto) {
          perto = d;
          marcador = o;
        }
      }
      if (!marcador) return { alvo, correndo: false };
      const esperto =
        (nota(j.d, "posicionamento") + nota(j.d, "agilidade") + nota(j.d, "visao")) / 300;
      const dx = j.corpo.pos.x - marcador.corpo.pos.x;
      const dy = j.corpo.pos.y - marcador.corpo.pos.y;
      const n = Math.hypot(dx, dy) || 1;
      // Quanto mais colado o marcador, mais ele se mexe (sem degrau na distância).
      const quanto = (1 + 4 * esperto) * Math.min(1, (4 - perto) / 1.5);
      const novo = {
        x: Math.max(1, Math.min(COMPRIMENTO - 1, alvo.x + (dx / n) * quanto)),
        y: Math.max(1, Math.min(LARGURA - 1, alvo.y + (dy / n) * quanto)),
      };
      // Sem passar da linha de impedimento.
      const q = this.q(j.lado, novo);
      const limite = linha - 0.5 + (1 - j.p.leituraDaLinha) * 2;
      return {
        alvo: this.q(j.lado, {
          x: Math.min(q.x, Math.max(limite, this.q(j.lado, alvo).x)),
          y: q.y,
        }),
        correndo: false,
      };
    }
    // Defesa: o atacante que entra na minha zona (até 7 m do meu lugar).
    let atacante: Jogador | null = null;
    let perto = 7;
    for (const o of deles) {
      if (o.goleiro) continue;
      const d = dist(o.corpo.pos, alvo);
      if (d < perto) {
        perto = d;
        atacante = o;
      }
    }
    if (!atacante) return { alvo, correndo: false };
    const meuGol = this.q(j.lado, { x: 0, y: MEIO_Y });
    const gx = meuGol.x - atacante.corpo.pos.x;
    const gy = meuGol.y - atacante.corpo.pos.y;
    const gn = Math.hypot(gx, gy) || 1;
    const ponto = {
      x: atacante.corpo.pos.x + (gx / gn) * 1.5,
      y: atacante.corpo.pos.y + (gy / gn) * 1.5,
    };
    // Acompanhar sem desmontar a linha: no máximo um terço do caminho (o bom marcador vai mais).
    const cola = (0.05 + 0.3 * (nota(j.d, "marcacao") / 100)) * Math.min(1, (7 - perto) / 2);
    return {
      alvo: { x: alvo.x + (ponto.x - alvo.x) * cola, y: alvo.y + (ponto.y - alvo.y) * cola },
      correndo: false,
    };
  }

  /** Ninguém (fora o goleiro) a menos de 1,5 m da linha entre o jogador e o meio do gol. */
  private caminhoDoGolLivre(j: Jogador): boolean {
    const g = this.golQueAtaca(j.lado);
    const dx = g.x - j.corpo.pos.x;
    const dy = g.y - j.corpo.pos.y;
    const n2 = dx * dx + dy * dy || 1;
    return !this.times[this.outro(j.lado)].jogadores.some((o) => {
      if (o.goleiro) return false;
      const t = ((o.corpo.pos.x - j.corpo.pos.x) * dx + (o.corpo.pos.y - j.corpo.pos.y) * dy) / n2;
      if (t <= 0 || t >= 1) return false;
      const px = j.corpo.pos.x + dx * t;
      const py = j.corpo.pos.y + dy * t;
      return Math.hypot(o.corpo.pos.x - px, o.corpo.pos.y - py) < 1.5;
    });
  }

  /** Espaço livre à frente (ninguém a menos de 8 m no caminho para o gol). */
  /** A energia média dos jogadores de linha (0 a 1). */
  private gasDoTime(lado: LadoCampo): number {
    let soma = 0;
    let n = 0;
    for (const j of this.times[lado].jogadores) {
      if (j.goleiro || j.expulso) continue;
      soma += j.corpo.energia ?? 1;
      n++;
    }
    return n ? soma / n : 1;
  }

  /** Só o goleiro entre ele e o gol: ninguém mais perto do gol a menos de 5 m do caminho. */
  private sozinhoParaOGol(j: Jogador): boolean {
    if (j.goleiro) return false;
    const q = this.q(j.lado, j.corpo.pos);
    if (q.x < 58 || Math.abs(q.y - MEIO_Y) > 24) return false;
    const g = this.golQueAtaca(j.lado);
    const dx = g.x - j.corpo.pos.x;
    const dy = g.y - j.corpo.pos.y;
    const n2 = dx * dx + dy * dy || 1;
    return !this.times[this.outro(j.lado)].jogadores.some((o) => {
      if (o.goleiro || o.expulso || o.atordoadoAte > this.t) return false;
      const ox = o.corpo.pos.x - j.corpo.pos.x;
      const oy = o.corpo.pos.y - j.corpo.pos.y;
      const t = (ox * dx + oy * dy) / n2;
      return t > 0.02 && t < 1 && Math.hypot(ox - dx * t, oy - dy * t) < 5;
    });
  }

  private rumoLivre(j: Jogador): boolean {
    const q = this.q(j.lado, j.corpo.pos);
    return !this.times[this.outro(j.lado)].jogadores.some((o) => {
      const oq = this.q(j.lado, o.corpo.pos);
      return oq.x > q.x && Math.hypot(oq.x - q.x, oq.y - q.y) < 8;
    });
  }

  private agirComBola(j: Jogador): void {
    if (this.saidaNosPes(j)) return;
    // Disputas: quem pressiona colado tenta o desarme (o goleiro com a bola nas mãos, não).
    for (const o of this.maosDesde !== null ? [] : this.times[this.outro(j.lado)].jogadores) {
      if (o.goleiro || o.atordoadoAte > this.t) continue;
      // Na contrapressão, logo depois de perder a bola, quem chega embalado vai no bote de mais
      // longe, e o segundo chega junto mais rápido.
      const contrapressao = this.t - this.posseMudouEm < 3 && this.perfil(o.lado).aoPerder === 1;
      const alcance = (CALIBRAGEM.alcanceDoBote * (contrapressao ? 1.4 : 1)) / this.escala;
      if (dist(o.corpo.pos, j.corpo.pos) > alcance) continue;
      if ((this.proximoBote.get(o.i) ?? 0) > this.t) continue;
      // Um bote por vez em quem tem a bola: os outros da pressão fecham as linhas de passe (antes
      // cada um dava o seu, e com dois ou três em cima a bola não escapava).
      if (this.boteNoDonoAte > this.t) break;
      this.proximoBote.set(o.i, this.t + 1.2);
      this.boteNoDonoAte = this.t + (contrapressao ? 0.35 : 0.7);
      if (this.faltaTatica(o, j)) return;
      // Vontade de dar o bote: a instrução e a agressividade.
      const time = this.times[o.lado];
      const vontade =
        (0.55 +
          0.15 * time.inst.bote +
          0.25 * (o.v.agressividade / 100) +
          (contrapressao ? 0.25 : 0)) *
        Math.min(1.4, o.comp.bote);
      if (!this.rng.chance(vontade)) continue;
      // Por trás: o defensor está atrás do atacante em relação ao gol dele.
      const golDele = this.golQueAtaca(j.lado);
      const porTras = dist(o.corpo.pos, golDele) > dist(j.corpo.pos, golDele) + 0.5;
      const vj = Math.hypot(j.corpo.vel.x, j.corpo.vel.y);
      const vo = Math.hypot(o.corpo.vel.x, o.corpo.vel.y);
      const jeito = {
        porTras,
        atrasado: Math.max(0, (vj - vo) / 6),
        carrinho: o.v.carrinho > 70 && this.rng.chance(0.2),
      };
      // Especialidades: quem protege a bola e o trombador seguram; o desarmador e o carrinho
      // preciso acertam mais (e fazem menos falta).
      const vj2 = this.comEsp(
        this.pivoSegura(j, this.valenciasNoMomento(j)),
        j,
        ["protegeABola", "trombador"],
        ["equilibrio", "forca", "controle"],
        o,
      );
      const espDefesa: Especialidade = jeito.carrinho ? "carrinhoPreciso" : "desarmador";
      const vo2 = this.comEsp(
        this.comEsp(this.valenciasNoMomento(o), o, "trombador", ["forca"], j),
        o,
        espDefesa,
        jeito.carrinho ? ["carrinho"] : ["desarme"],
        j,
      );
      const r = desarme(vj2, vo2, this.rng, jeito);
      if (r.falta && this.rng.chance(0.1 * this.nivelEsp(o, espDefesa, j))) r.falta = false;
      // Na própria área, quem defende se cuida mais para não fazer pênalti.
      if (r.falta && this.naArea(o.lado, j.corpo.pos) && this.rng.chance(CALIBRAGEM.cuidadoNaArea))
        r.falta = false;
      // Além da falta no bote, o puxão, o calço e o empurrão de quem chega junto.
      if (
        !r.falta &&
        !this.naArea(o.lado, j.corpo.pos) &&
        this.rng.chance(
          (r.venceu === "ataque" ? CALIBRAGEM.faltaNoBote : CALIBRAGEM.faltaNoBote / 3) *
            (0.5 + o.v.agressividade / 100) *
            (this.times[o.lado].grito?.faltas ?? 1) *
            (o.ind.bote === 1 ? 1.15 : o.ind.bote === -1 ? 0.8 : 1) *
            // O bote do time (instrução de equipe): chegar duro faz mais falta; esperar, menos.
            (1 + 0.25 * this.times[o.lado].inst.bote),
        )
      )
        r.falta = true;
      j.corpo.vel.x *= r.velocidadeAtaque;
      j.corpo.vel.y *= r.velocidadeAtaque;
      o.corpo.vel.x *= r.velocidadeDefesa;
      o.corpo.vel.y *= r.velocidadeDefesa;
      if (r.falta) return this.cometerFalta(o, j, jeito);
      if (r.venceu === "defesa") {
        this.times[o.lado].est.desarmes++;
        o.feitos.desarmes++;
        if (this.q(o.lado, o.corpo.pos).x > MEIO_X) this.times[o.lado].est.recuperacoesNoAtaque++;
        this.evento("desarme", o.lado, o);
        this.gesto(o, jeito.carrinho ? "carrinho" : "desarme", { outro: j.i });
        this.gesto(j, "desarmado", { outro: o.i });
        this.confiar(o, 0.06);
        this.confiar(j, -0.04);
        j.atordoadoAte = this.t + 0.6;
        // Às vezes quem perdeu a bola se machuca sem falta: o juiz para e é bola ao chão.
        if (this.rng.chance(jeito.carrinho ? 0.012 : 0.004)) {
          this.darBola(o);
          return this.pararPorLesao(j);
        }
        // Às vezes fica com a bola, às vezes ela sobra; perto da própria linha de fundo, muitas
        // vezes sai pela linha, e é escanteio.
        if (this.rng.chance(0.55)) this.darBola(o);
        else if (
          this.q(o.lado, o.corpo.pos).x < 18 &&
          this.rng.chance(CALIBRAGEM.escanteioNoDesarme)
        ) {
          this.times[j.lado].est.escanteios++;
          this.evento("escanteio", j.lado);
          this.mandarParaFora(o.lado, this.bola, 0.2);
          this.reinicio(j.lado, this.cantoPerto(o.lado, o.corpo.pos), "escanteio", 4);
        } else this.soltar(j, o);
        return;
      }
      // Escapou do bote: quem tinha a bola tira, e o defensor passa batido.
      this.gesto(o, jeito.carrinho ? "carrinho" : "desarme", { outro: j.i, toca: false });
      this.gesto(j, "drible", { outro: o.i });
    }
    if (this.t < this.decideEm) return;
    this.decidir(j);
  }

  /**
   * Falta tática (especial sem a bola): logo depois de o adversário recuperar a bola, no meio do
   * campo, quem chega junto para o contra-ataque com a falta. O cartão vem mais fácil, e quem já
   * tem amarelo não arrisca; no máximo uma a cada 8 minutos.
   */
  private faltaTatica(o: Jogador, j: Jogador): boolean {
    const time = this.times[o.lado];
    if (!this.especial(o.lado, "falta-tatica")) return false;
    if (this.posse !== j.lado || this.t - this.posseMudouEm > 4) return false;
    const q = this.q(o.lado, j.corpo.pos);
    if (q.x < 30 || q.x > 80 || o.amarelos > 0) return false;
    if (this.t - time.ultimaFaltaTatica < 480 / RELOGIO) return false;
    if (!this.rng.chance(0.6)) return false;
    time.ultimaFaltaTatica = this.t;
    this.d("falta-tatica");
    this.cometerFalta(o, j, { porTras: false, carrinho: false, atrasado: 0, tatica: true });
    return true;
  }

  /** A bola sobra da disputa para um lado qualquer. */
  private soltar(j: Jogador, o: Jogador): void {
    const ang = this.rng.float(0, Math.PI * 2);
    const v = this.rng.float(3, 7);
    this.dono = null;
    this.ultimoToque = o.lado;
    this.ultimoJogador = o.i;
    this.bola = {
      x: j.corpo.pos.x,
      y: j.corpo.pos.y,
      z: 0,
      vx: Math.cos(ang) * v,
      vy: Math.sin(ang) * v,
      vz: 0,
      efeito: 0,
    };
  }

  /** Quem está com a bola decide: chutar, cruzar, passar, driblar ou seguir conduzindo. */
  private decidir(j: Jogador): void {
    if (j.goleiro && this.maosDesde !== null) return this.reporComAMao(j);
    const q = this.q(j.lado, j.corpo.pos);
    const gol = this.golQueAtaca(j.lado);
    const distGol = dist(j.corpo.pos, gol);
    const pressao = this.pressaoEm(j);
    if (q.x > 70)
      this.d(q.y < 20 || q.y > LARGURA - 20 ? "decide-terco-lado" : "decide-terco-meio");
    // Sozinho para o gol: leva a bola até a cara do goleiro em vez de chutar de longe (quem lê
    // melhor o jogo, visão e frieza, tem mais calma; o afobado às vezes chuta antes).
    if (this.sozinhoParaOGol(j)) {
      const calma = (nota(j.d, "visao") + nota(j.d, "frieza")) / 200;
      const alcancado = pressao > 0.85 && distGol < 20;
      if (distGol < 14 || alcancado || (distGol < 26 && this.rng.chance(0.2 * (1 - calma)))) {
        this.d("cara-a-cara");
        return this.chutar(j, distGol);
      }
      this.decideEm = this.t + 0.2;
      return;
    }
    // Chute: perto do gol, com ângulo; o egoísta e o bom finalizador arriscam mais.
    if (!j.goleiro && distGol < 34 && q.x > 66) {
      const angulo = Math.abs(Math.atan2(q.y - MEIO_Y, COMPRIMENTO - q.x));
      const qualidade = (1 - distGol / 36) * (1 - angulo / 1.6);
      const habilidade = distGol > 18 ? nota(j.d, "chuteLonge") : nota(j.d, "finalizacao");
      // Chute de fora: a instrução manda até sobre a especialidade; Bomba e Matador puxam.
      const deFora = distGol > 18;
      let instrucao = deFora
        ? j.ind.chuteDeFora === 1
          ? 1.8
          : j.ind.chuteDeFora === -1
            ? 0.3
            : this.puxa(j, "bomba") * this.perfil(j.lado).chuteDeFora
        : // Dentro da área, "chutar mais" arrisca ainda mais (trabalhar até a área não segura o chute
          // de quem já está lá dentro).
          this.puxa(j, "matador") * (1 + 0.25 * Math.max(0, this.times[j.lado].inst.ultimoTerco));
      // Comando é preferência, não proibição: com o caminho do gol livre e uma chance boa, o
      // jogador chuta mesmo (quem lê melhor o jogo, visão e frieza, decide melhor).
      const livre = pressao < 0.4 && this.caminhoDoGolLivre(j);
      const leitura = (nota(j.d, "visao") + nota(j.d, "frieza")) / 200;
      if (livre && qualidade > 0.3) instrucao = Math.max(instrucao, 0.6 + 0.4 * leitura);
      const vontade =
        qualidade *
        (0.6 + 0.8 * j.p.egoismo) *
        j.comp.chute *
        (0.5 + habilidade / 100) *
        instrucao *
        // De longe o goleiro tem tempo de chegar: quanto mais longe, menos vale a pena.
        Math.max(0.2, 1 - 0.075 * Math.max(0, distGol * this.escala - 18)) *
        (livre ? 1.3 : 1);
      if (this.rng.chance(Math.min(0.9, vontade * CALIBRAGEM.chute)))
        return this.chutar(j, distGol);
    }
    // Cruzamento: pelos lados no último terço.
    // Cruzar cedo (especial com a bola): cruza de mais longe, antes de chegar na linha de fundo.
    const desde = this.especial(j.lado, "cruzar-cedo") ? 56 : 68;
    if (!j.goleiro && q.x > desde && (q.y < 22 || q.y > LARGURA - 22)) {
      // No cruzamento cedo, quem está chegando na entrada da área já serve de alvo.
      const chegando = desde < 68 ? 80 : 85;
      const naArea = this.times[j.lado].jogadores.filter((c) => {
        const cq = this.q(j.lado, c.corpo.pos);
        return c !== j && cq.x > chegando && Math.abs(cq.y - MEIO_Y) < 15;
      });
      if (
        naArea.length &&
        this.rng.chance(
          CALIBRAGEM.cruzamento *
            j.comp.cruza *
            this.perfil(j.lado).cruzamento *
            // Cruzar cedo: além de cruzar de mais longe, cruza na primeira chance.
            (this.especial(j.lado, "cruzar-cedo") ? 1.35 : 1),
        )
      )
        return this.cruzar(j, naArea);
    }
    // Passe: escolhe o melhor companheiro (avanço e segurança), com o jeito dele.
    const passe = this.melhorPasse(j);
    const querDriblar =
      !j.goleiro &&
      pressao > 0.5 &&
      this.rng.chance(
        0.35 * j.p.ousadia * j.comp.drible * this.puxa(j, "drible") * this.perfil(j.lado).drible,
      );
    if (querDriblar) {
      const primeiro = this.marcadorMaisPerto(j);
      if (primeiro && dist(primeiro.corpo.pos, j.corpo.pos) < 2.5 / this.escala) {
        const duelo = (o: Jogador) =>
          dribleUmContraUm(
            this.comEsp(
              this.valenciasNoMomento(j),
              j,
              "drible",
              ["drible", "agilidade", "controle"],
              o,
            ),
            this.comEsp(o.v, o, "marcacaoImplacavel", ["marcacao", "desarme"], j),
            this.rng,
          );
        let marcador = primeiro;
        let r = duelo(primeiro);
        // A dobra: passou do primeiro, mas tem outro na cobertura (até 3 m); precisa passar dele
        // também. É assim que se segura o craque: dois em cima dele.
        if (r.venceu === "ataque") {
          const cobertura = this.times[this.outro(j.lado)].jogadores.find(
            (o) =>
              o !== primeiro &&
              !o.goleiro &&
              o.atordoadoAte <= this.t &&
              dist(o.corpo.pos, j.corpo.pos) < 3 / this.escala,
          );
          if (cobertura) {
            this.d("drible-na-dobra");
            const r2 = duelo(cobertura);
            if (r2.venceu !== "ataque") {
              r = r2;
              marcador = cobertura;
            }
          }
        }
        this.times[j.lado].est.driblesTentados++;
        if (r.venceu === "ataque") {
          this.times[j.lado].est.dribles++;
          j.feitos.dribles++;
          this.evento("drible", j.lado, j);
          this.confiar(j, 0.15);
          this.confiar(marcador, -0.05);
          marcador.atordoadoAte = this.t + 0.9;
          this.gesto(j, "drible", { outro: marcador.i });
          this.gesto(marcador, "driblado", { outro: j.i });
          j.corpo.vel.x *= r.velocidadeAtaque;
          j.corpo.vel.y *= r.velocidadeAtaque;
          this.decideEm = this.t + 0.6;
          return;
        }
        if (r.falta)
          return this.cometerFalta(marcador, j, { porTras: false, carrinho: false, atrasado: 0 });
        this.times[marcador.lado].est.desarmes++;
        marcador.feitos.desarmes++;
        this.confiar(j, -0.06);
        this.confiar(marcador, 0.06);
        j.atordoadoAte = this.t + 0.6;
        this.gesto(marcador, "desarme", { outro: j.i });
        this.gesto(j, "desarmado", { outro: marcador.i });
        return this.darBola(marcador);
      }
    }
    // O ritmo lento toca mais a bola; o rápido conduz mais.
    // A função pesa: o armador prefere o passe, o ponta e o meia de condução levam a bola.
    const gosto = 0.3 * (j.comp.conduz - 1) - 0.3 * (j.comp.passe - 1);
    const segurar =
      !passe ||
      (passe.valor < 0.15 + 0.25 * (1 - pressao) - 0.25 * this.perfil(j.lado).passeExtra + gosto &&
        this.rumoLivre(j));
    if (!segurar && passe)
      return this.passar(j, passe.alvo, passe.para, passe.peloAlto, passe.profundidade);
    // Pressionado no próprio campo e sem passe seguro: o chutão para frente, na bola disputada
    // (antes ele seguia conduzindo até perder a bola, e a pressão alta não tinha resposta).
    if (pressao > 0.6 && q.x < 45 && this.chutaoParaFrente(j)) return;
    // Segue conduzindo e decide de novo daqui a pouco.
    this.decideEm = this.t + 0.35 + 0.3 * (1 - pressao);
  }

  /**
   * O chutão de quem está pressionado: para o companheiro mais adiantado (ou no espaço nas costas
   * da zaga, se ele estiver na linha). A saída de bola direta lança mais; a curta, menos.
   */
  private chutaoParaFrente(j: Jogador): boolean {
    const saida = this.times[j.lado].inst.saida;
    if (!this.rng.chance(0.55 + 0.25 * saida)) return false;
    const qj = this.q(j.lado, j.corpo.pos);
    const linha = this.linhaDoAdversario(j.lado);
    const alvo = this.times[j.lado].jogadores
      .filter((c) => {
        if (c === j || c.goleiro || c.expulso) return false;
        const cq = this.q(j.lado, c.corpo.pos);
        return cq.x > qj.x + 15 && dist(c.corpo.pos, j.corpo.pos) < 60;
      })
      .sort((a, b) => this.q(j.lado, b.corpo.pos).x - this.q(j.lado, a.corpo.pos).x)[0];
    if (!alvo) return false;
    const aq = this.q(j.lado, alvo.corpo.pos);
    // Na linha do impedimento, a bola vai no espaço atrás da zaga e ele corre (em profundidade).
    const nasCostas = aq.x > linha - 2 && linha < 92;
    const destino = this.q(j.lado, {
      x: Math.min(100, nasCostas ? linha + 8 : aq.x + 3),
      y: aq.y,
    });
    this.d("chutao");
    this.passar(j, destino, alvo, true, nasCostas);
    return true;
  }

  /** De 0 (livre) a 1 (marcador colado). */
  private pressaoEm(j: Jogador): number {
    const m = this.marcadorMaisPerto(j);
    if (!m) return 0;
    return Math.max(0, Math.min(1, (6 - dist(m.corpo.pos, j.corpo.pos)) / 5));
  }

  private marcadorMaisPerto(j: Jogador): Jogador | null {
    let melhor: Jogador | null = null;
    let dm = Infinity;
    for (const o of this.times[this.outro(j.lado)].jogadores) {
      const d = dist(o.corpo.pos, j.corpo.pos);
      if (d < dm) {
        dm = d;
        melhor = o;
      }
    }
    return melhor;
  }

  /** O melhor passe: para cada companheiro, para o pé ou em profundidade; quem chega primeiro decide. */
  private melhorPasse(
    j: Jogador,
    alcance = 55,
  ): {
    para: Jogador;
    alvo: Vetor;
    valor: number;
    peloAlto: boolean;
    profundidade: boolean;
  } | null {
    const time = this.times[j.lado];
    const adversarios = this.times[this.outro(j.lado)].jogadores;
    const qj = this.q(j.lado, j.corpo.pos);
    const linha = this.linhaDoAdversario(j.lado);
    const perfil = this.perfil(j.lado);
    // Logo depois de recuperar: contra-atacar (vertical, arriscado) ou manter a bola (seguro).
    const recuperou = this.recuperouAgora(j.lado) ? perfil.aoRecuperar : 0;
    const contra = recuperou === 1;
    let melhor: {
      para: Jogador;
      alvo: Vetor;
      valor: number;
      peloAlto: boolean;
      profundidade: boolean;
    } | null = null;
    // De vez em quando, quem arrisca e tem visão procura a bola nas costas da zaga.
    const procuraProfundidade = this.rng.chance(
      CALIBRAGEM.profundidade *
        (0.4 + 0.6 * j.p.arrisca) *
        (nota(j.d, "visao") / 100) *
        this.puxa(j, "enfiada") *
        (j.ind.passe === 1 ? 1.5 : j.ind.passe === -1 ? 0.5 : 1) *
        // Espaço nas costas da zaga: contra a linha alta, a bola em profundidade é a arma (antes
        // a linha alta não tinha risco nenhum); contra a linha baixa, quase não há espaço.
        Math.max(0.4, Math.min(2, (100 - linha) / 30)) *
        // Passe direto procura mais; o contra-ataque, logo depois de recuperar, mais ainda.
        perfil.profundidade *
        (contra ? 2.5 : 1) *
        // Bola nas costas (especial com a bola): procura o espaço atrás da zaga bem mais.
        (this.especial(j.lado, "bola-nas-costas") ? 2.2 : 1),
    );
    // Especiais com a bola que mudam o passe: toque curto, pivô e inversão.
    const toqueCurto = this.especial(j.lado, "toque-curto");
    const pivo = this.especial(j.lado, "pivo") ? this.pivoDo(j.lado) : null;
    const inversao = this.especial(j.lado, "inversao");
    const nasCostas = this.especial(j.lado, "bola-nas-costas");
    const goleiroPressionado = j.goleiro && this.especial(this.outro(j.lado), "pressionar-goleiro");
    for (const c of time.jogadores) {
      if (c === j) continue;
      const opcoes: { alvo: Vetor; profundidade: boolean }[] = [];
      // No pé, um pouco à frente de onde ele está indo.
      opcoes.push({
        alvo: { x: c.corpo.pos.x + c.corpo.vel.x * 0.6, y: c.corpo.pos.y + c.corpo.vel.y * 0.6 },
        profundidade: false,
      });
      // Em profundidade, no espaço à frente de quem corre (quem arrisca procura mais).
      const cq = this.q(j.lado, c.corpo.pos);
      if (procuraProfundidade && !c.goleiro && cq.x > qj.x + 3 && cq.x > linha - 7 && linha < 92) {
        // Com espaço nas costas da zaga, a bola vai mais longe, no espaço vazio (9 a 20 m).
        const espaco = Math.max(9, Math.min(20, (100 - linha) * 0.35));
        const frente = this.q(j.lado, { x: Math.min(100, cq.x + espaco), y: cq.y });
        opcoes.push({ alvo: frente, profundidade: true });
      }
      for (const op of opcoes) {
        const d = dist(j.corpo.pos, op.alvo);
        if (d < 4 || d > alcance) continue;
        const peloAlto = d > 32 || (op.profundidade && d > 22);
        // Quem está impedido não é procurado: o passador vê (quem tem pouca visão às vezes erra).
        const dq = this.q(j.lado, c.corpo.pos);
        const tolerancia = CALIBRAGEM.leituraDoPassador * (1 - nota(j.d, "visao") / 100);
        if (dq.x > linha - 0.3 + tolerancia) continue;
        const bola = peloAlto
          ? bolaPeloAlto(j.corpo.pos, op.alvo, 0.9 + (d * this.escala) / 30)
          : this.passeRasteiro(j.corpo.pos, op.alvo, d, this.chegadaDoPasse(j, d));
        // Seguro: o companheiro chega com folga antes de qualquer adversário (quem lê melhor o
        // jogo exige menos folga e arrisca o passe mais apertado).
        const meu = interceptacao(c.corpo, bola, 4, this.escala);
        if (!meu) continue;
        const deles = quemChegaPrimeiro(
          adversarios.map((o) => o.corpo),
          bola,
          meu.tempo,
          this.escala,
        );
        // Quem lê mal o jogo às vezes acha que o passe está livre e não está.
        const leitura = this.rng.normal(
          0,
          CALIBRAGEM.leituraDoPasse * (1 - nota(j.d, "visao") / 100),
        );
        // Passe mais arriscado ou mais seguro (instrução individual).
        const folga =
          CALIBRAGEM.folgaDoPasse -
          0.2 * j.p.arrisca -
          Math.max(0, leitura) -
          (j.ind.passe === 1 ? 0.15 : j.ind.passe === -1 ? -0.15 : 0) +
          // Passe curto do time pede mais folga; o longo, menos. Manter a bola, mais ainda.
          (perfil.expoenteDoRisco - 4) * 0.12 +
          (recuperou === -1 ? 0.15 : recuperou === 1 ? -0.1 : 0) -
          // O pivô recebe mesmo marcado: ele segura de costas.
          (c === pivo ? 0.2 : 0) +
          // Pressão no goleiro: com os atacantes deles em cima da saída, o goleiro só toca curto
          // com muita folga (e lança mais).
          (goleiroPressionado && d * this.escala < 30 ? 0.3 : 0);
        // Na bola em profundidade, quem corre já sai na hora do passe e os zagueiros, virados
        // para o outro lado, demoram a reagir: a folga é a favor do atacante.
        const largada = op.profundidade ? CALIBRAGEM.largadaNaProfundidade : 0;
        if (deles && deles.tempo + largada < meu.tempo + folga) continue;
        const aq = this.q(j.lado, op.alvo);
        // Quanto vale ir para a frente: o passe longo e o contra-ataque são mais verticais.
        const avanco = ((aq.x - qj.x) / ((30 * perfil.escalaDoAvanco) / 26)) * (contra ? 1.3 : 1);
        const metros = d * this.escala;
        const largo = Math.abs(aq.y - MEIO_Y) > 15;
        const instrucoes =
          (metros > 30 ? (perfil.lancamento - 1) * 0.12 : 0) +
          // Saída de bola no próprio terço: curta ou direta.
          (qj.x < 35
            ? metros > 30
              ? (perfil.saidaLonga - 1) * 0.2
              : metros < 25
                ? (perfil.saidaCurta - 1) * 0.2
                : 0
            : 0) +
          // Atacar por um setor e por um lado: o passe para lá vale mais.
          (perfil.setor === "laterais" && largo ? 0.1 : 0) +
          (perfil.setor === "meio" && !largo && aq.x > 40 ? 0.1 : 0) +
          (perfil.lado !== "os-dois" &&
          Math.abs(aq.y - MEIO_Y) > 8 &&
          aq.y > MEIO_Y === (perfil.lado === "esquerdo")
            ? 0.1
            : 0) +
          // Trabalhar até a área: no último terço, o passe que entra na área vale mais.
          (perfil.trabalhaAteArea && qj.x > 70 && aq.x > 88.5 && Math.abs(aq.y - MEIO_Y) < 20
            ? 0.12
            : 0) +
          // Especiais: o toque curto prefere o passe perto; o pivô é procurado de longe, de
          // costas, na frente; a inversão vira o jogo para o outro lado; a bola nas costas vale
          // mais.
          (toqueCurto ? (metros < 15 ? 0.08 : metros > 30 ? -0.08 : 0) : 0) +
          (c === pivo && aq.x > 50 ? 0.18 + (metros > 18 ? 0.15 : 0) : 0) +
          (inversao && Math.abs(aq.y - qj.y) > 28 ? 0.22 : 0) +
          (nasCostas && op.profundidade ? 0.15 : 0);
        const marcado = Math.max(
          0,
          1 - Math.min(...adversarios.map((o) => dist(o.corpo.pos, op.alvo))) / 6,
        );
        const risco = op.profundidade ? CALIBRAGEM.riscoDaProfundidade * (1 - j.p.arrisca) : 0;
        // Abrir o jogo: no último terço, o passe para quem está aberto vale mais (cruzamento).
        const aberto = aq.x > 62 && Math.abs(aq.y - MEIO_Y) > 16 ? CALIBRAGEM.abrirOJogo : 0;
        const valor =
          avanco *
            (0.6 + 0.6 * j.p.arrisca) *
            (op.profundidade ? j.comp.profundidade * c.comp.alvoProfundidade : 1) -
          marcado * 0.3 -
          risco +
          aberto +
          instrucoes +
          (aq.x > 50 ? CALIBRAGEM.procurarOCraque * (this.craque(c) - 0.65) : 0) +
          0.15 +
          this.rng.float(0, 0.12);
        if (!melhor || valor > melhor.valor)
          melhor = { para: c, alvo: op.alvo, valor, peloAlto, profundidade: op.profundidade };
      }
    }
    return melhor;
  }

  /**
   * A nota do passe (0 a 100): curto ou longo; no goleiro, metade é a reposição (a saída com as
   * mãos e o tiro de meta, como no motor de lances).
   */
  private notaDoPasse(j: Jogador, d: number): number {
    const passe = nota(j.d, d > 25 ? "passeLongo" : "passeCurto");
    return j.goleiro ? 0.5 * passe + 0.5 * nota(j.d, "reposicao") : passe;
  }

  /**
   * De onde a bola sai no passe, cruzamento ou chute: da bola, quando ela está com ele (no lateral e
   * no escanteio o cobrador está fora do campo, mas a bola está na linha); senão, do pé dele.
   */
  private peDaBola(j: Jogador): Vetor {
    // (De cabeça ou de primeira também: ela sai de onde está, não do meio do corpo.)
    const comEle = Math.hypot(this.bola.x - j.corpo.pos.x, this.bola.y - j.corpo.pos.y) < 2;
    return comEle ? { x: this.bola.x, y: this.bola.y } : j.corpo.pos;
  }

  /** Quem passa bem passa firme: a bola chega mais forte (m/s) e dá menos tempo ao corte. */
  private chegadaDoPasse(j: Jogador, d: number): number {
    const q = this.notaDoPasse(j, d) / 100;
    return 3 + 4 * q * this.noMomento(j);
  }

  private passeRasteiro(de: Vetor, para: Vetor, d: number, chegada = 5): Bola {
    const v = forcaDoPasseRasteiro(d, chegada, this.escala);
    return {
      x: de.x,
      y: de.y,
      z: 0,
      vx: ((para.x - de.x) / d) * v,
      vy: ((para.y - de.y) / d) * v,
      vz: 0,
      efeito: 0,
    };
  }

  /** Quem recebe está impedido na hora do passe? (lateral, tiro de meta e escanteio, nunca). */
  private marcarImpedimento(j: Jogador, para: Jogador): void {
    if (this.semImpedimento || this.formato?.impedimento === false) {
      this.semImpedimento = false;
      this.estavaImpedido = false;
      return;
    }
    const xs = this.times[this.outro(j.lado)].jogadores.map((o) => this.q(j.lado, o.corpo.pos).x);
    const rq = this.q(j.lado, para.corpo.pos);
    this.estavaImpedido = impedido(rq.x, this.q(j.lado, j.corpo.pos).x, xs, MEIO_X);
    if (this.estavaImpedido) this.d("imp-direto");
  }

  private passar(
    j: Jogador,
    alvo: Vetor,
    para: Jogador,
    peloAlto: boolean,
    profundidade: boolean,
    arremesso = false,
  ): void {
    // Impedimento na hora do passe. Na bola em profundidade, quem lê a linha sai no tempo certo
    // (e ganha uns metros); quem lê mal sai antes e fica impedido.
    const adversarios = this.times[this.outro(j.lado)].jogadores;
    const isento = this.semImpedimento;
    this.marcarImpedimento(j, para);
    this.d(arremesso ? "lateral" : profundidade ? "passe-prof" : "passe-pe");
    if (profundidade) this.d(`passe-prof-${j.lado}`);
    if (profundidade && !this.estavaImpedido && !isento && this.formato?.impedimento !== false) {
      const zagueiros = adversarios.filter((o) => o.vaga.posicao === "Z" || o.vaga.posicao === "L");
      // No contra-ataque a zaga que tinha subido está desarrumada: a linha de impedimento falha mais.
      const desarrumada =
        this.recuperouAgora(j.lado) && this.perfil(j.lado).aoRecuperar === 1 ? 0.75 : 1;
      const r = arrancada(
        { leituraDaLinha: para.p.leituraDaLinha, aceleracao: para.v.aceleracao },
        {
          organizacao: desarrumada * organizacaoDaZaga(zagueiros.map((z) => z.v)),
          // A linha armada (especial "impedimento") sobe junto na hora do passe: pega mais gente,
          // mas quem sai no tempo certo tem mais campo nas costas.
          linha:
            this.times[this.outro(j.lado)].inst.linha +
            (this.especial(this.outro(j.lado), "impedimento") ? 0.8 : 0),
        },
        this.rng,
      );
      if (!r.emCondicao) {
        this.estavaImpedido = true;
        this.d("imp-arrancada");
      } else {
        // Saiu no tempo certo: já está embalado na direção da bola.
        const dx = alvo.x - para.corpo.pos.x;
        const dy = alvo.y - para.corpo.pos.y;
        const n = Math.hypot(dx, dy) || 1;
        const v = Math.min(para.corpo.maxima, 3 + r.vantagem * 1.5);
        para.corpo.vel = { x: (dx / n) * v, y: (dy / n) * v };
        // A zaga estava de frente para a bola: precisa girar para correr para trás. Quanto mais
        // adiantada (e mais lenta de reação), mais tempo perde; recuada, quase nada.
        const linhaDeles = this.times[this.outro(j.lado)].inst.linha;
        for (const z of zagueiros) {
          if (z.atordoadoAte > this.t) continue;
          const giro = (0.35 + 0.3 * linhaDeles) * (1.5 - z.v.reacao / 100);
          z.corpo.vel = { x: z.corpo.vel.x * 0.3, y: z.corpo.vel.y * 0.3 };
          z.atordoadoAte = this.t + Math.max(0, giro);
        }
      }
    }
    const d = dist(j.corpo.pos, alvo);
    // A tabela: tocou curto para a frente ou para o lado e sai para receber de volta (quem lê o
    // jogo, visão e posicionamento, faz mais; com a especialidade Tabela, mais ainda).
    if (!j.goleiro && !arremesso && d < 20 && this.q(j.lado, j.corpo.pos).x > 35) {
      const le = (nota(j.d, "visao") + nota(j.d, "posicionamento")) / 200;
      if (this.rng.chance((0.1 + 0.45 * le) * (1 + 0.3 * (j.esp.tabela ?? 0)))) {
        const q = this.q(j.lado, j.corpo.pos);
        const qa = this.q(j.lado, alvo);
        this.tabelas.set(j.i, {
          ate: this.t + 2.5,
          alvo: this.q(j.lado, {
            x: Math.min(COMPRIMENTO - 4, Math.max(q.x, qa.x) + 9),
            y: q.y + (q.y < qa.y ? -4 : 4) * 0.5,
          }),
        });
        this.d("tabela");
      }
    }
    // Erro do passe: passe curto ou longo, pressão e cansaço.
    // Especialidades do passe: enfiada, lançamento, toque sob pressão e reposição do goleiro.
    const espDoPasse: Especialidade[] = j.goleiro
      ? ["goleiroArmador"]
      : [
          ...(profundidade ? (["enfiada"] as const) : []),
          ...(d > 30 ? (["lancador"] as const) : []),
          ...(this.pressaoEm(j) > 0.5 ? (["tabela"] as const) : []),
        ];
    const qualidade = Math.min(
      1.1,
      (this.notaDoPasse(j, d) / 100) *
        this.noMomento(j) *
        (espDoPasse.length ? this.espNoLance(j, espDoPasse, this.marcadorMaisPerto(j)) : 1),
    );
    // Instruções: o ritmo rápido erra mais; o passe curto e a saída curta treinados, menos.
    const perfil = this.perfil(j.lado);
    const metros = d * this.escala;
    const treino =
      (1 - 8 * perfil.precisao) *
      (metros < 25 ? 1 - 8 * perfil.segurancaDoCurto : 1) *
      (this.q(j.lado, j.corpo.pos).x < 35 ? 1 - 8 * perfil.segurancaNaSaida : 1);
    // Pressão no goleiro (especial do adversário): o passe curto dele fica arriscado.
    const noGoleiro =
      j.goleiro && metros < 30 && this.especial(this.outro(j.lado), "pressionar-goleiro") ? 1.8 : 1;
    // Contrapressão do adversário: quem acabou de ganhar a bola, com o time ainda desarrumado e
    // gente chegando em cima, erra mais o passe.
    const contrapressao =
      this.posse === j.lado &&
      this.t - this.posseMudouEm < 3 &&
      this.perfil(this.outro(j.lado)).aoPerder === 1 &&
      this.pressaoEm(j) > 0
        ? 1.35
        : 1;
    const erro =
      (0.04 + 0.12 * (1 - qualidade) + 0.25 * (1.1 - qualidade) * this.pressaoEm(j)) *
      contrapressao *
      d *
      CALIBRAGEM.erroDoPasse *
      treino *
      noGoleiro;
    const destino = {
      x: alvo.x + this.rng.normal(0, erro * 0.5),
      y: alvo.y + this.rng.normal(0, erro * 0.5),
    };
    const dd = dist(j.corpo.pos, destino);
    const comAMao = this.maosDesde !== null;
    // O lateral vai com a mão, por cima, em curva curta.
    this.bola = arremesso
      ? bolaDasMaos(this.peDaBola(j), destino, 0.5 + (dd * this.escala) / 22)
      : peloAlto
        ? comAMao && dd * this.escala <= 32
          ? bolaDasMaos(this.peDaBola(j), destino, 0.9 + (dd * this.escala) / 30)
          : bolaPeloAlto(this.peDaBola(j), destino, 0.9 + (dd * this.escala) / 30)
        : this.passeRasteiro(this.peDaBola(j), destino, dd, this.chegadaDoPasse(j, dd));
    // Da mão do goleiro ela sai baixa (rolada) ou cai no pé dele (o chutão).
    if (comAMao && this.bola.z < 0.4) this.bola.z = 0.4;
    this.gesto(
      j,
      arremesso
        ? "lateral"
        : comAMao
          ? peloAlto && dd * this.escala > 32
            ? "chutao"
            : "reposicao"
          : dd * this.escala > 28 || peloAlto
            ? "chute"
            : "passe",
      { para: { ...destino } },
    );
    this.maosDesde = null;
    this.times[j.lado].est.passes++;
    this.passe = { de: j.i, para: para.i, ...(profundidade ? { profundidade: true } : {}) };
    j.feitos.passes++;
    this.gravarPasse(j, para, destino);
    this.dono = null;
    this.bateuEm = this.t;
    this.ultimoToque = j.lado;
    this.ultimoJogador = j.i;
  }

  private cruzar(j: Jogador, naArea: Jogador[], batida?: BatidaDeEscanteio): void {
    // Batida no primeiro ou no segundo pau: quem está ali é o alvo.
    const perto = this.q(j.lado, j.corpo.pos).y < MEIO_Y ? -1 : 1;
    const pau =
      batida === "primeiro-pau"
        ? this.q(j.lado, { x: 102, y: MEIO_Y + perto * 3.5 })
        : batida === "segundo-pau"
          ? this.q(j.lado, { x: 102, y: MEIO_Y - perto * 3.5 })
          : null;
    // Sem pau marcado, o cruzamento procura quem é procurado na área (a função, o jogo aéreo e o
    // posicionamento), como no motor de lances.
    const aereo = (c: Jogador) =>
      ((c.v.precisaoDeCabeca + c.v.impulsao) / 200) ** 2 *
      c.comp.alvoArea *
      (0.7 + 0.6 * (nota(c.d, "posicionamento") / 100));
    const alvo = pau
      ? [...naArea].sort((a, b) => dist(a.corpo.pos, pau) - dist(b.corpo.pos, pau))[0]!
      : this.rng.weighted(naArea, aereo);
    // Fechada: a bola vem fechando para o gol (mais perigo, o goleiro chega mais); aberta: foge do
    // gol (o goleiro não chega, mas a cabeçada é de mais longe).
    const recuo = batida === "fechada" ? 1.5 : batida === "aberta" ? -2.5 : 0;
    const qa = this.q(j.lado, alvo.corpo.pos);
    const ponto = this.q(j.lado, { x: Math.min(104.5, qa.x + recuo), y: qa.y });
    const qualidade = Math.min(
      1.1,
      // O efeito faz a bola curvar para longe do goleiro e cair no lugar: 30% da nota do cruzamento.
      ((0.7 * nota(j.d, "cruzamento") + 0.3 * nota(j.d, "efeito")) / 100) *
        this.espNoLance(
          j,
          this.cobranca === null && this.chute === null && this.q(j.lado, j.corpo.pos).x > 104
            ? "batedorDeEscanteio"
            : ["cruzamentoPreciso", "batedorDeEscanteio"],
        ),
    );
    // Com tempo e espaço, quem cruza levanta a cabeça e põe a bola no lugar; apertado, erra mais. É
    // o que faz o jogo pelas pontas render contra quem fecha o meio.
    const aperto = this.cobranca ? 1 : 0.7 + 0.6 * this.pressaoEm(j);
    const desvio = 2.5 * (1.3 - qualidade) * aperto;
    const destino = {
      x: ponto.x + this.rng.normal(0, desvio),
      y: ponto.y + this.rng.normal(0, desvio),
    };
    this.d("cruzamento");
    this.marcarImpedimento(j, alvo);
    // Cruzamento travado por quem está colado: muitas vezes vai para escanteio.
    // Com dois em cima (a dobra), o cruzamento é travado mais vezes.
    const marcador = this.marcadorMaisPerto(j);
    const colados = this.times[this.outro(j.lado)].jogadores.filter(
      (o) => !o.goleiro && dist(o.corpo.pos, j.corpo.pos) < 3,
    ).length;
    if (
      marcador &&
      !marcador.goleiro &&
      dist(marcador.corpo.pos, j.corpo.pos) < 3 &&
      this.rng.chance(1 - (1 - CALIBRAGEM.cruzamentoTravado) ** colados)
    ) {
      this.d("cruzamento-travado");
      this.times[j.lado].est.cruzamentos++;
      this.passe = null;
      this.chute = null;
      if (this.rng.chance(0.6)) {
        this.times[j.lado].est.escanteios++;
        this.evento("escanteio", j.lado);
        this.gesto(marcador, "bloqueio", { outro: j.i });
        this.mandarParaFora(marcador.lado, marcador.corpo.pos, 0.4);
        return this.reinicio(
          j.lado,
          this.cantoPerto(this.outro(j.lado), j.corpo.pos),
          "escanteio",
          4,
        );
      }
      return this.soltar(j, marcador);
    }
    this.bola = bolaPeloAlto(
      this.peDaBola(j),
      destino,
      1.1 + (dist(this.peDaBola(j), destino) * this.escala) / 35,
    );
    this.gesto(j, "chute", { para: { ...destino } });
    this.sairNoCruzamento(this.outro(j.lado));
    this.times[j.lado].est.cruzamentos++;
    this.passe = { de: j.i, para: alvo.i, cruzamento: true };
    this.dono = null;
    this.bateuEm = this.t;
    this.ultimoToque = j.lado;
    this.ultimoJogador = j.i;
  }

  /**
   * O chute: de jogo, de falta (por cima da barreira) ou de cabeça. Mira num canto; o erro cresce
   * com a distância, a pressão e a falta de habilidade.
   */
  private chutar(j: Jogador, distGol: number, tipo: "jogo" | "falta" | "cabeca" = "jogo"): void {
    const gol = this.golQueAtaca(j.lado);
    // Especialidades do chute (vale a mais forte que cabe no lance; o marcador mais perto pode
    // anular).
    const qj = this.q(j.lado, j.corpo.pos);
    const naArea = qj.x > 88.5 && Math.abs(qj.y - MEIO_Y) < 20.16;
    const doChute: Especialidade[] =
      tipo === "cabeca"
        ? ["cabeceador"]
        : tipo === "falta"
          ? ["cobradorDeFalta"]
          : [
              ...(naArea ? (["matador"] as const) : []),
              ...(distGol >= 16 && distGol <= 25 ? (["chuteColocado"] as const) : []),
              ...(distGol > 18 ? (["bomba"] as const) : []),
              ...(this.t - this.recebeuEm < 1.2 ? (["finalizacaoDePrimeira"] as const) : []),
            ];
    this.espUsada.delete(j.id);
    const comEspecialidade = doChute.length
      ? this.espNoLance(j, doChute, this.marcadorMaisPerto(j))
      : 1;
    // De primeira, numa bola que chegou pelo alto (cruzamento, lançamento): o voleio pesa.
    const deVoleio =
      tipo === "jogo" && this.t - this.recebeuEm < 1.2 && this.alturaNaRecepcao > 0.7;
    const base =
      tipo === "cabeca"
        ? nota(j.d, "precisaoDeCabeca")
        : tipo === "falta"
          ? nota(j.d, "cobrancaDeFalta")
          : deVoleio
            ? 0.55 * nota(j.d, distGol > 18 ? "chuteLonge" : "finalizacao") +
              0.45 * nota(j.d, "voleio")
            : nota(j.d, distGol > 18 ? "chuteLonge" : "finalizacao");
    if (deVoleio) this.d("voleio");
    // Cara a cara (perto do gol, jogo corrido): a frieza decide; o nervoso erra mais.
    const caraACara = tipo === "jogo" && distGol < 14;
    const sangueFrio = caraACara ? 0.9 + 0.2 * ((nota(j.d, "frieza") - 10) / 89) : 1;
    const habilidade = Math.min(
      1.1,
      comEspecialidade * (base / 100) * sangueFrio * this.noMomento(j),
    );
    const forca =
      (nota(j.d, tipo === "cabeca" ? "impulsao" : "forcaDoChute") / 100) *
      (distGol > 18 ? 1 + ESP_POR_NIVEL * this.nivelEsp(j, "bomba") : 1);
    const canto = this.rng.chance(0.5) ? 1 : -1;
    const miraY = gol.y + canto * MEIA_BOCA * 0.75;
    const pressao = tipo === "falta" ? 0 : this.pressaoEm(j);
    const erro =
      (0.9 + distGol * (tipo === "cabeca" ? 0.16 : 0.13)) *
      (1.45 - habilidade) *
      (1 + 0.8 * pressao) *
      CALIBRAGEM.erroDoChute;
    const alvo = { x: gol.x, y: miraY + this.rng.normal(0, erro) };
    const altoMirado = tipo === "cabeca" ? 0.5 : tipo === "falta" ? 1.7 : 1.0;
    const alto = Math.max(
      0,
      this.rng.normal(altoMirado, (0.6 + distGol * 0.05) * (1.4 - habilidade)),
    );
    const v =
      (tipo === "cabeca" ? 9 + 7 * forca : tipo === "falta" ? 19 + 8 * forca : 17 + 13 * forca) /
      this.escala;
    this.lancar(j, alvo, alto, v, tipo === "cabeca" ? Math.max(1.2, this.bola.z) : 0.1, tipo);
  }

  /** Solta o chute: a bola, a estatística, o goleiro reagindo e os bloqueios no caminho. */
  private lancar(
    j: Jogador,
    alvo: Vetor,
    alto: number,
    v: number,
    z0: number,
    tipo: "jogo" | "falta" | "cabeca" | "penalti",
  ): void {
    const d = dist(this.peDaBola(j), alvo);
    const tempo = d / v;
    let vz = (alto - z0 + 0.5 * 9.81 * tempo * tempo) / tempo;
    // Na falta, a bola precisa passar por cima da barreira (uns 2 m a 9,15 m): quem bate perto
    // demais do gol levanta mais e arrisca mandar por cima do travessão.
    const naBarreira = (vzx: number) => {
      const t = 9.15 / v;
      return z0 + vzx * t - 0.5 * 9.81 * t * t;
    };
    if (tipo === "falta" && this.arranjo.barreira.length && naBarreira(vz) < 2.05) {
      const t = 9.15 / v;
      vz = (2.05 + this.rng.normal(0, 0.2) - z0 + 0.5 * 9.81 * t * t) / t;
    }
    const altura = (s: number) => {
      const t = s / v;
      return z0 + vz * t - 0.5 * 9.81 * t * t;
    };
    this.bola = {
      x: this.peDaBola(j).x,
      y: this.peDaBola(j).y,
      z: z0,
      vx: ((alvo.x - this.peDaBola(j).x) / d) * v,
      vy: ((alvo.y - this.peDaBola(j).y) / d) * v,
      vz,
      efeito: 0,
    };
    this.gesto(j, tipo === "cabeca" ? "cabeceio" : "chute", { para: { ...alvo } });
    this.times[j.lado].est.chutes++;
    if (dist(j.corpo.pos, this.golQueAtaca(j.lado)) < 18) this.d(`chute-area-${j.lado}`);
    j.feitos.chutes++;
    this.evento("chute", j.lado, j);
    if (tipo === "cabeca") this.d("cabeceio-gol");
    // Cara a cara com o goleiro, a chance vale bem mais do que do mesmo lugar com a zaga na frente.
    const xg = Math.min(
      0.95,
      xgDoChute(this.q(j.lado, j.corpo.pos), tipo) *
        (tipo === "jogo" && this.sozinhoParaOGol(j) ? 1.7 : 1),
    );
    this.times[j.lado].est.xg += xg;
    const up = this.ultimoPasse;
    const assistencia =
      up && up.para === j.i && this.t - up.t < 5 && tipo !== "penalti" && tipo !== "falta"
        ? up.de
        : null;
    if (assistencia !== null) this.todos[assistencia]!.feitos.passesDecisivos++;
    this.chute = {
      em: this.t,
      lado: j.lado,
      de: j.i,
      xg,
      x: Math.round(j.corpo.pos.x * 10) / 10,
      y: Math.round(j.corpo.pos.y * 10) / 10,
      penalti: tipo === "penalti",
      assistencia,
      ...(this.especialidadeDe(j) ? { especialidade: this.especialidadeDe(j) } : {}),
    };
    this.bateuEm = this.t;
    if (Math.abs(alvo.y - MEIO_Y) < MEIA_BOCA && altura(d) < TRAVESSAO && altura(d) >= 0) {
      this.times[j.lado].est.chutesNoGol++;
      j.feitos.chutesNoGol++;
      this.confiar(j, 0.03);
    } else this.confiar(j, -0.03);
    this.passe = null;
    this.dono = null;
    this.ultimoToque = j.lado;
    this.ultimoJogador = j.i;
    this.planejarDefesa();
    if (tipo === "penalti") return;
    // A barreira salta para a bola que passa por cima dela.
    if (tipo === "falta")
      for (const o of this.arranjo.barreira)
        if (!o.expulso) this.gesto(o, "barreira", { t: this.t + 9.15 / v, toca: false });
    // Bloqueio: um defensor no caminho, nos primeiros metros e abaixo da altura do pulo, se joga
    // na frente (a barreira também).
    for (const o of this.times[this.outro(j.lado)].jogadores) {
      if (o.goleiro) continue;
      const rx = o.corpo.pos.x - j.corpo.pos.x;
      const ry = o.corpo.pos.y - j.corpo.pos.y;
      const ao = (rx * (alvo.x - j.corpo.pos.x) + ry * (alvo.y - j.corpo.pos.y)) / d;
      if (ao < 0.8 || ao > 11) continue;
      const lateral = Math.abs(rx * (alvo.y - j.corpo.pos.y) - ry * (alvo.x - j.corpo.pos.x)) / d;
      if (lateral > (this.arranjo.barreira.includes(o) ? 0.45 : 1.4)) continue;
      if (altura(ao) > 1.75 + 0.35 * (o.v.impulsao / 100)) continue;
      this.espUsada.delete(o.id);
      const chance =
        (this.arranjo.barreira.includes(o)
          ? 0.85
          : (0.25 + 0.35 * (o.v.marcacao / 100)) * Math.min(1.35, this.perfil(o.lado).ferrolho)) *
        this.espNoLance(o, "bloqueio", j);
      if (!this.rng.chance(chance)) {
        // Não travou, mas resvalou: a bola muda um pouco de rumo e, se sair pela linha de
        // fundo, é escanteio.
        if (this.rng.chance(CALIBRAGEM.desvio)) {
          this.d("desvio");
          this.ultimoToque = o.lado;
          this.ultimoJogador = o.i;
          this.bola.vy += this.rng.normal(0, 1.5);
          // A bola mudou de rumo: o goleiro lê de novo, e perde um instante.
          this.planejarDefesa(0.12);
          return;
        }
        continue;
      }
      this.d("bloqueio");
      this.eventoDoChute("bloqueio", o, { x: o.corpo.pos.x, y: o.corpo.pos.y });
      if (!this.arranjo.barreira.includes(o)) this.gesto(o, "bloqueio", { outro: j.i });
      this.chute = null;
      this.desistirDaDefesa();
      this.ultimoToque = o.lado;
      this.ultimoJogador = o.i;
      if (this.rng.chance(CALIBRAGEM.escanteioNoBloqueio)) {
        this.times[j.lado].est.escanteios++;
        this.evento("escanteio", j.lado);
        this.mandarParaFora(o.lado, o.corpo.pos, 0.5);
        return this.reinicio(
          j.lado,
          this.cantoPerto(this.outro(j.lado), o.corpo.pos),
          "escanteio",
          4,
        );
      }
      return this.soltar(j, o);
    }
  }

  /** A bandeirinha de escanteio do lado do ponto, na linha de fundo do time que defende. */
  private cantoPerto(defende: LadoCampo, p: Vetor): Vetor {
    return {
      x: this.q(defende, { x: 0.3, y: 0 }).x,
      y: p.y < MEIO_Y ? 0.3 : LARGURA - 0.3,
    };
  }

  /**
   * Pênalti. O batedor escolhe o canto (às vezes erra o gol); o goleiro escolhe um lado, e quem
   * lê pênalti acerta mais. Acertando o lado, defende pelos reflexos contra a qualidade da cobrança.
   */
  private baterPenalti(j: Jogador): void {
    const g = this.times[this.outro(j.lado)].jogadores.find((o) => o.goleiro);
    const gol = this.golQueAtaca(j.lado);
    this.espUsada.delete(j.id);
    // A nota de pênalti (finalização, frieza, toque e chute, ou a cravada na ficha).
    const hab = (nota(j.d, "batidaDePenalti") / 100) * this.espNoLance(j, "penaltiFrio", g);
    const canto = this.rng.chance(0.5) ? 1 : -1;
    const fora = this.rng.chance(0.13 - 0.07 * hab);
    const y =
      gol.y + canto * (fora ? MEIA_BOCA + this.rng.float(0.3, 1.2) : this.rng.float(1.2, 3.2));
    const alto = fora && this.rng.chance(0.3) ? this.rng.float(2.6, 3.2) : this.rng.float(0.2, 1.8);
    const qg = g ? (nota(g.d, "reflexo") + nota(g.d, "elasticidade")) / 200 : 0;
    const acerta =
      !!g &&
      this.rng.chance(
        0.38 + 0.25 * (nota(g.d, "penalti") / 100) + 0.06 * this.nivelEsp(g, "pegadorDePenalti", j),
      );
    const ladoDoPulo = acerta ? canto : -canto;
    const defende = !fora && acerta && this.rng.chance(0.2 + 0.35 * qg - 0.2 * hab + 0.15);
    const golX = gol.x === 0 ? 0.4 : COMPRIMENTO - 0.4;
    this.penalti = { defende, mergulho: { x: golX, y: gol.y + ladoDoPulo * 1.7 } };
    this.d(fora ? "penalti-fora" : defende ? "penalti-defendido" : "penalti-gol");
    this.lancar(
      j,
      { x: gol.x, y },
      alto,
      (22 + 6 * (nota(j.d, "forcaDoChute") / 100)) / this.escala,
      0.1,
      "penalti",
    );
  }

  /** Bola alta com adversário perto: disputa no alto e cabeceia quem ganhar. */
  private bolaAerea(j: Jogador): void {
    const rival = this.todos.find(
      (o) =>
        !o.expulso &&
        o.lado !== j.lado &&
        !o.goleiro &&
        o.atordoadoAte <= this.t &&
        dist(o.corpo.pos, j.corpo.pos) < 1.8 / this.escala,
    );
    let quem = j;
    if (rival) {
      const r = cabeceioDividido(
        this.comEsp(j.v, j, "cabeceador", ["precisaoDeCabeca", "impulsao"], rival),
        this.comEsp(rival.v, rival, "donoDaArea", ["precisaoDeCabeca", "impulsao", "forca"], j),
        this.rng,
      );
      if (r.falta)
        return this.cometerFalta(rival, j, {
          porTras: false,
          carrinho: false,
          atrasado: 0,
          aereo: true,
        });
      quem = r.venceu === "ataque" ? j : rival;
      const perdeu = quem === j ? rival : j;
      perdeu.atordoadoAte = this.t + 0.5;
      this.gesto(perdeu, "disputa", { outro: quem.i });
    }
    // Quem mais está embaixo da bola também sobe (até dois).
    this.todos
      .filter(
        (o) =>
          o !== quem &&
          o !== rival &&
          o !== j &&
          !o.goleiro &&
          !o.expulso &&
          o.atordoadoAte <= this.t &&
          dist(o.corpo.pos, this.bola) < 2.2 / this.escala,
      )
      .slice(0, 2)
      .forEach((o) => this.gesto(o, "disputa", { outro: quem.i }));
    this.cabecear(quem);
  }

  /** O cabeceio: na área adversária, para o gol; na própria área, para longe; no meio, para um companheiro. */
  private cabecear(j: Jogador): void {
    const q = this.q(j.lado, j.corpo.pos);
    if (q.x > 88.5 && Math.abs(q.y - MEIO_Y) < 20.16)
      return this.chutar(j, dist(j.corpo.pos, this.golQueAtaca(j.lado)), "cabeca");
    const z = Math.max(1.2, this.bola.z);
    this.gesto(j, "cabeceio", { z });
    this.ultimoToque = j.lado;
    this.ultimoJogador = j.i;
    this.bateuEm = this.t;
    this.dono = null;
    this.passe = null;
    this.chute = null;
    if (q.x < 22 && Math.abs(q.y - MEIO_Y) < 26) {
      // Afasta: para a frente e para os lados, alto e forte; às vezes só desvia pela linha de
      // fundo, e é escanteio.
      this.d("cabeceio-afasta");
      if (q.x < 12 && this.rng.chance(CALIBRAGEM.escanteioNoCorte)) {
        const ataca = this.outro(j.lado);
        this.times[ataca].est.escanteios++;
        this.evento("escanteio", ataca);
        this.mandarParaFora(j.lado, j.corpo.pos, z);
        return this.reinicio(ataca, this.cantoPerto(j.lado, j.corpo.pos), "escanteio", 4);
      }
      const alvo = this.q(j.lado, {
        x: q.x + this.rng.float(14, 26),
        y: q.y + (q.y < MEIO_Y ? -1 : 1) * this.rng.float(2, 16),
      });
      const b = bolaPeloAlto(this.peDaBola(j), alvo, 1.3);
      this.bola = { ...b, z, vz: b.vz };
      return;
    }
    // No meio: ajeita para o companheiro mais perto à frente.
    const companheiros = this.times[j.lado].jogadores.filter((c) => c !== j && !c.goleiro);
    let melhor: Jogador | null = null;
    for (const c of companheiros) {
      const d = dist(c.corpo.pos, j.corpo.pos);
      if (d > 18 || d < 3) continue;
      if (!melhor || d < dist(melhor.corpo.pos, j.corpo.pos)) melhor = c;
    }
    const alvo = melhor
      ? melhor.corpo.pos
      : this.q(j.lado, { x: q.x + 10, y: q.y + this.rng.float(-6, 6) });
    const b = bolaPeloAlto(
      this.peDaBola(j),
      alvo,
      0.6 + (dist(j.corpo.pos, alvo) * this.escala) / 20,
    );
    this.bola = { ...b, z };
    if (melhor) {
      this.times[j.lado].est.passes++;
      this.marcarImpedimento(j, melhor);
      this.passe = { de: j.i, para: melhor.i };
    }
  }

  // ---------------------------------------------------------------- bola parada e regras

  /** A parada acabou: sai a cobrança. */
  private cobrar(): void {
    const c = this.cobranca!;
    this.cobranca = null;
    const j = this.todos[c.cobrador]!;
    if (this.dono !== j.i || j.expulso) return;
    const gol = this.golQueAtaca(j.lado);
    const distGol = dist(j.corpo.pos, gol);
    const q = this.q(j.lado, j.corpo.pos);
    switch (c.tipo) {
      case "penalti":
        return this.baterPenalti(j);
      case "escanteio": {
        const bp = this.times[j.lado].tatica.bolaParada;
        this.semImpedimento = true;
        // Batida curta: toca para quem veio buscar perto da bandeira.
        const curto = this.arranjo.curto[0];
        if (bp.batida === "curta" && curto && !curto.expulso)
          return this.passar(j, curto.corpo.pos, curto, false, false);
        const naArea = this.companheirosNaArea(j);
        if (naArea.length && this.rng.chance(0.8)) return this.cruzar(j, naArea, bp.batida);
        return this.passeDeReinicio(j, 25);
      }
      case "falta": {
        const angulo = Math.abs(Math.atan2(q.y - MEIO_Y, COMPRIMENTO - q.x));
        const quer = 0.3 + 0.5 * (nota(j.d, "chuteLonge") / 100) + 0.2 * j.p.egoismo;
        if (distGol < 32 && angulo < 0.9 && this.rng.chance(quer)) {
          this.d("falta-direta");
          return this.chutar(j, distGol, "falta");
        }
        // Falta pelo lado: cruzar na área cheia ou rolar curto (bola parada do time).
        const pelaLateral = q.x > 72 && Math.abs(q.y - MEIO_Y) >= 16;
        if (pelaLateral && this.times[j.lado].tatica.bolaParada.faltaLateral === "rolar") {
          const curto = this.arranjo.curto[0];
          if (curto && !curto.expulso) return this.passar(j, curto.corpo.pos, curto, false, false);
          return this.passeDeReinicio(j, 18);
        }
        const naArea = this.companheirosNaArea(j);
        if (q.x > 72 && naArea.length && this.rng.chance(pelaLateral ? 0.85 : 0.75))
          return this.cruzar(j, naArea);
        return this.passeDeReinicio(j, 55);
      }
      case "lateral":
        this.semImpedimento = true;
        return this.passeDeReinicio(j, 24, true);
      case "meta":
        this.semImpedimento = true;
        return this.passeDeReinicio(j, 60);
      case "saida":
      case "indireto":
        return this.passeDeReinicio(j, 45);
      case "bola-ao-chao":
        this.decideEm = this.t + 0.3;
        return;
    }
  }

  private companheirosNaArea(j: Jogador): Jogador[] {
    return this.times[j.lado].jogadores.filter((c) => {
      const cq = this.q(j.lado, c.corpo.pos);
      return c !== j && cq.x > 88 && Math.abs(cq.y - MEIO_Y) < 14;
    });
  }

  /**
   * O primeiro toque do reinício é sempre um passe (no lateral, com a mão): para o melhor
   * companheiro ou, sem opção boa, para o mais perto.
   */
  private passeDeReinicio(j: Jogador, alcance: number, arremesso = false): void {
    const p = this.melhorPasse(j, alcance);
    if (p)
      return this.passar(j, p.alvo, p.para, p.peloAlto || arremesso, p.profundidade, arremesso);
    let perto: Jogador | null = null;
    for (const c of this.times[j.lado].jogadores) {
      if (c === j || (arremesso && c.goleiro)) continue;
      if (!perto || dist(c.corpo.pos, j.corpo.pos) < dist(perto.corpo.pos, j.corpo.pos)) perto = c;
    }
    if (!perto) return;
    const d = dist(perto.corpo.pos, j.corpo.pos);
    this.passar(j, perto.corpo.pos, perto, d > 30 || arremesso, false, arremesso);
  }

  /** O goleiro com a bola nas mãos repõe: passe curto ou com a mão; sem opção, o chutão. */
  private reporComAMao(g: Jogador): void {
    const segurando = this.t - this.maosDesde!;
    // A reposição boa alcança mais longe (de 45 a 65 m, como no motor de lances).
    const p = this.melhorPasse(g, 45 + 20 * (nota(g.d, "reposicao") / 100));
    if (p && (p.valor > 0.2 || segurando > 4.5) && this.reposicaoSegura(g, p.alvo, p.peloAlto))
      return this.passar(g, p.alvo, p.para, p.peloAlto, false);
    if (segurando < 4.5) {
      this.decideEm = this.t + 0.4;
      return;
    }
    // Chutão: para o companheiro mais adiantado.
    const alvo = this.times[g.lado].jogadores
      .filter((c) => c !== g && !c.expulso && dist(c.corpo.pos, g.corpo.pos) < 65)
      .sort((a, b) => this.q(g.lado, b.corpo.pos).x - this.q(g.lado, a.corpo.pos).x)[0];
    if (alvo) this.passar(g, alvo.corpo.pos, alvo, true, false);
  }

  /**
   * A reposição não passa perto de adversário: na bola curta, ninguém deles pode chegar no caminho
   * nem estar em cima de quem recebe. (Antes o goleiro rolava a bola para o atacante na entrada da
   * área.) Perto do próprio gol o cuidado é maior.
   */
  private reposicaoSegura(g: Jogador, alvo: Vetor, peloAlto: boolean): boolean {
    const de = g.corpo.pos;
    const d = dist(de, alvo) || 1;
    if (peloAlto && d * this.escala > 32) return true;
    return !this.times[this.outro(g.lado)].jogadores.some((o) => {
      if (o.expulso || o.goleiro) return false;
      const f = Math.max(
        0,
        Math.min(
          1,
          ((o.corpo.pos.x - de.x) * (alvo.x - de.x) + (o.corpo.pos.y - de.y) * (alvo.y - de.y)) /
            (d * d),
        ),
      );
      const longe = dist(o.corpo.pos, {
        x: de.x + (alvo.x - de.x) * f,
        y: de.y + (alvo.y - de.y) * f,
      });
      // Quanto mais longe na trajetória, mais tempo o adversário tem para chegar.
      return longe * this.escala < 3 + 0.18 * d * f * this.escala;
    });
  }

  /** Regra dos 8 segundos: o goleiro segurou demais, escanteio para o adversário. */
  private oitoSegundos(g: Jogador): void {
    const ataca = this.outro(g.lado);
    this.evento("oito-segundos", g.lado, g);
    this.times[ataca].est.escanteios++;
    this.evento("escanteio", ataca);
    this.reinicio(ataca, this.cantoPerto(g.lado, g.corpo.pos), "escanteio", 4);
  }

  /**
   * A falta. Na área do infrator é pênalti. Fora dela, no campo de ataque, o juiz dá a vantagem
   * se quem sofreu segue de pé com a bola (o cartão fica para a próxima parada). O cartão vem pela
   * gravidade (carrinho, por trás, atrasado) e pela chance clara de gol impedida (vermelho; na
   * área, tentando a bola, amarelo). Às vezes quem sofreu se machuca. Fora de perigo, o time que
   * sofreu pode cobrar rápido.
   */
  private cometerFalta(
    o: Jogador,
    j: Jogador,
    jeito: {
      porTras: boolean;
      carrinho: boolean;
      atrasado: number;
      tatica?: boolean;
      aereo?: boolean;
    },
  ): void {
    const ponto = { x: j.corpo.pos.x, y: j.corpo.pos.y };
    // A tela vê a falta chegando: o carrinho, o pé ou o corpo de quem fez. (Sem isso a falta não
    // aparecia: o jogo parava e já vinha a cobrança.)
    if (!o.goleiro)
      this.gesto(o, jeito.aereo ? "disputa" : jeito.carrinho ? "carrinho" : "desarme", {
        outro: j.i,
        toca: false,
      });
    // Quem sofre sente a pancada: cai (ou, na vantagem, só desequilibra).
    const queda = this.gesto(j, "derrubado", { outro: o.i, toca: false });
    // Pelo alto, quem sofre também subiu para a bola (e cai depois do contato).
    if (jeito.aereo) this.gesto(j, "disputa", { outro: o.i, toca: false });
    this.times[o.lado].est.faltas++;
    o.feitos.faltas++;
    j.feitos.faltasSofridas++;
    this.evento("falta", o.lado, o, {
      outro: j.id,
      x: Math.round(ponto.x * 10) / 10,
      y: Math.round(ponto.y * 10) / 10,
    });
    const penalti = this.naArea(o.lado, ponto);
    const qj = this.q(j.lado, ponto);
    const golDele = this.golQueAtaca(j.lado);
    const chanceClara =
      this.dono === j.i &&
      qj.x > 78 &&
      Math.abs(qj.y - MEIO_Y) < 16 &&
      !this.times[o.lado].jogadores.some(
        (d) => d !== o && !d.goleiro && dist(d.corpo.pos, golDele) < dist(ponto, golDele) - 1,
      );
    let cartao: "amarelo" | "vermelho" | null = null;
    if (chanceClara)
      cartao =
        (penalti && !jeito.porTras) || !this.rng.chance(CALIBRAGEM.vermelhoNaChanceClara)
          ? "amarelo"
          : "vermelho";
    else if (
      jeito.carrinho &&
      jeito.porTras &&
      this.rng.chance(0.02 + 0.04 * (o.v.agressividade / 100))
    )
      cartao = "vermelho";
    else {
      const gravidade =
        0.07 +
        (jeito.carrinho ? 0.16 : 0) +
        (jeito.porTras ? 0.12 : 0) +
        0.15 * Math.min(1, jeito.atrasado) +
        (qj.x > 60 ? 0.05 : 0) +
        // O bote duro do time leva mais cartão (e o que espera, menos).
        0.04 * this.times[o.lado].inst.bote +
        // A falta tática (parar o contra-ataque) é cartão quase sempre.
        (jeito.tatica ? 0.45 : 0);
      if (this.rng.chance(gravidade)) cartao = "amarelo";
    }
    // A pancada machuca mais quem tem risco alto (pesa pela raiz, como no motor de lances).
    if (
      this.rng.chance(
        0.012 *
          (1 + (jeito.carrinho ? 1.5 : 0) + (jeito.porTras ? 0.5 : 0)) *
          Math.sqrt(j.dados.risco ?? 1),
      )
    )
      this.lesionar(j);
    if (
      !penalti &&
      !j.lesionado &&
      !jeito.tatica &&
      qj.x > 45 &&
      this.dono === j.i &&
      this.rng.chance(0.15 + 0.35 * (j.v.equilibrio / 100))
    ) {
      this.evento("vantagem", j.lado, j);
      if (cartao) this.cartoesPendentes.push({ j: o, tipo: cartao });
      j.corpo.vel.x *= 0.7;
      j.corpo.vel.y *= 0.7;
      this.decideEm = this.t + 0.3;
      return;
    }
    queda.ate = this.t + TEMPO_NO_CHAO;
    if (cartao) this.d(chanceClara ? `cartao-chance-clara-${cartao}` : `cartao-${cartao}`);
    if (cartao && jeito.tatica) this.d("falta-tatica-cartao");
    if (cartao) this.aplicarCartao(o, cartao);
    // Quem sofreu a falta fica uns 2 s no chão antes de levantar (na tela ele cai, fica caído e
    // levanta; antes o motor já o levava para a cobrança e o corpo deitado deslizava).
    const levantaEm = this.t + TEMPO_NO_CHAO;
    if (penalti) {
      j.atordoadoAte = Math.max(j.atordoadoAte, levantaEm);
      this.times[j.lado].est.penaltis++;
      this.evento("penalti", j.lado, j);
      return this.reinicio(
        j.lado,
        this.q(j.lado, { x: COMPRIMENTO - 11, y: MEIO_Y }),
        "penalti",
        5,
      );
    }
    const perigo = dist(ponto, golDele) < 34;
    const rapida = !perigo && !cartao && !j.lesionado && this.rng.chance(0.12 + 0.4 * j.p.inquieto);
    if (rapida) this.d("cobranca-rapida");
    else j.atordoadoAte = Math.max(j.atordoadoAte, levantaEm);
    this.reinicio(j.lado, ponto, "falta", rapida ? 1 : perigo ? 4 : 3);
  }

  private aplicarCartoesPendentes(): void {
    const pendentes = this.cartoesPendentes;
    this.cartoesPendentes = [];
    for (const c of pendentes) this.aplicarCartao(c.j, c.tipo);
  }

  private aplicarCartao(o: Jogador, tipo: "amarelo" | "vermelho"): void {
    if (o.expulso) return;
    // No coletivo ninguém vai para o chuveiro: o treino é curto, e no 5 contra 5 o time ficava só com
    // o goleiro (e a partida quebrava, sem ninguém para cobrar a falta).
    if (this.formato) {
      if (o.amarelos++) return;
      this.times[o.lado].est.amarelos++;
      this.evento("cartao-amarelo", o.lado, o);
      return;
    }
    if (tipo === "amarelo") {
      o.amarelos++;
      this.times[o.lado].est.amarelos++;
      this.evento("cartao-amarelo", o.lado, o);
      if (o.amarelos < 2) return;
    }
    this.times[o.lado].est.vermelhos++;
    this.evento("cartao-vermelho", o.lado, o);
    this.expulsar(o);
  }

  /**
   * Expulso sai de campo e o time fica com um a menos. Sem o goleiro, um defensor vai para o gol
   * e, havendo troca e goleiro no banco, sai um jogador de linha para o goleiro entrar.
   */
  private expulsar(o: Jogador): void {
    const time = this.times[o.lado];
    o.expulso = true;
    o.feitos.saiuEm = Math.round(this.t * RELOGIO);
    time.jogadores = time.jogadores.filter((x) => x !== o);
    time.pedidas = time.pedidas.filter((p) => p.sai !== o.id);
    o.corpo.pos = { x: o.corpo.pos.x, y: o.corpo.pos.y < MEIO_Y ? -0.9 : LARGURA + 0.9 };
    o.corpo.vel = { x: 0, y: 0 };
    if (this.dono === o.i) this.dono = null;
    if (!o.goleiro) return;
    const novo = time.jogadores.filter((j) => !j.goleiro).sort((a, b) => a.vaga.x - b.vaga.x)[0];
    if (!novo) return;
    novo.goleiro = true;
    novo.vaga = o.vaga;
    const reserva = time.reservas.find((r) => r.posicao === "G");
    if (reserva && time.trocas + time.pedidas.length < this.maxTrocas)
      this.trocar(time, novo, reserva);
  }

  private lesionar(j: Jogador): void {
    if (j.lesionado) return;
    j.lesionado = true;
    this.evento("lesao", j.lado, j);
    j.corpo.energia = Math.max(0.05, (j.corpo.energia ?? 1) - 0.25);
    // A passada também: rende 60% (antes 85%).
    j.corpo.maxima *= NO_SACRIFICIO;
    j.corpo.aceleracao *= NO_SACRIFICIO;
    j.atordoadoAte = this.t + 3;
  }

  /**
   * Lesão sem falta: o juiz para o jogo e é bola ao chão para quem tinha a bola (na área, para o
   * goleiro dela).
   */
  private pararPorLesao(j: Jogador): void {
    this.lesionar(j);
    const ponto = {
      x: Math.max(1, Math.min(COMPRIMENTO - 1, this.bola.x)),
      y: Math.max(1, Math.min(LARGURA - 1, this.bola.y)),
    };
    const lado = this.dono !== null ? this.todos[this.dono]!.lado : this.ultimoToque;
    const recebe = this.naArea(this.outro(lado), ponto) ? this.outro(lado) : lado;
    this.evento("bola-ao-chao", recebe);
    this.reinicio(recebe, ponto, "bola-ao-chao", 4);
  }

  // ---------------------------------------------------------------- substituições

  /**
   * Pede uma troca. Ela só acontece com a bola parada, 1 s depois de parar (nunca com a bola em
   * jogo). Devolve false se não dá (limite de 5, quem sai não está em campo, quem entra não está no
   * banco ou já foi pedido).
   */
  pedirTroca(lado: LadoCampo, sai: string, entra: string): boolean {
    const time = this.times[lado];
    if (time.trocas + time.pedidas.length >= this.maxTrocas) return false;
    if (!time.jogadores.some((j) => j.id === sai)) return false;
    if (!time.reservas.some((r) => r.id === entra)) return false;
    if (time.pedidas.some((p) => p.sai === sai || p.entra === entra)) return false;
    time.pedidas.push({ sai, entra });
    if (this.cobranca) this.agendarTrocas();
    return true;
  }

  private agendarTrocas(): void {
    this.trocasAutomaticasAgora();
    if (!this.times.casa.pedidas.length && !this.times.fora.pedidas.length) return;
    if (this.trocasEm === null) this.trocasEm = this.t + 1;
    this.paradaAte = Math.max(this.paradaAte, this.trocasEm + 1.5);
  }

  /** O time do computador troca quem se machucou e, do meio do 2º tempo em diante, quem cansou. */
  private trocasAutomaticasAgora(): void {
    for (const lado of this.trocasAutomaticas) {
      const time = this.times[lado];
      for (const j of time.jogadores) {
        if (time.trocas + time.pedidas.length >= this.maxTrocas) break;
        if (time.pedidas.some((p) => p.sai === j.id)) continue;
        const cansado = !j.goleiro && this.t > 330 && (j.corpo.energia ?? 1) < 0.75;
        if (!j.lesionado && !cansado) continue;
        const usadas = new Set(time.pedidas.map((p) => p.entra));
        const livres = time.reservas.filter((r) => !usadas.has(r.id));
        const reserva =
          livres.find((r) => r.posicao === j.posicao) ??
          livres.find((r) => (r.posicao === "G") === j.goleiro);
        if (reserva) time.pedidas.push({ sai: j.id, entra: reserva.id });
      }
    }
  }

  private fazerTrocas(): void {
    this.trocasEm = null;
    for (const lado of ["casa", "fora"] as const) {
      const time = this.times[lado];
      for (const p of time.pedidas) {
        const sai = time.jogadores.find((j) => j.id === p.sai);
        const entra = time.reservas.find((r) => r.id === p.entra);
        if (sai && entra && time.trocas < this.maxTrocas) this.trocar(time, sai, entra);
      }
      time.pedidas = [];
    }
  }

  /** Quem entra pega a vaga e a função de quem sai e entra pelo meio do campo, na lateral. */
  private trocar(time: Time, sai: Jogador, entra: JogadorPartida): void {
    const k = sai.i - (time.lado === "casa" ? 0 : this.porTime);
    const novo = this.criar(
      entra,
      sai.vaga,
      time.lado,
      k,
      null,
      time.forma,
      time.individuais[entra.id],
    );
    novo.goleiro = sai.goleiro;
    novo.corpo.pos = { x: MEIO_X, y: -0.5 };
    time.jogadores[time.jogadores.indexOf(sai)] = novo;
    this.todos[sai.i] = novo;
    time.reservas = time.reservas.filter((r) => r.id !== entra.id);
    this.saidos.push(sai);
    time.trocas++;
    time.est.substituicoes++;
    sai.feitos.saiuEm = Math.round(this.t * RELOGIO);
    this.eventos.push({
      t: this.t,
      minuto: this.relogio.minuto,
      periodo: this.relogio.periodo,
      segundo: this.relogio.segundo,
      tipo: "substituicao",
      lado: time.lado,
      jogador: sai.id,
      entra: novo.id,
    });
    for (const lista of [
      this.arranjo.cabeceadores,
      this.arranjo.marcadores,
      this.arranjo.barreira,
      this.arranjo.zona,
      this.arranjo.curto,
      this.arranjo.rebote,
      this.arranjo.atras,
      this.arranjo.naFrente,
    ]) {
      const k2 = lista.indexOf(sai);
      if (k2 >= 0) lista[k2] = novo;
    }
    // Se quem saiu ia cobrar, cobra outro.
    if (this.cobranca && this.cobranca.cobrador === sai.i) {
      const c = this.cobranca;
      const quem = this.cobradorPara(c.lado, c.ponto, c.tipo);
      quem.corpo.pos = {
        x: c.ponto.x + (this.atacaParaDireita(c.lado) ? -0.6 : 0.6),
        y: c.ponto.y,
      };
      quem.corpo.vel = { x: 0, y: 0 };
      this.darBola(quem);
      c.cobrador = quem.i;
    } else if (this.dono === sai.i) this.dono = null;
  }

  // ---------------------------------------------------------------- para testes e treino

  /**
   * Apita um lance agora (testes e, mais tarde, o modo de treino de bola parada): uma cobrança no
   * ponto dado ou no lugar de costume, ou uma lesão com bola ao chão.
   */
  apitar(tipo: TipoDeCobranca | "lesao", lado: LadoCampo, ponto?: Vetor): void {
    if (tipo === "lesao") {
      const j =
        (this.dono !== null && this.todos[this.dono]!.lado === lado
          ? this.todos[this.dono]
          : undefined) ??
        this.times[lado].jogadores.find((x) => !x.goleiro) ??
        this.times[lado].jogadores[0]!;
      return this.pararPorLesao(j);
    }
    const padrao: Record<TipoDeCobranca, Vetor> = {
      penalti: { x: COMPRIMENTO - 11, y: MEIO_Y },
      escanteio: { x: COMPRIMENTO - 0.3, y: 0.3 },
      falta: { x: COMPRIMENTO - 22, y: MEIO_Y - 4 },
      indireto: { x: COMPRIMENTO - 30, y: MEIO_Y },
      lateral: { x: 70, y: 0.3 },
      meta: { x: 5.5, y: MEIO_Y - 9 },
      saida: { x: MEIO_X, y: MEIO_Y },
      "bola-ao-chao": { x: 60, y: MEIO_Y },
    };
    const espera: Record<TipoDeCobranca, number> = {
      penalti: 5,
      escanteio: 4,
      falta: 4,
      indireto: 3,
      lateral: 2,
      meta: 3,
      saida: 1.5,
      "bola-ao-chao": 4,
    };
    if (tipo === "penalti") {
      this.times[lado].est.penaltis++;
      this.evento("penalti", lado);
    }
    this.reinicio(lado, ponto ?? this.q(lado, padrao[tipo]), tipo, espera[tipo]);
  }

  // ---------------------------------------------------------------- bola solta

  /**
   * O passe que acabou de sair não é dele: quem está ao lado do companheiro que tocou deixa a bola
   * seguir. (Antes o zagueiro a 3 metros devolvia de cabeça o chutão do próprio goleiro.)
   */
  private deixaPassar(j: Jogador): boolean {
    if (!this.passe || this.passe.para === j.i || this.passe.para < 0) return false;
    const de = this.todos[this.passe.de]!;
    return de.lado === j.lado && dist(de.corpo.pos, j.corpo.pos) * this.escala < 9;
  }

  private bolaSolta(): void {
    const b = this.bola;
    if (b.z > ALCANCE_DE_ALTURA + 0.5) return;
    // Quem está ao alcance da bola tenta dominar; havendo dois perto, disputa.
    const perto = this.todos
      .filter(
        (j) =>
          !j.expulso &&
          j.atordoadoAte <= this.t &&
          !(j.i === this.ultimoJogador && this.t - this.bateuEm < 1.0) &&
          this.defesa?.g !== j.i &&
          !this.deixaPassar(j) &&
          (j.goleiro ? this.alcanceDoGoleiro(j) : b.z <= ALCANCE_DE_ALTURA ? 0.9 : 0) /
            this.escala >
            dist(j.corpo.pos, b),
      )
      // Na bola alta, as mãos do goleiro chegam antes da cabeça dos outros.
      .sort(
        (a, c) =>
          dist(a.corpo.pos, b) -
          (a.goleiro && b.z > 1.4 ? 0.6 : 0) -
          (dist(c.corpo.pos, b) - (c.goleiro && b.z > 1.4 ? 0.6 : 0)),
      );
    if (!perto.length) return;
    const j = perto[0]!;
    // O goleiro na área dele pega com as mãos, menos o passe de um companheiro (recuo e
    // lateral), que ele só pode dominar com os pés.
    const doCompanheiro = !!this.passe && this.todos[this.passe.de]!.lado === j.lado;
    if (j.goleiro && this.naAreaDe(j) && !doCompanheiro) return this.defender(j);
    // Impedimento: o passe era para ele e ele estava impedido na hora do passe.
    if (this.passe && this.passe.para === j.i && this.estavaImpedido) {
      this.estavaImpedido = false;
      this.times[j.lado].est.impedimentos++;
      this.evento("impedimento", j.lado, j);
      return this.reinicio(
        this.outro(j.lado),
        { x: j.corpo.pos.x, y: Math.max(0.5, Math.min(LARGURA - 0.5, j.corpo.pos.y)) },
        "indireto",
        3,
      );
    }
    // Na própria área, com atacante em cima, o defensor corta o passe do adversário: muitas vezes
    // para escanteio, às vezes para longe.
    const passeDeles = !!this.passe && this.todos[this.passe.de]!.lado !== j.lado;
    if (
      passeDeles &&
      !j.goleiro &&
      this.naArea(j.lado, j.corpo.pos) &&
      this.todos.some(
        (o) => !o.expulso && o.lado !== j.lado && dist(o.corpo.pos, j.corpo.pos) < 4.5,
      ) &&
      this.rng.chance(CALIBRAGEM.corteNaArea)
    ) {
      this.d("corte-na-area");
      this.ultimoToque = j.lado;
      this.ultimoJogador = j.i;
      if (this.rng.chance(0.8)) {
        const ataca = this.outro(j.lado);
        this.times[ataca].est.escanteios++;
        this.evento("escanteio", ataca);
        this.gesto(j, b.z > 1.2 ? "cabeceio" : "passe", {
          para: this.q(j.lado, { x: -3, y: this.q(j.lado, b).y }),
        });
        this.mandarParaFora(j.lado, b, Math.max(0.2, b.z));
        return this.reinicio(ataca, this.cantoPerto(j.lado, j.corpo.pos), "escanteio", 4);
      }
      return this.cabecear(j);
    }
    // A bola nas costas da zaga chega em quem corria para ela: domina na corrida ou perde no corpo
    // para o zagueiro que voltou.
    // (Acima dos 2 m ele espera a bola descer, sem pular de cabeça.)
    if (this.passe?.profundidade && this.passe.para === j.i && !this.estavaImpedido) {
      if (b.z > 2 || this.dominioNaCorrida(j)) return;
    }
    // Bola alta: com adversário perto ou dentro de uma das áreas, vai de cabeça (o cruzamento
    // que chega num companheiro conta como certo).
    if (b.z > 1.2 && !j.goleiro) {
      const q = this.q(j.lado, j.corpo.pos);
      // Na própria área ele só tira de cabeça a bola dos outros: a do companheiro ele domina.
      const daCasa = !!this.passe && this.todos[this.passe.de]!.lado === j.lado;
      const emArea = (q.x > 88.5 || (q.x < 22 && !daCasa)) && Math.abs(q.y - MEIO_Y) < 24;
      const rivalPerto = this.todos.some(
        (o) =>
          !o.expulso &&
          o.lado !== j.lado &&
          !o.goleiro &&
          dist(o.corpo.pos, j.corpo.pos) < 1.8 / this.escala,
      );
      if (emArea || rivalPerto) {
        if (this.passe?.cruzamento && this.todos[this.passe.de]!.lado === j.lado)
          this.times[j.lado].est.cruzamentosCertos++;
        return this.bolaAerea(j);
      }
    }
    const velocidade = Math.hypot(b.vx, b.vy);
    // Dominar bola forte depende do controle.
    const domina = chanceDeVencer(
      (j.v.controle / 100) * this.espNoLance(j, "dominio"),
      Math.min(1, velocidade / 22),
      5,
      CALIBRAGEM.dominio,
    );
    if (!this.rng.chance(domina)) {
      // Escapou do domínio: a bola espirra.
      const lado = this.rng.float(-1, 1);
      const vx = b.vx;
      b.vx = b.vx * 0.45 - b.vy * 0.35 * lado;
      b.vy = b.vy * 0.45 + vx * 0.35 * lado;
      j.atordoadoAte = this.t + 0.3;
      return;
    }
    if (this.passe && this.passe.de !== j.i && this.todos[this.passe.de]!.lado === j.lado) {
      this.times[j.lado].est[this.passe.cruzamento ? "cruzamentosCertos" : "passesCertos"]++;
      if (!this.passe.cruzamento) this.todos[this.passe.de]!.feitos.passesCertos++;
      this.ultimoPasse = { de: this.passe.de, para: j.i, t: this.t };
      this.marcarPasseGravado(true);
    }
    if (this.passe) {
      const doCompanheiro = this.todos[this.passe.de]!.lado === j.lado;
      this.d(doCompanheiro ? "rec-companheiro" : "rec-adversario");
      if (!doCompanheiro) {
        this.confiar(this.todos[this.passe.de], -0.03);
        j.feitos.interceptacoes++;
        this.times[j.lado].est.interceptacoes++;
        if (this.q(j.lado, j.corpo.pos).x > MEIO_X) this.times[j.lado].est.recuperacoesNoAtaque++;
      }
    }
    this.darBola(j);
  }

  /**
   * O lançamento nas costas da zaga: quem corria para a bola tenta dominar sem parar. Contra o
   * zagueiro mais perto (até 2 m), decidem o pique, o domínio e o tempo de bola de um e o pique, a
   * marcação e a leitura do outro; quem está entre a bola e o gol leva vantagem. (Antes virava
   * sempre disputa de cabeça e sobrava para qualquer um: a bola nas costas nunca dava em nada, e
   * adiantar a zaga não tinha risco.) Ganhando, o zagueiro fica para trás.
   */
  private dominioNaCorrida(j: Jogador): boolean {
    const gol = this.golQueAtaca(j.lado);
    let rival: Jogador | null = null;
    let perto = 2 / this.escala;
    for (const o of this.times[this.outro(j.lado)].jogadores) {
      if (o.goleiro || o.atordoadoAte > this.t) continue;
      const d = dist(o.corpo.pos, j.corpo.pos);
      if (d < perto) {
        perto = d;
        rival = o;
      }
    }
    if (!rival) return false;
    const a = this.valenciasNoMomento(j);
    const z = this.valenciasNoMomento(rival);
    const ataque =
      ((0.4 * a.pique + 0.35 * a.controle + 0.25 * a.tempoDeBola) / 100) *
      this.espNoLance(j, "dominio");
    const defesa = (0.4 * z.pique + 0.35 * z.marcacao + 0.25 * z.interceptacao) / 100;
    const naFrente = dist(rival.corpo.pos, gol) < dist(j.corpo.pos, gol);
    this.d("costas-disputa");
    if (!this.rng.chance(chanceDeVencer(ataque, defesa, 6, naFrente ? -0.6 : 0.8))) return false;
    this.d("costas-domina");
    this.d(`costas-domina-${j.lado}`);
    rival.atordoadoAte = this.t + 0.5;
    this.boteNoDonoAte = this.t + 0.6;
    const de = this.passe!.de;
    this.times[j.lado].est.passesCertos++;
    this.todos[de]!.feitos.passesCertos++;
    this.ultimoPasse = { de, para: j.i, t: this.t };
    this.marcarPasseGravado(true);
    this.d("rec-companheiro");
    this.darBola(j);
    return true;
  }

  private estavaImpedido = false;
  /** Quem acabou de bater na bola não toca nela de novo logo em seguida. */
  private bateuEm = 0;
  /** O último chute: quando saiu e de que time (o goleiro reage e mergulha). */
  private chute: {
    em: number;
    lado: LadoCampo;
    de: number;
    xg: number;
    x: number;
    y: number;
    penalti: boolean;
    /** Quem deu o passe para o chute (a assistência, se for gol). */
    assistencia: number | null;
    /** A especialidade de quem chutou que pesou no chute. */
    especialidade?: EventoTR["especialidade"];
  } | null = null;
  /** Mapa de calor (segundos de relógio em cada célula, por jogador) e os passes, se pedidos. */
  calor: Record<string, number[]> | null = null;
  passesGravados: PasseGravado[] | null = null;
  private passeAberto: number | null = null;

  private esquentar(j: Jogador): void {
    const q = this.q(j.lado, j.corpo.pos);
    const col = Math.max(
      0,
      Math.min(MAPA_COLUNAS - 1, Math.floor((q.x / COMPRIMENTO) * MAPA_COLUNAS)),
    );
    const lin = Math.max(0, Math.min(MAPA_LINHAS - 1, Math.floor((q.y / LARGURA) * MAPA_LINHAS)));
    const mapa = (this.calor![j.id] ??= new Array<number>(MAPA_COLUNAS * MAPA_LINHAS).fill(0));
    mapa[lin * MAPA_COLUNAS + col]! += PASSO * RELOGIO;
  }

  private gravarPasse(j: Jogador, para: Jogador, destino: Vetor): void {
    if (!this.passesGravados) return;
    const a = this.q(j.lado, j.corpo.pos);
    const b = this.q(j.lado, destino);
    const um = (n: number) => Math.round(n * 10) / 10;
    this.passeAberto = this.passesGravados.length;
    this.passesGravados.push({
      t: Math.round(this.t * RELOGIO),
      time: j.lado,
      de: j.id,
      para: para.id,
      x1: um(a.x),
      y1: um(a.y),
      x2: um(b.x),
      y2: um(b.y),
      certo: false,
    });
  }

  private marcarPasseGravado(certo: boolean): void {
    if (this.passeAberto === null || !this.passesGravados) return;
    this.passesGravados[this.passeAberto]!.certo = certo;
    this.passeAberto = null;
  }

  /** Lance do chute (desfecho): quem chutou, de onde, a chance de gol e onde a bola terminou. */
  private eventoDoChute(tipo: TipoDeEventoTR, outro?: Jogador, destino?: Vetor): void {
    const c = this.chute;
    if (!c) return;
    const um = (n: number) => Math.round(n * 10) / 10;
    // Na defesa e no bloqueio, a especialidade de quem defendeu; nos outros, a de quem chutou.
    const defende = tipo === "defesa" || tipo === "bloqueio" || tipo === "penalti-perdido";
    const especialidade = (defende ? this.especialidadeDe(outro) : undefined) ?? c.especialidade;
    this.evento(tipo, c.lado, this.todos[c.de], {
      ...(outro ? { outro: outro.id } : {}),
      x: c.x,
      y: c.y,
      valor: c.xg,
      ...(destino ? { destino: { x: um(destino.x), y: um(destino.y) } } : {}),
      ...(c.penalti ? { penalti: true } : {}),
      ...(especialidade ? { especialidade } : {}),
    });
  }

  /** Quando quem está com a bola a recebeu (para a finalização de primeira). */
  private recebeuEm = 0;
  /** A altura da bola quando o dono a dominou (para o voleio). */
  private alturaNaRecepcao = 0;

  /** O último passe certo (para a assistência e o passe decisivo). */
  private ultimoPasse: { de: number; para: number; t: number } | null = null;

  /** Chute em andamento contra este goleiro. */
  private chuteContra(g: Jogador): boolean {
    return (
      !!this.chute &&
      this.chute.lado !== g.lado &&
      this.dono === null &&
      this.t - this.chute.em < 2.5
    );
  }

  /**
   * Até onde o goleiro alcança: parado, o braço (1,1 m); num chute, depois de reagir, o mergulho
   * cresce com a elasticidade até uns 2,6 m.
   */
  private alcanceDoGoleiro(g: Jogador): number {
    if (!this.naAreaDe(g)) return 0.9;
    // Bem colocado, o goleiro já cobre mais do gol antes de se mexer.
    const base =
      (CALIBRAGEM.bracoDoGoleiro + 0.5 * (nota(g.d, "colocacao") / 100)) *
      (1 + ESP_POR_NIVEL * this.nivelEsp(g, "goleiroDeSaida"));
    // Bola alta (cruzamento, lançamento): o goleiro que sai bem vai buscar mais longe.
    if (!this.chuteContra(g))
      return this.bola.z > 1.4 ? base + 0.8 * (nota(g.d, "saida") / 100) : base;
    const reacao = 0.26 - 0.12 * (nota(g.d, "reflexo") / 100);
    const mergulho = Math.max(0, Math.min(1, (this.t - this.chute!.em - reacao) / 0.4));
    return base + mergulho * (1.0 + 1.1 * (nota(g.d, "elasticidade") / 100)) * CALIBRAGEM.mergulho;
  }

  /** Onde a bola do chute cruza a linha do gol (para o goleiro se jogar). */
  private destinoDoChute(g: Jogador): Vetor {
    const golX = this.q(g.lado, { x: 0, y: MEIO_Y }).x;
    const b = this.bola;
    const tempo = b.vx !== 0 ? (golX - b.x) / b.vx : 0;
    const y = tempo > 0 ? b.y + b.vy * tempo : b.y;
    const frente = golX === 0 ? 0.6 : -0.6;
    return {
      x: golX + frente,
      y: Math.max(MEIO_Y - MEIA_BOCA - 0.5, Math.min(MEIO_Y + MEIA_BOCA + 0.5, y)),
    };
  }

  private naAreaDe(j: Jogador): boolean {
    const q = this.q(j.lado, j.corpo.pos);
    return q.x < 16.5 && Math.abs(q.y - MEIO_Y) < 20.16;
  }

  private notasDoGoleiro(g: Jogador): NotasDoGoleiro {
    return {
      reflexo: nota(g.d, "reflexo"),
      elasticidade: nota(g.d, "elasticidade"),
      colocacao: nota(g.d, "colocacao"),
    };
  }

  /**
   * O chute saiu: o goleiro lê a bola, reage e se joga. Aqui sai se ele chega e o que faz com ela; o
   * toque acontece quando a bola passa por ele (`resolverDefesa`). Serve também para o segundo
   * chute, com ele ainda no chão: quem não levantou só alcança o que passa em cima dele.
   */
  /**
   * O plano de defesa mudou antes de a bola chegar (desviou, bloquearam): o goleiro ainda se joga, mas
   * a tela não pode levar a bola para onde ele ia tocar nela.
   */
  private desistirDaDefesa(): void {
    for (const g of this.gestos)
      if (g.t > this.t && g.desde !== undefined && g.toca) {
        g.toca = false;
        g.segura = false;
      }
    this.defesa = null;
  }

  private planejarDefesa(atraso = 0): void {
    this.desistirDaDefesa();
    this.defesa = null;
    const c = this.chute;
    if (!c) return;
    const g = this.times[this.outro(c.lado)].jogadores.find((o) => o.goleiro && !o.expulso);
    if (!g || !this.naAreaDe(g)) return;
    const golX = this.q(g.lado, { x: 0, y: MEIO_Y }).x;
    // Já passou por ele (driblado, ou saiu e perdeu a bola): o gol está vazio, não adianta pular.
    if (Math.abs(this.bola.x - golX) < Math.abs(g.corpo.pos.x - golX) - 0.8) return;
    const { noGoleiro, noGol } = caminhoDoChute(this.bola, g.corpo.pos, golX, this.escala);
    if (!noGol) return;
    const n = this.notasDoGoleiro(g);
    const contato = this.t + noGoleiro.t;
    const b = noGoleiro.b;
    const lateral = (b.y - g.corpo.pos.y) * this.escala;
    const passa = dist(b, g.corpo.pos) * this.escala;
    const vaiNoGol = Math.abs(noGol.y - MEIO_Y) < MEIA_BOCA + 0.15 && noGol.z < TRAVESSAO + 0.1;
    const ponto = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz };
    if (this.penalti) {
      // No pênalti ele escolhe o canto e se joga junto com a batida.
      const lado = this.penalti.mergulho.y > MEIO_Y ? 1 : -1;
      const defende = this.penalti.defende;
      this.defesa = {
        g: g.i,
        chuteEm: c.em,
        reage: this.t + 0.08,
        contato,
        ponto,
        gesto: "mergulho",
        lado,
        desfecho: defende ? "espalma" : "passa",
        esticada: 1,
      };
      this.jogarSe(g, defende ? Math.max(1, Math.abs(lateral)) : 2.7);
      return;
    }
    // Gente na frente atrapalha a visão; no chão, ele ainda precisa se levantar.
    const naFrente = this.todos.filter((o) => {
      if (o.goleiro || o.expulso || o.i === c.de) return false;
      const f = (o.corpo.pos.x - this.bola.x) / (g.corpo.pos.x - this.bola.x || 1);
      if (f < 0.15 || f > 0.95) return false;
      const y = this.bola.y + (g.corpo.pos.y - this.bola.y) * f;
      return Math.abs(o.corpo.pos.y - y) * this.escala < 0.8;
    }).length;
    const noChao = Math.max(0, (g.voo?.levanta ?? g.atordoadoAte) - this.t);
    const reage =
      this.t +
      Math.max(
        0.06,
        tempoDeReagir(n) + atraso + 0.05 * Math.min(2, naFrente) + this.rng.normal(0, 0.025),
      ) +
      noChao;
    const distancia = distanciaDaMao(passa, b.z);
    // Não vai no gol e passa longe: acompanha com os olhos. Perto da trave, se joga por garantia.
    if (!vaiNoGol && (distancia > 2.6 || Math.abs(noGol.y - MEIO_Y) > MEIA_BOCA + 1.2)) return;
    const alcance =
      alcanceDaDefesa(n, contato - reage) *
      CALIBRAGEM.mergulho *
      (1 + ESP_POR_NIVEL * this.nivelEsp(g, "goleiroDeSaida"));
    const folga = alcance - distancia + this.rng.normal(0, 0.16);
    const esticada = Math.max(0, Math.min(1, distancia / Math.max(0.5, alcance)));
    const gesto = gestoDaDefesa(Math.abs(lateral), b.z);
    let desfecho: PlanoDeDefesa["desfecho"] = "passa";
    if (vaiNoGol && folga >= 0) {
      // A mão chega: segurar, espalmar ou só resvalar depende dele e da força da bola.
      const { defende, agarra } = this.maosDoGoleiro(g, b, esticada);
      desfecho = !this.rng.chance(defende)
        ? "desvia"
        : gesto !== "espalma" &&
            this.rng.chance(agarra * (1.2 - 0.5 * esticada) * CALIBRAGEM.encaixe)
          ? "agarra"
          : "espalma";
    } else if (vaiNoGol && folga > -0.22 && this.rng.chance(0.4)) desfecho = "desvia";
    this.defesa = {
      g: g.i,
      chuteEm: c.em,
      reage,
      contato,
      ponto,
      gesto,
      lado: Math.abs(lateral) < 0.25 ? 0 : lateral > 0 ? 1 : -1,
      desfecho,
      esticada,
    };
    this.jogarSe(g, Math.min(desfecho === "passa" ? alcance : distancia, Math.abs(lateral)));
  }

  /** O goleiro sai do lugar para a bola: o corpo voa até as mãos chegarem a `mao` metros dele. */
  private jogarSe(g: Jogador, mao: number): void {
    const d = this.defesa!;
    const n = this.notasDoGoleiro(g);
    const lado = d.lado || 1;
    // Esticado, as mãos ficam 1 m à frente do corpo; de pé, ele só dá o passo que falta.
    const braco = d.gesto === "mergulho" ? 1 : 0.35;
    const anda = Math.max(0, mao - braco) / this.escala;
    // Sem tempo, o corpo ainda sai: chega depois da bola.
    // Se toca na bola, a mão está lá na hora em que ela chega.
    const salto = d.gesto === "mergulho" ? 0.28 : 0.15;
    // Sem tempo de reagir (cara a cara), ele se joga junto com o chute, no palpite, e não depois de a
    // bola passar; se ainda está se levantando, vai quando consegue.
    const livre = Math.max(this.t, (g.voo?.levanta ?? g.atordoadoAte) || 0);
    const inicio = Math.max(livre, Math.min(d.reage, d.contato - salto));
    const fim = d.desfecho === "passa" ? Math.max(d.contato, inicio + salto) : d.contato;
    const levanta = fim + tempoNoChao(d.gesto, n);
    g.voo = {
      de: { ...g.corpo.pos },
      para: { x: g.corpo.pos.x, y: g.corpo.pos.y + lado * anda },
      inicio,
      fim,
      levanta,
    };
    g.atordoadoAte = Math.max(g.atordoadoAte, levanta);
    this.gesto(g, d.gesto, {
      t: fim,
      // (A tela está um pouco atrás do motor: o corpo já sai na hora da batida.)
      desde: livre > this.t ? inicio : Math.min(inicio, Math.max(this.t - 0.15, fim - salto)),
      ate: levanta,
      lado: d.lado,
      toca: d.desfecho !== "passa",
      segura: d.desfecho === "agarra",
      x: d.ponto.x,
      y: d.ponto.y,
      z: d.ponto.z,
    });
  }

  /** O corpo do goleiro no ar, no chão e levantando. */
  private voar(g: Jogador): void {
    const v = g.voo!;
    const t = this.t + PASSO;
    const p = Math.max(0, Math.min(1, (t - v.inicio) / Math.max(0.05, v.fim - v.inicio)));
    const s = 1 - (1 - p) ** 1.4;
    const x = v.de.x + (v.para.x - v.de.x) * s;
    const y = v.de.y + (v.para.y - v.de.y) * s;
    g.corpo.vel = { x: (x - g.corpo.pos.x) / PASSO, y: (y - g.corpo.pos.y) / PASSO };
    g.corpo.pos = { x, y };
    if (t >= v.levanta) {
      g.voo = null;
      g.corpo.vel = { x: 0, y: 0 };
    }
  }

  /**
   * A bola chega no goleiro neste passo: agarra, espalma, resvala ou passa. Devolve se tratou dela
   * (com o toque no instante certo, no meio do passo).
   */
  private resolverDefesa(): boolean {
    const d = this.defesa;
    if (!d) return false;
    if (!this.chute || this.chute.em !== d.chuteEm) {
      this.desistirDaDefesa();
      return false;
    }
    if (d.contato >= this.t + PASSO - 1e-9) return false;
    const g = this.todos[d.g]!;
    this.defesa = null;
    if (d.desfecho === "passa") {
      this.d("defesa-nao-chegou");
      return true;
    }
    const { x, y, z, vx, vy, vz } = d.ponto;
    this.bola = { ...this.bola, x, y, z, vx, vy, vz };
    this.restoDoPasso = Math.max(0.01, this.t + PASSO - Math.max(this.t, d.contato));
    if (d.desfecho === "desvia") {
      // Tocou, mas a bola segue: perde força e muda um pouco de rumo (entra, bate na trave ou sai).
      this.d("defesa-falhou");
      this.ultimoToque = g.lado;
      this.bola.vx *= 0.75;
      this.bola.vy = this.bola.vy * 0.75 + d.lado * this.rng.float(0, 2.2);
      this.bola.vz = this.bola.vz * 0.6 + this.rng.float(0, 1.5);
      return true;
    }
    const noPenalti = !!this.penalti;
    this.contarDefesa(g);
    this.chute = null;
    this.penalti = null;
    if (d.desfecho === "agarra") {
      this.darBola(g, true);
      this.decideEm = (g.voo?.levanta ?? this.t) + this.tempoComAMao(g);
      return true;
    }
    this.espalmar(g, noPenalti);
    return true;
  }

  /** Reflexos e mãos contra a força da bola e o quanto ele se esticou. */
  private maosDoGoleiro(
    g: Jogador,
    b: Bola,
    esticada: number,
  ): { defende: number; agarra: number } {
    const v = Math.hypot(b.vx, b.vy, b.vz);
    const chutador = this.chute ? this.todos[this.chute.de] : undefined;
    this.espUsada.delete(g.id);
    const reflexo =
      ((nota(g.d, "reflexo") + nota(g.d, "elasticidade") + nota(g.d, "encaixe")) / 300) *
      this.espNoLance(g, "paredao", chutador);
    return {
      defende: chanceDeVencer(reflexo, (v / 30) * 0.6 + esticada * 0.5, 5, CALIBRAGEM.defesa),
      agarra: chanceDeVencer(reflexo * this.espNoLance(g, "maosSeguras"), v / 32, 6, 0.6),
    };
  }

  /** Defesa de chute do adversário: nas contas dele, do time e na narração. */
  private contarDefesa(g: Jogador): void {
    if (!this.chute || this.chute.lado === g.lado) return;
    g.feitos.defesas++;
    this.times[g.lado].est.defesas++;
    this.eventoDoChute("defesa", g, { x: g.corpo.pos.x, y: g.corpo.pos.y });
    if (this.chute.penalti) this.eventoDoChute("penalti-perdido", g);
    this.confiar(g, 0.05);
  }

  /**
   * Espalma para longe do perigo: muitas vezes pela linha de fundo, por fora da trave ou por cima (a
   * bola sai de campo e vira escanteio); senão para o lado, longe do meio da área.
   */
  private espalmar(g: Jogador, noPenalti = false): void {
    const b = this.bola;
    const fundo = this.atacaParaDireita(g.lado) ? -1 : 1;
    const golX = this.q(g.lado, { x: 0, y: MEIO_Y }).x;
    const lado = Math.sign(b.y - g.corpo.pos.y) || Math.sign(b.y - MEIO_Y) || 1;
    this.ultimoToque = g.lado;
    this.ultimoJogador = g.i;
    this.bateuEm = this.t;
    this.passe = null;
    this.dono = null;
    if (this.rng.chance(noPenalti ? 0.5 : CALIBRAGEM.escanteioNaEspalmada)) {
      const ate = Math.max(0.3, Math.abs(golX - b.x));
      const porCima = b.z > 1.5 && Math.abs(b.y - MEIO_Y) < 2.6;
      const vx = porCima ? 5 : this.rng.float(5, 8);
      const tempo = ate / vx;
      const alvoY = porCima ? b.y : MEIO_Y + lado * (MEIA_BOCA + this.rng.float(0.8, 3));
      this.bola = {
        ...b,
        vx: fundo * vx,
        vy: Math.max(-14, Math.min(14, (alvoY - b.y) / tempo)),
        // Por cima: passa a uns 3 m na linha.
        vz: porCima
          ? (3.1 + this.rng.float(0, 0.5) - b.z) / tempo + 4.9 * tempo
          : this.rng.float(1, 3),
        efeito: 0,
      };
      // Não coube (a bola chegou longe demais da trave): vai para o lado mesmo.
      const naLinha = b.y + this.bola.vy * tempo;
      if (porCima || Math.abs(naLinha - MEIO_Y) > MEIA_BOCA + 0.5) return;
    }
    this.bola = {
      ...b,
      z: Math.max(0.2, b.z),
      vx: -fundo * this.rng.float(1.5, 5),
      vy: lado * this.rng.float(6, 10),
      vz: this.rng.float(1, 3),
      efeito: 0,
    };
  }

  /**
   * O goleiro chega numa bola que não é chute direto (cruzamento, sobra, passe do adversário):
   * agarra, espalma ou perde a passada.
   */
  private defender(g: Jogador): void {
    const b = this.bola;
    const chuteDeAdversario = this.ultimoToque !== g.lado;
    const esticada = Math.min(
      1,
      dist(g.corpo.pos, b) / Math.max(1, this.alcanceDoGoleiro(g) / this.escala),
    );
    const { defende, agarra } = this.maosDoGoleiro(g, b, esticada);
    const n = this.notasDoGoleiro(g);
    const gesto: GestoDoGoleiro =
      b.z > 1.5 ? "agarra-alto" : b.z < 0.4 && Math.hypot(b.vx, b.vy) > 6 ? "rasteira" : "agarra";
    const mostrar = (tipo: GestoDoGoleiro, toca: boolean, segura = false) =>
      this.gesto(g, tipo, { ate: this.t + tempoNoChao(tipo, n), toca, segura });
    if (chuteDeAdversario && !this.rng.chance(defende)) {
      g.atordoadoAte = this.t + 0.9;
      this.d("defesa-falhou");
      mostrar(gesto, false);
      return;
    }
    const noPenalti = !!this.penalti;
    if (chuteDeAdversario) this.contarDefesa(g);
    this.chute = null;
    this.penalti = null;
    if (!noPenalti && this.rng.chance(agarra * (1.2 - 0.5 * esticada) * CALIBRAGEM.encaixe)) {
      mostrar(gesto, true, true);
      this.darBola(g, true);
      this.decideEm = this.t + this.tempoComAMao(g);
      return;
    }
    mostrar(b.z > 1.2 ? "espalma" : "rasteira", true);
    g.atordoadoAte = this.t + 0.5;
    this.espalmar(g, noPenalti);
  }

  /**
   * O cruzamento passa perto do gol: o goleiro que confia na saída vai buscar no alto (quem não
   * confia fica embaixo das traves e espera a cabeçada).
   */
  private sairNoCruzamento(lado: LadoCampo): void {
    this.saiuNoCruzamento = null;
    const g = this.times[lado].jogadores.find((o) => o.goleiro && !o.expulso);
    if (!g || g.voo || g.atordoadoAte > this.t || !this.naAreaDe(g)) return;
    const b = { ...this.bola };
    for (let t = PASSO; t < 3; t += PASSO) {
      moverBola(b, PASSO, this.escala);
      if (b.z > 2.55 || b.z < 0.9) continue;
      const q = this.q(lado, b);
      if (q.x < 0.5 || q.x > 9 || Math.abs(q.y - MEIO_Y) > 9) continue;
      if (tempoAte(g.corpo, b) + 0.25 > t) continue;
      if (this.rng.chance(0.03 + 0.4 * (nota(g.d, "saida") / 100)))
        this.saiuNoCruzamento = { g: g.i, ponto: { x: b.x, y: b.y }, ate: this.t + t + 0.3 };
      return;
    }
  }

  /**
   * O atacante chegou na cara do gol com a bola: o goleiro se joga nos pés dele. Ganhando, fica com
   * ela; perdendo, o gol fica aberto; atrasado, é pênalti.
   */
  private saidaNosPes(j: Jogador): boolean {
    if (j.goleiro || this.maosDesde !== null) return false;
    const g = this.times[this.outro(j.lado)].jogadores.find((o) => o.goleiro && !o.expulso);
    if (!g || g.voo || g.atordoadoAte > this.t || !this.naAreaDe(g)) return false;
    if (dist(g.corpo.pos, j.corpo.pos) * this.escala > 1.9) return false;
    if ((this.proximoBote.get(g.i) ?? 0) > this.t) return false;
    this.proximoBote.set(g.i, this.t + 2.5);
    const dele = (0.5 * nota(g.d, "saida") + 0.5 * nota(g.d, "reflexo")) / 100;
    const doOutro = (0.5 * j.v.drible + 0.3 * j.v.controle + 0.2 * j.v.agilidade) / 100;
    const levanta = this.t + tempoNoChao("saida", this.notasDoGoleiro(g));
    const ganhou = this.rng.chance(chanceDeVencer(dele, doOutro, 5, 0.2));
    this.gesto(g, "saida", { outro: j.i, ate: levanta, toca: ganhou, segura: ganhou });
    g.voo = {
      de: { ...g.corpo.pos },
      para: { ...j.corpo.pos },
      inicio: this.t,
      fim: this.t + 0.25,
      levanta,
    };
    g.atordoadoAte = levanta;
    this.d(ganhou ? "saida-nos-pes" : "saida-driblado");
    if (ganhou) {
      this.gesto(j, "desarmado", { outro: g.i });
      j.atordoadoAte = this.t + 0.8;
      this.confiar(g, 0.05);
      this.darBola(g, true);
      this.decideEm = levanta + this.tempoComAMao(g);
      return true;
    }
    if (this.rng.chance(0.12)) {
      this.cometerFalta(g, j, { porTras: false, carrinho: false, atrasado: 0 });
      return true;
    }
    this.gesto(j, "drible", { outro: g.i });
    this.confiar(j, 0.05);
    return false;
  }

  /**
   * Quanto o goleiro fica com a bola nas mãos antes de repor: um a três segundos; ganhando no fim
   * do jogo, o pouco disciplinado faz cera (e às vezes passa dos 8 segundos).
   */
  private tempoComAMao(g: Jogador): number {
    const [nos, eles] = g.lado === "casa" ? this.placar : [this.placar[1], this.placar[0]];
    const cera = nos > eles && this.t > 450 && g.p.disciplina < 0.5;
    return this.rng.float(1.2, 3.2) + (cera ? this.rng.float(2, 6) : 0);
  }

  /** Bola saindo do campo: gol, lateral, escanteio ou tiro de meta. */
  private verificarSaida(): void {
    const b = this.bola;
    // Saiu de campo: na tela ela segue até as placas (o jogo já parou, e isso não muda nada nele).
    if (b.y < 0 || b.y > LARGURA || b.x < 0 || b.x > COMPRIMENTO)
      this.saindo = { bola: { ...b }, ate: this.t + 0.9 };
    if (b.y < 0 || b.y > LARGURA) {
      const lado = this.outro(this.ultimoToque);
      this.evento("lateral", lado);
      return this.reinicio(
        lado,
        { x: Math.max(1, Math.min(COMPRIMENTO - 1, b.x)), y: b.y < 0 ? 0.3 : LARGURA - 0.3 },
        "lateral",
        2,
      );
    }
    if (b.x >= 0 && b.x <= COMPRIMENTO) return;
    // Passou a linha de fundo: de quem é esse gol?
    const doLado: LadoCampo = b.x > COMPRIMENTO === this.atacaParaDireita("casa") ? "fora" : "casa";
    const longe = Math.abs(b.y - MEIO_Y);
    // Na trave ou no travessão a bola volta.
    const naTrave = longe > MEIA_BOCA - 0.11 && longe < MEIA_BOCA + 0.23 && b.z < TRAVESSAO + 0.12;
    const noTravessao = longe <= MEIA_BOCA && b.z >= TRAVESSAO - 0.11 && b.z < TRAVESSAO + 0.23;
    if (naTrave || noTravessao) {
      const linha = b.x > COMPRIMENTO ? COMPRIMENTO : 0;
      b.x = linha === 0 ? 0.3 : COMPRIMENTO - 0.3;
      b.vx *= -0.55;
      if (naTrave) b.vy += (b.y > MEIO_Y ? 1 : -1) * this.rng.float(0.5, 3);
      else b.vz = -Math.abs(b.vz) * 0.5;
      this.saindo = null;
      if (this.chute) {
        this.eventoDoChute("chute-trave", undefined, { x: linha, y: b.y });
        if (this.chute.penalti) this.eventoDoChute("penalti-perdido");
        this.chute = null;
      }
      return;
    }
    const entre = longe < MEIA_BOCA && b.z < TRAVESSAO;
    if (entre) {
      const marcou = this.outro(doLado);
      this.placar[marcou === "casa" ? 0 : 1]++;
      this.times[marcou].est.gols++;
      const autor = this.ultimoJogador !== null ? this.todos[this.ultimoJogador] : undefined;
      const contra = !!autor && autor.lado !== marcou;
      const c = this.chute && this.chute.lado === marcou ? this.chute : null;
      if (autor && !contra) autor.feitos.gols++;
      if (autor && contra) autor.feitos.golsContra++;
      const assistencia =
        !contra && c && autor && c.de === autor.i && c.assistencia !== null
          ? this.todos[c.assistencia]
          : undefined;
      if (assistencia) assistencia.feitos.assistencias++;
      for (const o of this.times[doLado].jogadores) o.feitos.golsSofridos++;
      const um = (n: number) => Math.round(n * 10) / 10;
      this.evento(contra ? "gol-contra" : "gol", marcou, autor, {
        ...(assistencia ? { outro: assistencia.id } : {}),
        x: c?.x ?? um(b.x),
        y: c?.y ?? um(b.y),
        ...(c ? { valor: c.xg } : {}),
        destino: { x: b.x > COMPRIMENTO ? COMPRIMENTO + 1 : -1, y: um(b.y) },
        ...(c?.penalti ? { penalti: true } : {}),
        ...(c?.especialidade && autor && c.de === autor.i
          ? { especialidade: c.especialidade }
          : {}),
        placar: [...this.placar],
      });
      if (autor?.lado === marcou) this.confiar(autor, 0.35);
      this.d(c ? "gol-de-chute" : "gol-outro");
      if (this.chute) this.d("gol-t" + Math.round(this.t - this.chute.em));
      // A bola segue para o fundo da rede e o jogo para uns segundos (a comemoração); só depois
      // todos vão para a saída. Antes, no mesmo passo a bola já aparecia no meio-campo, e na tela
      // ela nunca passava a linha: parecia gol com a bola na mão do goleiro.
      this.limparLance();
      this.dono = null;
      this.saindo = null;
      this.posGol = { ate: this.t + 2, sofreu: doLado };
      this.paradaAte = this.posGol.ate;
      return;
    }
    // Chute para fora.
    if (this.chute && this.chute.lado !== doLado) {
      this.eventoDoChute("chute-fora", undefined, { x: b.x, y: b.y });
      if (this.chute.penalti) this.eventoDoChute("penalti-perdido");
      this.chute = null;
    }
    if (this.ultimoToque === doLado) {
      // Quem defende tocou por último: escanteio.
      const ataca = this.outro(doLado);
      this.times[ataca].est.escanteios++;
      this.evento("escanteio", ataca);
      return this.reinicio(ataca, this.cantoPerto(doLado, b), "escanteio", 4);
    }
    this.evento("tiro-de-meta", doLado);
    this.reinicio(
      doLado,
      this.q(doLado, {
        x: 5.5,
        y: MEIO_Y + (b.y < MEIO_Y ? -9 : 9) * (this.atacaParaDireita(doLado) ? 1 : -1),
      }),
      "meta",
      3,
    );
  }
}

function dist(a: Vetor, b: Vetor): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Uma partida inteira de uma vez (simulação de fundo e testes). */
export function simularTempoReal(opcoes: OpcoesTempoReal) {
  const p = new PartidaTempoReal(opcoes);
  while (!p.terminada) p.avancar(10);
  return {
    placar: p.placar,
    estatisticas: { casa: p.times.casa.est, fora: p.times.fora.est },
    eventos: p.eventos,
  };
}
