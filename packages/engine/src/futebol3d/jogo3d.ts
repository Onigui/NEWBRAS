/**
 * A partida com corpo: 11 contra 11 no campo inteiro. O corpo e a bola são o jogo: cada jogador
 * decide (`cabeca3d.ts`), o corpo tenta executar com movimentos de verdade e o lance se resolve no
 * contato. O pé alcança a bola ou não alcança; a perna acerta o adversário ou não acerta. O juiz
 * (`arbitro3d.ts`) vê o que aconteceu e aplica a regra. Mesma semente, mesmo jogo.
 *
 * O campo tem a origem no centro: x no comprimento (os gols em ±52,5), y na largura (±34), z para
 * cima. O time da casa começa atacando para x positivo.
 */
import type { Especialidades, PapelEmCampo } from "@newbras/data";
import { Rng } from "../rng";
import type { Comportamento } from "../partida/funcoes";
import { vagasDaEscalacao } from "../partida/escalacao";
import type { InstrucoesIndividuais } from "../partida/individuais";
import type { Instrucoes } from "../partida/tatica";
import type { Personalidade } from "../tempo-real/personalidade";
import type { Vaga } from "../partida/formacoes";
import type { Desempate, Humor, JogadorPartida, TimePartida } from "../partida/tipos";
import { cuidadoComOBraco, ehInfracao, tiraOBraco, tocaNoBraco } from "./mao3d";
import { noCorpo, noToque, usou, type Habilidade } from "./habilidade3d";
import { alcanceNoLance, perdeNoAlto, saltando, verDisputa, type Disputa } from "./alto3d";
import { Arbitro } from "./arbitro3d";
import { cansar, comEsp, disfarceDe, nivel, reacaoDe, type NotasDoCorpo } from "./atributos3d";
import { CHAO, type Chao, type Piso } from "./piso3d";
import { alturaEm, Bola, forcaDoPasse, LATERAL, LINHA, mirar, PASSO, RAIO, TRAVE } from "./bola";
import { Cabeca } from "./cabeca3d";
import {
  ehDeEfeito,
  ganhaDoMarcador,
  talentoParaEfeito,
  tentarEfeito,
  type Efeito,
} from "./efeito3d";
import { clipesDoTipo, type Clipe } from "./clipes";
import type { Corpo } from "./corpo";
import { type JeitoDeTocar } from "./corpo";
import { criarJogador, formaDoTime, verDestaques } from "./montar3d";
import { passePeloAlto, passeRasteiro, type Leitura } from "./passe3d";
import { Sumula } from "./sumula3d";
import { Plano } from "./tatica3d";
import type { Controle } from "./controle3d";
import { Banco } from "./trocas3d";
import { MAO_DIREITA, MAO_ESQUERDA, PE_DIREITO, PE_ESQUERDO } from "./esqueleto";
import { dist, doRumo, gira, limita, mistura, rumoDe, volta, type V2, type V3 } from "./vetor";

export type Lado = 0 | 1;
export const outro = (t: Lado): Lado => (t === 0 ? 1 : 0);

/**
 * `super`: arma a perna por inteiro e solta a pancada, demora mais e sai menos certo. `cavado`: por cima do
 * goleiro que saiu. `colocado`: com menos força, curva e mais direção.
 */
export type JeitoDoChute = "super" | "cavado" | "colocado";

export type Intencao =
  | { tipo: "chute"; alvo: V3; jeito?: JeitoDoChute }
  | {
      tipo: "passe";
      para: number;
      ponto: V2;
      alto: boolean;
      cruza: boolean;
      /** Quanto adiante do companheiro ele quer a bola (no campo). */
      frente?: V2;
      rapidez?: number;
      /** A chance de chegar quando ele decidiu. */
      chance?: number;
      /** A bola vai neste ponto, e não no companheiro: é ele que vai buscá-la. */
      noPonto?: boolean;
    }
  | {
      tipo: "conduzir";
      rumo: number;
      rapidez: number;
      mantem?: number;
      /** Parte para cima deste adversário. */
      dribla?: number;
      /** De quem ele protege a bola com o corpo. */
      guarda?: number;
      /** Joga a bola na frente e corre atrás. */
      adianta?: boolean;
    }
  /** `ajeita`: de cabeça, no chão e perto, para ele mesmo ou um companheiro pegar. */
  | { tipo: "afastar"; rumo: number; ajeita?: number };

/**
 * O que alguém de fora (o teste, ou a pessoa com o controle) manda quem está com a bola fazer. Rumos no campo. Ele
 * obedece, mas quem executa é o corpo: o passe ainda pode sair torto, e o giro leva o tempo dele.
 */
export type Ordem =
  | { tipo: "correr"; rumo: number; rapidez?: number }
  /**
   * `frente`: em profundidade, na corrida do companheiro. `forca` (0 a 1): até onde ele quer a bola.
   * `manual`: no ponto pedido, sem procurar o pé de ninguém.
   */
  | {
      tipo: "passar";
      rumo: number;
      alto?: boolean;
      frente?: boolean;
      forca?: number;
      manual?: boolean;
    }
  /** `lado`: o canto (o sinal do y no campo; 0 deixa com ele). `forca` (0 a 1): a altura; demais, sai por cima. */
  | { tipo: "chutar"; lado?: number; forca?: number; jeito?: JeitoDoChute }
  /** Joga a bola na frente e corre atrás: mais depressa, e mais fácil de perder. */
  | { tipo: "adiantar"; rumo: number }
  | { tipo: "afastar"; rumo: number };

export interface Jogador3 {
  i: number;
  id: string;
  nome: string;
  time: Lado;
  goleiro: boolean;
  vaga: Vaga;
  papel: PapelEmCampo;
  comp: Comportamento;
  /** O jeito dele e o que o técnico pediu só para ele. */
  p: Personalidade;
  ind: InstrucoesIndividuais;
  forca: number;
  /** As notas agora, já com o cansaço, e as de quando está inteiro. */
  notas: NotasDoCorpo;
  readonly base: NotasDoCorpo;
  esp: Especialidades;
  /** O fôlego da partida (1 a 0) e o dos piques seguidos. */
  gas: number;
  arranco: number;
  /** Levou um drible: até quando fica no contrapé. */
  enganadoAte: number;
  /** Quando tentou driblar pela última vez. */
  driblouEm: number;
  /** Quando fingiu pela última vez, e para onde foi quem caiu na finta (no campo). */
  gingouEm: number;
  engana: V2;
  /** O quanto ele está acima do time (0 a 1,5): o craque é procurado e chama o jogo. */
  destaque: number;
  /** A jogada de efeito que ele prepara para a bola que vem. */
  efeito: Efeito;
  /** O que ele acha de cada opção agora, e até quando acha isso. */
  palpites: Map<string, number>;
  palpiteAte: number;
  /** Quando ele procura outro lugar para receber. */
  pensaLugar: number;
  /** Já está no lugar que queria. */
  chegou: boolean;
  /** Desde quando está nele. */
  chegouEm: number;
  corpo: Corpo;
  intencao: Intencao | null;
  /** Mandaram ele fazer isto com a bola: vale no lugar do que ele decidiria. */
  ordem: Ordem | null;
  /** A pessoa pediu o passe ou o chute e o próximo toque da passada é ele. */
  bateJa: boolean;
  /** Quando a bola andou na mão da pessoa pela última vez, e quando ele a jogou na frente (s). */
  levaEm: number;
  adiantouEm: number;
  /** Desde quando arma o superchute (s), ou -9. */
  armaEm: number;
  /** A última especialidade que pesou num lance dele, para a tela. */
  habilidade: Habilidade | null;
  /** Quando ele esteve quase parado pela última vez (s). */
  paradoEm: number;
  /** Quando a especialidade do pique apareceu pela última vez (s). */
  piqueEm: number;
  /** Quando ele volta a pensar em dar um carrinho (s). */
  pensaCarrinho: number;
  /** Vai na bola alta para saltar (senão, espera ela descer e domina). */
  sobe: boolean;
  /** Segurou o marcador com o corpo para dominar a bola alta, e em qual toque isso foi decidido. */
  escora: boolean;
  escoraEm: number;
  /** Quando a bola bateu no braço dele pela última vez. */
  bracoEm: number;
  decideEm: number;
  /** Quando ele escolheu o que está fazendo com a bola. */
  ideiaEm: number;
  /** Só tenta tocar na bola depois disto (se recupera de um erro). */
  prontoEm: number;
  /** Quem ele marca. */
  marca: number;
  /** Onde ele quer estar sem a bola. */
  destino: V2;
  /** Até quando corre nas costas da zaga. */
  infiltra: number;
  caidoAte: number;
  /** Quando ele fez (ou sofreu) a última falta. */
  faltouEm: number;
  /** Batido no drible, vai na perna de quem passou (e só é falta se a perna dele acertar). */
  calca: { quem: number; ate: number } | null;
  /** O último encontrão: cada um só vale uma vez. */
  trombouEm: number;
  amarelos: number;
  expulso: boolean;
  /** Está machucado e segue no sacrifício (até trocarem). */
  lesionado: boolean;
  /** Acabou de se machucar e está no chão: o aviso só sai depois de o lance ser visto. */
  sentiu: boolean;
  /** Humor do dia. */
  humor: Humor;
  /** Os dados dele na carreira. */
  readonly dados: JogadorPartida;
  /** Minuto do relógio em que entrou e em que saiu (null: ainda joga). */
  entrou: number;
  saiu: number | null;
  /** Conta para o jogo: nem expulso nem trocado. */
  ativo: boolean;
  /** Já saiu de campo (o expulso ainda aparece andando para fora). */
  fora: boolean;
}

export interface Time3 {
  lado: Lado;
  nome: string;
  readonly inst: Instrucoes;
  plano: Plano;
  dados: TimePartida;
  /** O dia do time: multiplica as notas de quem joga (e de quem entra). */
  readonly forma: number;
  readonly banco: Banco;
  /** O grito do técnico valendo: multiplica o rendimento e as faltas. */
  grito: { fator: number; faltas: number } | null;
}

export type TipoDoToque =
  | "passe"
  | "cruzamento"
  | "chute"
  | "cabeceio"
  | "afastou"
  | "toque"
  | "desarme"
  | "bloqueio"
  | "defesa"
  | "mao";

export type TipoDeEventoDoJogo =
  | TipoDoToque
  | "carrinho"
  | "drible"
  | "disputa"
  | "efeito"
  | "falta"
  /** O juiz deixou seguir. */
  | "vantagem"
  /** O juiz apitou a falta (a que virou vantagem e não deu em nada é marcada depois). */
  | "apitou"
  | "braco"
  | "mao-na-bola"
  | "trave"
  | "agarrou"
  | "gol"
  | "gol-contra"
  | "lateral"
  | "escanteio"
  | "tiro-de-meta"
  | "impedimento"
  | "penalti"
  | "amarelo"
  | "vermelho"
  | "dois-toques"
  | "oito-segundos"
  | "saida"
  | "cobranca"
  | "acrescimo"
  | "comeco"
  | "intervalo"
  | "fim-do-tempo-normal"
  | "lesao"
  | "substituicao"
  | "disputa-de-penaltis"
  | "penalti-da-disputa"
  | "fim";

export interface EventoDoJogo {
  t: number;
  tipo: TipoDeEventoDoJogo;
  jogador: number;
  outro?: number;
  x: number;
  y: number;
  valor?: number;
}

export interface OpcoesDoJogo3D {
  semente: string;
  casa: TimePartida;
  fora: TimePartida;
  /** A altura de cada jogador (m), quando se sabe. */
  altura?: (id: string) => number;
  /** Como está o gramado (sem ele, seco). */
  piso?: Piso;
  /** Todo mundo no dia normal: para comparar times e táticas sem a sorte do dia. */
  diaNormal?: boolean;
  /** Campo neutro: ninguém joga em casa. */
  neutro?: boolean;
  /** Mata-mata: pênaltis direto ou prorrogação e depois pênaltis, se empatar. */
  desempate?: Desempate;
  /** Jogo de volta: os gols da ida, na ordem [casa, fora] deste jogo. */
  agregado?: readonly [number, number];
  /** Trocas de cada time (5, em até 3 paradas fora do intervalo). */
  substituicoes?: number;
}

/** A chance de o músculo ceder a cada décimo de segundo de bola rolando, em quem não tem mais gás. */
const MUSCULO = 9e-6;

const ARREMESSOS = () =>
  clipesDoTipo("lancamento", "passe").filter((c) => c.toque && /throw/.test(c.nome));
/** De quantos em quantos passos se guarda onde cada um está. */
const CADA = 3;
let arremessos: Clipe[] | null = null;

/** Até quanto a bola vira em volta do corpo num toque só (rad): mais que isso ela passaria por baixo dele. */
const VOLTA_NO_CORPO = 1.45;
/** Quanto ele demora armando a perna do superchute (s): a força encurta. */
const armar = (j: Jogador3) => 0.34 - 0.08 * j.notas.potencia - 0.03 * nivel(j, "bomba");
/** A bola que pede domínio: no alto, ou forte demais para o pé de qualquer um. */
const noAltoOuForte = (b: Bola, c: Corpo) =>
  b.p.z > 0.5 || Math.hypot(b.v.x - c.vx, b.v.y - c.vy) > 9;
/** Dominar com a bola entre as pernas é enfeite: não serve para jogar. */
const ENTRE_AS_PERNAS = (q: Clipe) => !/crotch/.test(q.nome);

export class Jogo3D {
  readonly bola = new Bola();
  readonly jogadores: Jogador3[] = [];
  readonly times: [Time3, Time3];
  readonly eventos: EventoDoJogo[] = [];
  readonly placar: [number, number] = [0, 0];
  readonly rng: Rng;
  /** A sorte do dia e a das lesões correm à parte: não mexem nos lances. */
  readonly rngDoDia: Rng | null;
  readonly rngDoCorpo: Rng;
  readonly arbitro: Arbitro;
  readonly cabeca: Cabeca;
  /** Tudo o que cada um fez: os números da partida. */
  readonly sumula: Sumula;
  t = 0;
  passo = 0;
  /** Para que lado cada time ataca (o sinal do x do gol adversário). */
  ataca: [1 | -1, 1 | -1] = [1, -1];
  /** De quem é a bola, e desde quando. */
  posse: Lado = 0;
  posseEm = 0;
  /** Desde quando a bola está com quem tocou por último. */
  donoDesde = 0;
  /** Quem tocou por último, quando e como. */
  ultimo = -1;
  ultimoEm = -9;
  ultimoToque: TipoDoToque = "toque";
  /** Para quem vai o passe. */
  destinatario = -1;
  /** Quando saiu o último superchute (s). */
  pancadaEm = -9;
  /** Quem está com a bola nas mãos (o goleiro ou quem cobra o lateral). */
  naMao = -1;
  maosDesde = 0;
  /** Quantas vezes a bola foi reposta em outro lugar com o jogo parado (a tela some com ela e mostra lá). */
  reposicoes = 0;
  /** Quantas vezes os jogadores foram postos em outro lugar (o segundo tempo): a tela corta a cena. */
  cortes = 0;
  /** A bola no alto, e quem sobe nela. */
  disputa: Disputa | null = null;
  /** O goleiro de cada time gritou "minha" na bola que vem pelo alto. */
  goleiroVai: [boolean, boolean] = [false, false];
  /** Quando e onde cada um alcança a bola. */
  readonly chegada: { t: number; p: V3 }[] = [];

  private readonly altura: ((id: string) => number) | undefined;

  /** O gramado de hoje. */
  readonly chao: Chao;

  constructor(o: OpcoesDoJogo3D) {
    this.chao = CHAO[o.piso ?? "seco"];
    this.bola.chao = this.chao;
    this.altura = o.altura;
    this.rng = new Rng(`jogo3d-${o.semente}`);
    this.rngDoDia = o.diaNormal ? null : new Rng(`dia-${o.semente}`);
    this.rngDoCorpo = new Rng(`corpo-${o.semente}`);
    const montar = (dados: TimePartida, lado: Lado): Time3 => {
      const vagas = vagasDaEscalacao(dados.escalacao);
      const porId = new Map(dados.jogadores.map((j) => [j.id, j]));
      const forma = formaDoTime(dados, lado === 0 && !o.neutro, this.rngDoDia);
      dados.escalacao.titulares.forEach((id, k) => {
        const j = porId.get(id);
        const vaga = vagas[k];
        if (!j || !vaga) return;
        const escolhido = dados.escalacao.papeis?.[k] ?? null;
        this.jogadores.push(
          criarJogador(
            j,
            {
              i: this.jogadores.length,
              time: lado,
              vaga,
              escolhido,
              ind: dados.individuais?.[id] ?? {},
              forma,
              altura: o.altura?.(id),
              minuto: 0,
            },
            this.rngDoDia,
          ),
        );
      });
      verDestaques(this.jogadores.filter((j) => j.time === lado));
      const plano = new Plano(this, lado, dados.tatica);
      const reservas = dados.escalacao.reservas.flatMap((id) => porId.get(id) ?? []);
      return {
        lado,
        nome: dados.nome,
        plano,
        dados,
        forma,
        banco: new Banco(this, lado, reservas, o.substituicoes ?? 5, !!dados.cpu),
        grito: null,
        get inst() {
          return plano.tatica.instrucoes;
        },
      };
    };
    this.times = [montar(o.casa, 0), montar(o.fora, 1)];
    this.cabeca = new Cabeca(this);
    this.arbitro = new Arbitro(this, o.desempate ?? "nenhum", o.agregado ?? [0, 0]);
    this.sumula = new Sumula(this);
    this.arbitro.comecar();
  }

