/**
 * Não é a partida do jogo (essa é a do motor em tempo real, mostrada pelo `interprete.ts`): fica como
 * base do modo em que o técnico joga com o controle, conteúdo extra para depois do lançamento.
 *
 * O teste da partida em 3D: ataque contra defesa num gol, tudo pela CPU. Cada jogador decide sozinho
 * (o que ele vê, o que sabe fazer) e o corpo tenta executar. Quem resolve o lance é o contato: o pé
 * chegou na bola antes do outro ou não chegou. Mesma semente, mesmo jogo.
 */
import { Rng } from "../rng";
import { Bola, forcaDoPasse, LINHA, mirar, PASSO, RAIO, TRAVE, TRAVESSAO } from "./bola";
import { clipesDoTipo, type Clipe } from "./clipes";
import { Corpo, type JeitoDeTocar } from "./corpo";
import { MAO_DIREITA, MAO_ESQUERDA, PE_DIREITO, PE_ESQUERDO } from "./esqueleto";
import { dist, doRumo, gira, limita, mistura, rumoDe, volta, type V2, type V3 } from "./vetor";

/** Notas de 0 a 100, como na ficha do jogador. */
export interface Notas {
  velocidade: number;
  agilidade: number;
  tecnica: number;
  passe: number;
  chute: number;
  visao: number;
  desarme: number;
  posicao: number;
  reflexo: number;
}
export type Papel = "goleiro" | "zagueiro" | "lateral" | "volante" | "meia" | "ponta" | "atacante";
export interface Atleta {
  nome: string;
  numero: number;
  papel: Papel;
  altura: number;
  notas: Notas;
}

type Intencao =
  | { tipo: "chute"; alvo: V3 }
  | { tipo: "passe"; para: number; ponto: V2; alto: boolean; cruza: boolean }
  | { tipo: "conduzir"; rumo: number; rapidez: number }
  | { tipo: "afastar"; rumo: number };

export interface Jogador {
  i: number;
  /** 0 ataca o gol, 1 defende. */
  time: 0 | 1;
  atleta: Atleta;
  corpo: Corpo;
  /** Lugar dele no desenho do time. */
  base: V2;
  intencao: Intencao | null;
  decideEm: number;
  /** Só tenta tocar na bola depois disto (se recupera de um erro). */
  prontoEm: number;
  /** Quem ele marca. */
  marca: number;
  /** Deslocamento sem a bola. */
  destino: V2;
  infiltra: number;
  caidoAte: number;
  jaFezFalta: boolean;
}

export type TipoDeEvento3D =
  | "saida"
  | "passe"
  | "cruzamento"
  | "chute"
  | "cabeceio"
  | "desarme"
  | "carrinho"
  | "falta"
  | "trave"
  | "defesa"
  | "agarrou"
  | "gol"
  | "fora"
  | "afastou"
  | "bloqueio"
  | "toque";
export interface Evento3D {
  t: number;
  tipo: TipoDeEvento3D;
  jogador: number;
  outro?: number;
}

const GOL: V2 = { x: LINHA, y: 0 };
const nota = (n: number) => limita((n - 40) / 59, 0, 1);

/** Quanto vale estar com a bola num ponto (0 a 1): cresce chegando perto e de frente para o gol. */
function perigo(p: V2): number {
  const d = Math.hypot(LINHA - p.x, p.y);
  const lado = Math.abs(Math.atan2(p.y, Math.max(0.5, LINHA - p.x)));
  return 0.42 * Math.exp(-d / 13) * (1 - 0.5 * limita((lado - 0.5) / 1.1, 0, 1)) + 0.012;
}

/** A chance de um chute dali entrar, sem contar quem está na frente. */
function chanceDeGol(p: V2): number {
  const d = Math.hypot(LINHA - p.x, p.y);
  const x = Math.max(0.3, LINHA - p.x);
  const abre = Math.atan2(TRAVE - p.y, x) - Math.atan2(-TRAVE - p.y, x);
  return limita(0.95 * Math.exp(-d / 11.5) * Math.min(1, abre / 0.55), 0, 0.85);
}

export class Partida3D {
  readonly bola = new Bola();
  readonly jogadores: Jogador[] = [];
  readonly eventos: Evento3D[] = [];
  t = 0;
  passo = 0;
  /** Último a tocar na bola. */
  ultimo = -1;
  ultimoEm = -1;
  /** Para quem vai o passe. */
  destinatario = -1;
  estado: "jogo" | "gol" | "fora" | "falta" | "agarrou" | "afastou" = "jogo";
  estadoEm = 0;
  autorDoGol = -1;
  lance = 0;
  lanceEm = 0;
  gols = 0;
  /** O goleiro está com a bola nas mãos. */
  naMao = -1;
  private readonly rng: Rng;
  private chuteEm = -1;
  private readonly chegada: { t: number; p: V3 }[] = [];

  constructor(
    readonly semente: string,
    ataque: readonly Atleta[],
    defesa: readonly Atleta[],
  ) {
    this.rng = new Rng(`futebol3d-${semente}`);
    [ataque, defesa].forEach((time, k) =>
      time.forEach((atleta) => {
        const n = atleta.notas;
        this.jogadores.push({
          i: this.jogadores.length,
          time: k as 0 | 1,
          atleta,
          corpo: new Corpo({
            maxima: 6.9 + 2.3 * nota(n.velocidade),
            agil: nota(n.agilidade),
            altura: atleta.altura,
          }),
          base: { x: 0, y: 0 },
          intencao: null,
          decideEm: 0,
          prontoEm: 0,
          marca: -1,
          destino: { x: 0, y: 0 },
          infiltra: 0,
          caidoAte: 0,
          jaFezFalta: false,
        });
      }),
    );
    this.novoLance();
  }

  private evento(tipo: TipoDeEvento3D, jogador: number, outro?: number) {
    this.eventos.push({ t: this.t, tipo, jogador, ...(outro === undefined ? {} : { outro }) });
  }

  private readonly doTime = (time: 0 | 1) => this.jogadores.filter((j) => j.time === time);
  private get goleiro(): Jogador {
    return this.jogadores.find((j) => j.atleta.papel === "goleiro")!;
  }

  // ---------- começo de cada lance

