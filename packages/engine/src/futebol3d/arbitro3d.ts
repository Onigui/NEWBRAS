/**
 * O juiz da partida com corpo. Ele só vê e aplica a regra: a bola saiu, quem tocou, quem estava
 * impedido na hora do passe, se a perna acertou o adversário. Com o jogo parado, manda cada um para
 * o lugar que a regra permite, espera a distância ser respeitada e apita a cobrança.
 */
import { nivel } from "./atributos3d";
import { LATERAL, LINHA, PASSO, RAIO, TRAVE, TRAVESSAO } from "./bola";
import { clipesDoTipo } from "./clipes";
import type { Desempate } from "../partida/tipos";
import { gestoDoChute, type Gesto } from "./efeito3d";
import { verImpedidos, type LinhasDoImpedimento } from "./impedimento3d";
import {
  outro,
  type EventoDoJogo,
  type Jogador3,
  type Jogo3D,
  type Lado,
  type TipoDoToque,
} from "./jogo3d";
import { comemoracaoDe, porBracos, type Comemoracao } from "./comemoracao3d";
import { doRumo, dist, limita, mistura, rumoDe, type V2 } from "./vetor";

export type TipoDeParada =
  "saida" | "lateral" | "meta" | "escanteio" | "falta" | "indireto" | "penalti" | "bola-ao-chao";

export interface Parada {
  tipo: TipoDeParada;
  time: Lado;
  ponto: V2;
  cobrador: number;
  desde: number;
  /**
   * O lance já acabou na tela, a cena cortou e todo mundo voltou no lugar. Antes disso o jogo ainda
   * mostra o que houve: a bola saindo, quem caiu.
   */
  arrumada: boolean;
  /** O juiz está dando um cartão: o corte espera ele mostrar. */
  comCartao: boolean;
  /** Quando ele apitou (null: ainda espera a distância e a área armada). */
  apito: number | null;
  /** Quando quem bate resolveu o que fazer: com a pessoa batendo, é quando ela aperta o botão. */
  pediu?: number;
  barreira: number[];
  /** Escanteio e falta para cruzar: quem sobe, em que lugar, e quem marca quem. */
  naArea: Map<number, V2>;
  marcam: Map<number, number>;
  /** Para onde cada um arranca quando ele vai bater, para sair da marcação. */
  corre: Map<number, V2>;
  /** Quem vem buscar a cobrança curta (-1: ninguém). */
  curto: number;
  /** Lateral: quem se oferece para receber, e em que lugar. */
  oferece: Map<number, V2>;
  /** Onde vai ficar a linha de impedimento da cobrança (no quadro de quem cobra), e quando foi calculada. */
  linha: { x: number; em: number } | null;
}

/** Nestas o passe para quem está adiantado é impedimento. */
const VALE_IMPEDIMENTO: readonly TipoDeParada[] = ["falta", "indireto", "bola-ao-chao"];

/**
 * Cada tempo tem 4 minutos de bola rolando. O relógio da tela só anda com a bola em jogo: a saída, a
 * falta, o replay e a comemoração não gastam tempo (como nos jogos de futebol que todo mundo conhece).
 */
export const SEGUNDOS_DO_TEMPO = 240;
/** Cada tempo da prorrogação: 15 minutos do relógio. */
const SEGUNDOS_DA_PRORROGACAO = 80;
const SEGUNDOS_POR_MINUTO = SEGUNDOS_DO_TEMPO / 45;
export type PeriodoDoJogo = 1 | 2 | 3 | 4 | 5;
/** O minuto em que cada período começa. */
const COMECA: Readonly<Record<PeriodoDoJogo, number>> = { 1: 0, 2: 45, 3: 90, 4: 105, 5: 120 };

/** A disputa de pênaltis: uma cobrança por vez, os dois times no mesmo gol. */
export interface DisputaDePenaltis {
  /** Cada cobrança de cada time: entrou ou não. */
  cobrancas: [boolean[], boolean[]];
  /** Quem já bateu nesta volta. */
  bateram: [Set<number>, Set<number>];
  comeca: Lado;
  /** Quem bate agora. */
  batedor: number;
  /** Quando a cobrança se resolveu (null: ainda não). */
  resolvida: number | null;
  /** A primeira, ou uma que pode acabar com a disputa: a tela mostra os times abraçados antes dela. */
  suspense: boolean;
  /** Já tem dono: a cobrança que se resolveu foi a última. */
  acabou: boolean;
}
/** Na disputa, quanto a cobrança fica armada (s): dá tempo de ver o rosto de quem bate e os times. */
const ARMADA_NA_DISPUTA = 3.6;
const DO_SUSPENSE = 2;
/** Quanto a reação dura antes da próxima (s): o gol comum, e o pênalti perdido ou de suspense. */
const REACAO = 2.6;
const REACAO_LONGA = 3.8;
const RAIO_LIVRE = 9.15;
/** Quanto o jogo espera no gol sem comemoração, como o gol contra (s). */
const DEMORA_DO_GOL = 4.5;
/** Quanto o machucado fica no chão, com o jogo parado, antes do aviso (s). */
const ATE_O_AVISO = 2.4;
/** Quanto o lance ainda corre depois do apito, para a pessoa ver o que houve (s). */
const DEIXA_VER: Readonly<Record<TipoDeParada, number>> = {
  saida: 0,
  lateral: 1,
  meta: 1.5,
  escanteio: 1.4,
  falta: 2,
  indireto: 1.7,
  penalti: 2.2,
  "bola-ao-chao": 2,
};
/** Quanto o corte ainda espera para o juiz chegar e mostrar o cartão (s). */
const DO_CARTAO = 1.1;
/** Quanto a cena da cobrança fica armada antes do apito (s). */
const ARMADA: Readonly<Record<TipoDeParada, number>> = {
  saida: 1.4,
  lateral: 0.9,
  meta: 1.3,
  escanteio: 1.6,
  falta: 1.6,
  indireto: 1.3,
  penalti: 2.4,
  "bola-ao-chao": 1,
};

/** O pedaço do jogo que vale a pena rever enquanto a bola está parada. */
export interface Repeticao {
  tipo: "falta" | "gol" | "chute" | "impedimento";
  de: number;
  ate: number;
  ponto: V2;
  /** Quem a câmera segue (-1: a bola). */
  quem: number;
  /** De onde saiu o chute do gol. */
  chute?: V2;
  /** Impedimento: as linhas traçadas, no instante do passe. */
  linhas?: LinhasDoImpedimento;
  /** Jogada de efeito: quando e onde foi o contato, para a câmera chegar perto e quase parar nele. */
  efeito?: { gesto: Gesto; em: number; ponto: V2; quem: number };
}

/** O chute foi de bicicleta, voleio ou peixinho? */
function efeitoDoChute(g: Jogo3D, e: EventoDoJogo): Pick<Repeticao, "efeito"> {
  const gesto = gestoDoChute(g.eventos, e);
  return gesto ? { efeito: { gesto, em: e.t, ponto: { x: e.x, y: e.y }, quem: e.jogador } } : {};
}

const alegre = () => clipesDoTipo("comemoracao").find((q) => /happy_normal/.test(q.nome))!;

export class Arbitro {
  fase: "jogo" | "parada" | "gol" | "intervalo" | "fim" = "parada";
  parada: Parada | null = null;
  periodo: PeriodoDoJogo = 1;
  inicioDoPeriodo = 0;
  /** Segundos de bola rolando neste tempo. */
  relogio = 0;
  acrescimo = 0;
  /** A comemoração de quem fez o gol, enquanto ela dura (null: gol contra, ou não é gol). */
  comemora: Comemoracao | null = null;
  private garcom = -1;
  private ladoDaFesta = 0;
  private parouEm = 0;
  /** O que a tela pode repetir no próximo corte (null: nada que valha a pena). */
  repetir: Repeticao | null = null;
  /** A bola encostou no braço dele, sem falta. Se ele fizer o gol logo depois, não vale. */
  encostou: { quem: number; em: number } | null = null;
  /** Quem cobrou e ainda não pode tocar de novo (outro precisa tocar antes). */
  cobrou = -1;
  /** O pênalti que acabou de ser batido, e o que o goleiro adivinhou. */
  penalti: {
    em: number;
    time: Lado;
    palpite: "certo" | "errado" | "meio";
    daPessoa?: boolean;
    lado?: number;
  } | null = null;
  autorDoGol = -1;
  /** O time que fez o último gol. */
  timeDoGol: Lado = 0;
  faseEm = 0;
  private semImpedimento = false;
  /** O time do arremesso de lateral que ainda não entrou no campo. */
  private arremesso: Lado | null = null;
  private semGolDireto = false;
  private impedidos = new Map<number, LinhasDoImpedimento>();
  private impedidosDe: Lado = 0;
  /** As linhas do último impedimento marcado. */
  linhas: LinhasDoImpedimento | null = null;
  /** A falta que ele viu e ainda está deixando seguir. */
  private vantagem: {
    /** Quando foi. */
    em: number;
    ponto: V2;
    de: Jogador3;
    sofreu: Jogador3;
    cartao: "amarelo" | "vermelho" | null;
    /** Quando ele abriu os braços e deixou seguir (-1: ainda está olhando), e onde a bola estava. */
    dada: number;
    bola: number;
    /** Há quanto tempo a bola está com o time que fez a falta (s). */
    perdeu: number;
  } | null = null;
  /** O time que está jogando com a vantagem agora, e desde quando. */
  get dandoVantagem(): { time: Lado; desde: number; quem: number } | null {
    const v = this.vantagem;
    return v && v.dada >= 0 ? { time: v.sofreu.time, desde: v.dada, quem: v.sofreu.i } : null;
  }
  /** A disputa de pênaltis, se o jogo chegou nela. */
  disputa: DisputaDePenaltis | null = null;
  /** Quem está na barreira e vai saltar, e quando. */
  private saltam: { i: number; em: number }[] = [];
  private cartoes: { j: Jogador3; tipo: "amarelo" | "vermelho" }[] = [];
  private quemComecou: Lado = 0;

  constructor(
    private readonly jogo: Jogo3D,
    private readonly desempate: Desempate = "nenhum",
    private readonly agregado: readonly [number, number] = [0, 0],
  ) {}

  get acabou(): boolean {
    return this.fase === "fim";
  }
  /** Quantos segundos de bola rolando tem este tempo, sem os acréscimos. */
  private get duracao(): number {
    return this.periodo > 2 ? SEGUNDOS_DA_PRORROGACAO : SEGUNDOS_DO_TEMPO;
  }
  /** O relógio da tela: minuto de 0 a 90 (120 na prorrogação), sem passar do fim do tempo. */
  get minuto(): number {
    if (this.periodo === 5) return 120;
    return COMECA[this.periodo] + Math.min(this.relogio, this.duracao) / SEGUNDOS_POR_MINUTO;
  }
  /** Minutos depois do tempo normal (0 antes dele). */
  get minutoDoAcrescimo(): number {
    return Math.max(0, Math.min(this.relogio - this.duracao, this.acrescimo)) / SEGUNDOS_POR_MINUTO;
  }
  /** Segundos do relógio desde o começo do período. */
  get segundo(): number {
    return Math.round((this.relogio * 60) / SEGUNDOS_POR_MINUTO);
  }