  // ---------- consultas

  evento(tipo: TipoDeEventoDoJogo, jogador: number, extra: Partial<EventoDoJogo> = {}) {
    const p = this.bola.p;
    const e: EventoDoJogo = { t: this.t, tipo, jogador, x: p.x, y: p.y, ...extra };
    this.eventos.push(e);
    this.sumula.anotar(e);
  }
  /** Quem do time está em campo (o expulso e quem foi trocado já não contam). */
  doTime(time: Lado): Jogador3[] {
    return this.jogadores.filter((j) => j.time === time && j.ativo);
  }
  goleiroDe(time: Lado): Jogador3 | undefined {
    return this.jogadores.find((j) => j.time === time && j.goleiro && j.ativo);
  }
  /** O centro do gol que o time ataca. */
  golDe(time: Lado): V2 {
    return { x: this.ataca[time] * LINHA, y: 0 };
  }
  /** Um ponto no quadro do time: ele sempre ataca para x positivo (e a conta de volta é a mesma). */
  q<T extends V2>(time: Lado, p: T): V2 {
    const s = this.ataca[time];
    return { x: p.x * s, y: p.y * s };
  }
  /** Dentro da área que o time defende. */
  naAreaDe(time: Lado, p: V2, folga = 0): boolean {
    const x = p.x * this.ataca[time];
    return x < -LINHA + 16.5 + folga && x > -LINHA - 0.3 && Math.abs(p.y) < 20.16 + folga;
  }
  /** Quanto os rivais de `time` apertam um ponto (0 a 1,5). */
  pressao(p: V2, time: Lado): number {
    let s = 0;
    for (const q of this.jogadores)
      if (q.time !== time && !q.goleiro && q.ativo) s += limita(1 - dist(q.corpo, p) / 4, 0, 1);
    return Math.min(1.5, s);
  }

  /**
   * Por onde o jogo anda: a bola, com um atraso de menos de um segundo. O bloco dos times segue isto,
   * e não cada toque; senão todo mundo corria para lá e para cá a cada passe curto.
   */
  readonly foco: V2 = { x: 0, y: 0 };
  /** O foco para quem defende: se a bola passou na direção do nosso gol, o time volta já. */
  focoDaDefesa(time: Lado): V2 {
    const s = this.ataca[time];
    return { x: Math.min(this.foco.x * s, this.bola.p.x * s) * s, y: this.foco.y };
  }

  // ---------- o relógio

  avancar(segundos: number) {
    const n = Math.round(segundos / PASSO);
    for (let k = 0; k < n && !this.arbitro.acabou; k++) this.umPasso();
  }

  /** O quanto ele está pronto para sair agora: perto da bola, joelhos dobrados; longe, em pé. */
  private alertaDe(j: Jogador3): number {
    const c = j.corpo;
    const d = Math.hypot(c.x - this.bola.p.x, c.y - this.bola.p.y);
    if (this.arbitro.fase !== "jogo") return this.arbitro.parada?.arrumada ? 0.35 : 0;
    if (j.goleiro) return limita((46 - d) / 20, 0, 1);
    return limita((22 - d) / 14, 0, 1);
  }

  /** Para onde vai a cabeça dele: a bola, quase sempre; colado nela, o jogo à frente. */
  private vistaDe(j: Jogador3): number | null {
    const c = j.corpo;
    const { p } = this.bola;
    return dist(c, p) < 1.2 ? null : rumoDe(p.x - c.x, p.y - c.y);
  }

  umPasso() {
    this.t += PASSO;
    this.passo++;
    this.controle?.passo();
    for (const j of this.jogadores) j.corpo.atento = this.controle?.cursor === j.i;
    this.foco.x += (this.bola.p.x - this.foco.x) * (PASSO / 1.1);
    this.foco.y += (this.bola.p.y - this.foco.y) * (PASSO / 1.1);
    this.arbitro.andar();
    if (this.passo % 5 === 1) {
      this.verChegadas();
      this.disputa = verDisputa(this);
      noCorpo(this);
    }
    if (this.passo % 10 === 0 && this.arbitro.fase !== "intervalo")
      for (const j of this.jogadores) if (!j.fora) this.passar10(j);
    const jogando = this.arbitro.fase === "jogo";
    for (const j of this.jogadores) {
      if (j.fora) continue;
      const c = j.corpo;
      if (!j.ativo || !jogando || this.arbitro.assiste(j)) this.arbitro.mover(j);
      else if (j.goleiro && !(this.controle?.cursor === j.i && this.naMao !== j.i))
        this.cabeca.pensarGoleiro(j);
      else if (c.livre) {
        if (this.t >= j.decideEm) {
          // Quem está na mão da pessoa responde na hora.
          j.decideEm =
            this.t + (this.controle?.cursor === j.i ? 0.02 : 0.09 + 0.06 * (1 - j.notas.visao));
          this.cabeca.pensar(j);
        }
        if ((this.passo + j.i) % 2 === 0) this.tentarTocar(j);
      }
      // Quem sofreu a falta fica no chão até a cena cortar.
      const sente = this.arbitro.fase === "parada" && !this.arbitro.parada!.arrumada;
      if (sente && j.sentiu) this.cairMachucado(j);
      if (c.deitado && this.t > j.caidoAte && !sente) {
        const comEle = this.naMao === j.i;
        if (j.caidoAte === 0) j.caidoAte = this.t + (comEle ? 0.7 : 0.25);
        else {
          j.caidoAte = 0;
          c.levantar(comEle);
        }
      }
    }
    for (const j of this.jogadores) {
      if (j.fora) continue;
      j.corpo.comBola = this.naMao === j.i;
      if (this.passo % 10 === 0) {
        j.corpo.alerta = this.alertaDe(j);
        j.corpo.vista = this.vistaDe(j);
      }
      if (j.calca) this.tentarCalcar(j);
      const tocou = j.corpo.andar();
      if (j.goleiro) this.maosNaBola(j, tocou);
      if (tocou) this.resolverToque(j);
      if (j.corpo.acao) this.verContato(j);
    }
    if (this.arbitro.comemora) this.arbitro.gesticular();
    this.afastarCorpos();
    if (this.passo % CADA === 0) this.lembrar();
    if (this.passo % 5 === 0) this.verOmbros();
    if (this.passo % 3 === 0) this.ajustarSaltos();
    this.moverBola();
    this.aoPasso?.();
    const minuto = Math.floor(this.arbitro.minuto);
    if (minuto !== this.minutoVisto) {
      this.minutoVisto = minuto;
      this.aoMinuto?.(minuto);
    }
  }
  /** Quem leva a bola e quem o acompanha, lado a lado: os dois abrem o braço e se apoiam no ombro do outro. */
  private readonly juntos: Jogador3[] = [];
  private verOmbros() {
    for (const j of this.juntos) j.corpo.encosta = 0;
    this.juntos.length = 0;
    const j = this.jogadores[this.ultimo];
    if (!j || j.fora || j.goleiro || this.arbitro.fase !== "jogo" || this.naMao >= 0) return;
    const o = this.maisPertoDe(j);
    if (!o || j.corpo.velocidade < 1.2 || o.corpo.velocidade < 1.2) return;
    const d = dist(j.corpo, o.corpo);
    if (d > 1.3 || d < 0.1) return;
    for (const [a, b] of [
      [j.corpo, o.corpo],
      [o.corpo, j.corpo],
    ] as const) {
      const f = doRumo(a.frente);
      const lado = ((b.y - a.y) * f.x - (b.x - a.x) * f.y) / d;
      a.encosta = lado * limita((1.3 - d) / 0.45, 0, 1);
    }
    this.juntos.push(j, o);
  }
  /** Onde cada um estava e para onde ia nos últimos instantes. */
  private readonly rastro: { x: number; y: number; vx: number; vy: number }[][] = [];
  private lembrar() {
    for (const j of this.jogadores) {
      const c = j.corpo;
      const l = (this.rastro[j.i] ??= []);
      const antes = l.at(-1);
      // Posto em outro lugar (bola parada, volta do intervalo): o que ele fazia antes não vale mais.
      if (antes && Math.hypot(c.x - antes.x, c.y - antes.y) > 1.5) l.length = 0;
      l.push({ x: c.x, y: c.y, vx: c.vx, vy: c.vy });
      if (l.length > 14) l.shift();
    }
  }
  /**
   * O adversário como quem marca o vê: com o atraso de uma reação de gente. Na corrida reta não muda nada
   * (ele prevê), mas na freada, no giro e na arrancada o marcador segue por um instante para o lado
   * errado. Quem marca bem lê antes. É o que faz a finta e a desmarcação valerem.
   */
  visto(quem: Jogador3, a: Jogador3): V2 & { vx: number; vy: number } {
    const l = this.rastro[a.i];
    const atraso = 0.14 + 0.2 * (1 - quem.notas.marcacao);
    const p = l?.[Math.max(0, l.length - 1 - Math.round(atraso / (CADA * PASSO)))];
    if (!p) return a.corpo;
    return { x: p.x + p.vx * atraso, y: p.y + p.vy * atraso, vx: p.vx, vy: p.vy };
  }
  private minutoVisto = 0;
  /** Chamado no fim de cada passo (quem grava a partida). */
  aoPasso: (() => void) | null = null;
  /** Chamado a cada minuto do relógio: é quando os técnicos olham o jogo. */
  aoMinuto: ((minuto: number) => void) | null = null;

  /** O que muda devagar: o cansaço, a lesão e os números de cada um (dez vezes por segundo). */
  private passar10(j: Jogador3) {
    j.corpo.agarra = this.chao.agarra;
    j.corpo.longe = dist(j.corpo, this.bola.p) > 12;
    if (this.chao.escorrega) this.verEscorregao(j);
    const { arbitro } = this;
    const time = this.times[j.time];
    const dt = 10 * PASSO;
    cansar(j, dt, time.plano.esforco * j.comp.desgaste, time.grito?.fator ?? 1);
    if (!j.ativo) return;
    j.corpo.guarda = this.guardaDe(j);
    this.sumula.passou(j, dt);
    // O músculo cede mais em quem está cansado e em quem tem risco (idade, físico, recaída).
    const risco = MUSCULO * (j.dados.risco ?? 1) * (1.15 - j.gas) ** 2;
    if (
      arbitro.fase === "jogo" &&
      !arbitro.disputa &&
      !j.lesionado &&
      !j.sentiu &&
      this.rngDoCorpo.chance(risco)
    )
      this.lesionar(j, true);
  }

  /** Machucou: cai, e o juiz para o jogo (na falta, ele mesmo apita). O aviso vem depois da queda. */
  lesionar(j: Jogador3, sozinho = false) {
    if (j.lesionado || j.sentiu || !j.ativo) return;
    j.sentiu = true;
    j.gas = Math.max(0.05, j.gas - 0.25);
    if (!sozinho) return;
    this.cairMachucado(j);
    this.arbitro.pararPorLesao();
  }

  private cairMachucado(j: Jogador3) {
    const a = doRumo(j.corpo.frente);
    if (j.corpo.livre) this.derrubar(j, { x: -a.x, y: -a.y }, 2);
  }

  /** O lance já foi visto: quem se machucou é anunciado, e joga no sacrifício até trocarem. */
  avisarLesoes() {
    for (const j of this.jogadores) {
      if (!j.sentiu) continue;
      j.sentiu = false;
      if (!j.ativo) continue;
      j.lesionado = true;
      this.evento("lesao", j.i);
    }
  }

  /**
   * Quem entra pega a vaga e a função de quem sai. Ele é outro jogador na lista: os lances de quem
   * saiu continuam sendo de quem saiu.
   */
  trocar(sai: Jogador3, dados: JogadorPartida): Jogador3 {
    const time = this.times[sai.time];
    const minuto = this.arbitro.minuto;
    const novo = criarJogador(
      dados,
      {
        i: this.jogadores.length,
        time: sai.time,
        vaga: sai.vaga,
        escolhido: null,
        ind: time.dados.individuais?.[dados.id] ?? {},
        forma: time.forma,
        altura: this.altura?.(dados.id),
        minuto,
      },
      this.rngDoDia,
    );
    novo.goleiro = sai.goleiro;
    this.jogadores.push(novo);
    sai.ativo = false;
    sai.fora = true;
    sai.saiu = minuto;
    this.chegada[novo.i] = { t: 9, p: { ...this.bola.p } };
    verDestaques(this.doTime(sai.time));
    time.plano.mudar(time.plano.tatica);
    this.evento("substituicao", sai.i, { outro: novo.i });
    return novo;
  }

  // ---------- a bola

  private moverBola() {
    const b = this.bola;
    if (this.naMao >= 0) {
      const j = this.jogadores[this.naMao]!;
      b.p = this.nasMaos(j);
      b.v = { x: j.corpo.vx, y: j.corpo.vy, z: 0 };
      b.esquecer();
      return;
    }
    const antes = { ...b.p };
    const bateu = b.andar();
    if (bateu === "trave" && this.arbitro.fase === "jogo") this.evento("trave", this.ultimo);
    if (this.arbitro.fase === "jogo") {
      this.ajeitarNoPe();
      if (!this.baterNosBracos(antes)) this.baterNosCorpos();
      this.arbitro.verLinhas();
    }
  }

  private nasMaos(j: Jogador3): V3 {
    const c = j.corpo;
    const a = c.junta(MAO_ESQUERDA, 0, 0, -0.33);
    const d = c.junta(MAO_DIREITA, 0, 0, -0.33);
    const f = doRumo(c.frente);
    const juntas = Math.hypot(a.x - d.x, a.y - d.y, a.z - d.z) < 0.5;
    let alvo = juntas
      ? { x: (a.x + d.x) / 2, y: (a.y + d.y) / 2, z: (a.z + d.z) / 2 }
      : { x: d.x + f.x * 0.05, y: d.y + f.y * 0.05, z: d.z };
    // O chutão do goleiro: ele solta a bola, e ela cai até o pé.
    const pe = c.tocaEm >= 0 && !/throw/.test(c.clipe.nome) ? c.pontoDoToque() : null;
    if (pe) {
      const u = limita(1 - c.faltaParaTocar / 0.34, 0, 1);
      alvo = {
        x: mistura(alvo.x, pe.x, u),
        y: mistura(alvo.y, pe.y, u),
        z: mistura(alvo.z, pe.z, u * u),
      };
    }
    const p = this.bola.p;
    const k = pe ? 0.6 : 0.3;
    return {
      x: p.x + (alvo.x - p.x) * k,
      y: p.y + (alvo.y - p.y) * k,
      z: Math.max(RAIO, p.z + (alvo.z - p.z) * k),
    };
  }

  /** Quem está com a bola não passa por cima dela: a chuteira ajeita e ela volta para a frente do pé. */
  private solaEm = -9;
  private ajeitarNoPe() {
    const j = this.jogadores[this.ultimo];
    const b = this.bola;
    if (!j || j.fora || !j.ativo || b.p.z > 0.35 || this.t - this.ultimoEm < 0.06) return;
    if (this.ultimoToque !== "toque" && this.ultimoToque !== "desarme") return;
    const c = j.corpo;
    if (c.deitado || (c.tocaEm >= 0 && c.faltaParaTocar < 0.1)) return;
    const longe = dist(b.p, c);
    if (this.t - this.solaEm < 0.8 && longe > 0.6 && longe < 1.7) {
      // Quem tem domínio não deixa a bola fugir na parada nem no giro: ela sai do pé com efeito e
      // morre perto dele. Quem não tem vê a bola escapar.
      const tec = limita(j.notas.tecnica, 0, 1) ** 2;
      const k = 1 - Math.exp(-13 * tec * limita((longe - 0.6) / 0.3, 0, 1) * PASSO);
      const foge = (b.p.x - c.x) * (b.v.x - c.vx) + (b.p.y - c.y) * (b.v.y - c.vy) > 0;
      if (foge) {
        b.v.x += (c.vx - b.v.x) * k;
        b.v.y += (c.vy - b.v.y) * k;
        b.esquecer();
      }
      return;
    }
    const f = doRumo(c.velocidade > 1.2 ? rumoDe(c.vx, c.vy) : c.frente);
    const dx = b.p.x - c.x;
    const dy = b.p.y - c.y;
    const frente = dx * f.x + dy * f.y;
    const lado = dy * f.x - dx * f.y;
    if (Math.hypot(dx, dy) > 0.5 || frente > 0.3 || (Math.abs(lado) > 0.3 && frente > 0)) return;
    // Sai um pouco mais rápida que ele, para a frente e para fora do corpo.
    const sai = c.velocidade + 1.4 - 3 * limita(frente, -0.3, 0.3);
    const abre = Math.sign(lado || 1) * (0.28 - Math.min(0.28, Math.abs(lado))) * 3;
    b.v.x = f.x * sai - f.y * abre;
    b.v.y = f.y * sai + f.x * abre;
    b.esquecer();
  }

  /** Quem deve ter o braço junto do corpo agora (0 a 1), conforme o cuidado de cada um. */
  private guardaDe(j: Jogador3): number {
    if (this.arbitro.fase !== "jogo" || this.naMao >= 0 || j.goleiro || !j.corpo.livre) return 0;
    const b = this.bola.p;
    const c = j.corpo;
    const d = dist(c, b);
    // Acabou de matar no peito: a bola ainda desce na frente dele.
    const desce = this.ultimo === j.i && b.z > 0.45 && d < 1.2;
    // Na frente do chute ou do cruzamento, perto do próprio gol.
    const naFrente =
      this.posse !== j.time && d < 11 && c.velocidade < 4 && this.naAreaDe(j.time, c, 3);
    return desce || naFrente ? limita((cuidadoComOBraco(j) - 0.38) / 0.3, 0, 1) : 0;
  }