  novoLance() {
    const r = this.rng;
    const tipo = this.lance % 4;
    const lado = r.chance(0.5) ? 1 : -1;
    const ataque = this.doTime(0);
    const defesa = this.doTime(1).filter((j) => j.atleta.papel !== "goleiro");
    // meia, meia, ponta, ponta, atacante, meia-atacante.
    const x0 = [14, 27, 6, 20][tipo]!;
    const lugares: V2[] = [
      { x: x0, y: 5 * lado },
      { x: x0 + 3, y: -9 * lado },
      { x: x0 + 12, y: 25 * lado },
      { x: x0 + 11, y: -24 * lado },
      { x: x0 + 17, y: 3 * lado },
      { x: x0 + 9, y: -2 * lado },
    ];
    ataque.forEach((j, k) => {
      const p = lugares[k % lugares.length]!;
      j.base = { ...p };
      const x = Math.min(44, p.x + r.float(-1.2, 1.2));
      const y = p.y + r.float(-1.5, 1.5);
      j.corpo.colocar(x, y, rumoDe(1, 0));
      j.infiltra = 0;
    });
    const linha = Math.min(43, x0 + (tipo === 2 ? 17 : 20));
    const daDefesa: V2[] = [
      { x: linha, y: -5 },
      { x: linha, y: 5 },
      { x: linha - 1, y: -17 },
      { x: linha - 1, y: 17 },
      { x: linha - 8, y: 1 },
      { x: linha - 7, y: -9 * lado },
    ];
    defesa.forEach((j, k) => {
      const p = daDefesa[k % daDefesa.length]!;
      j.base = { ...p };
      j.corpo.colocar(p.x + r.float(-1, 1), p.y + r.float(-1.4, 1.4), rumoDe(-1, 0));
    });
    this.goleiro.corpo.colocar(LINHA - 2.2, 0, rumoDe(-1, 0));
    const comeca = tipo === 1 ? ataque[2]! : tipo === 3 ? ataque[1]! : ataque[0]!;
    const c = comeca.corpo;
    this.bola.p = { x: c.x + 0.9, y: c.y, z: RAIO };
    this.bola.tocar({ x: 1.6, y: 0, z: 0 });
    for (const j of this.jogadores) {
      j.intencao = null;
      j.decideEm = this.t + r.float(0, 0.1);
      j.prontoEm = 0;
      j.marca = -1;
      j.caidoAte = 0;
      j.jaFezFalta = false;
      j.destino = { ...j.base };
    }
    this.ultimo = comeca.i;
    this.ultimoEm = this.t;
    this.destinatario = -1;
    this.naMao = -1;
    this.chuteEm = -1;
    this.estado = "jogo";
    this.estadoEm = this.t;
    this.lanceEm = this.t;
    this.lance++;
    this.evento("saida", comeca.i);
  }

  private parar(estado: Partida3D["estado"]) {
    if (this.estado !== "jogo") return;
    this.estado = estado;
    this.estadoEm = this.t;
  }

  // ---------- o relógio

  avancar(segundos: number) {
    const n = Math.round(segundos / PASSO);
    for (let k = 0; k < n; k++) this.umPasso();
  }

  private umPasso() {
    this.t += PASSO;
    this.passo++;
    if (this.passo % 5 === 1) this.verChegadas();
    for (const j of this.jogadores) {
      if (this.estado !== "jogo") this.depoisDoLance(j);
      else if (j.atleta.papel === "goleiro") this.pensarGoleiro(j);
      else if (j.corpo.livre) {
        if (this.t >= j.decideEm) {
          j.decideEm = this.t + 0.09 + 0.05 * (1 - nota(j.atleta.notas.visao));
          this.pensar(j);
        }
        if ((this.passo + j.i) % 2 === 0) this.tentarTocar(j);
      }
      if (j.corpo.deitado && this.t > j.caidoAte) {
        if (j.caidoAte === 0) j.caidoAte = this.t + (this.naMao === j.i ? 0.7 : 0.25);
        else {
          j.caidoAte = 0;
          j.corpo.levantar(this.naMao === j.i);
        }
      }
    }
    for (const j of this.jogadores) {
      const tocou = j.corpo.andar();
      if (tocou) this.resolverToque(j);
      if (j.corpo.acao) this.verContato(j);
    }
    this.afastarCorpos();
    this.moverBola();
    if (this.estado !== "jogo" && this.t - this.estadoEm > this.espera()) this.novoLance();
    if (this.estado === "jogo" && this.t - this.lanceEm > 32) this.parar("afastou");
  }

  private espera(): number {
    return { jogo: 0, gol: 4.6, fora: 2, falta: 2.6, agarrou: 2.8, afastou: 1.6 }[this.estado];
  }

  // ---------- a bola

