/**
 * Um dos times na mão da pessoa: o cursor diz quem ela comanda, a alavanca diz para onde, e cada botão vira
 * uma ordem para o corpo (`Ordem`). Os outros dez continuam pensando por conta própria.
 *
 * Os botões são os do PES 2013 (tipo 1): passe curto / cercar, passe longo / carrinho, chute / pressão dos
 * colegas, em profundidade / sair com o goleiro, correr, trocar de jogador, controles especiais e passe
 * manual.
 *
 * O jogo continua determinístico: o que entra é um comando por passo, guardado quando muda. A mesma semente
 * com os mesmos comandos dá a mesma partida, e é assim que uma partida jogada é revista lance a lance.
 */
import { PASSO } from "./bola";
import type { Jogador3, Jogo3D, Lado, Ordem } from "./jogo3d";
import { dist, doRumo, limita, rumoDe, type V2 } from "./vetor";

export const BOTOES = [
  "passe",
  "longo",
  "chute",
  "fundo",
  "correr",
  "troca",
  "especial",
  "manual",
] as const;
export type BotaoDoControle = (typeof BOTOES)[number];

/** A alavanca no campo (x para o gol da direita, y para o fundo da tela; de -1 a 1) e os botões apertados. */
export interface ComandoDoControle {
  x: number;
  y: number;
  botoes: ReadonlySet<BotaoDoControle> | readonly BotaoDoControle[];
}

/** O comando que mudou: [passo, x de -100 a 100, y, botões em bits]. */
export type RegistroDoControle = readonly [number, number, number, number];

/** Quanto tempo segurando o botão enche a barra de força (s). */
const ENCHE = 0.9;
/** A ordem que não saiu neste tempo é esquecida (s). */
const ESQUECE = 1.7;
/** Abaixo disto a alavanca está solta. */
const SOLTA = 0.25;

const DE_CHUTAR: readonly BotaoDoControle[] = ["passe", "longo", "chute", "fundo"];

export class Controle {
  /** Quem a pessoa comanda agora (-1: ninguém). */
  cursor = -1;
  readonly registro: RegistroDoControle[] = [];
  private x = 0;
  private y = 0;
  private bits = 0;
  private proximo: RegistroDoControle | null = null;
  private carrega: { botao: BotaoDoControle; desde: number } | null = null;
  private pendente: { ordem: Ordem; em: number; de: number } | null = null;
  private trocouEm = -9;
  private vistos: number[] = [];
  private donoVisto = -1;
  private lido = 0;

  constructor(
    private readonly jogo: Jogo3D,
    readonly time: Lado,
    /** Uma partida já jogada: os comandos saem daqui. */
    private readonly gravado: readonly RegistroDoControle[] | null = null,
  ) {}

  /** O que a pessoa está fazendo agora; vale a partir do próximo passo. */
  mandar(c: ComandoDoControle) {
    let bits = 0;
    for (const b of c.botoes) bits |= 1 << BOTOES.indexOf(b);
    this.proximo = [
      0,
      Math.round(limita(c.x, -1, 1) * 100),
      Math.round(limita(c.y, -1, 1) * 100),
      bits,
    ];
  }

  apertado(b: BotaoDoControle): boolean {
    return (this.bits & (1 << BOTOES.indexOf(b))) !== 0;
  }
  /** A barra de força (0 a 1) enquanto o botão está apertado; `null` sem nenhum. */
  get forca(): number | null {
    return this.carrega ? limita((this.jogo.t - this.carrega.desde) / ENCHE, 0, 1) : null;
  }
  private get alavanca(): { rumo: number; forca: number } | null {
    const n = Math.hypot(this.x, this.y) / 100;
    return n < SOLTA ? null : { rumo: rumoDe(this.x, this.y), forca: limita(n, 0, 1) };
  }
  private jogador(i: number): Jogador3 | undefined {
    const j = this.jogo.jogadores[i];
    return j && j.ativo && !j.fora ? j : undefined;
  }