  /** Em qual toque cada um já decidiu se tirava o braço (e se tirou). */
  private readonly tirou = new Map<number, { em: number; livre: boolean }>();

  /**
   * A bola que bate no braço. Quem tem cuidado o tira a tempo; se bate, o juiz olha: falta (ou pênalti), ou
   * segue o jogo com a bola desviada.
   */
  private baterNosBracos(antes: V3): boolean {
    const b = this.bola;
    if (b.p.z < 0.4 || b.p.z > 2.6) return false;
    for (const j of this.jogadores) {
      if (j.fora || !j.ativo || j.corpo.deitado || dist(j.corpo, b.p) > 1.05) continue;
      if (j.goleiro && this.naAreaDe(j.time, b.p)) continue;
      // Quem acabou de cobrar o lateral ainda está com as mãos perto dela.
      // E a bola que ainda está no peito, na hora da matada, roça o braço do próprio gesto: não é mão.
      if (this.ultimo === j.i && (this.ultimoToque === "mao" || this.t - this.ultimoEm < 0.14))
        continue;
      if (this.t < j.bracoEm + 0.6) continue;
      const m = tocaNoBraco(j.corpo, antes, b.p);
      if (!m) continue;
      let vez = this.tirou.get(j.i);
      if (vez?.em !== this.ultimoEm) {
        vez = { em: this.ultimoEm, livre: tiraOBraco(this, j) };
        this.tirou.set(j.i, vez);
      }
      if (vez.livre) {
        j.corpo.guarda = 1;
        continue;
      }
      j.bracoEm = this.t;
      if (ehInfracao(this, j, m)) {
        if (this.arbitro.mao(j)) return true;
        continue;
      }
      this.evento("braco", j.i);
      this.arbitro.encostou = { quem: j.i, em: this.t };
      // Segue o jogo: ela perde força e desvia.
      const n = Math.hypot(b.p.x - m.ponto.x, b.p.y - m.ponto.y, b.p.z - m.ponto.z) || 1;
      const u = {
        x: (b.p.x - m.ponto.x) / n,
        y: (b.p.y - m.ponto.y) / n,
        z: (b.p.z - m.ponto.z) / n,
      };
      const vn = Math.min(0, b.v.x * u.x + b.v.y * u.y + b.v.z * u.z);
      b.tocar({
        x: (b.v.x - 1.3 * vn * u.x) * 0.7,
        y: (b.v.y - 1.3 * vn * u.y) * 0.7,
        z: (b.v.z - 1.3 * vn * u.z) * 0.7,
      });
      if (this.ultimo !== j.i) this.tocou(j, "bloqueio");
      return true;
    }
    return false;
  }

  /** A bola que acerta alguém no caminho: canela, coxa, peito. */
  private baterNosCorpos() {
    const { p, v } = this.bola;
    const rapidez = Math.hypot(v.x, v.y);
    if (rapidez < 5 || Math.abs(p.x) > LINHA + 0.1) return;
    for (const j of this.jogadores) {
      if (j.fora || !j.ativo || (j.i === this.ultimo && this.t - this.ultimoEm < 0.45)) continue;
      const c = j.corpo;
      // Quem já está armando a matada não a rebate: o gesto é que decide.
      const arma = c.acao?.tipo === "dominio" ? 0.35 : 0.12;
      if (c.deitado || (c.tocaEm >= 0 && c.faltaParaTocar < arma)) continue;
      // Quem salta alcança mais alto, e deixa a bola rasteira passar por baixo.
      const pes = c.noSalto;
      if (p.z > c.fisico.altura - 0.12 + pes || p.z < pes - 0.1) continue;
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const d = Math.hypot(dx, dy);
      // O goleiro se abre na frente da bola: braços e pernas também contam.
      const abre =
        j.goleiro && this.naAreaDe(j.time, c) && j.time !== this.jogadores[this.ultimo]?.time;
      const raio = abre
        ? 0.42 +
          0.22 * j.notas.reflexo +
          (p.z < 1.2 ? 0.12 : 0) +
          c.aberto * (0.12 + 0.18 * j.notas.reflexo) * (p.z < 1.7 ? 1 : 0)
        : (p.z < 0.9 ? 0.2 : 0.25) +
          RAIO * 0.6 +
          // Quem sabe bloquear se joga na frente do chute.
          (this.ultimoToque === "chute"
            ? 0.05 * nivel(j, "bloqueio", this.jogadores[this.ultimo])
            : 0);
      if (d > raio || dx * v.x + dy * v.y > 0) continue;
      if (!this.arbitro.podeTocar(j, "bloqueio")) return;
      const nx = d > 0 ? dx / d : 1;
      const ny = d > 0 ? dy / d : 0;
      const vn = v.x * nx + v.y * ny;
      const r = this.rng;
      if (this.destinatario === j.i && c.livre) {
        // Era para ele, e ele não achou o pé: amortece com o corpo e a bola fica por ali.
        const solta = 2.15 - 0.9 * j.notas.tecnica;
        this.bola.tocar({
          x: c.vx * 0.7 + nx * solta * r.float(0.5, 1),
          y: c.vy * 0.7 + ny * solta * r.float(0.5, 1),
          z: Math.min(1, v.z * 0.2),
        });
        this.tocou(j, "toque");
        return;
      }
      // O chute que pega de raspão perto do gol desvia e sai pela linha de fundo.
      const raspa =
        (this.ultimoToque === "chute" && this.naAreaDe(j.time, c, 4) && r.chance(0.45)) ||
        // O cruzamento travado perto da linha de fundo quase sempre sai por ela.
        (this.ultimoToque === "cruzamento" && LINHA - Math.abs(c.x) < 14 && r.chance(0.6));
      this.bola.tocar(
        raspa
          ? {
              x: v.x * r.float(0.45, 0.7),
              y: v.y * 0.6 + (Math.sign(c.y || r.float(-1, 1)) || 1) * r.float(4, 9),
              z: r.float(1.5, 5),
            }
          : {
              x: (v.x - 1.35 * vn * nx) * 0.55 + r.float(-1, 1),
              y: (v.y - 1.35 * vn * ny) * 0.55 + r.float(-1, 1),
              z: v.z * 0.4 + r.float(0, 2.4),
            },
      );
      this.tocou(j, abre ? "defesa" : "bloqueio");
      return;
    }
  }

  /** Registra o toque: quem, como, e de quem é a bola agora. */
  tocou(j: Jogador3, tipo: TipoDoToque, para?: number) {
    const mudou = j.time !== this.posse && tipo !== "bloqueio" && tipo !== "defesa";
    if (mudou) {
      this.posse = j.time;
      this.posseEm = this.t;
    }
    noToque(this, j, tipo, {
      quem: this.jogadores[this.ultimo],
      tipo: this.ultimoToque,
      destino: this.destinatario,
    });
    if (this.ultimo !== j.i) this.donoDesde = this.t;
    this.ultimo = j.i;
    this.ultimoEm = this.t;
    this.ultimoToque = tipo;
    // A ordem de passar ou chutar vale uma vez só.
    if (j.ordem?.tipo === "adiantar" || (j.ordem && j.ordem.tipo !== "correr" && tipo !== "toque"))
      j.ordem = null;
    if (this.destinatario === j.i || this.jogadores[this.destinatario]?.time !== j.time)
      this.destinatario = -1;
    if (para !== undefined) {
      this.destinatario = para;
      this.cabeca.deu[j.time] = j.i;
    }
    this.evento(tipo, j.i, para === undefined ? {} : { outro: para });
    // A jogada mudou: cada um percebe no seu tempo, e até lá segue no que fazia.
    const esconde = tipo === "passe" ? disfarceDe(j.notas.passe) : 0;
    if (tipo !== "toque" && tipo !== "defesa")
      for (const q of this.jogadores)
        if (q !== j && q.i !== para && !q.goleiro)
          q.decideEm = Math.max(
            q.decideEm,
            this.t + Math.max(0.03, reacaoDe(q.notas.reacao) + (q.time === j.time ? 0 : esconde)),
          );
    this.arbitro.aoTocar(j, tipo);
  }

  /** Quando e onde cada um alcança a bola primeiro. */
  private verChegadas() {
    const b = this.bola;
    for (const j of this.jogadores) {
      let r = { t: 9, p: b.prever(2.5) };
      if (!j.fora && j.ativo) {
        const longe = dist(j.corpo, b.p);
        // Quem lê o passe sai um instante antes.
        const passou = this.jogadores[this.ultimo];
        const le =
          (passou && passou.time !== j.time
            ? 0.09 * j.notas.marcacao -
              (this.ultimoToque === "passe" ? 0.6 * disfarceDe(passou.notas.passe) : 0)
            : 0.04) +
          (passou && passou.time !== j.time && this.destinatario >= 0
            ? 0.035 * nivel(j, "interceptacao", passou)
            : 0);
        for (let t = 0; t <= 3.6; t += t < 1 ? 0.06 : 0.15) {
          // Quem está longe demais para chegar nesse tempo nem faz a conta.
          if (t < 1 && longe - 12 * t > 32 * t + 2) continue;
          const p = b.prever(t);
          // O goleiro na área pega lá em cima, com as mãos.
          // Quem é de linha espera ela chegar no peito; mais alto que isso é salto, e tem a sua vez.
          const teto = j.goleiro && this.naAreaDe(j.time, p) ? 2.7 : 1.62;
          // Em cima da hora, só quem já está ali embaixo dela.
          if (
            p.z > 1.05 &&
            !(p.z < teto && (t > 0.3 || dist(j.corpo, p) < 1.2 + j.corpo.velocidade * t))
          )
            continue;
          if (Math.abs(p.x) > LINHA + 0.6 || Math.abs(p.y) > 34.6) break;
          if (j.corpo.tempoAte(p) <= t + le) {
            r = { t, p };
            break;
          }
        }
        if (j.corpo.deitado) r = { t: r.t + 1.2, p: r.p };
      }
      this.chegada[j.i] = r;
    }
  }

  // ---------- o pé (ou a cabeça) na bola

  /** Tenta tocar na bola do jeito que a intenção pede. `solta`: o quanto aceita se esticar a mais. */
  tentarTocar(j: Jogador3, solta = 0): void {
    if (this.t < j.prontoEm || this.naMao >= 0 || j.corpo.pisando) return;
    const b = this.bola;
    const c = j.corpo;
    // Bola no ar vem rápida: o salto (e a bicicleta) começa com ela ainda longe.
    const longe = dist(c, b.p);
    if (longe > 13) return;
    if (!solta && !this.arbitro.parada && (tentarEfeito(this, j) || this.cabecear(j))) return;
    if (longe > 5.5) return;
    const i = j.intencao;
    if (!i) {
      if (this.posse !== j.time) this.tentarBote(j);
      return;
    }
    if (!solta && this.controle?.cursor === j.i && this.arbitro.fase === "jogo") {
      this.baterNaHora(j, i);
      if (c.acao || c.pisando || i.tipo !== "conduzir" || this.t - j.levaEm < 0.03) return;
    }
    if (this.ultimo === j.i && this.t - this.ultimoEm < 0.16) return;
    if (this.arbitro.cobrou === j.i) return;
    const tecnica = j.notas.tecnica;
    const alcance = 0.42 + 0.22 * tecnica + solta;
    const relativa = Math.hypot(b.v.x - c.vx, b.v.y - c.vy);
    const alta = b.prever(0.2).z > 0.45;
    let jeito: JeitoDeTocar | null;
    if (i.tipo === "chute") {
      const direcao = rumoDe(i.alvo.x - b.p.x, i.alvo.y - b.p.y);
      const perto = dist(b.p, this.golDe(j.time)) < 14;
      jeito = c.jeitoDeTocar(b, {
        tipos: ["chute"],
        direcao,
        alcance: alcance + 0.12,
        ritmos: i.jeito === "super" ? [0.8, 0.9, 1] : [1, 1.2],
        altura: 0.34,
        // Bicicleta, voleio e peixinho têm a vez deles (`tentarEfeito`).
        filtro: (q) => q.toque!.z < 0.6,
      });
      if (b.prever(0.25).z > 1.2 && perto) {
        const cabeca = c.jeitoDeTocar(b, {
          tipos: ["chute", "passe"],
          direcao,
          alcance: 0.6 + 0.3 * j.notas.impulsao,
          ritmos: [0.9, 1, 1.15],
          altura: 0.3 + 0.12 * j.notas.impulsao,
          filtro: (q) => /header/.test(q.nome),
        });
        if (cabeca && (!jeito || cabeca.custo < jeito.custo)) jeito = cabeca;
      }
      if (jeito && jeito.saida !== null && Math.abs(volta(jeito.saida - direcao)) > 0.75)
        jeito = null;
      if (jeito && jeito.custo < 1.9 + solta * 2) c.executar(jeito);
      else if (!solta) {
        // Vai bater de primeira: não estraga o lance com um toque se a bola ainda está chegando no pé.
        const vem = this.ultimo !== j.i && relativa > 2.5 && (this.chegada[j.i]?.t ?? 0) > 0.09;
        if (!vem) this.conduzirSePrecisar(j, direcao, 4.5, relativa, alta, alcance);
      }
      return;
    }
    if (i.tipo === "passe") {
      const direcao = rumoDe(i.ponto.x - b.p.x, i.ponto.y - b.p.y);
      const d = dist(b.p, i.ponto);
      // Apertado, ele se livra logo da bola, mesmo sem estar bem colocado.
      const pressa = solta || limita((this.pressao(c, j.time) - 0.45) * 0.6, 0, 0.3);
      jeito = c.jeitoDeTocar(b, {
        tipos: i.alto && d > 15 ? ["lancamento", "passe"] : ["passe"],
        direcao,
        alcance,
        ritmos: [1, 1.25],
        altura: 0.3,
        filtro: (q) =>
          !/throw/.test(q.nome) && (q.toque!.z < 0.6 || (alta && /header/.test(q.nome) && d < 16)),
      });
      if (jeito && jeito.saida !== null && Math.abs(volta(jeito.saida - direcao)) > 0.85 + pressa)
        jeito = null;
      if (jeito && jeito.custo < 1.8 + pressa * 2) {
        // Última olhada antes de armar a perna: se fecharam o caminho, segura a bola e pensa de novo.
        if (
          solta ||
          this.arbitro.parada ||
          j.ordem?.tipo === "passar" ||
          this.cabeca.aindaServe(j, i)
        )
          c.executar(jeito);
        else {
          j.intencao = null;
          this.cabeca.decidir(j);
          j.decideEm = this.t + 0.1;
        }
      } else if (!solta) this.conduzirSePrecisar(j, direcao, 3.4, relativa, alta, alcance);
      return;
    }
    if (i.tipo === "afastar") {
      const perto = this.pressao(c, j.time) > 0.25;
      jeito = c.jeitoDeTocar(b, {
        tipos: ["lancamento", "passe", "bote"],
        direcao: i.rumo,
        pesoDaDirecao: 0.6,
        alcance: alcance + 0.15,
        ritmos: [1, 1.25],
        altura: 0.36,
        esticado: perto,
        filtro: (q) => !/throw|air_left/.test(q.nome),
      });
      if (jeito && jeito.saida !== null && Math.abs(volta(jeito.saida - i.rumo)) > 1.2 && !perto)
        jeito = null;
      if (jeito && jeito.custo < (perto ? 2.7 : 2.1)) c.executar(jeito);
      else this.conduzirSePrecisar(j, i.rumo, 3.6, relativa, alta, alcance);
      return;
    }
    this.conduzirSePrecisar(j, i.rumo, i.rapidez, relativa, alta, alcance);
  }

  /**
   * O passe e o chute pedidos no botão: saem no primeiro gesto que a bola deixar, com a perna mais rápida.
   * Passou um instante e nenhum serviu, ele bate com o pé da passada: ordem dada não se perde.
   */
  private baterNaHora(j: Jogador3, i: Intencao) {
    if (i.tipo !== "passe" && i.tipo !== "chute") return;
    const ctl = this.controle!;
    const c = j.corpo;
    const b = this.bola;
    const pancada = i.tipo === "chute" && i.jeito === "super";
    let espera = ctl.esperando;
    if (b.p.z < 0.5 && b.prever(0.2).z < 0.5) {
      if (pancada) {
        // Arma a perna por inteiro antes de soltar: é o tempo que o marcador tem para chegar.
        if (j.armaEm < 0) j.armaEm = this.t;
        espera = this.t - j.armaEm - armar(j);
        if (espera < 0) return;
      }
      const alvo = i.tipo === "passe" ? i.ponto : i.alvo;
      const direcao = rumoDe(alvo.x - b.p.x, alvo.y - b.p.y);
      const folga = limita(espera * 1.5, 0, 0.45);
      const jeito = c.jeitoDeTocar(b, {
        tipos:
          i.tipo === "chute"
            ? ["chute"]
            : i.alto && dist(b.p, alvo) > 15
              ? ["lancamento", "passe"]
              : ["passe"],
        direcao,
        alcance: 0.5 + 0.22 * j.notas.tecnica + folga,
        ritmos: pancada ? [1, 1.2, 1.4] : [1.3, 1.5, 1.75],
        altura: 0.34,
        filtro: (q) => !/throw|header/.test(q.nome) && q.toque!.z < 0.6,
      });
      const torto = jeito?.saida == null ? 0 : Math.abs(volta(jeito.saida - direcao));
      if (jeito && jeito.custo < 1.9 + 1.5 * folga && torto < 0.8 + folga) {
        c.executar(jeito);
        return;
      }
      const frente = c.velocidade > 1 ? rumoDe(c.vx, c.vy) : c.frente;
      const vira = Math.abs(volta(direcao - frente));
      if (
        espera > (i.tipo === "chute" ? 0.22 : 0.12) &&
        vira < (i.tipo === "chute" ? 0.9 + espera : 1.35 + 3 * espera) &&
        c.tocarJa(b, 0.85 + 0.3 * j.notas.tecnica)
      )
        j.bateJa = true;
      return;
    }
    // Pelo alto, o gesto de sempre (voleio, cabeça, de primeira).
    this.tentarTocar(j, limita(0.05 + espera * 0.6, 0.05, 0.4));
  }