  private moverBola() {
    if (this.naMao >= 0) {
      const c = this.jogadores[this.naMao]!.corpo;
      const a = c.junta(MAO_ESQUERDA, 0, 0, -0.33);
      const b = c.junta(MAO_DIREITA, 0, 0, -0.33);
      const f = doRumo(c.frente);
      const perto = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.5;
      const alvo = perto
        ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }
        : { x: b.x + f.x * 0.05, y: b.y + f.y * 0.05, z: b.z };
      const p = this.bola.p;
      const k = 0.35;
      this.bola.p = {
        x: p.x + (alvo.x - p.x) * k,
        y: p.y + (alvo.y - p.y) * k,
        z: Math.max(RAIO, p.z + (alvo.z - p.z) * k),
      };
      this.bola.v = { x: 0, y: 0, z: 0 };
      this.bola.esquecer();
      return;
    }
    const antes = this.bola.p.x;
    const bateu = this.bola.andar();
    const { p, v } = this.bola;
    if (bateu === "trave") this.evento("trave", this.ultimo);
    this.baterNosCorpos();
    if (this.estado !== "jogo") return;
    if (antes <= LINHA + RAIO && p.x > LINHA + RAIO) {
      if (Math.abs(p.y) < TRAVE && p.z < TRAVESSAO) {
        this.gols++;
        this.autorDoGol = this.quemChutou();
        this.evento("gol", this.autorDoGol);
        this.parar("gol");
      } else {
        this.evento("fora", this.ultimo);
        this.parar("fora");
      }
    } else if (Math.abs(p.y) > 34.1) {
      this.evento("fora", this.ultimo);
      this.parar("fora");
    } else if (p.x < 3 && (v.x < 0 || p.x < 0) && this.jogadores[this.ultimo]!.time === 1) {
      this.evento("afastou", this.ultimo);
      this.parar("afastou");
    }
  }

  private quemChutou(): number {
    for (let k = this.eventos.length - 1; k >= 0; k--) {
      const e = this.eventos[k]!;
      if (e.tipo === "chute" || e.tipo === "cabeceio") return e.jogador;
      if (e.tipo === "saida") break;
    }
    return this.jogadores[this.ultimo]!.time === 0 ? this.ultimo : this.doTime(0)[0]!.i;
  }

  /** A bola que acerta alguém no caminho: canela, coxa, peito. */
  private baterNosCorpos() {
    const { p, v } = this.bola;
    const rapidez = Math.hypot(v.x, v.y);
    if (rapidez < 5 || p.x > LINHA + 0.1) return;
    for (const j of this.jogadores) {
      if (j.i === this.ultimo && this.t - this.ultimoEm < 0.45) continue;
      const c = j.corpo;
      if (c.deitado || (c.tocaEm >= 0 && c.faltaParaTocar < 0.12)) continue;
      if (p.z > j.atleta.altura - 0.12) continue;
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const d = Math.hypot(dx, dy);
      const raio = (p.z < 0.9 ? 0.2 : 0.25) + RAIO * 0.6;
      if (d > raio || dx * v.x + dy * v.y > 0) continue;
      const nx = d > 0 ? dx / d : 1;
      const ny = d > 0 ? dy / d : 0;
      const vn = v.x * nx + v.y * ny;
      const r = this.rng;
      this.bola.tocar({
        x: (v.x - 1.35 * vn * nx) * 0.55 + r.float(-1, 1),
        y: (v.y - 1.35 * vn * ny) * 0.55 + r.float(-1, 1),
        z: v.z * 0.4 + r.float(0, 2.4),
      });
      this.evento("bloqueio", j.i);
      this.tocou(j);
      return;
    }
  }

  private tocou(j: Jogador) {
    this.ultimo = j.i;
    this.ultimoEm = this.t;
    if (this.destinatario === j.i || this.jogadores[j.i]!.time === 1) this.destinatario = -1;
  }

  /** Quando e onde cada um alcança a bola primeiro. */
  private verChegadas() {
    for (const j of this.jogadores) {
      let r = { t: 9, p: this.bola.prever(2.5) };
      for (let t = 0; t <= 3; t += t < 1 ? 0.06 : 0.15) {
        const p = this.bola.prever(t);
        if (p.z > 1.05 && !(p.z < 1.95 && t > 0.3)) continue;
        if (p.x > LINHA + 0.2) break;
        if (j.corpo.tempoAte(p) <= t + 0.04) {
          r = { t, p };
          break;
        }
      }
      if (j.corpo.deitado) r = { t: r.t + 1.2, p: r.p };
      this.chegada[j.i] = r;
    }
  }

  private maisRapido(time: 0 | 1): Jogador {
    let m: Jogador | null = null;
    for (const j of this.doTime(time)) {
      if (j.atleta.papel === "goleiro") continue;
      // Quem recebe o passe, ou já está com ela, tem a preferência.
      const v =
        this.chegada[j.i]!.t -
        (j.i === this.destinatario ? 0.8 : 0) -
        (j.i === this.ultimo && dist(j.corpo, this.bola.p) < 2 ? 0.5 : 0);
      const a = m
        ? this.chegada[m.i]!.t -
          (m.i === this.destinatario ? 0.8 : 0) -
          (m.i === this.ultimo && dist(m.corpo, this.bola.p) < 2 ? 0.5 : 0)
        : Infinity;
      if (v < a) m = j;
    }
    return m!;
  }

  // ---------- a cabeça de quem joga na linha

  private pensar(j: Jogador) {
    if (j.time === 0) this.pensarAtaque(j);
    else this.pensarDefesa(j);
  }

  private pensarAtaque(j: Jogador) {
    const dono = this.maisRapido(0);
    if (dono === j) {
      const c = this.chegada[j.i]!;
      if (this.t - this.ultimoEm > 0.12 || this.ultimo !== j.i) this.decidir(j);
      this.irNaBola(j, c.p);
      return;
    }
    j.intencao = null;
    this.desmarcar(j, dono);
  }

  /** Corre para a bola já se ajeitando para o que vai fazer com ela. */
  private irNaBola(j: Jogador, p: V2) {
    const c = j.corpo;
    const b = this.bola;
    const d = dist(c, p);
    const parada = Math.hypot(b.v.x, b.v.y);
    const i = j.intencao;
    if (i?.tipo === "conduzir" && dist(c, b.p) < 2.6 && this.ultimo === j.i) {
      // Conduzindo: acompanha a bola na rapidez que escolheu.
      const alvo = b.prever(0.32);
      const dx = alvo.x - c.x;
      const dy = alvo.y - c.y;
      const n = Math.hypot(dx, dy) || 1;
      const v = limita(parada + (n - 0.7) * 2.6, 1.2, c.fisico.maxima * 0.97);
      c.quer = { x: (dx / n) * v, y: (dy / n) * v };
      c.olhar = null;
      return;
    }
    if (d < 1.2 && this.chegada[j.i]!.t > 0.45) c.irPara(p, 0.6, b.p);
    else c.irPara({ x: p.x + (p.x - c.x) * 0.3, y: p.y + (p.y - c.y) * 0.3 }, 1);
  }

  /** O que fazer com a bola: compara chutar, cada passe e cada caminho para conduzir. */
  private decidir(j: Jogador) {
    const r = this.rng;
    const n = j.atleta.notas;
    const p = this.chegada[j.i]!.p;
    const rivais = this.doTime(1);
    const pressao = this.pressao(p, 1);
    const erro = (1 - nota(n.visao)) * 0.3 + 0.05;
    const ruido = () => 1 + r.normal(0, erro);
    const tempoDeLance = this.t - this.lanceEm;
    let melhor: Intencao = { tipo: "conduzir", rumo: 0, rapidez: 4 };
    let valor = -1;
    const opcao = (v: number, i: Intencao) => {
      const u = v * ruido() * (j.intencao && j.intencao.tipo === i.tipo ? 1.12 : 1);
      if (u > valor) {
        valor = u;
        melhor = i;
      }
    };
    // Chutar.
    const d = dist(p, GOL);
    if (d < 31) {
      const tapado = rivais.reduce(
        (s, q) =>
          q.atleta.papel === "goleiro" ? s : s + this.naFrente(p, GOL, q.corpo, 0.55 + d * 0.012),
        0,
      );
      const ansia = 1.25 + limita((tempoDeLance - 9) / 12, 0, 0.8) + 0.4 * nota(n.chute);
      const v = chanceDeGol(p) * (0.55 + 0.75 * nota(n.chute)) * Math.exp(-0.75 * tapado) * ansia;
      opcao(v, { tipo: "chute", alvo: this.ondeChutar(p, j) });
    }
    // Passar. No começo do ataque vale girar a bola; perto do fim, só o que machuca.
    const toca = 0.02 * nota(n.visao) * limita(1 - tempoDeLance / 10, 0, 1);
    for (const m of this.doTime(0)) {
      if (m === j) continue;
      for (const ponto of this.pontosDePasse(p, m)) {
        const dp = dist(p, ponto);
        if (dp < 4.5 || dp > 42 || ponto.x > LINHA - 1 || Math.abs(ponto.y) > 32) continue;
        if (this.impedido(m, p)) continue;
        const cruza = p.x > 34 && Math.abs(p.y) > 12 && ponto.x > 38 && Math.abs(ponto.y) < 11;
        const rasteira = this.passaLimpo(p, ponto, false);
        const alta = dp > 13 ? this.passaLimpo(p, ponto, true) * 0.86 : 0;
        const alto = alta > rasteira + 0.12;
        const chega = Math.max(rasteira, alta);
        const livre = this.folga(ponto, m, dp / 15);
        const v =
          chega *
          (0.35 + 0.65 * livre) *
          (0.55 + 0.45 * nota(n.passe)) *
          (perigo(ponto) * 1.5 + (cruza ? 0.05 : 0) + 0.02 * pressao + toca) *
          (dp > 24 ? 0.8 : 1);
        opcao(v, { tipo: "passe", para: m.i, ponto, alto: alto || cruza, cruza });
      }
    }
    // Conduzir: procura o corredor mais livre na direção do gol.
    const aoGol = rumoDe(GOL.x - p.x, GOL.y - p.y);
    const frente = j.corpo.velocidade > 1.5 ? rumoDe(j.corpo.vx, j.corpo.vy) : j.corpo.frente;
    for (let k = -5; k <= 5; k++) {
      const rumo = aoGol + k * 0.32;
      const f = doRumo(rumo);
      const q = { x: p.x + f.x * 5, y: p.y + f.y * 5 };
      if (Math.abs(q.y) > 32.5 || q.x > LINHA - 1.5) continue;
      let espaco = 9;
      for (const o of rivais) {
        const dx = o.corpo.x + o.corpo.vx * 0.3 - p.x;
        const dy = o.corpo.y + o.corpo.vy * 0.3 - p.y;
        const ao = dx * f.x + dy * f.y;
        const lado = Math.abs(dx * f.y - dy * f.x);
        if (ao > -1 && ao < 10) espaco = Math.min(espaco, Math.max(0, ao) * 0.6 + lado * 1.5);
      }
      const vira = Math.abs(volta(rumo - frente));
      const mantem = limita(espaco / 5.5, 0.05, 1) * (0.6 + 0.4 * nota(n.tecnica));
      const v = perigo(q) * mantem * (1 - 0.13 * vira) * 1.02;
      opcao(v, {
        tipo: "conduzir",
        rumo,
        rapidez: mistura(3.4, j.corpo.fisico.maxima * 0.94, limita((espaco - 1.6) / 5, 0, 1)),
      });
    }
    j.intencao = melhor;
  }

  private ondeChutar(p: V2, j: Jogador): V3 {
    const g = this.goleiro.corpo;
    const r = this.rng;
    // O canto mais longe do goleiro, visto de quem chuta.
    const noGol = g.y + ((LINHA - g.x) / Math.max(1, g.x - p.x)) * (g.y - p.y);
    const lado = noGol > p.y * 0.04 + r.normal(0, 0.5) ? -1 : 1;
    const dentro = 0.5 + 0.5 * (1 - nota(j.atleta.notas.chute));
    return {
      x: LINHA,
      y: lado * (TRAVE - dentro),
      z: r.chance(0.55) ? r.float(0.2, 0.7) : r.float(1.2, 2.1),
    };
  }

  /** O pé do companheiro, o espaço na frente dele e o espaço nas costas da zaga. */
  private pontosDePasse(p: V2, m: Jogador): V2[] {
    const c = m.corpo;
    const t = limita(dist(p, c) / 16, 0.3, 1.6);
    const corre = { x: c.x + c.vx * t * 0.85, y: c.y + c.vy * t * 0.85 };
    const aoGol = Math.atan2(GOL.y * 0.4 + c.y * 0.6 - c.y, GOL.x - c.x);
    const espaco = {
      x: corre.x + Math.cos(aoGol) * 5,
      y: corre.y + Math.sin(aoGol) * 5,
    };
    return [corre, espaco];
  }

  private impedido(m: Jogador, bola: V2): boolean {
    const xs = this.doTime(1)
      .map((q) => q.corpo.x)
      .sort((a, b) => b - a);
    return m.corpo.x > Math.max(xs[1] ?? 0, bola.x) + 0.35;
  }

  private linhaDeImpedimento(): number {
    const xs = this.doTime(1)
      .map((q) => q.corpo.x)
      .sort((a, b) => b - a);
    return Math.max(xs[1] ?? 0, this.bola.p.x);
  }

  private pressao(p: V2, time: 0 | 1): number {
    let s = 0;
    for (const q of this.doTime(time))
      if (q.atleta.papel !== "goleiro") s += limita(1 - dist(q.corpo, p) / 4, 0, 1);
    return Math.min(1.5, s);
  }

  /** Quanto alguém tapa a linha de `a` a `b` (0 a 1). */
  private naFrente(a: V2, b: V2, q: V2, largura: number): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const n = Math.hypot(dx, dy) || 1;
    const ao = ((q.x - a.x) * dx + (q.y - a.y) * dy) / n;
    if (ao < 0.4 || ao > n) return 0;
    const lado = Math.abs((q.x - a.x) * dy - (q.y - a.y) * dx) / n;
    return limita(1.4 - lado / largura, 0, 1);
  }

  /** A chance de o passe não ser cortado. */
  private passaLimpo(a: V2, b: V2, alto: boolean): number {
    let pior = 1;
    const n = dist(a, b);
    for (const q of this.doTime(1)) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const ao = limita(((q.corpo.x - a.x) * dx + (q.corpo.y - a.y) * dy) / (n * n), 0, 1);
      if (alto && ao < 0.72) continue;
      const perto = { x: a.x + dx * ao, y: a.y + dy * ao };
      const tempo = (ao * n) / (alto ? 15 : 14);
      const sobra = dist(q.corpo, perto) - 0.95 - Math.max(0, tempo - 0.16) * 5.6;
      pior = Math.min(pior, limita(0.5 + sobra / 2.6, 0.03, 1));
    }
    return pior;
  }

  /** Quanto o companheiro chega antes dos rivais num ponto (0 a 1). */
  private folga(p: V2, m: Jogador, daquiA: number): number {
    const meu = Math.max(daquiA, m.corpo.tempoAte(p));
    let deles = 9;
    for (const q of this.doTime(1)) deles = Math.min(deles, q.corpo.tempoAte(p));
    return limita(0.5 + (deles - meu) / 1.1, 0, 1);
  }

  /** Sem a bola: procura onde dá para receber, sem ficar impedido. */
  private desmarcar(j: Jogador, dono: Jogador) {
    const r = this.rng;
    const b = this.bola.p;
    const linha = this.linhaDeImpedimento();
    const papel = j.atleta.papel;
    const avanca = limita(b.x - 14, 0, 26);
    const bx = { meia: 6, ponta: 18, atacante: 24 }[papel as "meia"] ?? 5;
    const base = {
      x: Math.min(linha - 0.5, 14 + bx * 0.75 + avanca * (papel === "meia" ? 0.72 : 0.9)),
      y:
        j.base.y *
        (papel === "ponta" && b.x > 34 && Math.sign(b.y) !== Math.sign(j.base.y) ? 0.42 : 1),
    };
    if (papel === "atacante") base.y = limita(b.y * 0.25 + j.base.y, -7, 7);
    // A corrida nas costas da zaga, quando quem está com a bola pode ver.
    if (this.t < j.infiltra) {
      j.corpo.irPara({ x: LINHA - 5, y: j.corpo.y * 0.75 }, 1);
      if (this.impedido(j, b) && this.ultimo === dono.i) j.infiltra = 0;
      return;
    }
    if (
      (papel === "atacante" || papel === "ponta") &&
      dist(dono.corpo, b) < 2 &&
      j.corpo.x < linha + 0.2 &&
      j.corpo.x > linha - 6 &&
      b.x < 43 &&
      r.chance(0.028 + 0.03 * nota(j.atleta.notas.visao))
    ) {
      j.infiltra = this.t + 1.7;
      return;
    }
    if (r.chance(0.25) || dist(j.destino, base) > 14) {
      let melhor = base;
      let nota2 = -9;
      for (let k = 0; k < 9; k++) {
        const q =
          k === 0
            ? base
            : {
                x: Math.min(linha - 0.4, base.x + r.float(-6, 6), LINHA - 5),
                y: limita(base.y + r.float(-7, 7), -31, 31),
              };
        let perto = 9;
        for (const o of this.doTime(1)) perto = Math.min(perto, dist(o.corpo, q));
        let amigo = 9;
        for (const o of this.doTime(0)) if (o !== j) amigo = Math.min(amigo, dist(o.corpo, q));
        const v =
          Math.min(perto, 6) * 0.35 +
          this.passaLimpo(b, q, false) * 1.7 +
          perigo(q) * 5 -
          dist(q, base) * 0.11 -
          Math.max(0, 7 - amigo) * 0.35 -
          dist(q, j.corpo) * 0.03;
        if (v > nota2) {
          nota2 = v;
          melhor = q;
        }
      }
      j.destino = melhor;
    }
    const falta = dist(j.corpo, j.destino);
    j.corpo.irPara(j.destino, falta > 7 ? 0.92 : falta > 3 ? 0.66 : 0.45, b);
    if (falta > 5) j.corpo.olhar = null;
  }

  // ---------- defesa

  private pensarDefesa(j: Jogador) {
    const b = this.bola;
    const deles = this.maisRapido(0);
    const nosso = this.maisRapido(1);
    const tDeles = this.chegada[deles.i]!.t;
    const minha = this.chegada[j.i]!;
    j.intencao = null;
    // Chega antes: vai nela e tira dali.
    if (nosso === j && ((minha.t < tDeles - 0.16 && !this.noPe(deles)) || this.donoLonge(deles))) {
      j.intencao = { tipo: "afastar", rumo: this.paraOndeAfastar(j) };
      this.irNaBola(j, minha.p);
      return;
    }
    const c = j.corpo;
    if (nosso === j) {
      // Aperta: fecha o caminho do gol e chega perto, sem se atirar.
      const alvo = deles.corpo;
      const aoGol = Math.atan2(GOL.y - alvo.y, GOL.x - alvo.x);
      const d = dist(c, alvo);
      const perigoso = perigo(alvo) > 0.12;
      const recuo = perigoso ? 0.75 : 1.5 - 0.5 * nota(j.atleta.notas.desarme);
      const p = {
        x: alvo.x + alvo.vx * 0.28 + Math.cos(aoGol) * recuo,
        y: alvo.y + alvo.vy * 0.28 + Math.sin(aoGol) * recuo,
      };
      c.irPara(p, d > 4 ? 1 : 0.88, b.p);
      if (d > 4.5) c.olhar = null;
      return;
    }
    // Os outros marcam: cada um pega o atacante mais perigoso que sobrou perto dele.
    if (j.marca < 0 || this.rng.chance(0.12)) this.distribuirMarcacao();
    const alvo = this.jogadores[j.marca];
    if (!alvo) {
      c.irPara({ x: Math.min(LINHA - 8, b.p.x + 9), y: b.p.y * 0.5 }, 0.7, b.p);
      return;
    }
    const m = alvo.corpo;
    const aoGol = Math.atan2(GOL.y - m.y, GOL.x - m.x);
    const aBola = Math.atan2(b.p.y - m.y, b.p.x - m.x);
    const longe = dist(m, b.p);
    const cola = limita(longe * 0.11, 0.9, 3.4) * (1.35 - 0.5 * nota(j.atleta.notas.posicao));
    const p = {
      x: m.x + m.vx * 0.35 + Math.cos(aoGol) * cola + Math.cos(aBola) * cola * 0.35,
      y: m.y + m.vy * 0.35 + Math.sin(aoGol) * cola + Math.sin(aBola) * cola * 0.35,
    };
    p.x = Math.min(p.x, LINHA - 3);
    const falta = c.irPara(p, dist(c, p) > 3 ? 1 : 0.75, b.p);
    if (falta > 4.5) c.olhar = null;
  }

  /** A bola está no pé de quem conduz: para tirar dali, só no bote. */
  private noPe(d: Jogador): boolean {
    return this.ultimo === d.i && dist(d.corpo, this.bola.p) < 1.7;
  }

  private donoLonge(d: Jogador): boolean {
    return this.ultimo === d.i && dist(d.corpo, this.bola.p) > 3;
  }

  private distribuirMarcacao() {
    const livres = this.doTime(1).filter((q) => q.atleta.papel !== "goleiro");
    const aperta = this.maisRapido(1);
    const dono = this.maisRapido(0);
    const alvos = this.doTime(0)
      .filter((q) => q !== dono)
      .sort((a, b) => perigo(b.corpo) - perigo(a.corpo));
    const resta = livres.filter((q) => q !== aperta);
    for (const q of livres) q.marca = -1;
    for (const a of alvos) {
      let m: Jogador | null = null;
      let menor = Infinity;
      for (const q of resta) {
        const custo = dist(q.corpo, { x: a.corpo.x + 2, y: a.corpo.y }) - (q.marca === a.i ? 2 : 0);
        if (custo < menor) {
          menor = custo;
          m = q;
        }
      }
      if (!m) break;
      m.marca = a.i;
      resta.splice(resta.indexOf(m), 1);
    }
  }

  private paraOndeAfastar(j: Jogador): number {
    // Para longe do gol e do atacante mais próximo.
    const y = j.corpo.y;
    return rumoDe(-1, limita(y / 14, -1, 1) + this.rng.float(-0.35, 0.35));
  }

  // ---------- o pé (ou a cabeça) na bola

  private tentarTocar(j: Jogador) {
    if (this.t < j.prontoEm) return;
    const b = this.bola;
    const c = j.corpo;
    if (dist(c, b.p) > 5.5) return;
    if (j.time === 1 && !j.intencao) {
      this.tentarBote(j);
      return;
    }
    const i = j.intencao;
    if (!i) return;
    if (this.ultimo === j.i && this.t - this.ultimoEm < 0.16) return;
    const tecnica = nota(j.atleta.notas.tecnica);
    const alcance = 0.42 + 0.22 * tecnica;
    const relativa = Math.hypot(b.v.x - c.vx, b.v.y - c.vy);
    const alta = b.prever(0.2).z > 0.45;
    let jeito: JeitoDeTocar | null;
    if (i.tipo === "chute") {
      const direcao = rumoDe(i.alvo.x - b.p.x, i.alvo.y - b.p.y);
      jeito = c.jeitoDeTocar(b, {
        tipos: ["chute"],
        direcao,
        alcance: alcance + 0.12,
        ritmos: [1, 1.2],
        altura: 0.34,
        // Bicicleta e peixinho, só perto do gol: de longe não assustam ninguém.
        filtro: (q) => q.toque!.z < 1.05 || dist(b.p, GOL) < 14,
      });
      if (b.prever(0.25).z > 1.2 && dist(b.p, GOL) < 14) {
        const cabeca = c.jeitoDeTocar(b, {
          tipos: ["chute", "passe"],
          direcao,
          alcance: 0.75,
          ritmos: [0.9, 1, 1.15],
          altura: 0.36,
          filtro: (q) => /header/.test(q.nome),
        });
        if (cabeca && (!jeito || cabeca.custo < jeito.custo)) jeito = cabeca;
      }
      if (jeito && jeito.saida !== null && Math.abs(volta(jeito.saida - direcao)) > 0.75)
        jeito = null;
      if (jeito && jeito.custo < 1.9) c.executar(jeito);
      else this.conduzirSePrecisar(j, direcao, 4.5, relativa, alta, alcance);
      return;
    }
    if (i.tipo === "passe") {
      const direcao = rumoDe(i.ponto.x - b.p.x, i.ponto.y - b.p.y);
      const d = dist(b.p, i.ponto);
      jeito = c.jeitoDeTocar(b, {
        tipos: i.alto && d > 15 ? ["lancamento", "passe"] : ["passe"],
        direcao,
        alcance,
        ritmos: [1, 1.25],
        altura: 0.3,
        filtro: (q) => q.toque!.z < 0.6 || (alta && /header/.test(q.nome) && d < 16),
      });
      if (jeito && jeito.saida !== null && Math.abs(volta(jeito.saida - direcao)) > 0.62)
        jeito = null;
      if (jeito && jeito.custo < 1.8) c.executar(jeito);
      else this.conduzirSePrecisar(j, direcao, 3.4, relativa, alta, alcance);
      return;
    }
    if (i.tipo === "afastar") {
      const perto = this.pressao(c, 0) > 0.25;
      jeito = c.jeitoDeTocar(b, {
        tipos: ["lancamento", "passe", "bote"],
        direcao: i.rumo,
        pesoDaDirecao: 0.6,
        alcance: alcance + 0.15,
        ritmos: [1, 1.25],
        altura: 0.36,
        esticado: perto,
      });
      if (
        jeito &&
        jeito.saida !== null &&
        Math.abs(volta(jeito.saida - i.rumo)) > 1.2 &&
        perto === false
      )
        jeito = null;
      if (jeito && jeito.custo < 2.1) c.executar(jeito);
      else this.conduzirSePrecisar(j, i.rumo, 3.6, relativa, alta, alcance);
      return;
    }
    this.conduzirSePrecisar(j, i.rumo, i.rapidez, relativa, alta, alcance);
  }

  /** Domina a bola que vem forte ou dá o próximo toque da condução. */
  private conduzirSePrecisar(
    j: Jogador,
    rumo: number,
    rapidez: number,
    relativa: number,
    alta: boolean,
    alcance: number,
  ) {
    const c = j.corpo;
    const b = this.bola;
    const f = doRumo(rumo);
    const depois = { x: f.x * rapidez, y: f.y * rapidez };
    const minha = this.ultimo === j.i;
    // Ela já está indo para onde ele quer, na frente dele: só corre.
    const vb = Math.hypot(b.v.x, b.v.y);
    if (
      minha &&
      vb > c.velocidade * 0.86 &&
      vb > 1.5 &&
      Math.abs(volta(rumoDe(b.v.x, b.v.y) - rumo)) < 0.3
    )
      return;
    const forte = relativa > 6.5 || alta;
    const jeito = c.jeitoDeTocar(b, {
      tipos: forte ? ["dominio"] : ["conducao", "dominio"],
      depois,
      alcance: alcance + (forte ? 0.12 : 0),
      ritmos: forte ? [0.9, 1, 1.15, 1.3] : [1, 1.15],
      altura: alta ? 0.32 : 0.26,
      esticado: !minha,
    });
    if (jeito && jeito.custo < 2.4) c.executar(jeito);
  }

  /** O bote: só vai quando a bola se descola do pé do outro (ou no desespero, de carrinho). */
  private tentarBote(j: Jogador) {
    const b = this.bola;
    const c = j.corpo;
    const deles = this.jogadores[this.ultimo]!;
    if (deles.time === 1) return;
    const d = dist(c, b.p);
    if (d > 4 || b.p.z > 0.6) return;
    const des = nota(j.atleta.notas.desarme);
    const r = this.rng;
    const dRival = dist(deles.corpo, b.p);
    const exposta = limita((dRival - 0.55) / 0.8, 0, 1);
    const agride = perigo(b.p) > 0.13 ? 1.7 : 1;
    if (d < 2.3 && r.chance((0.012 + 0.05 * exposta) * (0.55 + 0.75 * des) * agride)) {
      const jeito = c.jeitoDeTocar(b, {
        tipos: ["bote"],
        alcance: 0.4 + 0.3 * des,
        ritmos: [1, 1.2],
        filtro: (q) => q.toque!.z < 0.5,
        esticado: true,
      });
      if (jeito && jeito.custo < 2) {
        c.executar(jeito);
        return;
      }
    }
    const fugindo = deles.corpo.x > c.x - 0.5 && deles.corpo.velocidade > 5;
    if (d > 1.7 && d < 4 && r.chance(0.0035 * agride * (fugindo ? 5 : 1) * (0.7 + 0.6 * des))) {
      const jeito = c.jeitoDeTocar(b, {
        tipos: ["carrinho"],
        alcance: 0.5 + 0.35 * des,
        ritmos: [1, 1.15],
      });
      if (jeito && jeito.custo < 2.2) {
        c.executar(jeito);
        this.evento("carrinho", j.i, deles.i);
      }
    }
  }

  /** O instante do toque: a bola está mesmo onde o pé chegou? */
  private resolverToque(j: Jogador) {
    const c = j.corpo;
    const onde = c.pontoDoToque();
    const b = this.bola;
    if (!onde || this.naMao >= 0) return;
    const d = Math.hypot(b.p.x - onde.x, b.p.y - onde.y);
    const dz = Math.abs(b.p.z - onde.z);
    const tipo = c.clipe.tipo;
    if (tipo === "defesa") {
      this.defender(j, d, dz);
      return;
    }
    if (d > 0.42 || dz > 0.45 || this.estado === "falta") {
      // Errou o tempo: a bola não estava mais ali.
      j.prontoEm = this.t + 0.25;
      return;
    }
    const antes = this.jogadores[this.ultimo]!;
    const r = this.rng;
    const n = j.atleta.notas;
    const aperto = this.pressao(c, j.time === 0 ? 1 : 0);
    const i = j.intencao;
    if (tipo === "bote" || tipo === "carrinho") {
      if (antes.time !== j.time) this.evento("desarme", j.i, antes.i);
      const f = doRumo(c.velocidade > 1 ? rumoDe(c.vx, c.vy) : c.frente);
      const v = tipo === "carrinho" ? r.float(6, 11) : r.float(3, 6.5);
      const a = r.float(-0.7, 0.7);
      const g = gira(f.x * v, f.y * v, a);
      b.tocar({ x: g.x - 1.5, y: g.y, z: r.float(0, tipo === "carrinho" ? 2.2 : 0.8) });
      this.tocou(j);
      return;
    }
    if ((tipo === "conducao" || tipo === "dominio") && i) {
      this.levarBola(j, i, aperto);
      return;
    }
    const natural = c.clipe.saida
      ? volta(c.rumo + rumoDe(c.clipe.saida.x, c.clipe.saida.y))
      : c.frente;
    const cabeca = onde.z > 1.3;
    if (i?.tipo === "chute") {
      const alvo = i.alvo;
      const torto = Math.abs(volta(natural - rumoDe(alvo.x - b.p.x, alvo.y - b.p.y)));
      const ch = nota(n.chute);
      const sigma =
        0.018 + 0.062 * (1 - ch) + 0.028 * aperto + 0.06 * torto + 0.05 * d + (cabeca ? 0.04 : 0);
      const forca = cabeca
        ? 13 + 4 * ch + r.float(-1, 1.5)
        : (22 + 9 * ch) * r.float(0.86, 1.02) * (c.velocidade < 1.5 ? 0.9 : 1);
      const curva = cabeca ? 0 : r.normal(0, 14) * ch;
      const v = mirar(b.p, alvo, forca, curva, cabeca ? 0 : 6 * ch);
      const g = gira(v.x, v.y, r.normal(0, sigma));
      b.tocar(
        { x: g.x, y: g.y, z: Math.max(-1, v.z + forca * r.normal(0.004, sigma * 0.62)) },
        curva,
        cabeca ? 0 : 6 * ch,
      );
      this.chuteEm = this.t;
      this.tocou(j);
      this.evento(cabeca ? "cabeceio" : "chute", j.i);
      return;
    }
    if (i?.tipo === "passe") {
      this.passar(j, i, natural, aperto, d);
      return;
    }
    // Afastar.
    const rumo = i?.tipo === "afastar" ? i.rumo : natural;
    const usa = natural + limita(volta(rumo - natural), -0.7, 0.7);
    const f = doRumo(usa + r.normal(0, 0.16));
    const v = cabeca ? r.float(9, 13) : r.float(14, 22);
    b.tocar({ x: f.x * v, y: f.y * v, z: cabeca ? r.float(2, 5) : r.float(4, 9) });
    this.tocou(j);
    this.evento("afastou", j.i);
  }

  /** O toque da condução: a bola sai na frente, mais perto do pé quanto melhor a técnica. */
  private levarBola(j: Jogador, i: Intencao, aperto: number) {
    const c = j.corpo;
    const b = this.bola;
    const r = this.rng;
    const tec = nota(j.atleta.notas.tecnica);
    let rumo =
      i.tipo === "conduzir" || i.tipo === "afastar"
        ? i.rumo
        : i.tipo === "chute"
          ? rumoDe(i.alvo.x - b.p.x, i.alvo.y - b.p.y)
          : rumoDe(i.ponto.x - b.p.x, i.ponto.y - b.p.y);
    const s = gira(c.clipe.vx1 * c.escala, c.clipe.vy1 * c.escala, c.rumo);
    const vaiA = Math.hypot(s.x, s.y);
    // A bola não vai para um lado que o corpo não consegue acompanhar.
    if (vaiA > 1.5) {
      const corpo = rumoDe(s.x, s.y);
      rumo = corpo + limita(volta(rumo - corpo), -0.45, 0.45);
    }
    rumo += r.normal(0, 0.05 + 0.11 * (1 - tec));
    // Com gente em cima, ele encurta o toque.
    const cerco = limita((aperto - 0.25) * 1.6, 0, 1);
    const quer = Math.min(
      i.tipo === "conduzir" ? i.rapidez : Math.min(vaiA, 4.2),
      mistura(9, 3.6 + 1.6 * tec, cerco),
    );
    const depois = Math.max(1, mistura(vaiA, quer, 0.55));
    const solta =
      (1.05 + 0.75 * (1 - tec) + 0.13 * depois - (0.35 + 0.35 * tec) * cerco) * r.float(0.88, 1.14);
    const v = depois * 1.02 + solta;
    const f = doRumo(rumo);
    b.tocar({ x: f.x * v, y: f.y * v, z: b.p.z > 0.5 ? r.float(-0.5, 0.5) : 0 });
    if (b.p.z > 0.5) b.tocar({ x: s.x * 0.7 + f.x, y: s.y * 0.7 + f.y, z: 0.4 });
    this.tocou(j);
    this.evento("toque", j.i);
  }

  private passar(
    j: Jogador,
    i: Extract<Intencao, { tipo: "passe" }>,
    natural: number,
    aperto: number,
    d: number,
  ) {
    const b = this.bola;
    const r = this.rng;
    const p = nota(j.atleta.notas.passe);
    const m = this.jogadores[i.para]!;
    // Mira de novo: o companheiro andou enquanto ele armava o passe.
    const longe = dist(b.p, i.ponto);
    const t = i.alto ? longe / 15 : longe / 14;
    const agora = { x: m.corpo.x + m.corpo.vx * t, y: m.corpo.y + m.corpo.vy * t };
    const ponto = { x: mistura(i.ponto.x, agora.x, 0.55), y: mistura(i.ponto.y, agora.y, 0.55) };
    ponto.x = Math.min(ponto.x, LINHA - 3);
    const n = dist(b.p, ponto);
    const rumo = rumoDe(ponto.x - b.p.x, ponto.y - b.p.y);
    const torto = Math.abs(volta(natural - rumo));
    const erro = r.normal(0, 0.012 + 0.055 * (1 - p) + 0.018 * aperto + 0.05 * torto + 0.05 * d);
    const forca = 1 + r.normal(0, 0.03 + 0.07 * (1 - p));
    if (i.alto) {
      const z = i.cruza ? r.float(1.45, 1.95) : 0.5;
      const v = mirar(b.p, { x: ponto.x, y: ponto.y, z }, limita(9 + n * 0.36, 12, 21));
      const g = gira(v.x * forca, v.y * forca, erro);
      b.tocar({ x: g.x, y: g.y, z: v.z });
    } else {
      const v = forcaDoPasse(n, i.ponto.x > m.corpo.x + 2.5 ? 3.6 : 5.6) * forca;
      const g = gira(doRumo(rumo).x * v, doRumo(rumo).y * v, erro);
      b.tocar({ x: g.x, y: g.y, z: r.float(0, 0.5) });
    }
    this.tocou(j);
    this.destinatario = i.para;
    j.intencao = null;
    // Tocou e se mexeu.
    if (r.chance(0.4)) j.infiltra = this.t + 1.3;
    this.evento(i.cruza ? "cruzamento" : "passe", j.i, i.para);
  }

  // ---------- contato entre os corpos

  /** Durante o bote ou o carrinho: a perna acertou o outro? */
  private verContato(j: Jogador) {
    const c = j.corpo;
    const tipo = c.clipe.tipo;
    if (tipo !== "bote" && tipo !== "carrinho") return;
    const toque = c.clipe.toque!.quadro;
    if (c.quadro < toque - 4 || c.quadro > toque + (tipo === "carrinho" ? 14 : 4)) return;
    if (this.passo % 2) return;
    const pes = [c.junta(PE_ESQUERDO, 0, -0.1, -0.03), c.junta(PE_DIREITO, 0, -0.1, -0.03)];
    for (const q of this.jogadores) {
      if (q.time === j.time || q.corpo.deitado || q.corpo.clipe.tipo === "tropeco") continue;
      const v = q.corpo;
      if (dist(v, c) > 3.4) continue;
      const deles = [v.junta(PE_ESQUERDO), v.junta(PE_DIREITO)];
      const acertou = pes.some((p) =>
        deles.some((o) => Math.hypot(p.x - o.x, p.y - o.y) < 0.24 && Math.abs(p.z - o.z) < 0.35),
      );
      if (!acertou) continue;
      const naBola = this.ultimo === j.i && this.t - this.ultimoEm < 0.3;
      this.derrubar(q, { x: v.x - c.x, y: v.y - c.y }, tipo === "carrinho" ? 3 : 2);
      if (!naBola && this.estado === "jogo" && !j.jaFezFalta) {
        j.jaFezFalta = true;
        this.evento("falta", j.i, q.i);
        this.parar("falta");
      }
    }
  }

  private derrubar(j: Jogador, de: V2, forca: 1 | 2 | 3) {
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
    for (let a = 0; a < js.length; a++)
      for (let b = a + 1; b < js.length; b++) {
        const p = js[a]!.corpo;
        const q = js[b]!.corpo;
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const d = Math.hypot(dx, dy);
        const minimo = p.deitado || q.deitado ? 0.4 : 0.56;
        if (d >= minimo || d === 0) continue;
        const f = ((minimo - d) / d) * 0.09;
        p.empurrao.x -= dx * f;
        p.empurrao.y -= dy * f;
        q.empurrao.x += dx * f;
        q.empurrao.y += dy * f;
        const impacto = -((q.vx - p.vx) * dx + (q.vy - p.vy) * dy) / d;
        if (
          impacto > 3.2 &&
          js[a]!.time !== js[b]!.time &&
          p.livre &&
          q.livre &&
          this.rng.chance(0.2)
        ) {
          const fraco =
            js[a]!.atleta.altura + this.rng.float(-0.1, 0.1) < js[b]!.atleta.altura ? a : b;
          this.derrubar(js[fraco]!, fraco === a ? { x: -dx, y: -dy } : { x: dx, y: dy }, 1);
        }
      }
  }

  // ---------- goleiro

  private pensarGoleiro(j: Jogador) {
    const c = j.corpo;
    if (!c.livre) return;
    const b = this.bola;
    if (this.naMao === j.i) {
      c.parar({ x: 0, y: 0 });
      return;
    }
    const ref = nota(j.atleta.notas.reflexo);
    const v = b.v;
    // Vem chute no gol?
    const falta = LINHA - b.p.x;
    if (v.x > 3.5 && falta > 0 && this.jogadores[this.ultimo] !== j) {
      const t = falta / v.x;
      const noGol = b.prever(Math.min(2.5, t));
      const perigosa = Math.abs(noGol.y) < TRAVE + 0.9 && noGol.z < TRAVESSAO + 0.6;
      if (perigosa && t < 1.9) {
        // Reage depois de ver a bola sair.
        const reacao = 0.13 + 0.13 * (1 - ref);
        if (this.t - this.ultimoEm < reacao) {
          c.parar(b.p);
          return;
        }
        const passa = Math.max(0, (c.x - b.p.x) / v.x);
        const jeito = c.jeitoDeTocar(b, {
          tipos: ["defesa"],
          alcance: 0.42 + 0.5 * ref,
          ritmos: [0.85, 1, 1.15, 1.3, 1.45],
          altura: 0.5,
          esticado: true,
        });
        if (jeito && (jeito.folga < 0.22 || passa < 0.36 || jeito.tempo > passa - 0.05)) {
          c.executar(jeito);
          return;
        }
        // Dá um passo para o lado da bola enquanto ela vem.
        const la = b.prever(passa);
        // Por cima dele: volta correndo para a linha.
        const cobre = la.z > 2.5;
        if (cobre) {
          c.irPara({ x: LINHA - 0.7, y: limita(noGol.y, -TRAVE, TRAVE) }, 1, b.p);
          return;
        }
        c.irPara({ x: Math.min(LINHA - 0.6, c.x), y: limita(la.y, -TRAVE, TRAVE) }, 0.75, b.p);
        return;
      }
    }
    // Bola solta perto dele: sai e pega.
    const minha = this.chegada[j.i]!;
    let deles = 9;
    for (const q of this.doTime(0)) deles = Math.min(deles, this.chegada[q.i]!.t);
    const naArea = minha.p.x > LINHA - 15 && Math.abs(minha.p.y) < 19;
    if (naArea && minha.t < deles - 0.18 && minha.t < 2.2) {
      const jeito = c.jeitoDeTocar(b, {
        tipos: ["defesa"],
        alcance: 0.6,
        ritmos: [0.9, 1, 1.2],
        altura: 0.4,
        filtro: (q) => q.segura,
      });
      if (jeito) c.executar(jeito);
      else c.irPara(minha.p, 1);
      return;
    }
    // Fica no meio do ângulo, mais adiantado quanto mais perto está a bola.
    const d = dist(b.p, GOL);
    const pos = nota(j.atleta.notas.posicao);
    const adianta = limita(0.8 + 26 / Math.max(6, d) + pos * 0.8, 1, Math.max(1, d * 0.42));
    const a = Math.atan2(b.p.y, LINHA - b.p.x);
    const p = {
      x: LINHA - Math.cos(a) * Math.min(5.2, adianta),
      y: Math.sin(a) * Math.min(3.4, adianta),
    };
    const longe = dist(c, p);
    if (longe > 0.45) c.irPara(p, longe > 2.5 ? 0.9 : 0.5, b.p);
    else c.parar(b.p);
  }

  /** A mão na bola: agarra, espalma ou só desvia, conforme a força dela e onde pegou. */
  private defender(j: Jogador, d: number, dz: number) {
    const c = j.corpo;
    const b = this.bola;
    const longe = Math.hypot(d, dz);
    if (longe > 0.55) return;
    const r = this.rng;
    const ref = nota(j.atleta.notas.reflexo);
    const vel = Math.hypot(b.v.x, b.v.y, b.v.z);
    const segura =
      c.clipe.segura &&
      vel < 15 + 13 * ref &&
      longe < 0.3 &&
      b.p.x < LINHA + 0.05 &&
      this.estado === "jogo";
    this.tocou(j);
    if (segura) {
      this.naMao = j.i;
      this.evento("agarrou", j.i);
      this.parar("agarrou");
      return;
    }
    const lado = Math.sign(b.p.y - c.y) || (r.chance(0.5) ? 1 : -1);
    const cheio = limita(1.25 - longe / 0.4, 0.15, 1);
    const alem = b.p.z > 1.3;
    const fuga = {
      x: -vel * 0.16 * cheio + (alem ? vel * 0.3 : 0),
      y: lado * vel * r.float(0.3, 0.45),
      z: alem ? r.float(3, 5.5) : r.float(0.4, 2.2),
    };
    b.tocar({
      x: mistura(b.v.x, fuga.x, cheio),
      y: mistura(b.v.y, fuga.y, cheio),
      z: mistura(b.v.z, fuga.z, cheio),
    });
    this.evento("defesa", j.i);
  }

  // ---------- depois do lance

  private depoisDoLance(j: Jogador) {
    const c = j.corpo;
    if (!c.livre) return;
    const passou = this.t - this.estadoEm;
    if (this.estado === "gol") {
      const autor = this.jogadores[this.autorDoGol]!;
      // Quem passou da linha volta para o campo por fora da trave, sem atravessar a rede.
      if (c.x > LINHA - 0.6 && j.atleta.papel !== "goleiro") {
        const porFora = Math.abs(c.y) > TRAVE;
        c.irPara(
          { x: LINHA - 4, y: porFora ? Math.sign(c.y) * Math.max(5, Math.abs(c.y)) : c.y },
          0.7,
        );
        return;
      }
      if (j === autor) {
        if (passou > 0.35 && c.velocidade > 4.5 && passou < 2.2 && c.x < LINHA - 3) {
          const festa = clipesDoTipo("comemoracao").find((q) => /extreme/.test(q.nome))!;
          c.agir(festa, rumoDe(c.vx, c.vy));
          return;
        }
        c.irPara({ x: LINHA - 7, y: Math.sign(c.y || 1) * 30 }, 0.95);
      } else if (j.time === 0) {
        if (dist(c, autor.corpo) < 3.2 || passou > 2.6) {
          c.agir(clipesDoTipo("comemoracao").find((q) => /happy_normal/.test(q.nome))!);
        } else c.irPara({ x: Math.min(LINHA - 2, autor.corpo.x), y: autor.corpo.y }, 0.9);
      } else if (passou > 0.5 + (j.i % 4) * 0.25) {
        if (c.velocidade < 1) c.agir(clipesDoTipo("comemoracao").find((q) => /sad/.test(q.nome))!);
        else c.parar();
      } else c.parar(this.bola.p);
      return;
    }
    if (this.naMao === j.i) {
      c.parar({ x: 0, y: 0 });
      return;
    }
    if (this.estado === "agarrou" || this.estado === "fora") {
      c.irPara({ x: c.x - 2, y: c.y }, 0.3, this.bola.p);
      return;
    }
    c.parar(this.bola.p);
  }
}
