/**
 * Um dos times na mão da pessoa: o cursor diz quem ela comanda, a alavanca diz para onde, e cada botão vira
 * uma ordem para o corpo (`Ordem`). Os outros dez continuam pensando por conta própria.
 *
 * Os botões são os do PES 2013 (tipo 1): passe curto / cercar, passe longo / carrinho, chute / pressão dos
 * colegas, em profundidade / sair com o goleiro, correr, trocar de jogador, controles especiais e passe
 * manual. A alavanca da direita joga a bola na frente (com ela) ou escolhe o jogador daquele lado (sem ela).
 *
 * Três regras valem sempre:
 * - a ordem dada sai: o passe e o chute não se perdem porque o pé não encaixou;
 * - com a bola, ninguém do time faz nada que a pessoa não pediu: quem está com ela é quem ela comanda, e isso
 *   inclui o goleiro e quem bate as bolas paradas;
 * - sem a bola, trocar leva a quem está mais perto dela; de novo, ao segundo; e volta ao primeiro.
 *
 * O jogo continua determinístico: o que entra é um comando por passo, guardado quando muda. A mesma semente
 * com os mesmos comandos dá a mesma partida, e é assim que uma partida jogada é revista lance a lance.
 */
import { PASSO } from "./bola";
import type { JeitoDoChute, Jogador3, Jogo3D, Lado, Ordem } from "./jogo3d";
import { dist, doRumo, limita, rumoDe, volta, type V2 } from "./vetor";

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
  /** A alavanca da direita. */
  dx?: number;
  dy?: number;
  botoes: ReadonlySet<BotaoDoControle> | readonly BotaoDoControle[];
}

/** O comando que mudou: [passo, x de -100 a 100, y, botões em bits, x e y da alavanca da direita]. */
export type RegistroDoControle =
  | readonly [number, number, number, number]
  | readonly [number, number, number, number, number, number];

/** Quanto tempo segurando o botão enche a barra de força (s). */
const ENCHE = 0.8;
/** A ordem que não saiu neste tempo, com a bola no pé, é esquecida (s). */
const ESQUECE = 1.5;
/** Com a bola ainda a caminho, a ordem espera por ela (s). */
const ESPERA_A_BOLA = 3.5;
/** Abaixo disto a alavanca está solta. */
const SOLTA = 0.25;
/** Dois toques no botão de correr dentro deste tempo jogam a bola na frente (s). */
const DOIS_TOQUES = 0.32;
/** O juiz espera a cobrança até aqui; depois a máquina bate (s). */
const PACIENCIA = 14;
/** Com a bola nas mãos do goleiro, a máquina repõe antes dos oito segundos. */
const PACIENCIA_COM_A_MAO = 6.5;

const DE_CHUTAR: readonly BotaoDoControle[] = ["passe", "longo", "chute", "fundo"];
const bit = (b: BotaoDoControle) => 1 << BOTOES.indexOf(b);
const NADA = [0, 0, 0, 0, 0] as const;

export class Controle {
  /** Quem a pessoa comanda agora (-1: ninguém). */
  cursor = -1;
  readonly registro: RegistroDoControle[] = [];
  private x = 0;
  private y = 0;
  private bits = 0;
  private dx = 0;
  private dy = 0;
  private proximo: readonly [number, number, number, number, number] = NADA;
  private carrega: {
    botao: BotaoDoControle;
    desde: number;
    jeito?: JeitoDoChute | undefined;
  } | null = null;
  private pendente: { ordem: Ordem; em: number; de: number; noPeEm: number } | null = null;
  private trocouEm = -9;
  private correuEm = -9;
  private donoVisto = -1;
  private lido = 0;
  /** Na bola parada: a cobrança de que se trata e onde a pessoa deixou cada um. */
  private parada: unknown = null;
  private readonly postos = new Map<number, V2>();

  constructor(
    private readonly jogo: Jogo3D,
    readonly time: Lado,
    /** Uma partida já jogada: os comandos saem daqui. */
    private readonly gravado: readonly RegistroDoControle[] | null = null,
  ) {}

  /** O que a pessoa está fazendo agora; vale a partir do próximo passo. */
  mandar(c: ComandoDoControle) {
    let bits = 0;
    for (const b of c.botoes) bits |= bit(b);
    const cem = (x = 0) => Math.round(limita(x, -1, 1) * 100);
    this.proximo = [cem(c.x), cem(c.y), bits, cem(c.dx), cem(c.dy)];
  }