  /** Sobe para a bola: quem a alcança mais em cima toca antes, e o outro passa no vazio. */
  private cabecear(j: Jogador3): boolean {
    const d = this.disputa;
    const i = j.intencao;
    if (!d || !j.sobe || d.quem[j.time] !== j.i || !i || i.tipo === "conduzir") return false;
    const b = this.bola;
    const c = j.corpo;
    if (b.prever(0.3).z < 1.35) return false;
    const direcao =
      i.tipo === "afastar"
        ? i.rumo
        : i.tipo === "chute"
          ? rumoDe(i.alvo.x - b.p.x, i.alvo.y - b.p.y)
          : rumoDe(i.ponto.x - b.p.x, i.ponto.y - b.p.y);
    const jeito = c.jeitoDeTocar(b, {
      tipos: ["chute", "passe", "bote"],
      direcao,
      pesoDaDirecao: 0.45,
      alcance: 0.6 + 0.2 * j.notas.cabeca,
      ritmos: [0.85, 1, 1.15, 1.35],
      alcancaAte: alcanceNoLance(this, j, d),
      filtro: (q) => /header/.test(q.nome) && !/dive/.test(q.nome),
    });
    if (!jeito || jeito.custo > 2.5) return false;
    c.executar(jeito);
    return true;
  }

  /** No ar ele ainda se ajeita para a bola: o tranco do outro desloca, mas não o tira do lance. */
  private ajustarSaltos() {
    for (const j of this.jogadores) {
      const goleiroNoAr = j.goleiro && j.corpo.noSalto > 0 && j.corpo.faltaParaTocar > 0;
      if (!saltando(j) && !goleiroNoAr) continue;
      const falta = j.corpo.faltaParaTocar;
      const onde = j.corpo.ondeTocara();
      if (!onde || falta < 0.03) continue;
      const b = this.bola.prever(falta);
      const dx = b.x - onde.x;
      const dy = b.y - onde.y;
      const n = Math.hypot(dx, dy);
      const jeito = 0.15 + 0.15 * j.notas.agilidade + 1.6 * falta;
      // No ar o goleiro se estica, não desliza: o que falta tem de caber no tempo que ainda há.
      const anda = goleiroNoAr ? Math.min(2.5 * jeito, 7 * falta) : jeito;
      const k = n > 0 ? Math.min(1, anda / n) : 0;
      j.corpo.corrigir({ x: dx * k, y: dy * k });
    }
  }

  /** Domina a bola que vem forte ou dá o próximo toque da condução. */
  private conduzirSePrecisar(
    j: Jogador3,
    rumo: number,
    rapidez: number,
    relativa: number,
    alta: boolean,
    alcance: number,
  ) {
    // A cobrança é um chute ou um passe, nunca um toquinho para sair conduzindo.
    if (this.arbitro.parada) return;
    const c = j.corpo;
    const b = this.bola;
    const f = doRumo(rumo);
    const depois = { x: f.x * rapidez, y: f.y * rapidez };
    const minha = this.ultimo === j.i;
    // Ela já está indo para onde ele quer, na frente dele: só corre. Mas se a grama a freou e ela está no pé
    // dele, toca de novo: senão o corpo acompanha a bola, a bola para, e os dois param juntos.
    const vb = Math.hypot(b.v.x, b.v.y);
    const naFrente = (b.p.x - c.x) * f.x + (b.p.y - c.y) * f.y;
    // Mandou frear, e ela vai bem mais depressa do que ele quer: precisa de outro toque, que a segure.
    const freia = minha && vb > rapidez + 1;
    if (
      minha &&
      (naFrente > 0.72 || (vb > rapidez * 0.88 && !freia)) &&
      vb > c.velocidade * 0.86 &&
      vb > 1.5 &&
      Math.abs(volta(rumoDe(b.v.x, b.v.y) - rumo)) < 0.3
    )
      return;
    // Correndo para onde quer ir, ele toca com o pé da própria passada: não para para dominar.
    if (
      !alta &&
      (rapidez > 1.6 || freia) &&
      c.velocidade > 1.2 &&
      relativa < 8 + 11 * j.notas.tecnica &&
      Math.abs(volta(rumoDe(c.vx, c.vy) - rumo)) < 1.05
    ) {
      if (c.tocarNaPassada(b, alcance)) return;
      // Ela ainda não chegou no pé: continua correndo e espera a hora.
      if (!minha && c.velocidade > 3 && (this.chegada[j.i]?.t ?? 0) > 0.14) return;
    }
    const forte = relativa > 6.5 || alta;
    const jeito = c.jeitoDeTocar(b, {
      tipos: forte ? ["dominio"] : ["conducao", "dominio"],
      filtro: ENTRE_AS_PERNAS,
      depois,
      alcance: alcance + (forte ? 0.12 : 0),
      ritmos: forte ? [0.9, 1, 1.15, 1.3] : [1, 1.15],
      altura: alta ? 0.32 : 0.26,
      esticado: !minha,
      embalado: alta ? 0.35 : 0,
    });
    // Pelo alto ele espera o melhor gesto enquanto há tempo, em vez de sair com o primeiro que serve.
    const cedo = alta && !minha && b.prever(0.24).z > 0.75;
    if (jeito && jeito.custo < (cedo ? 1.45 : 2.4)) {
      c.executar(jeito);
      return;
    }
    // Ela já está chegando e nenhum jeito natural serve: se estica como dá.
    if (minha || relativa < 4 || (this.chegada[j.i]?.t ?? 9) > 0.3) return;
    const estica = c.jeitoDeTocar(b, {
      tipos: ["dominio", "conducao"],
      filtro: ENTRE_AS_PERNAS,
      alcance: alcance + 0.4,
      ritmos: [0.8, 1.2, 1.4, 1.6],
      altura: 0.42,
      esticado: true,
    });
    if (estica && estica.custo < 3.4) c.executar(estica);
  }

  /**
   * A bola de quem está na mão da pessoa. O corpo vai para onde a alavanca manda, na hora, e o pé leva a
   * bola junto: um toque sempre que ela deixa de estar onde ele vai estar. O que muda de um jogador para o
   * outro é de quanto em quanto tempo ele consegue tocar, o quanto ela desgruda e o quanto ele erra.
   * Devolve `false` se a bola está longe, no alto ou forte demais: aí ele vai nela como qualquer um.
   */
  levaNaMao(j: Jogador3): boolean {
    const c = j.corpo;
    const b = this.bola;
    const i = j.intencao;
    const d = dist(c, b.p);
    if (!i || this.arbitro.fase !== "jogo" || this.naMao >= 0 || b.p.z > 0.5 || !c.passeia)
      return false;
    const minha = this.ultimo === j.i;
    const tec = limita(j.notas.tecnica, 0, 1);
    const relativa = Math.hypot(b.v.x - c.vx, b.v.y - c.vy);
    if (this.foiNaFrente(j)) return false;
    if (d > (minha ? 1.6 : 1.1) || (!minha && relativa > 9 + 9 * tec)) return false;
    j.levaEm = this.t;
    // Para onde, e com que pressa: armando o passe, ele se vira para onde vai bater.
    const bate = i.tipo === "passe" ? i.ponto : i.tipo === "chute" ? i.alvo : null;
    const rumo = bate
      ? rumoDe(bate.x - b.p.x, bate.y - b.p.y)
      : i.tipo === "conduzir" || i.tipo === "afastar"
        ? i.rumo
        : c.frente;
    const torto = Math.abs(volta(rumo - (c.velocidade > 1 ? rumoDe(c.vx, c.vy) : c.frente)));
    const rapidez = bate
      ? Math.max(1.6, Math.min(c.velocidade, torto > 0.8 ? 2.4 : j.armaEm >= 0 ? 4.2 : 6))
      : i.tipo === "conduzir"
        ? i.rapidez
        : 3;
    const f = doRumo(rumo);
    // No pé, só a alavanca manda. Se ela desgruda, antes de tudo ele a alcança: sem ela não há jogada.
    const alcanca = 0.95 + 0.23 * tec;
    const cede = limita((d - 0.8 * alcanca) / (0.3 * alcanca), 0, 1);
    const la = b.prever(0.1);
    const busca = {
      x: b.v.x + (la.x - f.x * 0.3 - c.x) * 6,
      y: b.v.y + (la.y - f.y * 0.3 - c.y) * 6,
    };
    c.quer = {
      x: mistura(f.x * rapidez, busca.x, cede),
      y: mistura(f.y * rapidez, busca.y, cede),
    };
    c.olhar = null;
    // O toque da passada já estava a caminho quando ela pediu o passe: ele vira o passe.
    if (!bate) j.bateJa = false;
    else if (c.pisando && torto < (i.tipo === "chute" ? 0.9 : 1.2))
      j.bateJa = i.tipo !== "chute" || i.jeito !== "super";
    if (c.pisando || this.t < j.prontoEm) return true;
    // Virado para onde vai bater, ele não empurra mais a bola: espera o gesto do passe.
    if (bate && minha && torto < 0.6 && d < alcanca) return true;
    if (minha && this.t - this.ultimoEm < 0.1 + 0.12 * (1 - tec)) return true;
    if (minha && this.arbitro.cobrou === j.i) return true;
    // Ela vai estar na frente dele daqui a pouco? Então não precisa de toque.
    const em = 0.24;
    const eu = c.daquiA(em);
    const ela = b.prever(em);
    const fora = Math.hypot(ela.x - eu.x - f.x * 0.55, ela.y - eu.y - f.y * 0.55);
    if (!minha || fora > 0.34 || (i.tipo === "conduzir" && i.adianta)) c.tocarJa(b, alcanca);
    return true;
  }

  /** Ele jogou a bola na frente e ela ainda está indo: agora é correr. */
  foiNaFrente(j: Jogador3): boolean {
    if (this.ultimo !== j.i || this.t - j.adiantouEm > 2.2) return false;
    const c = j.corpo;
    const b = this.bola;
    const foge = (b.p.x - c.x) * (b.v.x - c.vx) + (b.p.y - c.y) * (b.v.y - c.vy) > 0;
    return foge || dist(c, b.p) > 1.2;
  }

  /** O time que está na mão da pessoa, se algum está. */
  controle: Controle | null = null;

  /** O carrinho pedido: vai na bola se ela está ao alcance. */
  darCarrinho(j: Jogador3): boolean {
    const b = this.bola;
    const c = j.corpo;
    const deles = this.jogadores[this.ultimo];
    if (!c.livre || this.t < j.prontoEm || b.p.z > 0.8 || dist(c, b.p) > 4.6) return false;
    const jeito = c.jeitoDeTocar(b, {
      tipos: ["carrinho"],
      alcance: 0.8 + 0.4 * j.notas.carrinho,
      ritmos: [0.9, 1, 1.15, 1.3],
    });
    if (!jeito) return false;
    c.executar(jeito);
    if (deles && deles.time !== j.time) this.evento("carrinho", j.i, { outro: deles.i });
    return true;
  }

  /** O bote: só vai quando a bola se descola do pé do outro (ou no desespero, de carrinho). */
  private tentarBote(j: Jogador3) {
    const b = this.bola;
    const c = j.corpo;
    const deles = this.jogadores[this.ultimo];
    if (!deles || deles.time === j.time) return;
    const d = dist(c, b.p);
    if (d > 4 || b.p.z > 0.6 || this.t < j.enganadoAte) return;
    const des = comEsp(j, j.notas.desarme, "desarmador", deles);
    const r = this.rng;
    const dRival = dist(deles.corpo, b.p);
    // Quem conduz bem expõe menos: o mesmo palmo de grama entre o pé e a bola não convida ninguém.
    const guarda = comEsp(deles, deles.notas.tecnica, "conducao", j);
    const exposta = limita((dRival - 0.6 - 0.3 * guarda) / 0.8, 0, 1);
    const plano = this.times[j.time].plano;
    const agride =
      (this.cabeca.valor(this.q(deles.time, b.p)) > 0.13 ? 1.7 : 1) *
      plano.bote(j) *
      (this.times[j.time].grito?.faltas ?? 1);
    const naArea = this.naAreaDe(j.time, b.p);
    if (this.faltaTatica(j, deles)) return;
    // Na própria área ele só dá o bote com a bola exposta: pênalti custa caro.
    const calma = naArea ? 0.1 + 0.6 * exposta : 1;
    // Só estica a perna quando a bola se descola do pé: com ela colada, é falta na certa. Quem marca mal
    // erra o tempo mais vezes, mas também espera.
    // E com o corpo do outro no meio do caminho, ele cerca em vez de derrubar.
    const v = deles.corpo;
    const linha = Math.hypot(b.p.x - c.x, b.p.y - c.y) || 1;
    const ao = ((v.x - c.x) * (b.p.x - c.x) + (v.y - c.y) * (b.p.y - c.y)) / linha;
    const lado = Math.abs((v.x - c.x) * (b.p.y - c.y) - (v.y - c.y) * (b.p.x - c.x)) / linha;
    const tapa = ao > 0 && ao < linha ? limita(1.5 - lado / 0.45, 0, 1) : 0;
    if (this.ganharNoCorpo(j, deles) || this.ficarComEla(j, deles)) return;
    const convida =
      (0.003 + 0.005 * (1 - des) + 0.115 * exposta) *
      (1 - limita((0.55 + 0.35 * des) * tapa, 0, 0.95)) *
      (1 - 0.15 * nivel(deles, "protegeABola", j));
    if (d < 2.3 && r.chance(convida * (0.65 + 0.6 * des) * agride * calma)) {
      // O bote duro vai de mais longe (e acerta mais canela).
      const duro = plano.tatica.instrucoes.bote + (j.ind.bote ?? 0);
      const jeito = c.jeitoDeTocar(b, {
        tipos: ["bote"],
        alcance: 0.4 + 0.3 * des + 0.1 * duro,
        ritmos: [1, 1.2],
        filtro: (q) => q.toque!.z < 0.5,
        esticado: true,
      });
      if (jeito && jeito.custo < 2) {
        c.executar(jeito);
        return;
      }
    }
    this.pensarNoCarrinho(j, deles, { d, tapa, exposta, naArea });
  }

  /**
   * O carrinho é uma escolha: o que ele salva (a fuga, o chute, a bola que escapou), a chance de pegar só a
   * bola e o que custa errar (a falta, o pênalti, o segundo amarelo, ficar no chão com o outro indo embora).
   * Quem lê bem o jogo só vai quando vale; o esquentado e o que marca mal se enganam nessa conta.
   */
  private pensarNoCarrinho(
    j: Jogador3,
    deles: Jogador3,
    v: { d: number; tapa: number; exposta: number; naArea: boolean },
  ) {
    if (v.d < 1.3 || v.d > 4.3 || this.t < j.pensaCarrinho) return;
    const c = j.corpo;
    const o = deles.corpo;
    const b = this.bola;
    const n = j.notas;
    j.pensaCarrinho = this.t + 0.12;
    const desliza = comEsp(j, 0.75 * n.carrinho + 0.25 * n.desarme, "carrinhoPreciso", deles);
    const jeito = c.jeitoDeTocar(b, {
      tipos: ["carrinho"],
      alcance: 0.5 + 0.35 * desliza,
      ritmos: [1, 1.15],
    });
    if (!jeito || jeito.custo > 2.2) return;
    const eu = this.q(j.time, c);
    const ele = this.q(j.time, o);
    const onde = this.q(j.time, b.p);
    const gol = { x: -LINHA, y: 0 };
    // Ele está indo embora: já passou, e em pé não se alcança mais. Com ele ainda na frente, cerca e atrasa.
    const corre = -o.vx * this.ataca[j.time];
    const passou = limita((eu.x - ele.x + 0.1) / 0.9, 0, 1);
    const outros = this.doTime(j.time).filter(
      (q) =>
        q !== j &&
        !q.goleiro &&
        !q.corpo.deitado &&
        dist(this.q(j.time, q.corpo), gol) < dist(onde, gol) - 1,
    ).length;
    const sobrando = outros === 0 ? 1 : outros === 1 ? 0.75 : outros === 2 ? 0.45 : 0.22;
    const foge = passou * limita((corre - 3.5) / 2.5, 0, 1) * sobrando;
    // Vai sair o chute ou o cruzamento: é se jogar na frente.
    const arma = o.tocaEm >= 0 && o.faltaParaTocar > 0 && o.clipe.tipo !== "conducao";
    const perto = limita((34 - dist(onde, gol)) / 12, 0, 1);
    const quer = deles.intencao;
    const bate =
      perto *
      (quer?.tipo === "chute" ? (arma ? 1 : 0.7) : quer?.tipo === "passe" && quer.cruza ? 0.6 : 0);
    // A bola saiu do pé dele: quem chega primeiro leva.
    const escapou = v.exposta * limita((dist(o, b.p) - 1.2) / 0.8, 0, 1) * 0.8;
    // No meio do campo, com o time arrumado atrás, deixar o outro andar custa pouco: não se vai ao chão.
    const grave = mistura(0.3, 1, limita((8 - onde.x) / 34, 0, 1));
    // A bola solta que dá para pegar em pé se pega em pé.
    const ali = b.prever(0.35);
    const emPe = c.tempoAte(ali) < o.tempoAte(ali) - 0.05;
    const ganha = Math.max(foge * grave, bate, emPe ? 0 : escapou * mistura(0.45, 1, grave));
    if (ganha < 0.15) return;
    const limpo = limita(
      (0.2 + 0.47 * desliza + 0.2 * v.exposta) * (1 - 0.75 * v.tapa) - 0.12 * jeito.folga,
      0.04,
      0.9,
    );
    const custa =
      0.28 +
      0.1 * (outros === 0 ? 1 : 0) +
      (v.naArea ? 0.75 : 0) +
      (j.amarelos ? 0.5 : 0) -
      0.14 * n.agressividade -
      0.08 * (this.times[j.time].plano.tatica.instrucoes.bote + (j.ind.bote ?? 0));
    // O juízo de quem marca mal balança; o do craque da defesa, quase nada.
    const engano = this.rng.normal(0, 0.03 + 0.12 * (1 - limita(n.desarme, 0, 1)));
    if (ganha * limpo - (1 - limpo) * custa + engano < 0.1) return;
    c.executar(jeito);
    j.pensaCarrinho = this.t + 2.5;
    this.evento("carrinho", j.i, { outro: deles.i });
  }