  // ---------- os tempos

  comecar() {
    const g = this.jogo;
    this.quemComecou = g.rng.chance(0.5) ? 1 : 0;
    this.novoPeriodo(1);
  }

  private novoPeriodo(p: 1 | 2 | 3 | 4) {
    const g = this.jogo;
    this.periodo = p;
    this.inicioDoPeriodo = g.t;
    this.relogio = 0;
    this.repetir = null;
    this.acrescimo = 0;
    g.ataca = p % 2 ? [1, -1] : [-1, 1];
    if (p > 1) {
      // O descanso devolve parte do gás, e o fôlego inteiro.
      const curto = p === 2 ? 1 : 0.4;
      for (const j of g.jogadores) {
        j.gas = Math.min(1, j.gas + curto * (0.06 + 0.1 * j.base.recuperacao));
        j.arranco = 1;
      }
    }
    g.evento("comeco", -1, { valor: p });
    const time = p % 2 ? this.quemComecou : outro(this.quemComecou);
    g.naMao = -1;
    this.parar("saida", time, { x: 0, y: 0 });
    this.arrumar(p > 1);
  }

  /** Corta a cena: a bola na marca da cobrança e cada um no lugar dele. */
  private arrumar(noIntervalo = false) {
    const g = this.jogo;
    const p = this.parada!;
    g.avisarLesoes();
    if (!this.disputa) {
      // As trocas entram com o jogo parado; se quem ia cobrar saiu, cobra outro.
      for (const { banco } of g.times) banco.fazer(noIntervalo);
      if (!g.jogadores[p.cobrador]!.ativo) p.cobrador = this.quemCobra(p).i;
    }
    p.arrumada = true;
    p.desde = g.t;
    g.bola.p = { x: p.ponto.x, y: p.ponto.y, z: RAIO };
    g.bola.tocar({ x: 0, y: 0, z: 0 });
    g.posse = p.time;
    g.posseEm = g.t;
    const ficam = g.jogadores.filter((j) => {
      if (j.expulso) j.fora = true;
      return !j.fora;
    });
    this.armar(p);
    if (p.tipo === "lateral") p.oferece = g.cabeca.oferecer(p);
    // Quem marca alguém depende de onde o outro está: vai por último.
    const [antes, depois] = [
      ficam.filter((j) => !p.marcam.has(j.i)),
      ficam.filter((j) => p.marcam.has(j.i)),
    ];
    for (const j of [...antes, ...depois]) {
      const l = this.lugar(j) ?? { x: 0, y: 0 };
      j.caidoAte = 0;
      j.marca = -1;
      j.prontoEm = 0;
      j.palpites.clear();
      j.corpo.colocar(l.x, l.y, 0);
    }
    // Ninguém divide o mesmo pedaço de grama.
    for (let k = 0; k < 12; k++)
      for (const a of ficam)
        for (const b of ficam) {
          if (a.i >= b.i || p.barreira.includes(a.i) || p.barreira.includes(b.i)) continue;
          const d = dist(a.corpo, b.corpo);
          if (d > 0.9) continue;
          const u = d > 0.05 ? (a.corpo.x - b.corpo.x) / d : 1;
          const w = d > 0.05 ? (a.corpo.y - b.corpo.y) / d : 0;
          const m = (0.92 - d) / 2;
          for (const [j, s] of [
            [a, 1],
            [b, -1],
          ] as const) {
            if (j.i === p.cobrador || j.goleiro) continue;
            const q = this.respeitar(j, { x: j.corpo.x + u * m * s, y: j.corpo.y + w * m * s });
            j.corpo.x = q.x;
            j.corpo.y = q.y;
          }
        }
    // Espremido na beira do campo, a distância não coube ali: anda em volta da bola até caber.
    for (const j of ficam) {
      if (!this.irregular(j)) continue;
      const base = rumoDe(j.corpo.x - p.ponto.x, j.corpo.y - p.ponto.y);
      const r = this.raio(p.tipo) + 0.6;
      for (let k = 1; k < 40 && this.irregular(j); k++) {
        const a = base + Math.ceil(k / 2) * 0.16 * (k % 2 ? 1 : -1);
        const q = { x: p.ponto.x + Math.cos(a) * r, y: p.ponto.y + Math.sin(a) * r };
        if (Math.abs(q.x) > LINHA - 0.5 || Math.abs(q.y) > LATERAL - 0.5) continue;
        j.corpo.x = q.x;
        j.corpo.y = q.y;
      }
    }
    for (const j of ficam) {
      const c = j.corpo;
      const olha = j.i === p.cobrador && p.tipo === "lateral" ? { x: c.x, y: 0 } : g.bola.p;
      const d = dist(c, olha);
      c.colocar(c.x, c.y, d > 0.3 ? rumoDe(olha.x - c.x, olha.y - c.y) : 0);
      // Cada um respira no seu tempo.
      c.respirar(g.rng.next());
      j.destino = { x: c.x, y: c.y };
      j.chegou = true;
      j.chegouEm = g.t;
    }
    g.cortes++;
    Object.assign(g.foco, { x: g.bola.p.x, y: g.bola.p.y });
  }

  // ---------- a cada passo

  andar() {
    const g = this.jogo;
    if (this.disputa) this.andarDisputa();
    else if (this.fase === "jogo") {
      this.relogio += PASSO;
      if (this.saltam.length)
        this.saltam = this.saltam.filter(({ i, em }) => {
          if (g.t < em) return true;
          const j = g.jogadores[i]!;
          const c = j.corpo;
          if (j.ativo && c.livre)
            c.saltar(rumoDe(g.bola.p.x - c.x, g.bola.p.y - c.y), 0.22 + 0.33 * j.notas.impulsao);
          return false;
        });
      this.verVantagem();
      if (g.naMao >= 0 && g.t - g.maosDesde > 8) {
        const j = g.jogadores[g.naMao]!;
        g.evento("oito-segundos", j.i);
        g.naMao = -1;
        this.parar("escanteio", outro(j.time), this.canto(j.time, j.corpo));
        return;
      }
      this.verTempo();
    } else if (this.fase === "parada") this.andarParada();
    else if (this.fase === "gol") {
      if (g.t - this.faseEm > (this.comemora?.dura ?? DEMORA_DO_GOL))
        this.parar("saida", outro(this.timeDoGol), { x: 0, y: 0 });
    } else if (this.fase === "intervalo" && g.t - this.faseEm > 3) {
      if (this.periodo === 1 || this.periodo === 3) this.novoPeriodo(this.periodo === 1 ? 2 : 4);
      else if (this.periodo === 2 && this.desempate === "prorrogacao") this.novoPeriodo(3);
      else this.comecarDisputa();
    }
  }

  private verTempo() {
    const g = this.jogo;
    const passou = this.relogio;
    if (passou < this.duracao) return;
    if (!this.acrescimo) {
      // Gols, cartões e faltas do tempo.
      const eventos = g.eventos.filter((e) => e.t >= this.inicioDoPeriodo);
      const quantos = (tipo: string) => eventos.filter((e) => e.tipo === tipo).length;
      this.acrescimo = limita(
        (this.periodo > 2 ? 0 : 4) +
          1.8 * quantos("gol") +
          1.2 * (quantos("amarelo") + quantos("vermelho") + quantos("lesao")) +
          0.8 * quantos("substituicao"),
        5,
        26,
      );
      g.evento("acrescimo", -1, { valor: Math.round(this.acrescimo / SEGUNDOS_POR_MINUTO) });
    }
    const sobra = passou - this.duracao - this.acrescimo;
    if (sobra < 0 || this.vantagem) return;
    // Não corta um ataque no meio, mas também não espera para sempre.
    if (this.fase === "jogo" && Math.abs(g.bola.p.x) > 26 && sobra < 9) return;
    this.encerrar();
  }

  private encerrar() {
    const g = this.jogo;
    g.avisarLesoes();
    this.vantagemUsada();
    this.parada = null;
    const empate = g.placar[0] + this.agregado[0] === g.placar[1] + this.agregado[1];
    const segue = this.periodo % 2 === 1 || (this.desempate !== "nenhum" && empate);
    this.fase = segue ? "intervalo" : "fim";
    this.faseEm = g.t;
    if (this.periodo === 2 && segue) g.evento("fim-do-tempo-normal", -1);
    else if (this.periodo !== 4 || !segue) g.evento(segue ? "intervalo" : "fim", -1);
    for (const j of g.jogadores) j.intencao = null;
  }

  // ---------- a disputa de pênaltis

  /** Os dois times batem no mesmo gol, um de cada vez; os outros esperam no meio do campo. */
  private comecarDisputa() {
    const g = this.jogo;
    this.periodo = 5;
    this.relogio = 0;
    this.acrescimo = 0;
    this.disputa = {
      cobrancas: [[], []],
      bateram: [new Set(), new Set()],
      comeca: g.rng.chance(0.5) ? 1 : 0,
      batedor: -1,
      resolvida: null,
      suspense: true,
      acabou: false,
    };
    g.evento("disputa-de-penaltis", -1);
    this.proximaCobranca();
  }

  private proximaCobranca() {
    const g = this.jogo;
    const d = this.disputa!;
    const n = d.cobrancas[0].length + d.cobrancas[1].length;
    const time = n % 2 ? outro(d.comeca) : d.comeca;
    d.resolvida = null;
    d.suspense = n === 0 || this.podeAcabar(time);
    this.penalti = null;
    this.repetir = null;
    g.ataca = time === 0 ? [1, -1] : [-1, 1];
    g.naMao = -1;
    this.parar("penalti", time, { x: LINHA - 11, y: 0 });
    this.repetir = null;
    d.batedor = this.parada!.cobrador;
    this.arrumar();
  }

  /** Já tem dono: ninguém alcança mais (cinco para cada um, e depois uma a uma). */
  private acabouADisputa(): boolean {
    const [a, b] = this.disputa!.cobrancas;
    const fez = (l: boolean[]) => l.filter(Boolean).length;
    const falta = (l: boolean[]) => Math.max(0, 5 - l.length);
    if (a.length >= 5 && b.length >= 5) return a.length === b.length && fez(a) !== fez(b);
    return fez(a) > fez(b) + falta(b) || fez(b) > fez(a) + falta(a);
  }

