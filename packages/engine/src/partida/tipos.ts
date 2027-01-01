/**
 * Tipos da partida: o que entra (times, escalações, táticas) e o que sai (eventos,
 * estatísticas, notas e, se pedido, os quadros para o mini-campo).
 */
import type {
  Aparencia,
  Detalhes,
  Especialidade,
  Especialidades,
  Atributos,
  Lado,
  PapelEmCampo,
  Posicao,
  PosicaoCampo,
} from "@newbras/data";
import type { Tatica, TaticaAntiga } from "./tatica";
import type { Planos } from "./planos";
import type { InstrucoesIndividuais } from "./individuais";
import type { PerfilDoTecnico } from "./leitura";
import type { Formacao, Vaga } from "./formacoes";

export type LadoCampo = "casa" | "fora";

/** Humor do jogador no dia (decisão de 25/11/2026): visível na escalação. */
export type Humor = "otimo" | "bom" | "normal" | "ruim" | "pessimo";

/** Quanto o humor muda o rendimento: o dia ruim pesa mais do que o dia bom ajuda. */
export const EFEITO_HUMOR: Readonly<Record<Humor, number>> = {
  otimo: 0.05,
  bom: 0.02,
  normal: 0,
  ruim: -0.1,
  pessimo: -0.2,
};

/** Chance de cada humor quando a carreira não diz (Fase 8: sequências, moral e cansaço). */
export const CHANCE_HUMOR: Readonly<Record<Humor, number>> = {
  otimo: 0.08,
  bom: 0.22,
  normal: 0.5,
  ruim: 0.15,
  pessimo: 0.05,
};

/** O que o motor precisa saber de cada jogador. */
export interface JogadorPartida {
  id: string;
  nome: string;
  posicao: Posicao;
  lado: Lado;
  forca: number;
  atributos: Atributos;
  numero?: number;
  /** Condição física no início do jogo, de 0 a 100 (padrão 100). Fase 8: vem da carreira. */
  condicao?: number;
  /** Humor do dia; sem ele, o motor sorteia pelas chances de `CHANCE_HUMOR`. */
  humor?: Humor;
  /** Posições de campo em que ele atua (jogadores reais); deixam a nota por posição mais fiel. */
  posicoesCampo?: readonly PosicaoCampo[];
  /**
   * Multiplicador do risco de lesão (posição, idade, físico, fragilidade e recaída; padrão 1).
   * Pesa inteiro no cansaço e pela raiz na pancada.
   */
  risco?: number;
  /** Frieza na hora decisiva (pênalti), de 10 a 99; sem ela, só o traço do jogador. */
  frieza?: number;
  /** Altura em cm; sem ela, a estimada pelo perfil (a mesma que a ficha do jogador mostra). */
  altura?: number;
  /** Como ele é na partida em 3D; só para mostrar, nada disso muda o jogo. */
  aparencia?: Aparencia;
  /**
   * Sub-atributos (aceleração, pique, visão, impulsão...). Sem eles, o motor tira dos atributos
   * (a média de cada grupo bate com o atributo). Cada lance usa os sub-atributos que pesam nele.
   */
  detalhes?: Detalhes;
  /**
   * Especialidades com o nível (a carreira manda com a histerese, para não piscar). Sem elas, o
   * motor calcula pelos sub-atributos.
   */
  especialidades?: Especialidades;
}

export interface Escalacao {
  /** Formação pronta, ou "personalizada" com as vagas desenhadas pelo técnico. */
  formacao: Formacao | "personalizada";
  /** Vagas da formação personalizada (11, a primeira é o goleiro). Se vierem, mandam. */
  vagas?: readonly Vaga[];
  /** Os 11 titulares, na ordem das vagas da formação (o primeiro é o goleiro; "" = vaga vazia). */
  titulares: readonly string[];
  /** Reservas disponíveis para substituições. */
  reservas: readonly string[];
  /**
   * Posição e função pedidas pelo técnico em cada vaga (mesma ordem das vagas). Vaga sem escolha
   * (ou com escolha que não cabe nela) fica com a melhor função de quem estiver lá.
   */
  papeis?: readonly (PapelEmCampo | null)[];
}