  /** No começo de cada passo: lê o comando, escolhe o jogador e transforma os botões em ordens. */
  passo() {
    const g = this.jogo;
    const antes = this.bits;
    if (this.gravado) {
      for (let r = this.gravado[this.lido]; r && r[0] <= g.passo; r = this.gravado[++this.lido])
        [, this.x, this.y, this.bits] = r;
    } else if (this.proximo) {
      const [, x, y, bits] = this.proximo;
      if (x !== this.x || y !== this.y || bits !== this.bits) {
        [this.x, this.y, this.bits] = [x, y, bits];
        this.registro.push([g.passo, x, y, bits]);
      }
    }
    const apertou = (b: BotaoDoControle) => this.apertado(b) && !(antes & (1 << BOTOES.indexOf(b)));
    this.escolher(apertou("troca"));
    const j = this.jogador(this.cursor);
    const nossa = this.temABola();
    if (j && apertou("longo") && !nossa && g.arbitro.fase === "jogo") g.darCarrinho(j);
    this.carregar(apertou, nossa);
    // A ordem já saiu, passou da hora ou a bola foi para outro: acabou.
    const p = this.pendente;
    if (
      p &&
      (g.t - p.em > ESQUECE || p.de !== this.cursor || (j && !j.ordem && g.t - p.em > PASSO))
    )
      this.pendente = null;
    for (const q of g.doTime(this.time)) if (q.i !== this.cursor) q.ordem = null;
    if (j) j.ordem = this.pendente?.ordem ?? this.conducao(j);
  }

  /** A nossa bola (no pé, a caminho, ou parada para a gente cobrar). */
  private temABola(): boolean {
    const g = this.jogo;
    const { parada } = g.arbitro;
    return parada ? parada.time === this.time : g.posse === this.time;
  }

  /** Segurou o botão: a barra enche. Soltou (ou encheu): a ordem sai. */
  private carregar(apertou: (b: BotaoDoControle) => boolean, nossa: boolean) {
    const g = this.jogo;
    for (const b of DE_CHUTAR) if (nossa && apertou(b)) this.carrega = { botao: b, desde: g.t };
    const c = this.carrega;
    if (!c) return;
    if (!nossa) {
      this.carrega = null;
      return;
    }
    const forca = this.forca ?? 0;
    if (this.apertado(c.botao) && forca < 1) return;
    this.carrega = null;
    const j = this.jogador(this.cursor);
    if (!j) return;
    const a = this.alavanca;
    const rumo = a?.rumo ?? j.corpo.frente;
    const ordem: Ordem =
      c.botao === "chute"
        ? { tipo: "chutar", forca, lado: a && Math.abs(this.y) > 35 ? Math.sign(this.y) : 0 }
        : {
            tipo: "passar",
            rumo,
            forca,
            alto: c.botao === "longo",
            frente: c.botao === "fundo",
            manual: this.apertado("manual"),
          };
    this.pendente = { ordem, em: g.t, de: j.i };
    const { parada } = g.arbitro;
    if (parada?.cobrador === j.i && parada.arrumada && parada.tipo !== "penalti" && j.corpo.livre) {
      const i = g.cabeca.obedecer(j, ordem);
      if (i) j.intencao = i;
    }
  }

  /** Sem botão de chutar, a alavanca leva a bola; solta, ele para com ela no pé. */
  private conducao(j: Jogador3): Ordem {
    const a = this.alavanca;
    const c = j.corpo;
    if (!a) return { tipo: "correr", rumo: c.frente, rapidez: 0.7 };
    const maxima = c.fisico.maxima * 0.85;
    const rapidez = this.apertado("especial")
      ? 2.4
      : this.apertado("correr")
        ? maxima
        : 0.64 * maxima * a.forca;
    return { tipo: "correr", rumo: a.rumo, rapidez: Math.max(1.4, rapidez) };
  }

  // ---------- quem está na mão da pessoa