  /** O gol ou o erro desta cobrança acaba com a disputa? */
  private podeAcabar(time: Lado): boolean {
    const l = this.disputa!.cobrancas[time];
    return [true, false].some((entra) => {
      l.push(entra);
      const acaba = this.acabouADisputa();
      l.pop();
      return acaba;
    });
  }

  private andarDisputa() {
    const g = this.jogo;
    const d = this.disputa!;
    if (this.fase === "parada") return this.andarParada();
    if (d.resolvida !== null) {
      const fez = d.cobrancas[g.jogadores[d.batedor]!.time].at(-1);
      if (g.t - d.resolvida < (fez && !d.suspense ? REACAO : REACAO_LONGA)) return;
      if (!d.acabou) return this.proximaCobranca();
      // Quem decidiu ainda não chegou nos companheiros: a festa espera por eles.
      if (this.heroiSozinho() && g.t - d.resolvida < REACAO_LONGA + 2.5) return;
      this.fase = "fim";
      this.faseEm = g.t;
      g.evento("fim", -1);
      return;
    }
    // A cobrança acaba quando a bola para, fica com o goleiro ou se afasta do gol (espalmada, trave).
    const { p, v } = g.bola;
    const parou = Math.hypot(v.x, v.y) < 0.6;
    const voltou = (v.x < 0.3 && p.x < LINHA - 0.9) || Math.abs(p.y) > TRAVE + 0.7;
    const bateu = g.t - this.faseEm;
    if (g.naMao >= 0 || bateu > 4 || (bateu > 0.3 && voltou) || (bateu > 0.6 && parou))
      this.resolverCobranca(false);
  }

  private heroiSozinho(): boolean {
    const g = this.jogo;
    const heroi = g.jogadores[this.autorDoGol];
    if (!heroi) return false;
    const com = g.doTime(heroi.time).filter((o) => o !== heroi && dist(o.corpo, heroi.corpo) < 5);
    return com.length < 5;
  }

  private resolverCobranca(entrou: boolean) {
    const g = this.jogo;
    const d = this.disputa!;
    if (d.resolvida !== null) return;
    const j = g.jogadores[d.batedor]!;
    d.resolvida = g.t;
    d.cobrancas[j.time].push(entrou);
    d.acabou = this.acabouADisputa();
    d.bateram[j.time].add(j.i);
    // Todos já bateram: a fila recomeça.
    if (d.bateram[j.time].size >= g.doTime(j.time).length) d.bateram[j.time].clear();
    this.timeDoGol = entrou ? j.time : outro(j.time);
    this.autorDoGol = entrou ? j.i : (g.goleiroDe(outro(j.time))?.i ?? -1);
    this.fase = "gol";
    this.faseEm = g.t;
    g.evento("penalti-da-disputa", j.i, { valor: entrou ? 1 : 0 });
    for (const o of g.jogadores) o.intencao = null;
  }

  /** Na disputa, só o goleiro joga depois da batida; os outros olham. */
  assiste(j: Jogador3): boolean {
    const d = this.disputa;
    return !!d && !(j.goleiro && j.time !== this.jogo.jogadores[d.batedor]?.time);
  }

  /** Lesão sem falta: bola ao chão para quem estava com ela. */
  pararPorLesao() {
    const g = this.jogo;
    if (this.fase !== "jogo") return;
    const ponto = this.noCampo(g.bola.p);
    const time = g.posse;
    const naArea = g.naAreaDe(outro(time), ponto);
    this.parar("bola-ao-chao", naArea ? outro(time) : time, ponto);
  }

  // ---------- o jogo para

  parar(tipo: TipoDeParada, time: Lado, ponto: V2) {
    const g = this.jogo;
    const v = this.vantagem;
    // O jogo parou com uma falta guardada: sem proveito para quem a sofreu, é ela que se marca.
    if (v && tipo !== "penalti" && !this.chutouDepois(v) && (v.dada < 0 || time !== v.sofreu.time))
      return this.marcarFalta();
    this.vantagemUsada();
    const comCartao = this.cartoes.length > 0;
    this.aplicarCartoes();
    this.fase = "parada";
    this.faseEm = g.t;
    this.cobrou = -1;
    this.impedidos.clear();
    g.destinatario = -1;
    for (const j of g.jogadores) {
      j.intencao = null;
      j.infiltra = 0;
    }
    // O goleiro que estava com a bola nas mãos a larga.
    if (g.naMao >= 0) {
      g.naMao = -1;
      g.bola.tocar({ x: 0, y: 0, z: 0 });
    }
    const p: Parada = {
      tipo,
      time,
      ponto: { ...ponto },
      cobrador: -1,
      desde: g.t,
      arrumada: false,
      comCartao,
      apito: null,
      barreira: [],
      naArea: new Map(),
      corre: new Map(),
      curto: -1,
      marcam: new Map(),
      oferece: new Map(),
      linha: null,
    };
    this.parada = p;
    p.cobrador = this.quemCobra(p).i;
    if (tipo !== "saida") this.repetir = this.oQueRever(p);
  }

  /** Falta, impedimento e chute que não entrou merecem replay; lateral, não. */
  private oQueRever(p: Parada): Repeticao | null {
    const g = this.jogo;
    for (let k = g.eventos.length - 1; k >= 0; k--) {
      const e = g.eventos[k]!;
      if (g.t - e.t > 5) break;
      const ponto = { x: e.x, y: e.y };
      if (e.tipo === "mao-na-bola" && (p.tipo === "falta" || p.tipo === "penalti"))
        return { tipo: "falta", de: e.t - 1.5, ate: e.t + 1.3, ponto, quem: e.jogador };
      if (e.tipo === "falta" && (p.tipo === "falta" || p.tipo === "penalti"))
        return { tipo: "falta", de: e.t - 1.5, ate: e.t + 1.3, ponto, quem: e.outro ?? -1 };
      if (e.tipo === "impedimento" && p.tipo === "indireto") {
        const { linhas } = this;
        const passe = linhas?.em ?? g.ultimoEm;
        return {
          tipo: "impedimento",
          de: passe - 1.1,
          ate: passe + 0.45,
          ponto,
          quem: e.jogador,
          ...(linhas && { linhas }),
        };
      }
      if (
        (e.tipo === "chute" || e.tipo === "cabeceio") &&
        (p.tipo === "meta" || p.tipo === "escanteio") &&
        // Só o que levou perigo: defesa, trave ou bola que passou perto.
        (Math.abs(g.bola.p.y) < 7 ||
          g.eventos.slice(k).some((o) => o.tipo === "defesa" || o.tipo === "trave"))
      )
        return {
          tipo: "chute",
          de: e.t - 1.2,
          ate: Math.min(g.t + 0.4, e.t + 2),
          ponto,
          quem: -1,
          ...efeitoDoChute(g, e),
        };
    }
    return null;
  }

  private quemCobra(p: Parada): Jogador3 {
    const g = this.jogo;
    const time = g.doTime(p.time);
    const linha = time.filter((j) => !j.goleiro);
    const goleiro = time.find((j) => j.goleiro);
    if (this.disputa) return this.quemBateAgora(p.time);
    if (!linha.length) return time[0]!;
    if (p.tipo === "meta" && goleiro) return goleiro;
    if (p.tipo === "bola-ao-chao" && goleiro && g.naAreaDe(p.time, p.ponto)) return goleiro;
    const { cobradores } = g.times[p.time].dados;
    const melhor = (lista: readonly string[] | undefined, nota: (j: Jogador3) => number) =>
      lista?.map((id) => linha.find((j) => j.id === id)).find((j) => !!j) ??
      linha.reduce((a, b) => (nota(b) > nota(a) ? b : a));
    if (p.tipo === "penalti")
      return melhor(cobradores?.penaltis, (j) => j.notas.penalti * 0.6 + j.notas.frieza * 0.4);
    if (p.tipo === "escanteio") return melhor(cobradores?.escanteios, (j) => j.notas.cruzamento);
    if (p.tipo === "saida") {
      const na = linha.filter((j) => j.vaga.posicao === "A");
      return (na.length ? na : linha)[0]!;
    }
    const aoGol = dist(p.ponto, g.golDe(p.time));
    if (p.tipo === "falta" && aoGol < 33)
      return melhor(cobradores?.faltas, (j) => j.notas.falta * 0.7 + j.notas.longe * 0.3);
    return linha.reduce((a, b) => (dist(b.corpo, p.ponto) < dist(a.corpo, p.ponto) ? b : a));
  }

  /** A fila da disputa: primeiro os escolhidos do técnico, depois quem bate melhor. */
  private quemBateAgora(time: Lado): Jogador3 {
    const g = this.jogo;
    const ordem = g.times[time].dados.cobradores?.penaltis ?? [];
    const vez = (j: Jogador3) => {
      const k = ordem.indexOf(j.id);
      return k >= 0
        ? 100 - k
        : (j.goleiro ? -10 : 0) + j.notas.penalti * 0.6 + j.notas.frieza * 0.4;
    };
    return g
      .doTime(time)
      .filter((j) => !this.disputa!.bateram[time].has(j.i))
      .reduce((a, b) => (vez(b) > vez(a) ? b : a));
  }