export interface TimePartida {
  id: string;
  nome: string;
  jogadores: readonly JogadorPartida[];
  escalacao: Escalacao;
  /** Tática do time (a de antes da 17c também é aceita e convertida). */
  tatica?: Tatica | TaticaAntiga;
  /** Planos B e C e os gatilhos (o plano A é a tática e a formação de início). */
  planos?: Planos;
  /** Instruções individuais por id de jogador (até 3 cada). */
  individuais?: Record<string, InstrucoesIndividuais>;
  /** Perfil do técnico da CPU (estilo preferido e flexibilidade): com ele, a CPU lê o adversário. */
  tecnico?: PerfilDoTecnico;
  /**
   * A CPU troca cansados e lesionados sozinha. O time do humano só troca lesionado sozinho quando
   * ninguém decide na hora (simulação ou pular para o fim); ao vivo, quem decide é o técnico.
   */
  cpu?: boolean;
  /** Multiplicador geral de rendimento, para ajustes de fora (padrão 1). */
  ajuste?: number;
  /** Moral do time, de 0 a 100 (padrão 50): rende até 3% a mais ou a menos. */
  moral?: number;
  /** Cobradores escolhidos pelo técnico (o primeiro que estiver em campo bate). */
  cobradores?: Cobradores;
  /** Quem usa a braçadeira, na ordem: o primeiro que estiver em campo. */
  capitaes?: readonly string[];
  /**
   * Marcação individual escolhida no pré-jogo (17o): o `marcador` (nosso) segue o `alvo` (deles)
   * sem a bola, entre ele e o gol. Fora de campo um dos dois, vale a escolha automática do
   * "marcar o craque" (se ligada) ou nada.
   */
  marcacaoIndividual?: { alvo: string; marcador: string };
}

/**
 * Cobradores de bola parada, em ordem de preferência. Sem ninguém da lista em campo, bate o melhor
 * no fundamento (finalização no pênalti, chute de longe na falta, cruzamento no escanteio). Os de
 * pênalti também abrem a fila da disputa de pênaltis, na ordem.
 */
export interface Cobradores {
  penaltis?: readonly string[];
  faltas?: readonly string[];
  escanteios?: readonly string[];
}

export type Desempate = "nenhum" | "penaltis" | "prorrogacao";

export interface OpcoesPartida {
  semente: string;
  casa: TimePartida;
  fora: TimePartida;
  /** Mata-mata: pênaltis direto ou prorrogação e depois pênaltis, se empatar. */
  desempate?: Desempate;
  /**
   * Jogo de volta: gols da ida, na ordem [casa, fora] deste jogo. Com eles, o desempate só vem
   * se o placar agregado empatar.
   */
  agregado?: readonly [number, number];
  /** Guarda a posição dos 22 e da bola a cada segundo, para o mini-campo. */
  gravarQuadros?: boolean;
  /**
   * Guarda o mapa de calor de cada jogador e os passes do jogo, para a tela depois do jogo (16c).
   * Não sorteia nada: o resultado é o mesmo com ou sem.
   */
  gravarMapas?: boolean;
  /** Campo neutro: ninguém tem a vantagem de jogar em casa (finais, por exemplo). */
  neutro?: boolean;
  /** Todo mundo no dia normal, sem a sorte do dia (testes; só na partida com corpo). */
  diaNormal?: boolean;
  /** Como está o gramado: molhado ou com neve pesa um pouco (só na partida com corpo). */
  piso?: "seco" | "molhado" | "neve";
  /** Máximo de substituições por time (padrão 5, em até 3 paradas fora do intervalo). */
  substituicoes?: number;
  /**
   * Coletivo em campo reduzido (17m): tamanho do campo, impedimento e tempo de cada metade. Sem
   * ele, o jogo oficial (105 × 68 m, 2 × 45 minutos).
   */
  formato?: FormatoDoJogo;
}

/**
 * Formato de um coletivo (17m). O motor continua no quadro de 105 × 68 (formações, funções e
 * táticas são as mesmas): o campo menor entra como escala, e quem corre atravessa o quadro mais
 * rápido. As áreas e o gol encolhem junto (no 5 contra 5, o gol fica perto dos 3 m do futsal).
 */
export interface FormatoDoJogo {
  /** Medidas reais do campo, em metros. */
  comprimento: number;
  largura: number;
  impedimento: boolean;
  /** Minutos de cada metade (sem acréscimos). */
  minutosPorTempo: number;
}

export type TipoEvento =
  | "inicio"
  | "intervalo"
  | "reinicio"
  | "fim-tempo-normal"
  | "inicio-prorrogacao"
  | "fim"
  | "gol"
  | "gol-contra"
  | "chute-fora"
  | "chute-trave"
  | "defesa"
  | "bloqueio"
  | "falta"
  | "cartao-amarelo"
  | "cartao-vermelho"
  | "escanteio"
  | "impedimento"
  | "penalti"
  | "penalti-perdido"
  | "lesao"
  | "substituicao"
  | "disputa-penaltis"
  | "mudanca-tatica"
  | "acrescimo";

/** 1 e 2: tempos normais; 3 e 4: prorrogação; 5: disputa de pênaltis. */
export type Periodo = 1 | 2 | 3 | 4 | 5;