  apertado(b: BotaoDoControle): boolean {
    return (this.bits & bit(b)) !== 0;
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
  /** Há quanto tempo a ordem espera com a bola já no pé (s). */
  get esperando(): number {
    const p = this.pendente;
    return p && p.noPeEm >= 0 ? this.jogo.t - p.noPeEm : 0;
  }

  /** No começo de cada passo: lê o comando, escolhe o jogador e transforma os botões em ordens. */
  passo() {
    const g = this.jogo;
    const antes = this.bits;
    const torta = Math.hypot(this.dx, this.dy) > 55;
    if (this.gravado) {
      for (let r = this.gravado[this.lido]; r && r[0] <= g.passo; r = this.gravado[++this.lido])
        [, this.x, this.y, this.bits, this.dx = 0, this.dy = 0] = r;
    } else {
      const [x, y, bits, dx, dy] = this.proximo;
      if (x !== this.x || y !== this.y || bits !== this.bits || dx !== this.dx || dy !== this.dy) {
        [this.x, this.y, this.bits, this.dx, this.dy] = [x, y, bits, dx, dy];
        this.registro.push([g.passo, x, y, bits, dx, dy]);
      }
    }
    const apertou = (b: BotaoDoControle) => this.apertado(b) && !(antes & bit(b));
    // A alavanca da direita vale no instante em que é empurrada.
    const toque =
      !torta && Math.hypot(this.dx, this.dy) > 55 ? { rumo: rumoDe(this.dx, this.dy) } : null;
    this.verParada();
    this.escolher(apertou("troca"), toque);
    const nossa = this.temABola();
    const batendo = DE_CHUTAR.some(apertou);
    // Ajeitava um companheiro na bola parada e apertou o passe: volta para quem bate.
    const { parada } = g.arbitro;
    if (batendo && parada?.time === this.time && parada.cobrador !== this.cursor)
      this.por(parada.cobrador);
    const j = this.jogador(this.cursor);
    if (j && apertou("longo") && !nossa && g.arbitro.fase === "jogo") g.darCarrinho(j);
    this.adiantar(j, apertou("correr"), toque);
    this.carregar(apertou, nossa);
    this.verPendente(j);
    for (const q of g.doTime(this.time)) if (q.i !== this.cursor) q.ordem = null;
    if (j) j.ordem = this.pendente?.ordem ?? this.conducao(j);
    // Desistiu do superchute, ou perdeu a bola armando: a perna abaixa.
    for (const q of g.doTime(this.time))
      if (q.ordem?.tipo !== "chutar" || q.ordem.jeito !== "super") q.armaEm = -9;
  }

  /** A nossa bola (no pé, a caminho, ou parada para a gente cobrar). */
  private temABola(): boolean {
    const g = this.jogo;
    const { parada } = g.arbitro;
    return parada ? parada.time === this.time : g.posse === this.time;
  }

  /** A ordem já saiu, passou da hora ou a bola foi para outro: acabou. */
  private verPendente(j: Jogador3 | undefined) {
    const g = this.jogo;
    const p = this.pendente;
    if (!p) return;
    const noPe = !!j && dist(j.corpo, g.bola.p) < 1.6;
    if (noPe && p.noPeEm < 0) p.noPeEm = g.t;
    const passou =
      g.arbitro.fase === "parada"
        ? false
        : p.noPeEm >= 0
          ? g.t - p.noPeEm > ESQUECE
          : g.t - p.em > ESPERA_A_BOLA;
    const saiu = !!j && !j.ordem && g.t - p.em > PASSO;
    if (passou || saiu || p.de !== this.cursor || !this.temABola()) this.pendente = null;
  }

  /** Dois toques no correr, ou a alavanca da direita: a bola vai na frente e ele arranca. */
  private adiantar(j: Jogador3 | undefined, correu: boolean, toque: { rumo: number } | null) {
    const g = this.jogo;
    const duplo = correu && g.t - this.correuEm < DOIS_TOQUES;
    if (correu) this.correuEm = duplo ? -9 : g.t;
    if (!j || !(duplo || toque) || g.arbitro.fase !== "jogo" || g.naMao >= 0) return;
    if (g.posse !== this.time || g.ultimo !== j.i || dist(j.corpo, g.bola.p) > 1.8) return;
    const rumo = toque?.rumo ?? this.alavanca?.rumo ?? j.corpo.frente;
    this.pendente = { ordem: { tipo: "adiantar", rumo }, em: g.t, de: j.i, noPeEm: g.t };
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
    // Os botões do jeito valem se apertados em qualquer momento enquanto a barra enche.
    c.jeito = this.jeitoDoChute ?? c.jeito;
    if (this.apertado(c.botao) && forca < 1) return;
    this.carrega = null;
    const j = this.jogador(this.cursor);
    if (!j) return;
    const a = this.alavanca;
    const rumo = a?.rumo ?? j.corpo.frente;
    const ordem: Ordem =
      c.botao === "chute"
        ? {
            tipo: "chutar",
            forca,
            lado: a && Math.abs(this.y) > 35 ? Math.sign(this.y) : 0,
            ...(c.jeito && { jeito: c.jeito }),
          }
        : {
            tipo: "passar",
            rumo,
            forca,
            alto: c.botao === "longo",
            frente: c.botao === "fundo",
            manual: this.apertado("manual"),
          };
    this.pendente = { ordem, em: g.t, de: j.i, noPeEm: -1 };
  }

  /** L1 e R1 juntos: superchute. Só L1: cavadinha. Só R2 (especial): colocado. */
  private get jeitoDoChute(): JeitoDoChute | undefined {
    if (this.apertado("troca")) return this.apertado("correr") ? "super" : "cavado";
    return this.apertado("especial") ? "colocado" : undefined;
  }

  /** Sem botão de chutar, a alavanca leva a bola; solta, ele para com ela no pé. */
  private conducao(j: Jogador3): Ordem {
    const a = this.alavanca;
    const c = j.corpo;
    if (!a) return { tipo: "correr", rumo: c.frente, rapidez: 0.2 };
    const maxima = c.fisico.maxima * (0.8 + 0.2 * limita(j.notas.tecnica, 0, 1) ** 2);
    const rapidez = this.apertado("especial")
      ? 2.6
      : this.apertado("correr")
        ? maxima
        : 0.68 * maxima * a.forca;
    return { tipo: "correr", rumo: a.rumo, rapidez: Math.max(1.4, rapidez) };
  }

  // ---------- quem está na mão da pessoa

  private por(i: number) {
    if (i === this.cursor) return;
    const velho = this.jogo.jogadores[this.cursor];
    if (velho) velho.ordem = null;
    this.cursor = i;
  }

  private escolher(pediu: boolean, toque: { rumo: number } | null) {
    const g = this.jogo;
    const { parada, fase } = g.arbitro;
    const atual = this.jogador(this.cursor);
    if (parada) {
      if (g.arbitro.disputa) {
        // Nos pênaltis ela é quem bate, ou o goleiro.
        const gol = g.goleiroDe(this.time);
        this.por(parada.time === this.time ? parada.cobrador : (gol?.i ?? -1));
        return;
      }
      if (parada.tipo === "penalti") {
        const gol = g.goleiroDe(this.time);
        if (!atual || !(pediu || toque))
          if (parada.time === this.time) this.por(parada.cobrador);
          else if (gol) this.por(gol.i);
        return;
      }
      // (Armando o superchute da falta, o L1 não troca ninguém.)
      if ((pediu && !this.apertado("correr")) || toque) this.trocar(toque);
      else if (!atual || (atual.goleiro && parada.cobrador !== atual.i))
        this.por(parada.time === this.time ? parada.cobrador : (this.maisPertos()[0]?.i ?? -1));
      return;
    }
    if (fase !== "jogo") return;
    const gk = g.goleiroDe(this.time);
    if (gk && g.naMao === gk.i) return this.por(gk.i);
    if (g.posse === this.time) {
      // Com a bola, o cursor é de quem está com ela, ou de quem vai receber: o goleiro também.
      this.donoVisto = -1;
      // (Quem conduz depois de um passe já não está passando para ninguém.)
      const vai = g.ultimoToque === "toque" ? undefined : this.jogador(g.destinatario);
      const dono = this.jogador(g.ultimo);
      const perto = dono && dist(dono.corpo, g.bola.p);
      const comEle =
        dono?.time === this.time && perto !== undefined && perto < (g.foiNaFrente(dono) ? 12 : 3.5);
      const quem = vai?.time === this.time ? vai : comEle ? dono : g.cabeca.maisRapido(this.time);
      if (quem) this.por(quem.i);
      return;
    }
    if (pediu || toque) return this.trocar(toque);
    if (!atual || atual.goleiro) {
      const perto = this.maisPertos()[0];
      if (perto) this.por(perto.i);
      return;
    }
    // Um companheiro vai roubar (ou pegar) a bola: ela passa a ser dele antes do toque.
    const deles = g.cabeca.maisRapido(this.time ? 0 : 1);
    const nosso = g.cabeca.maisRapido(this.time);
    if (nosso && nosso !== atual) {
      const t = g.chegada[nosso.i]!.t;
      const solta = g.ultimo < 0 || dist(g.jogadores[g.ultimo]!.corpo, g.bola.p) > 2;
      if (solta && t < 0.3 && t < (deles ? g.chegada[deles.i]!.t : 9) - 0.05)
        if (t < g.chegada[atual.i]!.t - 0.1) return this.por(nosso.i);
    }
    // Perdemos a bola, ou ela foi para longe de quem a pessoa tinha na mão: vai para o mais perto.
    const dono = g.jogadores[g.ultimo];
    const mudou = !!dono && dono.time !== this.time && dono.i !== this.donoVisto;
    const perdemos = mudou && this.donoVisto === -1;
    if (dono) this.donoVisto = dono.i;
    if (!mudou || g.t - this.trocouEm < 1.2) return;
    const perto = this.maisPertos()[0];
    if (!perto || perto === atual) return;
    const folga = dist(atual.corpo, g.bola.p) - dist(perto.corpo, g.bola.p);
    if (perdemos || folga > 6) this.por(perto.i);
  }

  /** O botão: o mais perto da bola, depois o segundo, e de volta ao primeiro. A alavanca: quem está naquele lado. */
  private trocar(toque: { rumo: number } | null) {
    this.trocouEm = this.jogo.t;
    const fila = this.maisPertos();
    const atual = this.jogador(this.cursor);
    if (toque && atual) {
      let menor = Infinity;
      let quem: Jogador3 | null = null;
      for (const j of fila) {
        if (j === atual) continue;
        const dx = j.corpo.x - atual.corpo.x;
        const dy = j.corpo.y - atual.corpo.y;
        const torto = Math.abs(volta(rumoDe(dx, dy) - toque.rumo));
        if (torto > 1.1) continue;
        const nota = Math.hypot(dx, dy) * (1 + 1.6 * torto * torto);
        if (nota < menor) {
          menor = nota;
          quem = j;
        }
      }
      if (quem) this.por(quem.i);
      return;
    }
    const [primeiro, segundo] = fila;
    const vai = primeiro && primeiro.i === this.cursor ? segundo : primeiro;
    if (vai) this.por(vai.i);
  }

  /** Os nossos de linha, do mais perto da bola para o mais longe. */
  private maisPertos(): Jogador3[] {
    const g = this.jogo;
    // Lançamento no ar: conta de onde ela vai cair, não de onde está passando.
    const vai = g.jogadores[g.destinatario];
    const la = vai && g.chegada[vai.i]!.p;
    const onde = la && dist(la, g.bola.p) > 14 ? la : g.bola.p;
    return g
      .doTime(this.time)
      .filter((j) => !j.goleiro && j.ativo && !j.fora && !j.expulso && !j.corpo.deitado)
      .sort((a, b) => dist(a.corpo, onde) - dist(b.corpo, onde));
  }

  // ---------- a bola parada

  private verParada() {
    const { parada } = this.jogo.arbitro;
    // Cobrança nova, ou a cena cortou e todo mundo foi para o lugar: esquece onde tinha deixado cada um.
    const chave = parada && (parada.arrumada ? parada : parada.ponto);
    if (chave === this.parada) return;
    this.parada = chave;
    this.postos.clear();
    this.carrega = null;
    this.pendente = null;
    if (parada && !parada.arrumada) this.cursor = -1;
  }

  /** É a pessoa quem bate esta cobrança? Enquanto ela não bate, o juiz espera (até certo ponto). */
  bate(j: Jogador3): boolean {
    const { parada } = this.jogo.arbitro;
    return (
      j.time === this.time &&
      parada?.cobrador === j.i &&
      parada.apito !== null &&
      this.jogo.t - parada.apito < PACIENCIA
    );
  }
  /** A cobrança que ela pediu, se já pediu. */
  get cobranca(): Ordem | null {
    return this.pendente?.de === this.cursor ? this.pendente.ordem : null;
  }
  /** Para que lado quem bate está mirando (rad), ou `null` com a alavanca solta. */
  get mira(): number | null {
    return this.alavanca?.rumo ?? null;
  }
  /** O lado do pênalti, para quem bate e para quem defende: -1, 0 ou 1 (o sinal do y no campo). */
  get canto(): number {
    return Math.abs(this.y) > 35 ? Math.sign(this.y) : 0;
  }

  /**
   * Com o jogo parado, quem está na mão da pessoa anda livre, dentro do que a regra deixa, e fica onde ela o
   * deixou. Devolve `false` se a máquina é que arruma este jogador.
   */
  naParada(j: Jogador3): boolean {
    const g = this.jogo;
    const { parada, disputa } = g.arbitro;
    if (!parada || disputa || j.time !== this.time || j.goleiro || parada.cobrador === j.i)
      return false;
    const c = j.corpo;
    const a = j.i === this.cursor ? this.alavanca : null;
    if (!a) {
      const posto = this.postos.get(j.i);
      if (!posto) return false;
      const la = g.arbitro.respeitar(j, posto, 0.3);
      if (dist(c, la) < 0.5) c.parar(g.bola.p);
      else c.irPara(la, 0.5, g.bola.p);
      return true;
    }
    const f = doRumo(a.rumo);
    const v = c.fisico.maxima * (this.apertado("correr") ? 1 : 0.62 * a.forca);
    // Um palmo à frente, pela regra: na beirada da distância ele escorrega por ela em vez de travar.
    const alvo = { x: c.x + f.x * 1.2, y: c.y + f.y * 1.2 };
    const pode = g.arbitro.respeitar(j, alvo, 0.3);
    const dx = pode.x - c.x;
    const dy = pode.y - c.y;
    const n = Math.hypot(dx, dy);
    const k = n > 0.1 ? Math.min(v, n * 4) / n : 0;
    c.quer = { x: dx * k, y: dy * k };
    c.olhar = v < 4.6 ? rumoDe(g.bola.p.x - c.x, g.bola.p.y - c.y) : null;
    this.postos.set(j.i, { x: c.x, y: c.y });
    return true;
  }

  // ---------- o goleiro com a bola nas mãos

  /** Devolve `false` quando a pessoa demorou demais e a máquina repõe. */
  comAMao(j: Jogador3): boolean {
    const g = this.jogo;
    if (j.i !== this.cursor || g.t - g.maosDesde > PACIENCIA_COM_A_MAO) return false;
    const c = j.corpo;
    const p = this.pendente;
    if (p && g.t - g.maosDesde > 0.35) {
      const { ordem } = p;
      if (ordem.tipo === "passar" && ordem.frente) {
        // No chão: daqui em diante ele joga com o pé.
        g.porNoChao(j);
        this.pendente = null;
        return true;
      }
      const chutao = ordem.tipo === "chutar" || (ordem.tipo === "passar" && !!ordem.alto);
      const i = g.cabeca.obedecer(
        j,
        ordem.tipo === "passar"
          ? { ...ordem, alto: true }
          : { tipo: "passar", rumo: this.alavanca?.rumo ?? c.frente, alto: true, forca: 1 },
      );
      if (i?.tipo === "passe" && g.arremessar(j, i, chutao)) this.pendente = null;
      else if (i?.tipo === "passe") c.parar(i.ponto);
      return true;
    }
    const a = this.alavanca;
    if (!a) {
      c.parar({ x: 0, y: c.y * 0.5 });
      return true;
    }
    const f = doRumo(a.rumo);
    const s = g.ataca[j.time];
    // Não sai da área com ela na mão.
    const x = limita((c.x + f.x) * s, -51.5, -37) * s;
    const y = limita(c.y + f.y, -19, 19);
    const n = Math.hypot(x - c.x, y - c.y);
    const v = n > 0.1 ? 4 / n : 0;
    c.quer = { x: (x - c.x) * v, y: (y - c.y) * v };
    c.olhar = null;
    return true;
  }

  // ---------- o que a cabeça dos outros pergunta

  /** Sem a bola, com a alavanca: anda para onde ela manda. Devolve `false` se a máquina é que decide. */
  andarSemBola(j: Jogador3): boolean {
    const a = this.alavanca;
    if (j.i !== this.cursor || !a || this.cercando) return false;
    const c = j.corpo;
    const v = c.fisico.maxima * (this.apertado("correr") ? 1 : 0.66 * a.forca);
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