  /** Quem sobe para a área, quem marca quem e quem forma a barreira. */
  private armar(p: Parada) {
    const g = this.jogo;
    const P = g.q(p.time, p.ponto);
    const aoGol = Math.hypot(LINHA - P.x, P.y);
    const defesa = g.doTime(outro(p.time)).filter((j) => !j.goleiro);
    const ataque = g.times[p.time].plano.tatica.bolaParada;
    const contra = g.times[outro(p.time)].plano.tatica.bolaParada;
    const lateral = (p.tipo === "falta" || p.tipo === "indireto") && P.x > 18 && Math.abs(P.y) > 13;
    const cruza = p.tipo === "escanteio" || (lateral && ataque.faltaLateral === "cruzar");
    if ((p.tipo === "falta" || p.tipo === "indireto") && aoGol < 32) {
      const n = Math.abs(P.y) > 18 ? 2 : aoGol < 21 ? 5 : aoGol < 26 ? 4 : 3;
      const meio = this.centroDaBarreira(p);
      p.barreira = [...defesa]
        .sort((a, b) => dist(a.corpo, meio) - dist(b.corpo, meio))
        .slice(0, n)
        .map((j) => j.i);
    }
    const perto = P.y < 0 ? -1 : 1;
    /** Um companheiro vem buscar a bola curta, do lado de dentro do campo. */
    const buscar = (time: Jogador3[]) => {
      const j = [...time].sort((a, b) => dist(a.corpo, p.ponto) - dist(b.corpo, p.ponto))[0];
      if (!j) return;
      const d = Math.hypot(P.x, P.y - perto * 8) || 1;
      p.curto = j.i;
      p.naArea.set(
        j.i,
        g.q(p.time, { x: P.x - (P.x / d) * 7, y: P.y - ((P.y - perto * 8) / d) * 7 }),
      );
    };
    const daLinha = g.doTime(p.time).filter((j) => !j.goleiro && j.i !== p.cobrador);
    if (lateral && !cruza) buscar(daLinha);
    if (!cruza) return;
    const recuo = p.tipo === "escanteio" ? 0 : limita(LINHA - P.x - 8, 0, 9);
    // Quem sobe se espalha conforme a batida: a primeira ou a segunda trave ganha mais gente.
    const { batida } = ataque;
    const lugares: V2[] =
      batida === "primeiro-pau"
        ? [
            { x: 47.5, y: perto * 4.6 },
            { x: 45.5, y: perto * 2 },
            { x: 48, y: perto * 1 },
            { x: 45, y: -perto * 3.5 },
            { x: 41, y: perto * 6 },
            { x: 41.5, y: -perto * 1 },
          ]
        : batida === "segundo-pau"
          ? [
              { x: 46.5, y: -perto * 5.5 },
              { x: 44.5, y: -perto * 8 },
              { x: 47.5, y: -perto * 2.5 },
              { x: 47, y: perto * 3 },
              { x: 42, y: -perto * 4 },
              { x: 41, y: perto * 4 },
            ]
          : [
              { x: 47.5, y: perto * 3.2 },
              { x: 46.5, y: -perto * 3 },
              { x: 43, y: perto * 0.5 },
              { x: 44.5, y: -perto * 6.5 },
              { x: 41, y: perto * 5 },
              { x: 41, y: -perto * 4 },
            ];
    const alto = (j: Jogador3) =>
      j.notas.cabeca + j.notas.impulsao * 0.6 + (j.corpo.fisico.altura - 1.8) * 3;
    const sobem = daLinha.sort((a, b) => alto(b) - alto(a));
    const quantos = lateral ? Math.min(ataque.naArea, 4) : ataque.naArea;
    const cabeceiam = sobem.slice(0, quantos);
    // Nunca é igual: quem fica em qual lugar muda, e na hora da batida cada um arranca para um canto.
    const { rng } = g;
    const vagas = lugares.slice(0, Math.max(4, quantos));
    for (let k = vagas.length - 1; k > 0; k--) {
      const i = Math.floor(rng.float(0, k + 1));
      [vagas[k], vagas[i]] = [vagas[i]!, vagas[k]!];
    }
    cabeceiam.forEach((j, k) => {
      const l = vagas[k]!;
      // A pequena área é do goleiro: quem ataca espera e corre logo à frente dela.
      const x = Math.min(47.5, l.x - 1 + rng.float(-1.3, 1.3)) - recuo;
      const y = l.y + rng.float(-1.4, 1.4);
      p.naArea.set(j.i, g.q(p.time, { x, y }));
      // Ataca a primeira trave, foge para a segunda, volta para a marca do pênalti ou fica.
      const vai = rng.pick([
        { x: 46.6, y: perto * 4.5 },
        { x: 45.6, y: -perto * 6 },
        { x: 42.5, y: perto * 0.5 },
        { x: 44.8, y: 0 },
        { x, y },
      ]);
      const alvo = {
        x: Math.min(48, vai.x + rng.float(-1, 1)) - recuo * 0.5,
        y: vai.y + rng.float(-1, 1),
      };
      const n = Math.hypot(alvo.x - x, alvo.y - y) || 1;
      const anda = Math.min(n, 6.5) / n;
      p.corre.set(j.i, g.q(p.time, { x: x + (alvo.x - x) * anda, y: y + (alvo.y - y) * anda }));
    });
    // Mais dois na entrada da área, para a sobra; os outros guardam o contra-ataque.
    let resto = sobem.slice(quantos).sort((a, b) => b.notas.longe - a.notas.longe);
    if (batida === "curta" && p.tipo === "escanteio") {
      buscar(resto);
      resto = resto.filter((j) => j.i !== p.curto);
    }
    resto.slice(0, 2).forEach((j, k) => {
      p.naArea.set(j.i, g.q(p.time, { x: 32 - recuo * 0.5, y: k ? -7 : 7 }));
    });
    resto.slice(2).forEach((j, k, l) => {
      p.naArea.set(j.i, g.q(p.time, { x: 2, y: (k - (l.length - 1) / 2) * 15 }));
    });
    // Defesa: quem o técnico mandou fica na frente; os outros marcam o homem, a zona ou os dois.
    const naFrente = defesa
      .filter((j) => !p.barreira.includes(j.i))
      .sort((a, b) => b.vaga.x - a.vaga.x || b.notas.velocidade - a.notas.velocidade)
      .slice(0, contra.naFrente);
    naFrente.forEach((j, k) => {
      p.naArea.set(j.i, g.q(p.time, { x: 4 - k * 5, y: (k ? 1 : -1) * perto * 6 }));
    });
    const livres = defesa
      .filter((j) => !p.barreira.includes(j.i) && !naFrente.includes(j))
      .sort((a, b) => alto(b) - alto(a));
    const homens = { individual: quantos, mista: Math.min(3, quantos), zona: 0 }[contra.marcacao];
    for (const j of cabeceiam.slice(0, homens)) {
      const l = p.naArea.get(j.i)!;
      let m: Jogador3 | null = null;
      for (const d of livres.slice(0, 7 - p.marcam.size))
        if (!m || dist(d.corpo, l) - alto(d) * 4 < dist(m.corpo, l) - alto(m) * 4) m = d;
      if (!m) break;
      p.marcam.set(m.i, j.i);
      livres.splice(livres.indexOf(m), 1);
    }
    // Alguém sai para não deixar a cobrança curta livre.
    if (p.curto >= 0 && livres.length > 4) {
      const m = livres.reduce((a, b) => (dist(b.corpo, p.ponto) < dist(a.corpo, p.ponto) ? b : a));
      p.marcam.set(m.i, p.curto);
      livres.splice(livres.indexOf(m), 1);
    }
    // A zona guarda a primeira trave, a pequena área, a segunda trave e a entrada da área.
    const zona: V2[] = [
      { x: 51.4, y: perto * 3.1 },
      { x: 48, y: 0 },
      { x: 47.8, y: perto * 5.5 },
      { x: 47.5, y: -perto * 5 },
      { x: 43, y: perto * 2 },
      { x: 43, y: -perto * 3 },
      { x: 37, y: 0 },
      { x: 34, y: perto * 9 },
    ];
    const ordem =
      contra.marcacao === "zona"
        ? [0, 1, 2, 3, 4, 5, 6, 7]
        : contra.marcacao === "mista"
          ? [0, 1, 2, 6, 7]
          : [0, 6, 7, 2, 1];
    livres.slice(0, ordem.length).forEach((j, k) => {
      const l = zona[ordem[k]!]!;
      p.naArea.set(j.i, g.q(p.time, { x: l.x - recuo * 0.7, y: l.y }));
    });
  }

  private centroDaBarreira(p: Parada): V2 {
    const gol = this.jogo.golDe(p.time);
    // Cobre o canto mais perto da bola; o outro é do goleiro.
    const alvo = { x: gol.x, y: Math.sign(p.ponto.y || 1) * 1.5 };
    const d = dist(p.ponto, alvo) || 1;
    return {
      x: p.ponto.x + ((alvo.x - p.ponto.x) / d) * (RAIO_LIVRE + 0.55),
      y: p.ponto.y + ((alvo.y - p.ponto.y) / d) * (RAIO_LIVRE + 0.55),
    };
  }

  /** De onde quem cobra parte para a bola. */
  private partida(p: Parada): V2 {
    const g = this.jogo;
    const s = g.ataca[p.time];
    const { x, y } = p.ponto;
    if (p.tipo === "lateral") return { x, y: Math.sign(y) * (LATERAL + 0.25) };
    if (p.tipo === "escanteio") return { x: x + s * 0.9, y: y + Math.sign(y) * 1.9 };
    const gol = g.golDe(p.time);
    const d = dist(gol, p.ponto) || 1;
    const direta = p.tipo === "falta" && d < 32;
    const recuo =
      { saida: 1, meta: 2.6, penalti: 3.4, falta: direta ? 3 : 1.6 }[p.tipo as "meta"] ?? 1.4;
    const abre = direta || p.tipo === "penalti" ? 0.9 : 0;
    const u = { x: (gol.x - x) / d, y: (gol.y - y) / d };
    return { x: x - u.x * recuo - u.y * abre, y: y - u.y * recuo + u.x * abre };
  }

  private raio(tipo: TipoDeParada): number {
    return tipo === "bola-ao-chao" ? 4 : tipo === "lateral" ? 2 : RAIO_LIVRE;
  }

  /** O ponto mais perto de `alvo` que a regra da cobrança permite. */
  respeitar(j: Jogador3, alvo: V2, folga = 1): V2 {
    const g = this.jogo;
    const p = this.parada;
    if (!p || j.i === p.cobrador) return alvo;
    let a = { ...alvo };
    // Ninguém espera dentro do gol nem atrás da linha.
    if (!j.goleiro) {
      a.x = limita(a.x, -LINHA + 0.6, LINHA - 0.6);
      a.y = limita(a.y, -LATERAL + 0.6, LATERAL - 0.6);
    }
    if (p.tipo === "saida") {
      const q = g.q(j.time, a);
      if (q.x > -0.7) a = g.q(j.time, { x: -0.7, y: q.y });
    }
    if (p.tipo === "penalti" && !j.goleiro) {
      // Fora da área e da meia-lua, atrás da linha da bola (os dois times).
      const q = g.q(p.time, a);
      if (q.x > LINHA - 16.5 - folga && Math.abs(q.y) < 20.16 + folga) q.x = LINHA - 16.5 - folga;
      const d = Math.hypot(q.x - (LINHA - 11), q.y);
      if (d < RAIO_LIVRE + folga)
        q.x = LINHA - 11 - Math.sqrt((RAIO_LIVRE + folga) ** 2 - q.y ** 2);
      return g.q(p.time, q);
    }
    if (j.time === p.time) {
      if (!VALE_IMPEDIMENTO.includes(p.tipo) || j.goleiro) return a;
      // Ninguém espera a cobrança impedido: quem ataca fica um passo atrás do último defensor.
      const q = g.q(j.time, a);
      const teto = this.linhaDaCobranca(p) - 1;
      return q.x > teto ? g.q(j.time, { x: teto, y: q.y }) : a;
    }
    if (p.tipo === "meta" && g.naAreaDe(p.time, a, folga + 0.4)) {
      const q = g.q(p.time, a);
      const pelosLados = Math.abs(q.y) > 15 && q.x < -LINHA + 13;
      a = g.q(p.time, {
        x: pelosLados ? q.x : -LINHA + 17.6,
        y: pelosLados ? Math.sign(q.y) * 21.4 : q.y,
      });
    }
    const raio = this.raio(p.tipo);
    // O goleiro na linha, na falta de dentro da área, pode ficar mais perto do que a distância.
    if (j.goleiro && Math.abs(a.x) > LINHA - 1.2) return a;
    const d = dist(a, p.ponto);
    if (d >= raio) return a;
    const meu = g.golDe(outro(j.time));
    const n = dist(meu, p.ponto) || 1;
    const u =
      d > 0.6
        ? { x: (a.x - p.ponto.x) / d, y: (a.y - p.ponto.y) / d }
        : { x: (meu.x - p.ponto.x) / n, y: (meu.y - p.ponto.y) / n };
    return {
      x: limita(p.ponto.x + u.x * (raio + folga), -LINHA + 0.4, LINHA - 0.4),
      y: limita(p.ponto.y + u.y * (raio + folga), -LATERAL + 0.4, LATERAL - 0.4),
    };
  }