export interface Evento {
  tipo: TipoEvento;
  periodo: Periodo;
  /** Segundos de jogo desde o início do período. */
  segundo: number;
  /** Minuto de relógio (o 1º tempo vai de 1 a 45, mais os acréscimos; o 2º começa no 46). */
  minuto: number;
  /** Minutos de acréscimo, quando o lance foi depois do tempo regulamentar do período. */
  acrescimo?: number;
  time?: LadoCampo;
  jogador?: string;
  /** Segundo jogador: quem deu a assistência, quem sofreu a falta, quem entrou. */
  outro?: string;
  x?: number;
  y?: number;
  /** Para chutes: probabilidade de gol do lance (xG). Para pênaltis da disputa: convertido. */
  valor?: number;
  /**
   * Motivo da mudança tática da CPU, em português (é a chave da tradução: a narração mostra com
   * t()), com a formação nova e o estilo em `tatica`.
   */
  detalhe?: string;
  tatica?: { umAMenos?: boolean; formacao?: string; estilo?: string };
  /**
   * Especialidade que pesou no lance (gol, defesa, bloqueio, bola na trave): quem a tem, qual e o
   * nível que valeu (já descontada a especialidade de quem respondeu). A tela anima antes do
   * resultado.
   */
  especialidade?: { jogador: string; nome: Especialidade; nivel: number };
  /** A falta foi de mão na bola, ou o gol foi anulado por ela. */
  mao?: "falta" | "gol-anulado";
  /** O chute foi de pênalti (o mini-campo mostra o goleiro se jogando). */
  penalti?: boolean;
  /** O chute ou o gol saiu de uma jogada de efeito (motor com corpo). */
  gesto?: "bicicleta" | "voleio" | "peixinho";
  /** Falta com a lei da vantagem: quem sofreu segue de pé com a bola (a tela não o derruba). */
  vantagem?: boolean;
  /** Na falta: o juiz deixou seguir, a vantagem não veio, e ele voltou atrás. */
  voltou?: boolean;
  /** Onde a bola terminou (chutes e gols): no gol, na trave, fora ou nas mãos do goleiro. */
  destino?: { x: number; y: number };
  /** Placar logo depois do evento. */
  placar?: readonly [number, number];
}

export interface EstatisticasTime {
  gols: number;
  posse: number;
  chutes: number;
  chutesNoGol: number;
  xg: number;
  passes: number;
  passesCertos: number;
  dribles: number;
  driblesCertos: number;
  desarmes: number;
  interceptacoes: number;
  cruzamentos: number;
  escanteios: number;
  faltas: number;
  impedimentos: number;
  amarelos: number;
  vermelhos: number;
  defesas: number;
  substituicoes: number;
  /** Altura média da linha de zagueiros e laterais, em metros a partir do próprio gol. */
  linhaMedia?: number;
  /** Bolas roubadas no jogo corrido já no campo do adversário. */
  recuperacoesNoAtaque?: number;
  /**
   * Passes que o adversário troca no campo dele para cada ação defensiva (desarme, interceptação,
   * falta) feita lá: quanto menor, mais forte a pressão (a medida que os analistas chamam de PPDA).
   */
  passesPorDesarme?: number;
}

export interface EstatisticasJogador {
  id: string;
  time: LadoCampo;
  titular: boolean;
  humor: Humor;
  /** Posição e função em que terminou o jogo (null = não entrou em campo). */
  papel: PapelEmCampo | null;
  minutos: number;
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
  amarelos: number;
  vermelho: boolean;
  lesionado: boolean;
  /** Metros percorridos. */
  distancia: number;
  condicaoFinal: number;
  /** Nota de 0,5 a 10, de meio em meio ponto (as "estrelas"). */
  nota: number;
}

export interface Quadro {
  /** Segundo de jogo contado desde o início da partida. */
  t: number;
  bola: readonly [number, number];
  /**
   * x e y de cada vaga (11 da casa e depois 11 do visitante), com uma casa decimal.
   * NaN = vaga vazia (expulsão ou lesão sem troca). Quem ocupa a vaga começa por `vagas`
   * e muda a cada evento de substituição.
   */
  posicoes: readonly number[];
}

/** Colunas e linhas do mapa de calor (o campo dividido em 12 × 8, atacando para a direita). */
export const MAPA_COLUNAS = 12;
export const MAPA_LINHAS = 8;

/** Um passe do jogo (coordenadas do campo, atacando para a direita). */
export interface PasseGravado {
  t: number;
  time: LadoCampo;
  de: string;
  para: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  certo: boolean;
}

export interface MapasDaPartida {
  /** Segundos em cada célula do campo (linha a linha, 12 × 8), por jogador. */
  calor: Readonly<Record<string, readonly number[]>>;
  passes: readonly PasseGravado[];
}

export interface ResultadoPartida {
  placar: readonly [number, number];
  /** Placar da disputa de pênaltis, se houve. */
  penaltis?: readonly [number, number];
  vencedor: LadoCampo | "empate";
  eventos: readonly Evento[];
  estatisticas: Readonly<Record<LadoCampo, EstatisticasTime>>;
  jogadores: readonly EstatisticasJogador[];
  /** Titulares de cada vaga no início, na ordem das posições dos quadros. */
  vagas: Readonly<Record<LadoCampo, readonly string[]>>;
  quadros?: readonly Quadro[];
  /** Mapas de calor e de passes, quando pedidos (`gravarMapas`). */
  mapas?: MapasDaPartida;
  /** Duração em segundos de jogo, com acréscimos e prorrogação. */
  duracao: number;
}