  /**
   * Ombro com ombro: correndo ao lado de quem leva a bola, o mais forte ganha o corpo e fica com ela, sem
   * derrubar ninguém. É o desarme de quem alcança; por trás não vale.
   */
  private ganharNoCorpo(j: Jogador3, deles: Jogador3): boolean {
    const a = j.corpo;
    const v = deles.corpo;
    if (!v.livre || v.pisando || v.velocidade < 1.5 || a.velocidade < 1.5) return false;
    const d = dist(a, v);
    if (d > 1.05 || dist(v, this.bola.p) > 1.7) return false;
    const f = doRumo(rumoDe(v.vx, v.vy));
    const ao = (a.x - v.x) * f.x + (a.y - v.y) * f.y;
    const junto = (a.vx * f.x + a.vy * f.y) / a.velocidade;
    if (ao < -0.35 || junto < 0.55) return false;
    const eu = comEsp(j, 0.55 * j.notas.forca + 0.45 * j.notas.desarme, "trombador", deles);
    const ele = comEsp(
      deles,
      0.6 * deles.notas.forca + 0.4 * deles.notas.tecnica,
      "protegeABola",
      j,
    );
    // O ombro decide em um segundo, mais ou menos: ou ele fica com a bola, ou leva o tranco e fica para trás.
    const r = this.rng;
    if (!r.chance(limita(0.004 + 0.03 * (eu - ele), 0.001, 0.04))) {
      if (r.chance(limita(0.008 + 0.03 * (ele - eu), 0.001, 0.04))) {
        j.enganadoAte = this.t + 0.7 - 0.25 * j.notas.forca;
        j.engana = { x: 0, y: 0 };
        a.empurrao.x += ((a.x - v.x) / (d || 1)) * 0.03 - f.x * 0.02;
        a.empurrao.y += ((a.y - v.y) / (d || 1)) * 0.03 - f.y * 0.02;
        usou(this, deles, ["protegeABola", "trombador"], j);
        return true;
      }
      return false;
    }
    if (!this.arbitro.podeTocar(j, "toque")) return false;
    const q = 2.4 + 0.5 * a.velocidade;
    const g = doRumo(this.ladoDoDesarme(j, q));
    this.bola.tocar({ x: g.x * q, y: g.y * q, z: 0 });
    // O outro perde o passo, mas fica em pé.
    v.empurrao.x += ((v.x - a.x) / (d || 1)) * 0.02;
    v.empurrao.y += ((v.y - a.y) / (d || 1)) * 0.02;
    deles.prontoEm = Math.max(deles.prontoEm, this.t + 0.55 - 0.2 * deles.notas.agilidade);
    deles.intencao = null;
    this.tocou(j, "desarme");
    return true;
  }

  /** O defensor alcançou quem conduz e corre do lado dele, quase na mesma passada. */
  ladoALado(j: Jogador3, deles: Jogador3): boolean {
    const a = j.corpo;
    const v = deles.corpo;
    if (v.velocidade < 3 || a.velocidade < 3 || dist(a, v) > 2 || dist(v, this.bola.p) > 2)
      return false;
    const f = doRumo(rumoDe(v.vx, v.vy));
    const ao = (a.x - v.x) * f.x + (a.y - v.y) * f.y;
    return ao > -0.9 && ao <= 1 && (a.vx * f.x + a.vy * f.y) / a.velocidade > 0.7;
  }

  /** Quanto (m) o defensor está à frente de quem conduz, no caminho dele e perto da bola; 0 se não está. */
  naFrenteDe(j: Jogador3, deles: Jogador3): number {
    const a = j.corpo;
    const v = deles.corpo;
    if (v.velocidade < 2.2 || a.velocidade < 1.5 || dist(v, this.bola.p) > 2.4) return 0;
    const f = doRumo(rumoDe(v.vx, v.vy));
    const ao = (a.x - v.x) * f.x + (a.y - v.y) * f.y;
    const lado = Math.abs((a.x - v.x) * f.y - (a.y - v.y) * f.x);
    return ao > 0.2 && ao < 2.6 && lado < 1 && (a.vx * f.x + a.vy * f.y) / a.velocidade > 0.5
      ? ao
      : 0;
  }

  /**
   * Tomou a frente de quem conduz: a bola vem nele, e ele fica com ela. Leva mais tempo contra quem a esconde
   * bem, e quase nada se ela se descola do pé.
   */
  private ficarComEla(j: Jogador3, deles: Jogador3): boolean {
    const b = this.bola.p;
    const a = j.corpo;
    if (!a.livre || a.pisando || dist(a, b) > 1 || !this.naFrenteDe(j, deles)) return false;
    const eu = comEsp(j, 0.65 * j.notas.desarme + 0.35 * j.notas.forca, "desarmador", deles);
    const ele = comEsp(deles, deles.notas.tecnica, "protegeABola", j);
    const solta = limita((dist(deles.corpo, b) - 0.5) / 0.7, 0, 1);
    if (!this.rng.chance(limita(0.005 + 0.03 * (eu - ele) + 0.02 * solta, 0.002, 0.06)))
      return false;
    if (!this.arbitro.podeTocar(j, "toque")) return false;
    const q = 2 + 0.55 * a.velocidade;
    const g = doRumo(this.ladoDoDesarme(j, q));
    this.bola.tocar({ x: g.x * q, y: g.y * q, z: 0 });
    deles.prontoEm = Math.max(deles.prontoEm, this.t + 0.6 - 0.2 * deles.notas.agilidade);
    deles.intencao = null;
    this.tocou(j, "desarme");
    return true;
  }

  /**
   * Falta tática (especial): logo depois de perder a bola, no meio do campo, quem chega junto
   * derruba para parar o contra-ataque. Com amarelo ele não arrisca, e o time não abusa.
   */
  private faltaTatica(j: Jogador3, deles: Jogador3): boolean {
    const { plano } = this.times[j.time];
    if (!plano.tem("falta-tatica") || j.amarelos || this.t < plano.podeFaltaTatica) return false;
    if (this.t - this.posseEm > 6 || this.naMao >= 0) return false;
    const v = deles.corpo;
    const q = this.q(j.time, v);
    if (q.x < -26 || q.x > 28 || dist(j.corpo, v) > 2.6) return false;
    if (!this.irNaPerna(j, deles, 1.2)) return false;
    // Aqui ele quer parar o lance: segura, puxa, tromba. Não precisa acertar a chuteira.
    this.segura = { quem: j.i, ate: this.t + 0.9 };
    plano.podeFaltaTatica = this.t + 70;
    return true;
  }

  private segura = { quem: -1, ate: -9 };

  /** Estica a perna (ou se joga) na perna do outro, e não na bola. */
  private irNaPerna(j: Jogador3, deles: Jogador3, alcance = 0.8): boolean {
    const v = deles.corpo;
    for (const junta of [PE_DIREITO, PE_ESQUERDO]) {
      const pe = v.junta(junta);
      const jeito = j.corpo.jeitoDeTocar(
        {
          v: { x: v.vx, y: v.vy, z: 0 },
          prever: (t: number) => {
            const la = v.daquiA(t);
            return { x: pe.x - v.x + la.x, y: pe.y - v.y + la.y, z: 0.15 };
          },
        },
        {
          tipos: ["bote"],
          alcance,
          ritmos: [1, 1.2, 1.35],
          esticado: true,
          filtro: (q) => q.toque!.z < 0.5,
        },
      );
      if (!jeito) continue;
      j.corpo.executar(jeito);
      return true;
    }
    return false;
  }

  /** Quem foi batido no drible e quis parar o lance tenta enquanto o outro está ao alcance da perna. */
  private tentarCalcar(j: Jogador3) {
    const { calca } = j;
    if (!calca || !j.corpo.livre) return;
    const deles = this.jogadores[calca.quem]!;
    if (this.t > calca.ate || deles.corpo.deitado || this.ultimo !== deles.i) {
      j.calca = null;
      return;
    }
    if (dist(j.corpo, deles.corpo) < 2.4 && this.irNaPerna(j, deles)) j.calca = null;
  }

  // ---------- com as mãos

  /** Arma o arremesso (lateral ou reposição do goleiro) ou o chutão, com a bola nas mãos. */
  arremessar(j: Jogador3, i: Extract<Intencao, { tipo: "passe" }>, chutao = false): boolean {
    const c = j.corpo;
    if (!c.livre || this.naMao !== j.i) return false;
    arremessos ??= ARREMESSOS();
    const direcao = rumoDe(i.ponto.x - c.x, i.ponto.y - c.y);
    const lista = chutao
      ? clipesDoTipo("lancamento").filter(
          (q) => q.toque && q.toque.z < 0.6 && !/throw/.test(q.nome),
        )
      : arremessos;
    let melhor: Clipe | null = null;
    let menor = Infinity;
    let rumo = 0;
    for (const q of lista) {
      const v0 = Math.hypot(q.vx0, q.vy0);
      if (Math.abs(v0 - c.velocidade) > 2.5) continue;
      const natural = c.rumoPara(q);
      const sai = q.saida ? volta(natural + rumoDe(q.saida.x, q.saida.y)) : natural + q.olha0;
      const falta = volta(direcao - sai);
      const custo = Math.abs(falta) + Math.abs(v0 - c.velocidade) * 0.3 + q.toque!.quadro * 0.004;
      if (custo < menor) {
        menor = custo;
        melhor = q;
        rumo = natural + limita(falta, -0.7, 0.7);
      }
    }
    if (!melhor || menor > 1.3) return false;
    j.intencao = i;
    c.executar({
      clipe: melhor,
      rumo,
      escala: 1,
      taxa: 1,
      ajuste: { x: 0, y: 0 },
      tempo: melhor.toque!.quadro / 100,
      custo: 0,
      saida: null,
      folga: 0,
    });
    return true;
  }

  /** O goleiro põe a bola no chão para sair jogando com o pé. */
  porNoChao(j: Jogador3) {
    const f = doRumo(j.corpo.frente);
    this.naMao = -1;
    this.bola.p = { x: j.corpo.x + f.x * 0.55, y: j.corpo.y + f.y * 0.55, z: RAIO };
    this.bola.tocar({ x: j.corpo.vx, y: j.corpo.vy, z: 0 });
    this.tocou(j, "toque");
  }

  /** A bola sai das mãos (ou do pé, no chutão). */
  private soltar(j: Jogador3) {
    const i = j.intencao;
    const b = this.bola;
    const r = this.rng;
    this.naMao = -1;
    const ponto = i?.tipo === "passe" ? i.ponto : this.golDe(j.time);
    const m = i?.tipo === "passe" ? this.jogadores[i.para]! : null;
    const d = dist(b.p, ponto);
    const comOPe = !/throw/.test(j.corpo.clipe.nome);
    const lateral = this.arbitro.parada?.tipo === "lateral";
    const erro = r.normal(0, comOPe ? 0.06 + 0.06 * (1 - j.notas.lancamento) : 0.04);
    const rapidez = comOPe
      ? limita(10 + d * 0.24, 14, 25)
      : limita(5 + d * 0.42, 6.5, lateral ? 13.5 : 17);
    // Com a mão e de perto, o goleiro põe a bola no chão antes: ela chega rolando no pé.
    const rola = !comOPe && !lateral && d < 26 ? limita(0.45 + d * 0.006, 0.45, 0.6) : 1;
    const v = mirar(
      b.p,
      {
        x: b.p.x + (ponto.x - b.p.x) * rola,
        y: b.p.y + (ponto.y - b.p.y) * rola,
        z: comOPe ? 0.5 : rola < 1 ? 0.12 : 0.7,
      },
      rapidez,
    );
    const g = gira(v.x, v.y, erro);
    b.tocar({ x: g.x, y: g.y, z: v.z });
    this.tocou(j, comOPe ? "passe" : "mao", m?.i);
    j.intencao = null;
  }

  // ---------- o instante do toque

  /** A bola está mesmo onde o pé chegou? */
  private resolverToque(j: Jogador3) {
    if (this.naMao === j.i) {
      this.soltar(j);
      return;
    }
    const c = j.corpo;
    const onde = c.pontoDoToque();
    const b = this.bola;
    if (!c.acao) return this.tocarCorrendo(j, onde);
    if (!onde || this.naMao >= 0 || !this.arbitro.bolaEmJogo(j)) return;
    const d = Math.hypot(b.p.x - onde.x, b.p.y - onde.y);
    const dz = Math.abs(b.p.z - onde.z);
    const tipo = c.clipe.tipo;
    if (tipo === "defesa") {
      this.defender(j, d, dz);
      return;
    }
    // Na matada, a bola que pega no corpo fora do ponto ainda é dele: sai pior, não some.
    const noPeito = tipo === "dominio" && onde.z > 0.6 && dist(b.p, c) < 0.55 && dz < 0.5;
    // A bola dominada de quem está na mão da pessoa: o gesto sai mesmo com o corpo esbarrado no caminho.
    const pediu =
      (j.intencao?.tipo === "passe" || j.intencao?.tipo === "chute") &&
      this.controle?.cursor === j.i &&
      this.ultimo === j.i &&
      b.p.z < 0.6 &&
      dist(b.p, c) < 1.15;
    if ((d > 0.42 || dz > 0.45) && !noPeito && !pediu) {
      // Errou o tempo: a bola não estava mais ali.
      j.prontoEm = this.t + 0.25;
      return;
    }
    if (!this.arbitro.podeTocar(j, "toque")) return;
    const antes = this.jogadores[this.ultimo];
    const r = this.rng;
    const n = j.notas;
    const aperto = this.pressao(c, j.time);
    const i = j.intencao;
    // O companheiro que rouba ou corta no chão domina e entrega a jogada para a pessoa: não a decide por ela.
    const { controle } = this;
    if (
      controle?.time === j.time &&
      controle.cursor !== j.i &&
      (i?.tipo === "passe" || i?.tipo === "chute") &&
      b.p.z < 0.6 &&
      !this.arbitro.parada
    ) {
      this.levarBola(j, i, aperto);
      return;
    }
    if (tipo === "bote" && onde.z < 1.2 && antes && antes.time !== j.time) {
      // Um contra um: quem dribla bem tira a bola na hora do bote, e o outro passa no vazio.
      const dribla = comEsp(antes, antes.notas.drible, "drible", j);
      const marca = comEsp(j, n.desarme, "marcacaoImplacavel", antes);
      if (
        antes.corpo.livre &&
        dist(antes.corpo, b.p) < 1.3 &&
        r.chance(limita(0.16 + 0.55 * (dribla - marca), 0.02, 0.58))
      ) {
        j.prontoEm = this.t + 0.7 - 0.25 * n.agilidade;
        this.evento("drible", antes.i, { outro: j.i });
        usou(this, antes, "drible", j);
        // Batido, com a perna no ar: quem marca mal ou entra com raiva derruba.
        const derruba =
          (0.16 + 0.34 * (1 - n.desarme) + 0.16 * n.agressividade) *
          (this.naAreaDe(j.time, antes.corpo) ? 0.25 : 1) *
          (j.amarelos ? 0.6 : 1) *
          (this.times[j.time].grito?.faltas ?? 1);
        if (r.chance(derruba)) j.calca = { quem: antes.i, ate: this.t + 0.9 };
        return;
      }
    }
    if ((tipo === "bote" && onde.z < 1.2 && i?.tipo !== "afastar") || tipo === "carrinho") {
      const roubou = antes && antes.time !== j.time;
      // Em pé, quem desarma bem já sai com a bola perto; de carrinho, ela vai para longe.
      const v =
        tipo === "carrinho"
          ? r.float(6, 10) * (1.2 - 0.5 * n.carrinho)
          : r.float(2, 3.4) * (1.35 - 0.45 * n.desarme);
      const rumo = this.ladoDoDesarme(j, v) + r.normal(0, 0.15 + 0.45 * (1 - n.desarme));
      const f = doRumo(rumo);
      b.tocar({ x: f.x * v, y: f.y * v, z: r.float(0, tipo === "carrinho" ? 1.6 : 0.4) });
      if (roubou && antes) {
        // Quem perdeu a bola perde também o passo: freia, vira e só então volta atrás dela.
        antes.prontoEm = Math.max(antes.prontoEm, this.t + 0.65 - 0.2 * antes.notas.agilidade);
        antes.intencao = null;
      }
      this.tocou(j, roubou ? "desarme" : "afastou");
      return;
    }
    if ((tipo === "conducao" || tipo === "dominio") && i) {
      this.levarBola(j, i, aperto);
      return;
    }
    const natural = c.clipe.saida
      ? volta(c.rumo + rumoDe(c.clipe.saida.x, c.clipe.saida.y))
      : c.frente;
    const cabeca = /header/.test(c.clipe.nome);
    if (cabeca && this.disputa && perdeNoAlto(this, j, this.disputa)) {
      // O outro subiu mais: ele passa no vazio.
      j.prontoEm = this.t + 0.4;
      return;
    }
    if (cabeca && this.passouPeloGesto(j)) {
      // Ele subiu, a bola passou, e quem armou a bicicleta ou o voleio pega atrás dele.
      j.prontoEm = this.t + 0.4;
      return;
    }
    if (cabeca) this.quemPerdeuNoAlto(j);
    if (i?.tipo === "chute" && ehDeEfeito(c.clipe.nome)) {
      this.chutarComEfeito(j, i.alvo);
      return;
    }
    if (i?.tipo === "chute") {
      this.finalizar(j, i, natural, cabeca, d);
      return;
    }
    if (i?.tipo === "passe") {
      this.passar(j, this.trocarPasse(j, i, natural), natural, aperto, d);
      return;
    }
    if (i?.tipo === "afastar" && i.ajeita && cabeca) {
      // Ajeita: amortece e põe no chão, no espaço. Quem cabeceia mal manda torta e forte demais.
      const v = i.ajeita * r.float(0.9, 1.15 + 0.5 * (1 - n.cabeca));
      const f = doRumo(i.rumo + r.normal(0, 0.1 + 0.4 * (1 - n.cabeca) + 0.15 * aperto));
      b.tocar({ x: f.x * v, y: f.y * v, z: r.float(-0.6, 0.8) });
      this.tocou(j, "toque");
      return;
    }
    // Afastar.
    const rumo = i?.tipo === "afastar" ? i.rumo : natural;
    const usa = natural + limita(volta(rumo - natural), -0.7, 0.7);
    const f = doRumo(usa + r.normal(0, 0.16));
    // Chutão de verdade: alto e longe. Muito apertado ou torto, sai mais fraco.
    const limpo = 1 - 0.16 * Math.min(1, aperto) - 0.25 * limita(d / 0.4, 0, 1);
    const v = cabeca ? r.float(9, 12) + 3 * n.cabeca : (r.float(17, 21) + 5 * n.potencia) * limpo;
    b.tocar({
      x: f.x * v,
      y: f.y * v,
      z: cabeca ? r.float(2.5, 5) + 1.5 * n.forca : r.float(8, 12) * limpo,
    });
    this.tocou(j, "afastou");
  }