  /** A linha de impedimento de quando a bola rolar: pelo lugar para onde a zaga está indo. */
  private linhaDaCobranca(p: Parada): number {
    const g = this.jogo;
    if (!p.linha || g.t - p.linha.em > 0.3) {
      const xs = g
        .doTime(outro(p.time))
        .map((o) => {
          const agora = g.q(p.time, o.corpo).x;
          const vai = this.lugar(o);
          // Depois de arrumada vale o mais recuado: onde ele está ou onde vai ficar.
          return vai
            ? p.arrumada
              ? Math.min(agora, g.q(p.time, vai).x)
              : g.q(p.time, vai).x
            : agora;
        })
        .sort((a, b) => b - a);
      p.linha = { x: Math.max(0, xs[1] ?? 0, g.q(p.time, p.ponto).x), em: g.t };
    }
    return p.linha.x;
  }

  /**
   * Falta longe do nosso gol: o time inteiro volta para o próprio campo e espera arrumado, com a zaga
   * na frente da área e as linhas perto umas das outras. Quem pressiona alto deixa os da frente mais
   * adiantados.
   */
  private recolher(j: Jogador3, p: Parada, base: V2): V2 {
    const g = this.jogo;
    const longe = limita((g.q(j.time, p.ponto).x + 14) / 14, 0, 1);
    if (!longe) return base;
    const q = g.q(j.time, base);
    const { plano } = g.times[j.time];
    const { min, max } = plano.faixa(true);
    const u = limita((plano.vaga(j, true).x - min) / Math.max(1, max - min), 0, 1);
    const { bloco } = plano.tatica.instrucoes;
    const fundo = -25 + 3 * bloco;
    const x = fundo + u * (24 + 4 * bloco);
    return g.q(j.time, { x: mistura(q.x, Math.min(q.x, x), longe), y: q.y });
  }

  /** Está em lugar proibido para esta cobrança? */
  irregular(j: Jogador3, daquiA = 0): boolean {
    const g = this.jogo;
    const p = this.parada;
    if (!p || j.i === p.cobrador || !j.ativo || j.fora) return false;
    // `daquiA`: conta para onde ele ainda está indo (parar leva um passo).
    const c = { x: j.corpo.x + j.corpo.vx * daquiA, y: j.corpo.y + j.corpo.vy * daquiA };
    if (!j.goleiro && Math.abs(c.x) > LINHA && Math.abs(c.y) < 5) return true;
    if (p.tipo === "saida") return g.q(j.time, c).x > 0 || this.perto(j, p, c);
    if (p.tipo === "penalti") {
      if (j.goleiro) return j.time !== p.time && Math.abs(c.x) < LINHA - 0.7;
      const q = g.q(p.time, c);
      const naArea = q.x > LINHA - 16.5 && Math.abs(q.y) < 20.16;
      return naArea || dist(c, p.ponto) < RAIO_LIVRE - 0.1;
    }
    if (j.time === p.time) return false;
    if (p.tipo === "meta" && g.naAreaDe(p.time, c)) return true;
    return this.perto(j, p, c);
  }
  private perto(j: Jogador3, p: Parada, onde: V2): boolean {
    if (j.time === p.time) return false;
    if (j.goleiro && Math.abs(j.corpo.x) > LINHA - 1.2) return false;
    return dist(onde, p.ponto) < this.raio(p.tipo) - 0.05;
  }

  /** Onde cada um espera a cobrança. */
  lugar(j: Jogador3): V2 | null {
    const g = this.jogo;
    const p = this.parada;
    if (!p) return null;
    if (j.i === p.cobrador) return this.partida(p);
    const ataca = j.time === p.time;
    if (this.disputa && !(j.goleiro && !ataca)) {
      // Abraçados na linha do meio; o goleiro de quem bate espera ao lado da área.
      if (j.goleiro) return { x: LINHA - 17.5, y: -24 };
      const k = g
        .doTime(j.time)
        .filter((o) => !o.goleiro && o.i !== p.cobrador)
        .indexOf(j);
      return { x: 0.4, y: (j.time ? 1 : -1) * (2.2 + k * 0.78) };
    }
    if (p.tipo === "saida") {
      const v = j.vaga;
      const q = { x: Math.min(v.x * 0.5, 51.4) - 52.5, y: (v.y - 34) * 0.92 };
      // Um companheiro fica perto para receber o primeiro toque.
      if (ataca && v.posicao === "A") q.x = Math.max(q.x, -4.5);
      return this.respeitar(j, g.q(j.time, q));
    }
    if (j.goleiro) {
      if (!ataca && p.tipo === "penalti")
        return { x: g.golDe(p.time).x * (1 - 0.25 / LINHA), y: 0 };
      if (!ataca)
        return this.respeitar(j, g.cabeca.lugarDoGoleiro(j, p.ponto, p.barreira.length > 0));
      return g.cabeca.lugarTatico(j, "ataque", p.ponto);
    }
    const k = p.barreira.indexOf(j.i);
    if (k >= 0) {
      const meio = this.centroDaBarreira(p);
      const dx = meio.x - p.ponto.x;
      const dy = meio.y - p.ponto.y;
      const n = Math.hypot(dx, dy) || 1;
      const lado = (k - (p.barreira.length - 1) / 2) * 0.55;
      return { x: meio.x - (dy / n) * lado, y: meio.y + (dx / n) * lado };
    }
    const marcado = p.marcam.get(j.i);
    if (marcado !== undefined) {
      const m = g.jogadores[marcado]!.corpo;
      const gol = g.golDe(p.time);
      const d = dist(m, gol) || 1;
      return this.respeitar(j, {
        x: m.x + ((gol.x - m.x) / d) * 0.75,
        y: m.y + ((gol.y - m.y) / d) * 0.75,
      });
    }
    const l = (p.apito !== null && p.corre.get(j.i)) || p.naArea.get(j.i);
    if (l) return this.respeitar(j, l);
    const pede = p.oferece.get(j.i);
    if (pede) return this.respeitar(j, pede);
    let base = g.cabeca.lugarTatico(j, ataca ? "ataque" : "defesa", p.ponto);
    if (p.tipo === "lateral" && !ataca) {
      // Os mais perto se aproximam para receber (e quem marca vem junto).
      const d = dist(base, p.ponto);
      if (d < 24) {
        const quer = limita(d * 0.62, 5, 15);
        base = {
          x: p.ponto.x + ((base.x - p.ponto.x) / d) * quer,
          y: p.ponto.y + ((base.y - p.ponto.y) / d) * quer,
        };
      }
    }
    if (!ataca && (p.tipo === "falta" || p.tipo === "indireto")) base = this.recolher(j, p, base);
    return this.respeitar(j, base);
  }

  private andarParada() {
    const g = this.jogo;
    const p = this.parada!;
    const passou = g.t - p.desde;
    const j = g.jogadores[p.cobrador]!;
    const c = j.corpo;
    if (!p.arrumada) {
      const caido = g.jogadores.some((o) => o.sentiu);
      if (caido && passou >= ATE_O_AVISO) g.avisarLesoes();
      if (!caido && passou >= DEIXA_VER[p.tipo] + (p.comCartao ? DO_CARTAO : 0)) this.arrumar();
      return;
    }
    // (Um passo a mais ou a menos não atrasa a cobrança; quem se enrolou no lugar cobra de onde está.)
    const chegou = dist(c, this.partida(p)) < (passou > 5 ? 1.8 : 0.85) && c.livre;
    if (p.tipo === "lateral" && chegou && g.naMao < 0 && p.apito === null) {
      g.naMao = j.i;
      g.maosDesde = g.t;
    }
    if (p.apito === null) {
      // Terminou o tempo com o jogo parado: só o pênalti ainda é cobrado.
      if (p.tipo !== "penalti" && this.acrescimo && this.relogio >= this.duracao + this.acrescimo)
        return this.encerrar();
      const { disputa } = this;
      const armada = disputa
        ? ARMADA_NA_DISPUTA + (disputa.suspense ? DO_SUSPENSE : 0)
        : ARMADA[p.tipo];
      if (!chegou || passou < armada) return;
      // Todo mundo já está no lugar; se alguém escapou, ele espera um pouco.
      if (passou < 8 && g.jogadores.some((o) => this.irregular(o) || this.irregular(o, 0.3)))
        return;
      // No lateral ele espera alguém ficar livre; demorou, joga no melhor que tiver.
      const daPessoa = g.controle?.time === p.time;
      if (p.tipo === "lateral" && !daPessoa && passou < 5.5 && !g.cabeca.temLivreNoLateral(j, p))
        return;
      p.apito = g.t;
      if (!daPessoa) this.resolver(j, p);
      return;
    }
    if (!j.intencao && !this.resolver(j, p)) return;
    // Já apitou: ele vai na bola (e, se se enrolou no passo, se estica um pouco mais).
    const demora = g.t - (p.pediu ?? p.apito);
    if (p.tipo === "lateral") {
      const i = j.intencao;
      if (i?.tipo !== "passe") g.cabeca.decidirCobranca(j, p);
      else if (c.tocaEm < 0 && c.livre) g.arremessar(j, i);
      return;
    }
    if (!c.livre) return;
    if (g.passo % 2 === 0) g.tentarTocar(j, limita((demora - 1.6) * 0.4, 0, 1));
    if (demora > 7) {
      // Não achou o pé de jeito nenhum: volta e bate de novo.
      p.apito = null;
      p.desde = g.t;
      j.intencao = null;
    }
  }

  /** O que quem bate vai fazer: o que a pessoa pediu, ou a cabeça dele. `false`: ainda espera por ela. */
  private resolver(j: Jogador3, p: Parada): boolean {
    const g = this.jogo;
    const ctl = g.controle;
    if (ctl?.bate(j)) {
      const o = ctl.cobranca;
      if (!o) return false;
      j.ordem = o;
    }
    g.cabeca.decidirCobranca(j, p);
    p.pediu = g.t;
    return true;
  }

  // ---------- quem se mexe com o jogo parado