  private escolher(pediu: boolean) {
    const g = this.jogo;
    const { parada, fase } = g.arbitro;
    const por = (i: number) => {
      if (i === this.cursor) return;
      const velho = g.jogadores[this.cursor];
      if (velho) velho.ordem = null;
      this.cursor = i;
    };
    if (parada) {
      if (parada.time === this.time && !g.jogadores[parada.cobrador]?.goleiro) por(parada.cobrador);
    } else if (fase !== "jogo") return;
    else if (g.posse === this.time) {
      // Com a bola, o cursor é de quem está com ela, ou de quem vai receber.
      this.donoVisto = -1;
      const vai = this.jogador(g.destinatario);
      const dono = this.jogador(g.ultimo);
      const comEle = dono && dono.time === this.time && dist(dono.corpo, g.bola.p) < 3.5;
      const quem =
        vai?.time === this.time && !vai.goleiro
          ? vai
          : comEle && !dono.goleiro
            ? dono
            : g.cabeca.maisRapido(this.time);
      if (quem) por(quem.i);
      return;
    }
    const atual = this.jogador(this.cursor);
    if (pediu) {
      // Cada toque no botão passa para o próximo mais perto da bola.
      if (g.t - this.trocouEm > 1.6) this.vistos = [];
      this.vistos.push(this.cursor);
      const outro = this.maisPerto(this.vistos);
      if (outro) por(outro.i);
      else this.vistos = [];
      this.trocouEm = g.t;
      return;
    }
    const dono = g.jogadores[g.ultimo];
    const mudou = !!dono && dono.time !== this.time && dono.i !== this.donoVisto;
    if (dono) this.donoVisto = dono.i;
    const perto = this.maisPerto([]);
    if (!perto || perto === atual) return;
    const longe = atual ? dist(atual.corpo, this.ondeVai()) : 99;
    const folga = longe - dist(perto.corpo, this.ondeVai());
    // Sozinho ele só troca quando a bola foi para longe de quem a pessoa tinha na mão.
    if (!atual || (g.t - this.trocouEm > 1.5 && longe > 9 && folga > (mudou ? 4 : 9))) por(perto.i);
  }

  private ondeVai(): V2 {
    const g = this.jogo;
    const vai = g.jogadores[g.destinatario];
    return vai ? g.chegada[vai.i]!.p : g.bola.p;
  }
  private maisPerto(menos: readonly number[]): Jogador3 | null {
    const g = this.jogo;
    const onde = this.ondeVai();
    const gol = { x: -g.ataca[this.time] * 52.5, y: 0 };
    const nota = (j: Jogador3) =>
      dist(j.corpo, onde) + (dist(j.corpo, gol) > dist(onde, gol) + 1 ? 4 : 0);
    return (
      g
        .doTime(this.time)
        .filter((j) => !j.goleiro && !j.corpo.deitado && !menos.includes(j.i))
        .sort((a, b) => nota(a) - nota(b))[0] ?? null
    );
  }

  // ---------- o que a cabeça dos outros pergunta

  /** Sem a bola, com a alavanca: anda para onde ela manda. Devolve `false` se a máquina é que decide. */
  andarSemBola(j: Jogador3): boolean {
    const a = this.alavanca;
    if (j.i !== this.cursor || !a || this.cercando) return false;
    const c = j.corpo;
    const v = c.fisico.maxima * (this.apertado("correr") ? 1 : 0.62 * a.forca);
    const f = doRumo(a.rumo);
    c.quer = { x: f.x * v, y: f.y * v };
    const b = this.jogo.bola.p;
    c.olhar = v < 4.6 ? rumoDe(b.x - c.x, b.y - c.y) : null;
    return true;
  }
  /** A alavanca está sendo usada. */
  get conduzindo(): boolean {
    return this.alavanca !== null;
  }
  /** Passe curto sem a bola: cerca quem está com ela. */
  get cercando(): boolean {
    return this.apertado("passe") && !this.temABola();
  }
  /** Chute sem a bola: os companheiros apertam junto. */
  get pressionando(): boolean {
    return this.apertado("chute") && !this.temABola();
  }
  /** Profundidade sem a bola: o goleiro sai nela. */
  get goleiroSai(): boolean {
    return this.apertado("fundo") && !this.temABola();
  }
}