  /** O chute (ou a cabeçada): a mira, a força e o erro de cada um. */
  private finalizar(
    j: Jogador3,
    i: Extract<Intencao, { tipo: "chute" }>,
    natural: number,
    cabeca: boolean,
    d: number,
  ) {
    const c = j.corpo;
    const b = this.bola;
    const r = this.rng;
    const n = j.notas;
    const aperto = this.pressao(c, j.time);
    const alvo = i.alvo;
    const jeito = cabeca ? undefined : (i.jeito ?? this.cava(j));
    j.armaEm = -9;
    const torto = Math.abs(volta(natural - rumoDe(alvo.x - b.p.x, alvo.y - b.p.y)));
    const longe = limita((dist(b.p, alvo) - 14) / 12, 0, 1);
    const perto = this.maisPertoDe(j);
    const cobra = this.arbitro.parada?.tipo;
    const primeira = !cobra && this.ultimo !== j.i;
    let ch = cabeca
      ? comEsp(j, n.cabeca, "cabeceador", perto)
      : mistura(
          comEsp(j, n.chute, "matador", perto),
          Math.max(comEsp(j, n.longe, "bomba", perto), comEsp(j, n.longe, "chuteColocado")),
          longe,
        );
    if (cobra === "penalti") ch = comEsp(j, 0.6 * n.penalti + 0.4 * n.frieza, "penaltiFrio");
    else if (cobra) ch = comEsp(j, 0.7 * n.falta + 0.3 * n.longe, "cobradorDeFalta");
    else if (primeira && !cabeca) ch = comEsp(j, ch, "finalizacaoDePrimeira", perto) - 0.08;
    ch = limita(ch, 0, 1.15);
    usou(
      this,
      j,
      cabeca
        ? "cabeceador"
        : cobra === "penalti"
          ? "penaltiFrio"
          : cobra
            ? "cobradorDeFalta"
            : jeito === "super"
              ? "bomba"
              : jeito === "colocado"
                ? ["chuteColocado", "matador"]
                : primeira
                  ? ["finalizacaoDePrimeira", "matador"]
                  : longe > 0.25
                    ? ["bomba", "chuteColocado"]
                    : "matador",
      cobra ? null : perto,
    );
    if (jeito === "cavado" && this.cavar(j, alvo, ch)) return;
    const pancada = jeito === "super";
    if (pancada) this.pancadaEm = this.t;
    const bomba = pancada ? nivel(j, "bomba", perto) : 0;
    // De perto ele não enche o pé: coloca, com menos força e bem mais direção.
    const coloca =
      cabeca || cobra || pancada
        ? 0
        : jeito === "colocado"
          ? ch
          : limita((17 - dist(b.p, alvo)) / 5, 0, 1) * ch;
    const sigma =
      // A pancada é mais difícil de dominar; quem tem o chute de bomba quase não sente.
      (pancada ? 0.012 - 0.004 * bomba + 0.03 * aperto : 0) +
      (1 - 0.4 * coloca) * Math.max(0.012, 0.155 * (1 - ch)) +
      // Apertado, quem é frio treme menos.
      (0.055 - 0.026 * n.frieza) * aperto * (1 - 0.5 * coloca) +
      // Quem finaliza bem acerta mesmo com o corpo torto.
      0.07 * torto * (1.25 - 0.8 * ch) * (1 - 0.4 * coloca) +
      0.05 * d +
      // De cabeça a mira é outra, e com alguém pendurado nele, pior ainda.
      (cabeca ? 0.045 + (perto && dist(perto.corpo, c) < 1.3 ? 0.04 : 0) : 0) -
      // Bola parada no pênalti, sem ninguém em cima: a mira é a melhor que ele tem.
      (cobra === "penalti" ? 0.014 : 0);
    const forca = cabeca
      ? 12.5 + 7 * ch + r.float(-1.5, 1.5)
      : (20.5 + 11 * (n.potencia + 0.06 * longe * nivel(j, "bomba", perto))) *
        r.float(0.86, 1.02) *
        (1 - (jeito === "colocado" ? 0.12 : 0.1) * coloca) *
        (pancada ? 1.3 + 0.03 * bomba : 1) *
        (c.velocidade < 1.5 ? 0.9 : 1);
    const curva = cabeca
      ? 0
      : jeito === "colocado"
        ? // De fora para dentro do gol: a bola abre e volta.
          -Math.sign(alvo.y - b.p.y || 1) * Math.sign(alvo.x) * r.float(13, 20) * ch
        : r.normal(0, pancada ? 5 : 14) * ch;
    let mergulho = cabeca ? 0 : (pancada ? 9 : 6) * ch;
    let v = mirar(b.p, alvo, forca, curva, mergulho);
    if (cobra === "falta" && alvo.z > 1.3) {
      // Por cima da barreira: tira da força o que falta para passar dela, e a bola cai depois.
      mergulho = 6 + 14 * ch;
      for (let f = forca; f > 15; f -= 1) {
        v = mirar(b.p, alvo, f, curva, mergulho);
        if (alturaEm(b.p, v, curva, mergulho, 9.8) > 2.5) break;
      }
    }
    const g = gira(v.x, v.y, r.normal(0, sigma));
    b.tocar(
      { x: g.x, y: g.y, z: Math.max(-1, v.z + forca * r.normal(0.004, sigma * 0.62)) },
      curva,
      mergulho,
    );
    this.tocou(j, cabeca ? "cabeceio" : "chute");
  }

  /** O goleiro saiu e está entre ele e o gol: o sangue-frio, com pé para isso, às vezes cava. */
  private cava(j: Jogador3): JeitoDoChute | undefined {
    if (this.controle?.cursor === j.i || this.arbitro.parada || this.ultimo !== j.i) return;
    const gol = this.goleiroDe(outro(j.time));
    const b = this.bola.p;
    if (!gol || gol.corpo.deitado || b.z > 0.5) return;
    const sai = LINHA - Math.abs(gol.corpo.x);
    const d = dist(gol.corpo, b);
    const pe = 0.5 * j.notas.frieza + 0.5 * j.notas.tecnica;
    if (sai < 4.5 || d < 3.2 || d > 11 || LINHA - Math.abs(b.x) < sai + 2) return;
    return this.rng.chance(limita(1.5 * (pe - 0.55), 0, 0.6)) ? "cavado" : undefined;
  }

  /** A cavadinha: a mais rápida que passa por cima da mão do goleiro e ainda cai no gol. */
  private cavar(j: Jogador3, alvo: V3, ch: number): boolean {
    const b = this.bola;
    const r = this.rng;
    const gol = this.goleiroDe(outro(j.time));
    const d = gol ? dist(gol.corpo, b.p) : 0;
    const la = {
      x: alvo.x,
      y: limita(alvo.y, 1.2 - TRAVE, TRAVE - 1.2),
      z: 0.5,
    };
    if (!gol || d < 1.5 || d > dist(b.p, la)) return false;
    const passa = gol.corpo.fisico.altura + 1.05;
    let v = mirar(b.p, la, 17);
    for (let f = 16; f >= 6.5; f -= 0.5) {
      v = mirar(b.p, la, f);
      if (alturaEm(b.p, v, 0, 0, d) > passa) break;
    }
    const sigma = 0.02 + 0.13 * Math.max(0, 1 - 0.5 * ch - 0.5 * j.notas.tecnica);
    const g = gira(v.x, v.y, r.normal(0, sigma));
    const forca = 1 + r.normal(0, 1.2 * sigma);
    b.tocar({ x: g.x * forca, y: g.y * forca, z: v.z * forca });
    this.tocou(j, "chute");
    return true;
  }

  /** O toque dado na passada: domina ou empurra a bola sem quebrar a corrida. */
  private tocarCorrendo(j: Jogador3, onde: V3 | null) {
    const { p } = this.bola;
    if (!onde || !j.intencao || this.naMao >= 0 || !this.arbitro.bolaEmJogo(j)) return;
    if (Math.hypot(p.x - onde.x, p.y - onde.y) > 0.5 || p.z > 0.65) return;
    if (!this.arbitro.podeTocar(j, "toque")) return;
    const i = j.intencao;
    if (j.bateJa && (i.tipo === "passe" || i.tipo === "chute")) {
      // A pessoa pediu e nenhum gesto inteiro serviu: bate com o pé que está indo.
      j.bateJa = false;
      const frente = j.corpo.velocidade > 1 ? rumoDe(j.corpo.vx, j.corpo.vy) : j.corpo.frente;
      if (i.tipo === "chute") this.finalizar(j, i, frente, false, 0.15);
      else this.passar(j, i, frente, this.pressao(j.corpo, j.time), 0.1);
      return;
    }
    this.levarBola(j, i, this.pressao(j.corpo, j.time));
  }

  /** O adversário mais perto dele: quem responde às especialidades no lance. */
  maisPertoDe(j: Jogador3): Jogador3 | null {
    let m: Jogador3 | null = null;
    let menor = 4;
    for (const o of this.jogadores) {
      if (o.time === j.time || o.fora || !o.ativo || o.goleiro) continue;
      const d = dist(o.corpo, j.corpo);
      if (d < menor) {
        menor = d;
        m = o;
      }
    }
    return m;
  }

  /** Alguém do outro time já está no meio de uma jogada de efeito nesta bola, e ganha dele. */
  private passouPeloGesto(j: Jogador3): boolean {
    const o = this.jogadores.find(
      (q) =>
        q.time !== j.time &&
        q.corpo.faltaParaTocar > 0 &&
        ehDeEfeito(q.corpo.clipe.nome) &&
        dist(q.corpo, j.corpo) < 4,
    );
    return !!o && this.rng.chance(ganhaDoMarcador(o, j));
  }

  /** Ganhou no alto: registra quem subiu com ele e ficou sem a bola. */
  private quemPerdeuNoAlto(j: Jogador3) {
    const o = this.jogadores[this.disputa?.quem[outro(j.time)] ?? -1];
    if (!o || dist(o.corpo, j.corpo) > 2) return;
    this.evento("disputa", j.i, { outro: o.i });
    usou(this, j, this.posse === j.time ? "cabeceador" : ["donoDaArea", "cabeceador"], o);
    o.prontoEm = Math.max(o.prontoEm, this.t + 0.3);
    this.disputa = null;
  }

  /** O pé (ou a testa) da jogada de efeito: o craque acerta; o resto fura ou isola. */
  private chutarComEfeito(j: Jogador3, alvo: V3) {
    const b = this.bola;
    const r = this.rng;
    const q = limita(talentoParaEfeito(j), 0, 1.1);
    usou(this, j, ["finalizacaoDePrimeira", "cabeceador"]);
    const peixe = /dive/.test(j.corpo.clipe.nome);
    if (r.chance(limita(0.5 * (1 - q) - (peixe ? 0.1 : 0), 0.02, 0.45))) {
      j.prontoEm = this.t + 0.5;
      return;
    }
    const sigma = 0.12 + 0.16 * (1 - q) - (peixe ? 0.02 : 0);
    const forca = peixe ? 14 + 5 * j.notas.cabeca : 18 + 9 * j.notas.potencia * r.float(0.8, 1);
    const v = mirar(b.p, alvo, forca);
    const g = gira(v.x, v.y, r.normal(0, sigma));
    b.tocar({ x: g.x, y: g.y, z: v.z + forca * r.normal(0.01, sigma * 0.7) });
    this.tocou(j, peixe ? "cabeceio" : "chute");
  }