  mover(j: Jogador3) {
    const g = this.jogo;
    const c = j.corpo;
    if (j.expulso) {
      const y = Math.sign(c.y || 1) * (LATERAL + 3);
      if (Math.abs(c.y) > LATERAL + 2) {
        j.fora = true;
        return;
      }
      if (c.livre) c.irPara({ x: c.x * 0.96, y }, 0.35);
      return;
    }
    if (!c.livre) return;
    if (this.fase === "gol") return this.festejar(j);
    if (this.fase === "intervalo" || this.fase === "fim") {
      c.irPara({ x: c.x * 0.5, y: Math.min(LATERAL - 1, c.y + 6) }, 0.28);
      return;
    }
    const p = this.parada;
    if (!p) return c.parar(g.bola.p);
    if (g.controle?.naParada(j)) return;
    if (!p.arrumada) {
      // O apito acabou de soar: quem vinha correndo diminui e olha o lance.
      if (c.velocidade > 1.2)
        c.irPara({ x: c.x + c.vx * 0.8, y: c.y + c.vy * 0.8 }, 0.16, g.bola.p);
      else c.parar(g.bola.p);
      return;
    }
    if (j.i === p.cobrador && p.apito !== null) {
      if (!j.intencao && g.controle?.bate(j)) {
        // A pessoa vai bater: ele espera olhando para onde ela aponta.
        const { mira } = g.controle;
        const f = mira === null ? null : doRumo(mira);
        return c.parar(f ? { x: c.x + f.x * 9, y: c.y + f.y * 9 } : g.bola.p);
      }
      if (p.tipo === "lateral")
        c.parar(j.intencao?.tipo === "passe" ? j.intencao.ponto : undefined);
      else g.cabeca.irNaBola(j, g.bola.p);
      return;
    }
    // Refaz a conta do lugar umas dez vezes por segundo (cada um na sua hora).
    if ((g.passo + j.i) % 10 !== 0) return;
    if (
      j.time === p.time &&
      !j.goleiro &&
      j.i !== p.cobrador &&
      !p.naArea.has(j.i) &&
      (p.tipo === "falta" || p.tipo === "indireto" || p.tipo === "lateral")
    ) {
      // Quem pode receber não espera parado: sai da marcação e pede a bola.
      const q = this.respeitar(j, g.cabeca.pedirACobranca(j, p));
      const falta = dist(c, q);
      if (falta < 1.6) this.rondar(j, q);
      else c.irPara(q, limita(0.22 + falta * 0.07, 0.25, 0.8), g.bola.p);
      return;
    }
    const l = this.lugar(j);
    if (!l) return c.parar(g.bola.p);
    const d = dist(c, l);
    const irregular = this.irregular(j);
    // Já no lugar, ninguém congela: dá uns passos em volta, olhando a bola.
    const solto = !p.naArea.has(j.i) && !p.barreira.includes(j.i) && !p.marcam.has(j.i);
    if (solto && !irregular && !j.goleiro && j.i !== p.cobrador && p.tipo !== "penalti" && d < 1.6)
      return this.rondar(j, l);
    // Apitou: quem já está no lugar espera a bola sair, sem ir chegando.
    const arranca = p.apito !== null && (p.corre.has(j.i) || p.marcam.has(j.i));
    if (d < 0.35 || (p.apito !== null && !irregular && !arranca && (d < 4 || j.time !== p.time)))
      return c.parar(g.bola.p);
    // Longe, corre; perto, anda e se ajeita. Quem está em lugar proibido sai logo.
    const cobra = j.i === p.cobrador;
    const armado = p.naArea.has(j.i) || p.barreira.includes(j.i) || p.marcam.has(j.i);
    const rapidez =
      irregular || arranca
        ? 0.85
        : cobra
          ? d > 6
            ? 0.72
            : 0.36
          : (d > 14 ? 0.7 : d > 5 ? 0.5 : 0.24) + (armado ? 0.16 : 0);
    c.irPara(this.contornar(j, l), rapidez, d > 5 ? null : g.bola.p);
  }

  /** Espera a cobrança andando em volta do lugar, um passo para cá, outro para lá. */
  private rondar(j: Jogador3, l: V2) {
    const g = this.jogo;
    const c = j.corpo;
    // Na saída de bola não dá para passar do meio.
    const k = this.parada?.tipo === "saida" ? 0.6 : 1.3;
    const p = this.respeitar(j, {
      x: l.x + k * Math.sin(g.t * 0.55 + j.i * 1.7),
      y: l.y + k * Math.sin(g.t * 0.41 + j.i * 2.9),
    });
    if (dist(c, p) < 0.3) c.parar(g.bola.p);
    else c.recuar(p, 1.25, g.bola.p);
  }

  /** Quem está dentro do gol (ou atrás dele) sai por onde dá, sem atravessar a rede. */
  private contornar(j: Jogador3, l: V2): V2 {
    const c = j.corpo;
    const alem = Math.abs(c.x) - LINHA;
    if (alem < 0.1) return l;
    const s = Math.sign(c.x);
    if (Math.abs(c.y) < TRAVE - 0.2 && alem < 2.2) return { x: s * (LINHA - 1), y: c.y * 0.8 };
    if (Math.abs(c.y) < TRAVE + 0.9) return { x: c.x, y: Math.sign(c.y || 1) * (TRAVE + 1.6) };
    return { x: s * (LINHA - 1), y: c.y };
  }

  /** Na disputa ninguém corre para a bandeirinha: quem espera vibra ou lamenta ali mesmo. */
  private reagir(j: Jogador3, passou: number) {
    const c = j.corpo;
    const bem = j.time === this.timeDoGol;
    const noLance = j.i === this.disputa!.batedor || (j.goleiro && !this.assiste(j));
    // Quem bateu volta uns passos na direção do meio do campo, já festejando.
    if (noLance && bem && !j.goleiro && passou < 0.95) {
      c.irPara({ x: c.x - 8, y: c.y }, 0.62);
      return;
    }
    if (passou < (noLance ? 0.35 : 0.1 + (j.i % 5) * 0.12)) return c.parar();
    const clipe = clipesDoTipo("comemoracao").find((q) =>
      (bem ? /happy_normal/ : /sad/).test(q.nome),
    )!;
    if (bem || passou < 1.6) c.agir(clipe, noLance ? rumoDe(-1, 0) : rumoDe(1, 0));
    else c.parar();
  }

  private festejar(j: Jogador3) {
    const g = this.jogo;
    const c = j.corpo;
    const passou = g.t - this.faseEm;
    const autor = g.jogadores[this.autorDoGol];
    if (this.disputa && !this.disputa.acabou) return this.reagir(j, passou);
    const festa = this.comemora;
    if (festa && j === autor) return this.comemorar(j, festa, passou);
    if (Math.abs(c.x) > LINHA - 0.6 && !j.goleiro) {
      c.irPara(this.contornar(j, { x: Math.sign(c.x) * (LINHA - 4), y: c.y }), 0.7);
      return;
    }
    if (j.time !== this.timeDoGol) {
      if (passou > 0.5 + (j.i % 4) * 0.25 && c.velocidade < 1)
        c.agir(clipesDoTipo("comemoracao").find((q) => /sad/.test(q.nome))!);
      else c.parar(g.bola.p);
      return;
    }
    // Quem decide nos pênaltis corre para os companheiros, que vêm do meio do campo.
    const canto = this.disputa
      ? { x: 15, y: (j.time ? 1 : -1) * 6 }
      : { x: g.ataca[this.timeDoGol] * (LINHA - 7), y: Math.sign(c.y || 1) * 30 };
    if (j === autor) {
      // Já chegou nos companheiros: festeja com eles.
      if (this.disputa && dist(c, canto) < 2.5) {
        c.agir(clipesDoTipo("comemoracao").find((q) => /happy_normal/.test(q.nome))!);
        return;
      }
      if (
        !this.disputa &&
        passou > 0.35 &&
        passou < 2.2 &&
        c.velocidade > 4.5 &&
        Math.abs(c.x) < LINHA - 3
      ) {
        c.agir(
          clipesDoTipo("comemoracao").find((q) => /extreme/.test(q.nome))!,
          rumoDe(c.vx, c.vy),
        );
        return;
      }
      c.irPara(canto, 0.95);
      return;
    }
    if (j.goleiro && !(this.disputa && j !== autor)) {
      if (passou > 0.4)
        c.agir(clipesDoTipo("comemoracao").find((q) => /happy_normal/.test(q.nome))!);
      return;
    }
    if (festa && autor) {
      // Cada um chega por um lado, e a roda se fecha em volta de quem fez o gol.
      const vez = (j.i * 7) % 10;
      // O lado do campo fica aberto, para a câmera ver quem fez o gol.
      const fora = Math.atan2((Math.sign(autor.corpo.y) || 1) * 0.58, Math.sign(autor.corpo.x));
      const a = fora + (vez / 9 - 0.5) * 3.7;
      const r = 1.2 + 0.85 * (vez % 2);
      const p = {
        x: limita(autor.corpo.x + Math.cos(a) * r, -LINHA + 0.8, LINHA - 0.8),
        y: limita(autor.corpo.y + Math.sin(a) * r, -LATERAL + 0.6, LATERAL - 0.6),
      };
      const d = dist(c, p);
      // Os zagueiros ficam na metade do caminho; ninguém deixa o campo vazio.
      const fica = j.vaga.posicao === "Z" && dist(c, autor.corpo) > 38;
      if (passou < 0.3 + (j.i % 5) * 0.12) c.parar(autor.corpo);
      else if (d < 0.9 || fica) c.agir(alegre(), rumoDe(autor.corpo.x - c.x, autor.corpo.y - c.y));
      else c.irPara(p, d > 6 ? 0.85 : 0.5, d > 6 ? null : autor.corpo);
      return;
    }
    const a = autor && autor.time === j.time ? autor.corpo : g.bola.p;
    if (dist(c, a) < 3 || (passou > 3 && !this.disputa))
      c.agir(clipesDoTipo("comemoracao").find((q) => /happy_normal/.test(q.nome))!);
    else
      c.irPara(
        { x: limita(a.x, -LINHA + 2, LINHA - 2), y: a.y },
        dist(c, a) > 30 && !this.disputa ? 0.6 : 0.9,
      );
  }

  /** Quem fez o gol segue a comemoração dele até o fim. */
  private comemorar(j: Jogador3, festa: Comemoracao, passou: number) {
    const g = this.jogo;
    const c = j.corpo;
    const s = g.ataca[j.time];
    this.ladoDaFesta ||= Math.sign(c.y) || 1;
    // De dentro do gol ele sai pela frente, sem atravessar a rede.
    if (Math.abs(c.x) > LINHA - 0.6 && Math.abs(c.y) < TRAVE + 1)
      return c.irPara(this.contornar(j, { x: s * (LINHA - 4), y: c.y }), 0.8);
    const dono = g.jogadores[this.garcom];
    const p = festa.corre({
      s,
      y: this.ladoDaFesta,
      de: c,
      passou,
      garcom: dono && !dono.fora ? dono.corpo : null,
    });
    const chega = dist(c, p) < (festa.id === "garcom" ? 1.4 : 1.8);
    if (!chega && !this.parouEm) return c.irPara(p, festa.ritmo);
    const agora = !this.parouEm;
    this.parouEm ||= g.t;
    if (agora && festa.salta && c.velocidade > 3.5) {
      c.agir(
        clipesDoTipo("comemoracao").find((q) => /extreme/.test(q.nome))!,
        rumoDe(c.vx, c.vy),
      );
      return;
    }
    // Já parado, ele olha para a torcida; a turma chega em volta.
    c.parar({ x: s * (LINHA + 20), y: this.ladoDaFesta * 40 });
  }

  /** Os braços da comemoração, por cima do movimento do corpo (a cada passo, depois de ele andar). */
  gesticular() {
    const festa = this.comemora;
    const autor = this.jogo.jogadores[this.autorDoGol];
    if (this.fase !== "gol" || !festa || !autor || autor.corpo.acao) return;
    const { t } = this.jogo;
    const desde = this.parouEm || this.faseEm + 0.5;
    const b = this.parouEm ? festa.bracos.parado : festa.bracos.correndo;
    porBracos(autor, b, limita((t - desde) / 0.35, 0, 1));
  }

  // ---------- o que ele vê com a bola rolando

  /** Pode tocar na bola agora? (O impedido e quem cobrou não podem: ele apita.) */
  podeTocar(j: Jogador3, tipo: TipoDoToque): boolean {
    const g = this.jogo;
    if (this.fase === "parada") return this.parada!.cobrador === j.i && this.parada!.apito !== null;
    if (this.fase !== "jogo") return false;
    if (this.disputa) return j.goleiro && j.i !== this.disputa.batedor;
    if (this.cobrou === j.i && g.ultimo === j.i && tipo !== "bloqueio") {
      g.evento("dois-toques", j.i);
      this.parar("indireto", outro(j.time), this.noCampo(g.bola.p));
      return false;
    }
    if (j.time === this.impedidosDe && this.impedidos.has(j.i)) {
      g.evento("impedimento", j.i);
      this.linhas = this.impedidos.get(j.i)!;
      this.parar("indireto", outro(j.time), this.noCampo(j.corpo));
      return false;
    }
    return true;
  }

  bolaEmJogo(j: Jogador3): boolean {
    return (
      this.fase === "jogo" ||
      (this.fase === "parada" && this.parada!.cobrador === j.i && this.parada!.apito !== null)
    );
  }

  private readonly noCampo = (p: V2): V2 => ({
    x: limita(p.x, -LINHA + 0.6, LINHA - 0.6),
    y: limita(p.y, -LATERAL + 0.6, LATERAL - 0.6),
  });

  /**
   * O goleiro não espera para ver: escolhe o lado na hora da batida. Quem tem reflexo (e quem é pegador
   * de pênalti) lê melhor o corpo do batedor; o batedor frio esconde o canto.
   */
  private adivinhar(j: Jogador3) {
    const g = this.jogo;
    const gol = g.goleiroDe(outro(j.time));
    if (!gol) return;
    const certo = limita(
      0.34 +
        0.2 * gol.notas.reflexo +
        0.05 * nivel(gol, "pegadorDePenalti") -
        0.16 * j.notas.frieza,
      0.15,
      0.75,
    );
    if (g.controle?.time === gol.time) {
      // O lado é o que a pessoa escolher: o goleiro dela espera um instante pela alavanca.
      this.penalti = { em: g.t, time: j.time, palpite: "meio", daPessoa: true };
      return;
    }
    const x = g.rng.float(0, 1);
    const palpite = x < certo ? "certo" : x > 0.93 ? "meio" : "errado";
    this.penalti = { em: g.t, time: j.time, palpite };
  }

  /** Depois de cada toque: a cobrança vale, quem está impedido agora, e se o gol direto conta. */
  aoTocar(j: Jogador3, tipo: TipoDoToque) {
    const g = this.jogo;
    if (this.fase === "parada") {
      const p = this.parada!;
      this.fase = "jogo";
      this.faseEm = g.t;
      this.parada = null;
      this.cobrou = j.i;
      this.arremesso = p.tipo === "lateral" ? j.time : null;
      this.semImpedimento = p.tipo === "lateral" || p.tipo === "meta" || p.tipo === "escanteio";
      this.semGolDireto =
        p.tipo === "lateral" || p.tipo === "indireto" || p.tipo === "bola-ao-chao";
      g.posse = j.time;
      g.evento("cobranca", j.i);
      if (p.tipo === "penalti") this.adivinhar(j);
      // A barreira sobe junto com a batida, cada um no seu tempo.
      if (tipo === "chute")
        this.saltam = p.barreira.map((i) => ({ i, em: g.t + g.rng.float(0.02, 0.12) }));
    } else if (this.cobrou !== j.i) {
      this.cobrou = -1;
      this.semGolDireto = false;
    }
    if (this.encostou && this.encostou.quem !== j.i) this.encostou = null;
    // Defesa e bola que bate no corpo não tiram ninguém do impedimento; a jogada do adversário, sim.
    if (j.time !== this.impedidosDe && (tipo === "bloqueio" || tipo === "defesa")) return;
    this.impedidos.clear();
    this.impedidosDe = j.time;
    if (this.semImpedimento) {
      this.semImpedimento = false;
      return;
    }
    for (const l of verImpedidos(g, j.time, j.i)) this.impedidos.set(l.atacante.i, l);
  }

  /** O x (no quadro de quem ataca) a partir do qual se está impedido. */
  linhaDeImpedimento(time: Lado): number {
    const g = this.jogo;
    const xs = g
      .doTime(outro(time))
      .map((o) => g.q(time, o.corpo).x)
      .sort((a, b) => b - a);
    return Math.max(0, xs[1] ?? 0, g.q(time, g.bola.p).x);
  }
  estaImpedido(j: Jogador3): boolean {
    return j.time === this.impedidosDe && this.impedidos.has(j.i);
  }

  /** A bola passou inteira de alguma linha? */
  verLinhas() {
    const g = this.jogo;
    const { p } = g.bola;
    if (this.arremesso !== null) {
      // O arremesso sai das mãos de fora do campo: a bola só pode sair depois de ter entrado.
      if (Math.abs(p.y) <= LATERAL) this.arremesso = null;
      else if (g.t - this.faseEm < 0.7 && p.z > RAIO * 1.5) return;
      else {
        // Caiu do lado de fora sem entrar: repete, com o mesmo time.
        const time = this.arremesso;
        this.arremesso = null;
        g.evento("lateral", -1, { valor: time });
        this.parar("lateral", time, {
          x: limita(p.x, -LINHA + 0.5, LINHA - 0.5),
          y: Math.sign(p.y) * (LATERAL - RAIO),
        });
        return;
      }
    }
    const foraX = Math.abs(p.x) > LINHA + RAIO;
    if (!foraX && Math.abs(p.y) <= LATERAL + RAIO) return;
    if (this.disputa) {
      const dentro = foraX && p.x > 0 && Math.abs(p.y) < TRAVE && p.z < TRAVESSAO;
      return this.resolverCobranca(dentro);
    }
    const quem = g.jogadores[g.ultimo];
    const time: Lado = quem?.time ?? 0;
    if (!foraX) {
      const deles = outro(time);
      g.evento("lateral", -1, { valor: deles });
      this.parar("lateral", deles, {
        x: limita(p.x, -LINHA + 0.5, LINHA - 0.5),
        y: Math.sign(p.y) * (LATERAL - RAIO),
      });
      return;
    }
    // De quem é esse gol?
    const defende: Lado = Math.sign(p.x) === g.ataca[0] ? 1 : 0;
    if (Math.abs(p.y) < TRAVE && p.z < TRAVESSAO) {
      if (!this.semGolDireto) return this.gol(outro(defende), quem);
      // Direto do lateral ou do tiro indireto não vale: meta (ou escanteio, se foi contra).
    }
    if (time === defende) {
      g.evento("escanteio", -1, { valor: outro(defende) });
      this.parar("escanteio", outro(defende), this.canto(defende, p));
    } else {
      g.evento("tiro-de-meta", -1, { valor: defende });
      const s = g.ataca[defende];
      this.parar("meta", defende, { x: -s * (LINHA - 5.3), y: Math.sign(p.y || 1) * 5 });
    }
  }

  /** A bandeirinha do lado do ponto, na linha de fundo de quem defende. */
  private canto(defende: Lado, p: V2): V2 {
    const x = -this.jogo.ataca[defende] * (LINHA - 0.45);
    return { x, y: Math.sign(p.y || 1) * (LATERAL - 0.45) };
  }

  private gol(time: Lado, quem: Jogador3 | undefined) {
    const g = this.jogo;
    let autor = quem;
    if (!quem || quem.time !== time) {
      // Desviou no goleiro ou na zaga: o gol é de quem chutou.
      for (let k = g.eventos.length - 1; k >= 0 && g.t - g.eventos[k]!.t < 3; k--) {
        const e = g.eventos[k]!;
        const j = g.jogadores[e.jogador];
        if (j?.time === time && (e.tipo === "chute" || e.tipo === "cabeceio")) {
          autor = j;
          break;
        }
      }
    }
    if (autor && autor.time === time && this.golDeMao(autor)) return;
    g.placar[time]++;
    this.vantagemUsada();
    this.timeDoGol = time;
    this.autorDoGol = autor?.i ?? -1;
    g.evento(autor && autor.time !== time ? "gol-contra" : "gol", this.autorDoGol, { valor: time });
    const chute = g.eventos.findLast((e) => e.tipo === "chute" || e.tipo === "cabeceio");
    const inicio = chute && g.t - chute.t < 4 ? chute.t : g.t - 1;
    this.repetir = {
      tipo: "gol",
      de: inicio - 3,
      ate: g.t + 0.7,
      ponto: { x: g.bola.p.x, y: g.bola.p.y },
      quem: -1,
      ...(chute &&
        g.t - chute.t < 4 && { chute: { x: chute.x, y: chute.y }, ...efeitoDoChute(g, chute) }),
    };
    this.fase = "gol";
    this.faseEm = g.t;
    this.comemora = autor && autor.time === time && !this.disputa ? comemoracaoDe(autor) : null;
    const passe = g.eventos.findLast((e) => e.tipo === "passe" || e.tipo === "cruzamento");
    this.ladoDaFesta = this.parouEm = 0;
    this.garcom = passe?.outro === this.autorDoGol && g.t - passe.t < 12 ? passe.jogador : -1;
    for (const j of g.jogadores) j.intencao = null;
  }