  /** Para onde empurrar a bola no desarme: onde ele (ou um companheiro) chega antes dos rivais. */
  ladoDoDesarme(j: Jogador3, v: number): number {
    const c = j.corpo;
    const p = this.bola.p;
    const anda = c.velocidade > 1 ? rumoDe(c.vx, c.vy) : c.frente;
    let melhor = anda;
    let nota = -Infinity;
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      const f = doRumo(a);
      const q = { x: p.x + f.x * v * 0.8, y: p.y + f.y * v * 0.8 };
      if (Math.abs(q.x) > LINHA - 0.5 || Math.abs(q.y) > LATERAL - 0.5) continue;
      let nossos = 9;
      let deles = 9;
      for (const o of this.jogadores) {
        if (o.fora || !o.ativo || o.corpo.deitado || dist(o.corpo, q) > 14) continue;
        const t = o.corpo.tempoAte(q);
        if (o.time === j.time) nossos = Math.min(nossos, o === j ? t : t + 0.25);
        else deles = Math.min(deles, t);
      }
      const x =
        limita(deles - nossos, -1, 1.2) -
        0.18 * Math.abs(volta(a - anda)) +
        0.12 * f.x * this.ataca[j.time];
      if (x > nota) {
        nota = x;
        melhor = a;
      }
    }
    return melhor;
  }

  /** A chance de passar por ele no um contra um: a bola no pé de um contra o desarme do outro. */
  chanceDoDrible(j: Jogador3, rival: Jogador3): number {
    const vai = comEsp(j, 0.75 * j.notas.drible + 0.25 * j.notas.arranque, "drible", rival);
    const fica = comEsp(
      rival,
      0.55 * rival.notas.marcacao + 0.3 * rival.notas.desarme + 0.15 * rival.notas.agilidade,
      "marcacaoImplacavel",
      j,
    );
    return limita(0.36 + 0.65 * (vai - fica), 0.08, 0.85);
  }

  /** Parte para cima: se passa, o marcador fica no contrapé; se não, a bola fica à mostra para ele. */
  private driblar(j: Jogador3, rival: Jogador3) {
    const d = dist(j.corpo, rival.corpo);
    if (d > 3 || d < 0.6 || this.t - j.driblouEm < 1.1 || this.t < rival.enganadoAte) return;
    j.driblouEm = this.t;
    if (this.rng.chance(this.chanceDoDrible(j, rival))) {
      rival.enganadoAte = this.t + this.rng.float(0.55, 0.85);
      rival.prontoEm = Math.max(rival.prontoEm, rival.enganadoAte);
      this.cairNaFinta(j, rival);
      this.evento("drible", j.i, { outro: rival.i });
      usou(this, j, "drible", rival);
      // Ficou para trás: às vezes segura ou calça, para não deixar ele ir embora.
      const segura =
        (0.1 + 0.16 * rival.notas.agressividade + 0.1 * (1 - rival.notas.marcacao)) *
        (this.naAreaDe(rival.time, j.corpo) ? 0.2 : 1) *
        (rival.amarelos ? 0.5 : 1) *
        (this.times[rival.time].grito?.faltas ?? 1);
      if (this.rng.chance(segura)) rival.calca = { quem: j.i, ate: this.t + 0.8 };
    } else {
      j.prontoEm = Math.max(j.prontoEm, this.t + 0.16);
      this.sumula.dribleErrado(j);
      usou(this, rival, "marcacaoImplacavel", j);
    }
  }

  /**
   * A finta antes de sair: ele joga o corpo (ou pedala) para o lado contrário ao que vai. Cada um tem o seu
   * jeito, e quem dribla melhor pedala mais.
   */
  gingar(j: Jogador3, rival: Jogador3, rumo: number) {
    const c = j.corpo;
    if (this.t - j.gingouEm < 2.4 || !c.livre || c.gingando || c.velocidade > 7.5) return;
    const d = dist(c, rival.corpo);
    if (d < 0.9 || d > 2.6) return;
    j.gingouEm = this.t;
    const lado = -Math.sign(volta(rumo - rumoDe(rival.corpo.x - c.x, rival.corpo.y - c.y))) || 1;
    const pedala = this.rngDoCorpo.chance(limita(1.6 * (j.notas.drible - 0.45), 0, 0.65));
    c.gingar(lado, pedala ? 0.46 : 0.38, pedala);
  }
  /** Quem cai na finta vai com o corpo para o lado errado; batido de longe pelo driblador, às vezes desaba. */
  private cairNaFinta(j: Jogador3, rival: Jogador3) {
    const [a, b] = [j.corpo, rival.corpo];
    const d = dist(a, b) || 1;
    const f = { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
    const i = j.intencao;
    const sai = i?.tipo === "conduzir" ? Math.sign(volta(i.rumo - rumoDe(f.x, f.y))) || 1 : 1;
    // Para o lado contrário ao que o driblador foi.
    rival.engana = { x: f.y * sai, y: -f.x * sai };
    const olha = doRumo(b.frente);
    b.gingar(Math.sign(olha.x * rival.engana.y - olha.y * rival.engana.x) || 1, 0.55);
    const sobra = j.notas.drible - 0.6 * rival.notas.marcacao - 0.4 * rival.notas.agilidade;
    if (b.livre && this.rng.chance(limita(0.5 * sobra, 0, 0.16)))
      this.derrubar(rival, rival.engana, 1);
  }

  /** O toque da condução: a bola sai na frente, mais perto do pé quanto melhor a técnica. */
  private levarBola(j: Jogador3, i: Intencao, aperto: number) {
    const c = j.corpo;
    const b = this.bola;
    const r = this.rng;
    const primeiro = this.ultimo !== j.i;
    const tec = limita(
      primeiro
        ? comEsp(j, j.notas.tecnica, "dominio", this.maisPertoDe(j))
        : comEsp(j, j.notas.tecnica, "conducao", this.maisPertoDe(j)),
      0,
      1.1,
    );
    let rumo =
      i.tipo === "conduzir" || i.tipo === "afastar"
        ? i.rumo
        : i.tipo === "chute"
          ? rumoDe(i.alvo.x - b.p.x, i.alvo.y - b.p.y)
          : rumoDe(i.ponto.x - b.p.x, i.ponto.y - b.p.y);
    if (primeiro) {
      if (noAltoOuForte(b, c)) usou(this, j, "dominio", this.maisPertoDe(j));
    } else if (aperto > 0.35 && c.velocidade > 3.5)
      usou(this, j, ["conducao", "protegeABola"], this.maisPertoDe(j));
    // O primeiro toque já tira a bola do marcador, em vez de a pôr no pé dele: sai para o lado em que ele
    // não está. Quem domina bem acha esse lado; o limitado, só às vezes.
    // (Com a bola na mão da pessoa, quem escolhe o lado é ela.)
    const daPessoa = this.controle?.cursor === j.i;
    const cola = primeiro && !daPessoa ? this.maisPertoDe(j) : null;
    if (cola && dist(cola.corpo, c) < 2.8 && !(i.tipo === "conduzir" && i.dribla === cola.i)) {
      const doRival = rumoDe(cola.corpo.x - b.p.x, cola.corpo.y - b.p.y);
      const erra = volta(rumo - doRival);
      if (Math.abs(erra) < 1.25)
        rumo += (Math.sign(erra) || 1) * (1.25 - Math.abs(erra)) * limita(0.35 + 0.65 * tec, 0, 1);
    }
    const s = c.acao
      ? gira(c.clipe.vx1 * c.escala, c.clipe.vy1 * c.escala, c.rumo)
      : { x: c.vx, y: c.vy };
    const vaiA = Math.hypot(s.x, s.y);
    // A bola não vai para um lado que o corpo não consegue acompanhar.
    if (vaiA > 1.5 && !daPessoa) {
      const corpo = rumoDe(s.x, s.y);
      // Na hora de dominar, devagar, a bola pode sair bem de lado: o corpo gira em cima dela.
      const abre = c.acao
        ? 0.45
        : Math.max(
            0.5 + 0.35 * tec,
            primeiro ? (0.6 + 0.5 * tec) * limita(1.75 - 0.19 * vaiA, 0, 1.4) : 0,
          );
      rumo = corpo + limita(volta(rumo - corpo), -abre, abre);
    }
    // Bola forte dominada em plena corrida escapa mais, e do limitado escapa bem mais.
    const vinha = c.acao || !primeiro ? 0 : Math.hypot(b.v.x - c.vx, b.v.y - c.vy);
    const espirra = limita((vinha - 9) / 10, 0, 1) * (1.25 - tec);
    rumo += r.normal(0, (daPessoa ? 0.02 : 0.05) + 0.11 * (1 - tec) + 0.25 * espirra);
    // O toque pesado: de vez em quando a bola sai do pé de quem não tem domínio. O craque quase não erra este.
    const pesado = r.chance(0.2 * Math.max(0, 1 - tec) ** 2) ? r.float(0.5, 1.2) : 0;
    // Com gente em cima, ele encurta o toque.
    const cerco = limita((aperto - 0.25) * 1.6, 0, 1);
    const noAlto = b.p.z > 0.5;
    const quer = Math.min(
      i.tipo === "conduzir" ? i.rapidez : 2.2,
      daPessoa ? 99 : mistura(9, 3.6 + 1.6 * tec, cerco),
      // Matando a bola em movimento ele diminui para não a perder, sem parar.
      noAlto ? Math.max(2.4, vaiA * (0.62 + 0.2 * tec)) : 9,
    );
    const f = doRumo(rumo);
    // Ela sai para onde o corpo vai estar, um passo à frente: quem freia deixa a bola perto, quem
    // embala joga na frente. Assim ela não foge e ele não passa dela.
    c.quer = { x: f.x * quer, y: f.y * quer };
    // Parar, girar ou levar devagar é bola colada: a sola segura.
    const colada = quer < 3.6 || Math.abs(volta(rumo - rumoDe(c.vx, c.vy))) > 0.9;
    this.solaEm = colada && !pesado ? this.t : -9;
    // Virando com ela, o próximo toque vem logo: a conta é mais curta.
    const HORIZONTE =
      daPessoa && Math.abs(volta(rumo - rumoDe(c.vx || 1e-6, c.vy))) > 0.5 ? 0.3 : 0.45;
    const la = c.daquiA(HORIZONTE);
    const corre = dist(la, c) / HORIZONTE;
    const adiante =
      ((daPessoa ? 0.42 : 0.46) +
        0.19 * (1 - tec) +
        (daPessoa ? 0.055 - 0.025 * tec : 0.055) * corre +
        0.7 * espirra -
        (0.08 + 0.12 * tec) * cerco) *
        r.float(0.9, 1.12) *
        // Saindo do lugar, a bola não pode ir antes dele.
        (daPessoa ? mistura(0.72, 1, limita(vaiA / 3, 0, 1)) : 1) +
      pesado;
    // A bola dá a volta no corpo, nunca passa por baixo dele: para trás, ela sai de lado e ele gira.
    const esta = rumoDe(b.p.x - c.x, b.p.y - c.y);
    const abre = limita(volta(rumo - esta), -VOLTA_NO_CORPO, VOLTA_NO_CORPO);
    const g = dist(b.p, c) > 0.12 ? doRumo(esta + abre) : f;
    // Com o marcador ao lado, leva no pé de fora: o corpo fica entre ele e a bola.
    const fora = this.peDeFora(j, f);
    const vai = {
      x: (la.x + g.x * adiante - f.y * fora - b.p.x) / HORIZONTE,
      y: (la.y + g.y * adiante + f.x * fora - b.p.y) / HORIZONTE,
    };
    if (i.tipo === "conduzir" && i.adianta) {
      // Jogou na frente: ela corre mais do que ele por uns metros, e ele a busca solto, no pique.
      const sai = Math.max(vaiA, 4) + 5.2;
      Object.assign(vai, { x: f.x * sai, y: f.y * sai });
      this.solaEm = -9;
      j.adiantouEm = this.t;
    }
    // A grama segura a bola no caminho.
    const v = Math.hypot(vai.x, vai.y);
    const grama = 1 + (0.17 + 0.035 * v + 0.0023 * v * v) / Math.max(1, v);
    if (i.tipo === "conduzir" && i.dribla !== undefined) this.driblar(j, this.jogadores[i.dribla]!);
    if (noAlto) {
      // Matar no peito com o marcador nas costas também é ganhar a disputa.
      const o = primeiro && j.escora && j.escoraEm === this.ultimoEm ? this.maisPertoDe(j) : null;
      if (o && dist(o.corpo, c) < 2) {
        this.evento("disputa", j.i, { outro: o.i });
        o.prontoEm = Math.max(o.prontoEm, this.t + 0.3);
      }
      this.amortecer(j, rumo, tec, aperto);
    } else b.tocar({ x: vai.x * grama, y: vai.y * grama, z: 0 });
    this.tocou(j, "toque");
  }

  /** Quanto (e para que lado) a bola sai do meio do caminho para ficar longe do marcador que o acompanha. */
  private peDeFora(j: Jogador3, f: V2): number {
    const o = this.maisPertoDe(j);
    if (!o || o.time === j.time) return 0;
    const c = j.corpo;
    const d = dist(o.corpo, c);
    if (d > 2.2 || d < 0.2) return 0;
    const lado = ((o.corpo.y - c.y) * f.x - (o.corpo.x - c.x) * f.y) / d;
    const cuida = 0.5 * j.notas.tecnica + 0.5 * j.notas.forca + 0.12 * nivel(j, "protegeABola", o);
    return (
      -Math.sign(lado) *
      limita(Math.abs(lado) * 1.5, 0, 1) *
      limita((2.2 - d) / 0.8, 0, 1) *
      0.34 *
      cuida
    );
  }

  /**
   * Mata a bola que vem pelo alto (peito, coxa): ela perde a força e cai um passo à frente de onde ele vai
   * estar. O quanto ela obedece depende da força com que veio, da altura, de quanto ele se esticou, de
   * quem está em cima e do domínio de cada um.
   */
  private amortecer(j: Jogador3, rumo: number, tec: number, aperto: number) {
    const c = j.corpo;
    const b = this.bola;
    const r = this.rng;
    const veio = Math.hypot(b.v.x - c.vx, b.v.y - c.vy, b.v.z);
    const onde = c.pontoDoToque();
    const torto = onde ? Math.hypot(b.p.x - onde.x, b.p.y - onde.y, b.p.z - onde.z) : 0.2;
    const dificil =
      0.55 * limita((veio - 7) / 14, 0, 1) +
      0.3 * limita(torto / 0.45, 0, 1) +
      0.3 * limita(aperto, 0, 1) +
      0.15 * limita(c.velocidade / 8, 0, 1);
    const erro = dificil * (1.15 - Math.min(1.1, tec)) * 1.5;
    // Sobe um nada e cai: o tempo da queda diz com que velocidade ela sai.
    const sobe = 0.3 + 1.6 * erro * r.float(0.4, 1);
    const cai = (sobe + Math.sqrt(sobe * sobe + 19.6 * Math.max(0.05, b.p.z - 0.2))) / 9.8;
    const la = c.daquiA(cai);
    // Ela desce pela frente ou pelo lado do corpo, nunca através dele: para trás, ele gira e a busca.
    const esta = dist(b.p, c) > 0.15 ? rumoDe(b.p.x - c.x, b.p.y - c.y) : c.frente;
    const sai = esta + limita(volta(rumo - esta), -1.25, 1.25);
    const f = doRumo(sai + r.normal(0, 0.06 + 0.9 * erro));
    const adiante = 0.38 + 0.02 * c.velocidade + 4.2 * erro * r.float(0.25, 1);
    b.tocar({
      x: (la.x + f.x * adiante - b.p.x) / cai,
      y: (la.y + f.y * adiante - b.p.y) / cai,
      z: sobe,
    });
  }

  /** O caminho fechou com a perna já no ar: toca em quem está livre para aquele lado, se houver. */
  private trocarPasse(j: Jogador3, i: Extract<Intencao, { tipo: "passe" }>, natural: number) {
    if (i.alto || i.cruza || !i.frente || this.arbitro.parada) return i;
    // O passe que a pessoa pediu ninguém troca.
    if (this.controle?.cursor === j.i) return i;
    const { chance } = this.mirarPasse(i, this.jogadores[i.para]!, 0, j.notas.passe);
    if (chance > 0.6) return i;
    const outra = this.cabeca.outroPasse(j, natural, 0.5 + 0.5 * j.notas.visao);
    return outra && outra.chance! > chance + 0.2 ? outra : i;
  }

  private passar(
    j: Jogador3,
    i: Extract<Intencao, { tipo: "passe" }>,
    natural: number,
    aperto: number,
    d: number,
  ) {
    const b = this.bola;
    const r = this.rng;
    const n = j.notas;
    const m = this.jogadores[i.para]!;
    // Mira de novo: o companheiro andou enquanto ele armava o passe.
    const longe = dist(b.p, i.ponto);
    const rival = this.maisPertoDe(m);
    const canto = this.arbitro.parada?.tipo === "escanteio";
    const espaco = !!i.frente && Math.hypot(i.frente.x, i.frente.y) > 1;
    const [nota, especial, contra] = i.cruza
      ? ([n.cruzamento, canto ? "batedorDeEscanteio" : "cruzamentoPreciso", rival] as const)
      : longe > 24
        ? ([n.lancamento, j.goleiro ? "goleiroArmador" : "lancador", rival] as const)
        : espaco
          ? ([n.passe, "enfiada", rival] as const)
          : aperto > 0.4
            ? ([n.passe, "tabela", this.maisPertoDe(j)] as const)
            : ([n.passe, null, null] as const);
    // (O goleiro armador já tem a especialidade dele na nota.)
    const p = limita(especial && !j.goleiro ? comEsp(j, nota, especial, contra) : nota, 0, 1.1);
    if (especial) usou(this, j, especial, contra);
    // O especialista passa de 1: sem o piso, a conta não fechava e a bola sumia do campo.
    const falha = Math.max(0, 1 - p) ** 1.25;
    const l = i.frente ? this.mirarPasse(i, m, 0, n.passe) : null;
    const t = i.alto ? longe / 15 : longe / 14;
    const agora = { x: m.corpo.x + m.corpo.vx * t, y: m.corpo.y + m.corpo.vy * t };
    const ponto = l
      ? { ...l.ponto }
      : { x: mistura(i.ponto.x, agora.x, 0.55), y: mistura(i.ponto.y, agora.y, 0.55) };
    // Na bola parada ele cruza no ponto combinado, não onde o companheiro está agora.
    const daParada = i.cruza && !!this.arbitro.parada;
    if (daParada || i.noPonto) Object.assign(ponto, i.ponto);
    // O companheiro ficou em cima da bola enquanto ele armava: o passe segue no rumo pedido.
    if (this.controle?.cursor === j.i && dist(b.p, ponto) < 3) {
      const f = doRumo(j.ordem?.tipo === "passar" ? j.ordem.rumo : natural);
      Object.assign(ponto, { x: b.p.x + f.x * 9, y: b.p.y + f.y * 9 });
    }
    ponto.x = limita(ponto.x, -LINHA + 3, LINHA - 3);
    const k = dist(b.p, ponto);
    const rumo = rumoDe(ponto.x - b.p.x, ponto.y - b.p.y);
    const torto = Math.abs(volta(natural - rumo));
    const { plano } = this.times[j.time];
    // De primeira, com a bola vindo forte, o pé acerta menos.
    const vindo =
      this.ultimo === j.i
        ? 0
        : limita(Math.hypot(b.v.x - j.corpo.vx, b.v.y - j.corpo.vy) / 14, 0, 1) *
          (1.05 - 0.35 * n.tecnica - 0.4 * n.passe);
    const erro =
      plano.capricho(this.q(j.time, b.p), k) *
      r.normal(
        0,
        0.006 +
          0.17 * falha +
          0.018 * aperto +
          0.05 * torto +
          0.05 * d +
          0.05 * vindo +
          // O lançamento longo sai menos certo que o passe perto.
          0.02 * limita((k - 24) / 20, 0, 1),
      );
    const forca = 1 + r.normal(0, 0.015 + 0.2 * falha);
    if (i.alto) {
      const z = i.cruza ? r.float(1.45, 2.05) : 0.5;
      // O cruzamento tem jeito: fechado ou aberto, mais rápido ou mais alto.
      const { batida } = plano.tatica.bolaParada;
      const abre = batida === "aberta" ? -1 : batida === "fechada" || r.chance(0.5) ? 1 : -1;
      const curva = daParada
        ? abre * Math.sign(b.p.y || 1) * this.ataca[j.time] * r.float(4, 15) * (0.4 + 0.6 * p)
        : 0;
      const rapidez = limita(9 + k * 0.36, 12, 24) * (i.cruza ? r.float(0.88, 1.1) : 1);
      const v = mirar(b.p, { x: ponto.x, y: ponto.y, z }, rapidez, curva);
      const g = gira(v.x * forca, v.y * forca, erro);
      b.tocar({ x: g.x, y: g.y, z: v.z }, curva);
    } else {
      const v = (l?.rapidez ?? forcaDoPasse(k, 6.2)) * forca;
      const g = gira(doRumo(rumo).x * v, doRumo(rumo).y * v, erro);
      b.tocar({ x: g.x, y: g.y, z: r.float(0, 0.5) });
    }
    this.tocou(j, i.cruza ? "cruzamento" : "passe", i.para);
    j.intencao = null;
    // Tocou e se mexeu.
    if (!this.cabeca.pedirTabela(j, m, i) && r.chance(0.5)) j.infiltra = this.t + 1.7;
  }

  /** Na hora do toque, olha de novo: o companheiro e os rivais andaram enquanto ele armava o passe. */
  mirarPasse(i: Extract<Intencao, { tipo: "passe" }>, m: Jogador3, demora = 0, pe = 0.5): Leitura {
    const deles = this.doTime(outro(m.time));
    const { p } = this.bola;
    const frente = i.frente!;
    if (i.alto) return passePeloAlto(p, m, deles, frente);
    const suave = passeRasteiro(p, m, deles, frente, false, demora, pe);
    const firme = passeRasteiro(p, m, deles, frente, true, demora, pe);
    return firme.chance > suave.chance + 0.04 ? firme : suave;
  }

  // ---------- contato entre os corpos

  /** Durante o bote ou o carrinho: a perna acertou o outro? */
  private verContato(j: Jogador3) {
    const c = j.corpo;
    const tipo = c.clipe.tipo;
    // Saltar para cabecear não é entrada: a perna no ar esbarra e o jogo segue.
    if ((tipo !== "bote" && tipo !== "carrinho") || /header/.test(c.clipe.nome)) return;
    const toque = c.clipe.toque!.quadro;
    if (c.quadro < toque - 4 || c.quadro > toque + (tipo === "carrinho" ? 14 : 4)) return;
    if (this.passo % 2) return;
    const pes = [c.junta(PE_ESQUERDO, 0, -0.1, -0.03), c.junta(PE_DIREITO, 0, -0.1, -0.03)];
    for (const q of this.jogadores) {
      if (q.time === j.time || q.fora || q.corpo.deitado || q.corpo.clipe.tipo === "tropeco")
        continue;
      const v = q.corpo;
      if (dist(v, c) > 3.4) continue;
      const deles = [v.junta(PE_ESQUERDO), v.junta(PE_DIREITO)];
      const agarrou = this.segura.quem === j.i && this.t < this.segura.ate && this.ultimo === q.i;
      const perto = agarrou ? 0.48 : 0.24;
      const acertou =
        (agarrou && dist(v, c) < 0.8) ||
        pes.some((p) =>
          deles.some(
            (o) => Math.hypot(p.x - o.x, p.y - o.y) < perto && Math.abs(p.z - o.z) < perto + 0.11,
          ),
        );
      if (!acertou) continue;
      // O carrinho bem dado passa rente e pega só a bola.
      if (tipo === "carrinho" && c.quadro === toque - 4 && this.rng.chance(0.72 * j.notas.carrinho))
        return;
      const naBola = this.ultimo === j.i && this.t - this.ultimoEm < 0.3;
      const de = { x: v.x - c.x, y: v.y - c.y };
      this.derrubar(q, de, tipo === "carrinho" ? 3 : 2);
      if (!naBola && this.t - j.faltouEm > 1) {
        j.faltouEm = this.t;
        const corre = rumoDe(v.vx, v.vy);
        const porTras = v.velocidade > 1.5 && Math.abs(volta(rumoDe(de.x, de.y) - corre)) < 0.9;
        this.arbitro.falta(j, q, { carrinho: tipo === "carrinho", porTras });
      }
    }
  }

  /** No gramado escorregadio, quem freia ou vira correndo às vezes perde o pé; o ágil, bem menos. */
  private verEscorregao(j: Jogador3) {
    const c = j.corpo;
    if (this.arbitro.fase !== "jogo" || j.goleiro || !c.livre || c.velocidade < 4.5) return;
    // Quem está com a bola pisa com cuidado.
    if (this.ultimo === j.i && dist(c, this.bola.p) < 2.5) return;
    const quer = Math.hypot(c.quer.x, c.quer.y);
    const vira =
      quer > 1 ? Math.abs(volta(rumoDe(c.quer.x, c.quer.y) - rumoDe(c.vx, c.vy))) > 1 : true;
    if (!vira || !this.rngDoCorpo.chance(this.chao.escorrega * (1.6 - c.fisico.agil))) return;
    this.escorregoes++;
    this.derrubar(j, { x: c.vx, y: c.vy }, 1);
  }
  escorregoes = 0;

  derrubar(j: Jogador3, de: V2, forca: 1 | 2 | 3) {
    const c = j.corpo;
    const v = c.velocidade;
    let melhor: Clipe | null = null;
    let menor = Infinity;
    const movimento = v > 1.2 ? rumoDe(c.vx, c.vy) : c.frente;
    for (const q of clipesDoTipo("tropeco")) {
      const nivel = Number(/trip_t(\d)/.exec(q.nome)?.[1] ?? 1);
      if (forca === 1 ? nivel !== 1 : nivel < 2) continue;
      const v0 = Math.hypot(q.vx0, q.vy0);
      const vem = q.trombada ? volta(movimento + rumoDe(q.trombada.x, q.trombada.y)) : movimento;
      const custo =
        Math.abs(v0 - v) * 0.5 +
        Math.abs(volta(vem - rumoDe(de.x, de.y))) * 0.8 +
        Math.abs(volta(movimento + q.olha0 - c.frente)) * 0.6 +
        Math.abs(nivel - forca) * 0.5 +
        this.rng.float(0, 0.2);
      if (custo < menor) {
        menor = custo;
        melhor = q;
      }
    }
    if (!melhor) return;
    const v0 = Math.hypot(melhor.vx0, melhor.vy0);
    c.agir(melhor, movimento, v0 > 1.5 ? limita(v / v0, 0.6, 1.25) : 1);
    j.intencao = null;
  }

  /** Dois corpos não ocupam o mesmo lugar: ombro com ombro, e o mais forte sente menos. */
  private afastarCorpos() {
    const js = this.jogadores;
    for (let a = 0; a < js.length; a++) {
      if (js[a]!.fora) continue;
      const p = js[a]!.corpo;
      for (let b = a + 1; b < js.length; b++) {
        const q = js[b]!.corpo;
        const dx = q.x - p.x;
        if (dx > 0.6 || dx < -0.6 || js[b]!.fora) continue;
        const dy = q.y - p.y;
        const d = Math.hypot(dx, dy);
        const minimo = p.deitado || q.deitado ? 0.4 : 0.56;
        if (d >= minimo || d === 0) continue;
        const fa = comEsp(js[a]!, js[a]!.notas.forca, "trombador", js[b]);
        const fb = comEsp(js[b]!, js[b]!.notas.forca, "trombador", js[a]);
        const f = ((minimo - d) / d) * 0.18;
        const pesoA = 0.5 + 0.35 * (fb - fa);
        p.empurrao.x -= dx * f * pesoA;
        p.empurrao.y -= dy * f * pesoA;
        q.empurrao.x += dx * f * (1 - pesoA);
        q.empurrao.y += dy * f * (1 - pesoA);
        const impacto = -((q.vx - p.vx) * dx + (q.vy - p.vy) * dy) / d;
        if (
          impacto > 3.2 &&
          js[a]!.time !== js[b]!.time &&
          p.livre &&
          q.livre &&
          this.arbitro.fase === "jogo" &&
          this.primeiroEncontrao(js[a]!, js[b]!) &&
          // Os dois subindo na mesma bola: ombro com ombro é do jogo, e quase ninguém cai.
          this.rng.chance(
            this.disputa?.quem.includes(js[a]!.i) || this.disputa?.quem.includes(js[b]!.i)
              ? 0.06
              : 0.4,
          )
        ) {
          const aCai = fa + this.rng.float(-0.35, 0.35) < fb;
          const [cai, bate] = aCai ? [js[a]!, js[b]!] : [js[b]!, js[a]!];
          this.derrubar(cai, aCai ? { x: -dx, y: -dy } : { x: dx, y: dy }, 1);
          // O tranco por trás em quem está com a bola é falta (o ombro a ombro, não).
          const v = cai.corpo;
          const deTras =
            v.velocidade > 1.5 &&
            Math.abs(volta(rumoDe(v.x - bate.corpo.x, v.y - bate.corpo.y) - rumoDe(v.vx, v.vy))) <
              0.8;
          if (deTras && dist(v, this.bola.p) < 2 && this.t - bate.faltouEm > 1) {
            bate.faltouEm = this.t;
            const cuida = this.naAreaDe(bate.time, v) ? 0.15 : 1;
            if (this.rng.chance((0.35 + 0.4 * bate.notas.agressividade) * cuida))
              this.arbitro.falta(bate, cai, { carrinho: false, porTras: true });
          }
        }
      }
    }
  }

  /** O mesmo encontrão dura vários passos, mas só conta uma vez. */
  private primeiroEncontrao(a: Jogador3, b: Jogador3): boolean {
    const novo = this.t - Math.max(a.trombouEm, b.trombouEm) > 0.5;
    a.trombouEm = b.trombouEm = this.t;
    return novo;
  }

  // ---------- a mão do goleiro

  /** A bola, como está indo, entra (ou quase) no gol desse time. */
  private vaiNoGol(time: Lado): boolean {
    const { p, v } = this.bola;
    const gol = -this.ataca[time] * LINHA;
    const t = (gol - p.x) / (v.x || 1e-6);
    if (t < 0 || t > 1.2) return false;
    const q = this.bola.prever(t);
    return Math.abs(q.y) < 4.6 && q.z < 3;
  }

  /** A bola veio de um passe de companheiro com o pé (ou do lateral dele): o goleiro não pode usar a mão. */
  recuado(j: Jogador3): boolean {
    const u = this.jogadores[this.ultimo];
    return !!u && u !== j && u.time === j.time && this.ultimoToque === "passe";
  }

  /** Com o goleiro no pulo, as luvas vão ao encontro da bola; depois do toque, ficam um instante nela. */
  private maosNaBola(j: Jogador3, tocou: boolean) {
    const c = j.corpo;
    if (!c.acao || c.clipe.tipo !== "defesa" || this.naMao === j.i) return;
    const falta = c.faltaParaTocar;
    if (falta >= 0 || tocou) {
      if (falta > 0.2) return;
      const alvo = this.bola.prever(Math.max(0, falta));
      // Muito longe da mão ele só se estica para aquele lado.
      const onde = c.pontoDoToque();
      if (!onde || Math.hypot(alvo.x - onde.x, alvo.y - onde.y, alvo.z - onde.z) > 1.6) return;
      const u = limita(1 - Math.max(0, falta) / 0.2, 0, 1);
      c.levarAsMaos(alvo, u * u * (3 - 2 * u));
      this.luva = { i: j.i, em: this.t, p: alvo };
    } else if (this.luva.i === j.i && this.t - this.luva.em < 0.16) {
      // O corpo segue no ar: o braço volta ao gesto aos poucos.
      c.levarAsMaos(this.luva.p, 1 - (this.t - this.luva.em) / 0.16);
    }
  }
  private luva = { i: -1, em: -9, p: { x: 0, y: 0, z: 0 } };

  /** A mão na bola: agarra, espalma ou só desvia, conforme a força dela e onde pegou. */
  private defender(j: Jogador3, d: number, dz: number) {
    const c = j.corpo;
    const b = this.bola;
    const longe = Math.hypot(d, dz);
    const luva = Math.min(
      ...[MAO_ESQUERDA, MAO_DIREITA].map((m) => {
        const q = c.junta(m, 0, 0, -0.27);
        return Math.hypot(q.x - b.p.x, q.y - b.p.y, q.z - b.p.z);
      }),
    );
    // Sem encostar a luva não há defesa: a bola passa.
    if (longe > 0.6 || luva > 0.3 || this.recuado(j) || !this.arbitro.podeTocar(j, "defesa"))
      return;
    const r = this.rng;
    const ref = j.notas.reflexo;
    const vel = Math.hypot(b.v.x, b.v.y, b.v.z);
    // Cruzamento e bola espirrada: não vão no gol, e ele manda para longe dele.
    const alta = b.p.z > 1.75 && this.ultimoToque !== "chute" && !this.vaiNoGol(j.time);
    const rival = this.doTime(outro(j.time)).some((o) => dist(o.corpo, c) < 1.3);
    // A bola fraca e perto do corpo fica na mão; a forte, ou a que pede a ponta dos dedos, espirra.
    const { maos } = j.notas;
    const firme = alta
      ? 1 - (rival ? 0.4 * (1 - j.notas.saida) : 0.05)
      : 1.35 - Math.max(0, vel - 10) / (11 + 13 * maos) - (c.clipe.deita ? 0.2 : 0);
    const segura =
      c.clipe.segura &&
      longe < 0.34 &&
      Math.abs(b.p.x) < LINHA + 0.05 &&
      r.chance(limita(firme, 0, 1));
    if (segura) {
      this.naMao = j.i;
      this.maosDesde = this.t;
      this.tocou(j, "mao");
      this.evento("agarrou", j.i);
      return;
    }
    // De mão cheia ele manda para longe; na ponta dos dedos, só desvia (e às vezes ela ainda entra).
    const lado = Math.sign(b.p.y - c.y) || (r.chance(0.5) ? 1 : -1);
    const cheio = limita(1.35 - longe / (0.42 + 0.2 * ref), 0.3, 1);
    const campo = this.ataca[j.time];
    const naLinha = Math.abs(LINHA - Math.abs(b.p.x));
    if (alta) {
      // De soco: para a frente e para o lado, por cima de quem está na área.
      const forca = 9 + 5 * j.notas.saida;
      const abre = (Math.sign(b.p.y - Math.sign(b.v.y) * 2) || lado) * r.float(0.45, 1);
      b.tocar({ x: campo * forca * r.float(0.7, 1), y: abre * forca, z: r.float(4, 6.5) });
      this.tocou(j, "defesa");
      return;
    }
    // Ele sempre tenta tirar dali: para fora do gol ou para o lado, longe de quem vem no rebote. Se
    // consegue é a mão dele contra a força da bola e o quanto ele teve de se esticar.
    const controla = limita(
      0.42 + 0.58 * maos - 0.013 * Math.max(0, vel - 16) - 0.5 * Math.max(0, longe - 0.25),
      0.08,
      0.97,
    );
    const limpa = r.chance(controla);
    const fuga = limpa ? this.paraOndeEspalma(j, lado, naLinha) : null;
    const solta = {
      x: campo * vel * r.float(0.1, 0.24),
      y: lado * Math.max(4, vel * r.float(0.15, 0.4)),
      z: r.float(0.4, 2.6),
    };
    const vai = fuga ?? solta;
    // Com a mão firme, o que sobra da força do chute não manda mais na bola.
    const manda = fuga ? Math.max(cheio, 0.55 + 0.35 * controla) : cheio;
    b.tocar({
      x: mistura(b.v.x, vai.x, manda),
      y: mistura(b.v.y, vai.y, manda),
      z: mistura(b.v.z, vai.z, manda),
    });
    this.tocou(j, "defesa");
  }
  /**
   * Para onde vai a bola bem espalmada: por cima do travessão, pela linha de fundo ao lado da trave ou, longe
   * do gol, para a lateral da área, do lado em que há menos gente deles.
   */
  private paraOndeEspalma(j: Jogador3, lado: number, naLinha: number): V3 {
    const { p } = this.bola;
    const r = this.rng;
    const campo = this.ataca[j.time];
    if (p.z > 1.75 && naLinha < 3.5)
      return { x: -campo * 5, y: lado * r.float(0.5, 3), z: 3.6 + 14 * Math.min(0.5, naLinha / 5) };
    // No meio do gol os dois lados servem: vai para o que tem menos gente esperando.
    let para = Math.abs(p.y) > 1.2 ? Math.sign(p.y) : lado;
    if (Math.abs(p.y) < 2.2) {
      const gente = (s: number) =>
        this.doTime(outro(j.time)).filter(
          (o) => o.corpo.y * s > 0 && Math.abs(o.corpo.y) < 20 && dist(o.corpo, p) < 20,
        ).length;
      const sobra = gente(1) - gente(-1);
      if (sobra && Math.abs(p.y - j.corpo.y) < 0.7) para = sobra > 0 ? -1 : 1;
    }
    const forca = r.float(13, 17) * (0.75 + 0.25 * limita(j.notas.maos, 0, 1));
    const ateATrave = Math.max(0, TRAVE + 0.7 - Math.abs(p.y));
    // Até a linha de fundo ela tem de passar da trave com folga; senão, vai de lado e para a frente.
    const paraTras = ateATrave > 0.1 ? (0.6 * naLinha * forca) / ateATrave : 6;
    const sai = naLinha < 7 && paraTras > 0.9;
    return {
      x: campo * (sai ? -Math.min(9, paraTras) : r.float(0.5, 2.5)),
      y: para * forca,
      z: r.float(0.6, 2.4),
    };
  }
}