  // ---------- faltas

  /** A perna acertou o adversário (ou foi um tranco por trás). Ele espera a vantagem ou apita. */
  falta(de: Jogador3, em: Jogador3, jeito: { carrinho: boolean; porTras: boolean }) {
    const g = this.jogo;
    if (this.fase !== "jogo" || this.disputa) return;
    if (this.vantagem) {
      // Outra falta no mesmo ataque: a primeira já teve a vantagem dela, e agora ele olha esta.
      if (this.vantagem.dada < 0 || this.vantagem.de.time !== de.time) return;
      this.vantagemUsada();
    }
    const r = g.rng;
    const ponto = this.noCampo(em.corpo);
    g.evento("falta", de.i, { outro: em.i, x: ponto.x, y: ponto.y });
    // A pancada machuca mais quem já tem risco.
    const pancada = 0.012 * (1 + (jeito.carrinho ? 1.5 : 0) + (jeito.porTras ? 0.5 : 0));
    const machucou = g.rngDoCorpo.chance(pancada * Math.sqrt(em.dados.risco ?? 1));
    if (machucou) g.lesionar(em);
    const Q = g.q(em.time, em.corpo);
    const atras = g
      .doTime(de.time)
      .filter((o) => o !== de && !o.goleiro && g.q(em.time, o.corpo).x > Q.x + 0.5).length;
    const comABola = g.ultimo === em.i && dist(em.corpo, g.bola.p) < 2.5;
    const chanceClara = comABola && Q.x > 22 && Math.abs(Q.y) < 16 && atras === 0;
    const gravidade =
      0.06 +
      (jeito.carrinho ? 0.16 : 0) +
      (jeito.porTras ? 0.12 : 0) +
      0.1 * de.notas.agressividade +
      0.05 * limita(de.corpo.velocidade / 7, 0, 1) +
      // Quem entra duro porque o técnico mandou machuca mais; quem entra com cuidado, menos.
      0.05 * (g.times[de.time].inst.bote + (de.ind.bote ?? 0)) +
      (Q.x > 10 && comABola ? 0.07 : 0);
    let cartao: "amarelo" | "vermelho" | null = null;
    if (chanceClara)
      cartao = !jeito.porTras && this.jogo.naAreaDe(de.time, ponto) ? "amarelo" : "vermelho";
    else if (jeito.carrinho && jeito.porTras && r.chance(0.03 + 0.05 * de.notas.agressividade))
      cartao = "vermelho";
    // O grito de acalmar segura a mão de todo mundo.
    else if (r.chance(gravidade * (g.times[de.time].grito?.faltas ?? 1))) cartao = "amarelo";
    this.vantagem = { em: g.t, ponto, de, sofreu: em, cartao, dada: -1, bola: 0, perdeu: 0 };
  }

  /** O gol de quem teve a bola no braço logo antes, mesmo sem querer, não vale. */
  private golDeMao(autor: Jogador3): boolean {
    const g = this.jogo;
    const m = this.encostou;
    if (!m || m.quem !== autor.i || g.t - m.em > 3) return false;
    this.encostou = null;
    const e = g.eventos.findLast((q) => q.tipo === "braco" && q.jogador === autor.i);
    const ponto = this.noCampo(e ? { x: e.x, y: e.y } : autor.corpo);
    g.evento("mao-na-bola", autor.i, { valor: 1, x: ponto.x, y: ponto.y });
    this.parar("falta", outro(autor.time), ponto);
    return true;
  }

  /**
   * Mão na bola. Tiro livre direto, ou pênalti na própria área. Cartão: tirar um gol certo é vermelho (na
   * área, sem intenção, amarelo); cortar um ataque bom, amarelo, a não ser que já seja pênalti.
   */
  mao(j: Jogador3): boolean {
    const g = this.jogo;
    if (this.fase !== "jogo" || this.vantagem || this.disputa) return false;
    const rival = outro(j.time);
    const em = g
      .doTime(rival)
      .filter((o) => o.ativo && !o.goleiro)
      .reduce((a, b) => (dist(b.corpo, g.bola.p) < dist(a.corpo, g.bola.p) ? b : a));
    const ponto = this.noCampo(j.corpo);
    const naArea = g.naAreaDe(j.time, ponto);
    const ultimo = g.jogadores[g.ultimo];
    const deles = ultimo?.time === rival;
    let iaNoGol = false;
    if (deles && g.ultimoToque === "chute")
      for (let t = 0.05; t < 1.6 && !iaNoGol; t += 0.05) {
        const p = g.bola.prever(t);
        if (Math.abs(p.x) < LINHA) continue;
        iaNoGol = Math.abs(p.y) < TRAVE && p.z < TRAVESSAO;
        break;
      }
    const ataque = deles && g.ultimoToque !== "chute" && g.q(rival, ponto).x > 15;
    const cartao = iaNoGol
      ? naArea
        ? "amarelo"
        : "vermelho"
      : ataque && !naArea
        ? "amarelo"
        : null;
    g.evento("mao-na-bola", j.i, { outro: em.i, x: ponto.x, y: ponto.y });
    this.vantagem = { em: g.t, ponto, de: j, sofreu: em, cartao, dada: -1, bola: 0, perdeu: 0 };
    return true;
  }

  /** A bola sobrou para um companheiro de quem caiu: ele chega nela antes de qualquer rival. */
  private sobraPara(time: Lado, caido: Jogador3): boolean {
    const g = this.jogo;
    const chega = (t: Lado) =>
      Math.min(
        ...g.doTime(t).map((o) => (o === caido || o.corpo.deitado ? 9 : (g.chegada[o.i]?.t ?? 9))),
      );
    const nossa = chega(time);
    return nossa < 1.3 && nossa < chega(outro(time)) - 0.1;
  }

  /** O time que sofreu a falta chutou depois dela: a vantagem foi usada. */
  private chutouDepois(v: NonNullable<Arbitro["vantagem"]>): boolean {
    const g = this.jogo;
    return g.eventos.some(
      (e) =>
        e.t >= v.em &&
        (e.tipo === "chute" || e.tipo === "cabeceio") &&
        g.jogadores[e.jogador]?.time === v.sofreu.time,
    );
  }

  /** A vantagem valeu: a falta fica só na conta (e o cartão, para a próxima parada). */
  private vantagemUsada() {
    const v = this.vantagem;
    if (!v) return;
    this.vantagem = null;
    this.jogo.evento("vantagem", v.sofreu.i);
  }

  /**
   * Houve a falta: apita logo ou deixa seguir. Se quem fez (ou o time dele) ficou com a bola, apita na hora: o
   * jogo não corre a favor de quem errou. Deixando seguir, ele abre os braços e espera um pouco: se o ataque
   * morre em seguida, volta e marca a falta.
   */
  private verVantagem() {
    const v = this.vantagem;
    const g = this.jogo;
    if (!v) return;
    const time = v.sofreu.time;
    const passou = g.t - v.em;
    const dono = g.jogadores[g.ultimo];
    const nossa = !!dono && dono.time === time;
    // Há quanto tempo a bola está com o outro time.
    v.perdeu = nossa ? 0 : v.perdeu + PASSO;
    if (v.dada < 0) {
      const naArea = g.naAreaDe(v.de.time, v.ponto);
      const caiu = v.sofreu.corpo.deitado || v.sofreu.corpo.clipe.tipo === "tropeco";
      // O dono da bola foi ao chão e nenhum companheiro está para chegar nela.
      const sozinha = caiu && dono === v.sofreu && g.destinatario < 0;
      const livre = sozinha ? this.sobraPara(time, v.sofreu) : nossa;
      if (v.sofreu.sentiu || naArea || v.perdeu > 0.12 || (!livre && passou > 0.25)) {
        if (passou >= 0.15) this.marcarFalta();
        return;
      }
      if (passou < 0.45) return;
      const segue =
        !!dono &&
        !dono.corpo.deitado &&
        dist(dono.corpo, g.bola.p) < 3.6 &&
        g.pressao(g.bola.p, time) < 0.75 &&
        g.q(time, g.bola.p).x > -5;
      if (!segue) return this.marcarFalta();
      v.dada = g.t;
      v.bola = g.q(time, g.bola.p).x;
      if (v.cartao) this.cartoes.push({ j: v.de, tipo: v.cartao });
      return;
    }
    if (this.chutouDepois(v)) return this.vantagemUsada();
    if (v.perdeu > 0.35) return this.marcarFalta();
    const ganhou = g.q(time, g.bola.p).x - v.bola;
    if (g.t - v.dada > 2.2 || (ganhou > 12 && g.pressao(g.bola.p, time) < 0.5))
      this.vantagemUsada();
  }

  /** Apita a falta guardada, no lugar dela. */
  private marcarFalta() {
    const v = this.vantagem!;
    const g = this.jogo;
    this.vantagem = null;
    if (v.cartao && v.dada < 0) this.cartoes.push({ j: v.de, tipo: v.cartao });
    g.evento("apitou", v.sofreu.i, { outro: v.de.i, valor: v.dada < 0 ? 0 : 1 });
    if (g.naAreaDe(v.de.time, v.ponto)) {
      g.evento("penalti", v.sofreu.i, { outro: v.de.i });
      const s = g.ataca[v.sofreu.time];
      this.parar("penalti", v.sofreu.time, { x: s * (LINHA - 11), y: 0 });
    } else this.parar("falta", v.sofreu.time, v.ponto);
  }

  /** O goleiro foi expulso: sai alguém da linha para o reserva entrar, ou um da linha vai para o gol. */
  private semGoleiro(expulso: Jogador3) {
    const g = this.jogo;
    const { banco } = g.times[expulso.time];
    const linha = g.doTime(expulso.time);
    const reserva = banco.reservas.find((r) => r.posicao === "G");
    const troca = !!reserva && banco.restantes > 0;
    const sai = linha.reduce((a, b) =>
      (troca ? b.forca + b.gas * 10 < a.forca + a.gas * 10 : b.notas.chute < a.notas.chute) ? b : a,
    );
    sai.goleiro = true;
    sai.vaga = expulso.vaga;
    sai.comp = expulso.comp;
    sai.papel = expulso.papel;
    if (reserva && troca) banco.pedir(sai.id, reserva.id);
  }

  private aplicarCartoes() {
    const g = this.jogo;
    for (const { j, tipo } of this.cartoes.splice(0)) {
      if (j.expulso) continue;
      if (tipo === "amarelo") {
        j.amarelos++;
        g.evento("amarelo", j.i);
      }
      if (tipo === "vermelho" || j.amarelos > 1) {
        j.expulso = true;
        j.ativo = false;
        j.saiu = this.minuto;
        g.evento("vermelho", j.i);
        if (j.goleiro) this.semGoleiro(j);
      }
    }
  }
}
