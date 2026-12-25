/**
 * O intérprete: quem decide a partida é o motor em tempo real (regras, táticas, notas); aqui cada
 * jogador ganha um corpo que representa o que ele decidiu. O corpo segue o jogador do motor com
 * passadas de verdade e, como o motor avisa cada toque na bola com antecedência, escolhe o movimento
 * que põe o pé, a cabeça ou a mão nela no instante exato.
 *
 * Só mostra: não muda o resultado de nada. Os pontos que entram e saem são os do motor (campo de 0 a
 * 105 por 0 a 68); os corpos usam o centro do campo como origem.
 */
import type { GestoTR, TipoDeGesto } from "../tempo-real/partida";
import { PASSO, RAIO } from "./bola";
import { clipe, clipesDoTipo, POR_QUADRO, type Clipe, type TipoDeClipe } from "./clipes";
import { clipesComToque, Corpo, type JeitoDeTocar } from "./corpo";
import { MAO_DIREITA, MAO_ESQUERDA } from "./esqueleto";
import { gira, limita, rumoDe, volta, type V2, type V3 } from "./vetor";

/** O que o intérprete precisa do quadro do motor. */
export interface QuadroDoMotor {
  /** x e y de cada jogador; NaN para quem saiu. */
  posicoes: readonly number[];
  dono: number | null;
  /** O goleiro está com a bola nas mãos. */
  maos?: boolean;
}

export interface Ator {
  i: number;
  corpo: Corpo;
  goleiro: boolean;
  presente: boolean;
  /** Onde o motor diz que ele está e a que velocidade vai (suavizada). */
  alvo: V2;
  vel: V2;
  /** O gesto que ele está fazendo, já com o movimento em andamento. */
  gesto: GestoTR | null;
  /** Até quando ele fica no chão. */
  chaoAte: number;
  caiuEm: number;
  /**
   * O passo a mais para chegar no contato: o motor decide a dividida a um metro e pouco de
   * distância, e o corpo precisa encostar de verdade na bola ou no adversário.
   */
  desvio: V2;
  quer: V2;
  /** Devagar, olha a bola; correndo, olha para onde corre (com folga entre os dois). */
  encara: boolean;
  /** Acabou de ser posto no lugar: o próximo quadro diz se ele já estava correndo. */
  recem: boolean;
}

const MEIO_X = 52.5;
const MEIO_Y = 34;
/** Mais longe que isso do lugar do motor, ele não corre até lá: aparece (a cobrança foi armada). */
const LONGE = 7;
/** Quanto dura cada toque da condução (s) e quanto a bola se solta do pé correndo (m). */
const TOQUE_DA_CONDUCAO = 0.62;
const SOLTA = 0.55;

interface Receita {
  tipos: readonly TipoDeClipe[];
  filtro?: (c: Clipe) => boolean;
  /** Diferença de altura aceita (m). */
  altura?: number;
  /** Sem toque na bola: só encena no instante certo. */
  semBola?: boolean;
}
const deCabeca = (c: Clipe) => /header/.test(c.nome) && !/dive/.test(c.nome);
const deMao = (c: Clipe) => /throw/.test(c.nome);
const doPe = (c: Clipe) => c.toque!.z < 0.6;

const RECEITA: Readonly<Partial<Record<TipoDeGesto, Receita>>> = {
  passe: { tipos: ["passe"], filtro: doPe },
  chute: { tipos: ["chute"], filtro: doPe },
  chutao: { tipos: ["lancamento"], filtro: doPe },
  dominio: { tipos: ["dominio", "conducao"], altura: 0.9 },
  cabeceio: { tipos: ["passe", "chute", "bote"], filtro: deCabeca, altura: 0.8 },
  disputa: { tipos: ["bote", "passe"], filtro: deCabeca, altura: 1.2 },
  desarme: { tipos: ["bote"], filtro: doPe },
  bloqueio: { tipos: ["bote", "carrinho"], filtro: doPe, altura: 1.2 },
  carrinho: { tipos: ["carrinho"] },
  drible: { tipos: ["conducao"], altura: 0.6 },
  mergulho: { tipos: ["defesa"], altura: 1 },
  agarra: { tipos: ["defesa"], altura: 0.9 },
  "agarra-alto": { tipos: ["defesa"], altura: 0.9 },
  rasteira: { tipos: ["defesa"], altura: 0.7 },
  espalma: { tipos: ["defesa"], altura: 0.9 },
  saida: { tipos: ["defesa"], altura: 0.9 },
};
const DO_GOLEIRO: ReadonlySet<TipoDeGesto> = new Set([
  "mergulho",
  "agarra",
  "agarra-alto",
  "rasteira",
  "espalma",
  "saida",
]);

/** Os toques em que a bola vai embora. */
const SOLTAM: ReadonlySet<TipoDeGesto> = new Set([
  "passe",
  "chute",
  "chutao",
  "lateral",
  "reposicao",
  "cabeceio",
  "espalma",
]);

let arremessos: Clipe[] | null = null;

/** O movimento escolhido e daqui a quanto tempo ele deve começar (s). */
type Escolha = JeitoDeTocar & { espera: number };

export class Interprete {
  readonly atores: Ator[] = [];
  /** Onde desenhar a bola (no centro do campo), já nas mãos ou solta do pé na condução. */
  bola: V3 = { x: 0, y: 0, z: RAIO };
  /** Quem está com a bola nas mãos na tela. */
  naMao = -1;
  /**
   * Quanto da bola aparece (de 0 a 1): na reposição de longe ela some onde morreu e aparece no lugar
   * da cobrança, em vez de atravessar o campo num quadro.
   */
  aparece = 1;
  /** Quantas vezes alguém foi posto em outro lugar (a tela corta a cena, como na TV). */
  cortes = 0;
  t = -1;
  /** As faltas que vêm aí: quem sofre e quando. */
  private faltas = new Set<string>();
  private vistos = -1;
  private pendentes: GestoTR[] = [];
  /** A condução: quem leva, quando tocou por último e quando toca de novo. */
  private leva: { i: number; de: number; ate: number; pronto: boolean } | null = null;
  /** Para as medições dos testes: a distância entre o contato e a bola em cada toque. */
  readonly toques: { tipo: TipoDeGesto | "conducao"; erro: number; taxa: number }[] = [];
  private guardar = false;

  constructor(
    n: number,
    { altura, goleiro }: { altura: (i: number) => number; goleiro: (i: number) => boolean },
  ) {
    for (let i = 0; i < n; i++)
      this.atores.push({
        i,
        corpo: new Corpo({ maxima: 9.6, agil: 0.85, altura: altura(i) }),
        goleiro: goleiro(i),
        presente: false,
        alvo: { x: 0, y: 0 },
        vel: { x: 0, y: 0 },
        gesto: null,
        chaoAte: 0,
        caiuEm: 0,
        desvio: { x: 0, y: 0 },
        quer: { x: 0, y: 0 },
        encara: true,
        recem: false,
      });
  }

  /** Guarda a precisão de cada toque (só nos testes). */
  medir(): this {
    this.guardar = true;
    return this;
  }

  /**
   * Leva os corpos até o instante `t` do motor. `q` diz onde cada um está nesse instante; `bola` é a
   * do motor; `gestos`, o que ele já sabe que vai acontecer.
   */
  avancar(t: number, quadro: QuadroDoMotor, bola: V3, gestos: readonly GestoTR[]): void {
    const q = this.comQuem(t, quadro, gestos);
    const b: V3 = { x: bola.x - MEIO_X, y: bola.y - MEIO_Y, z: Math.max(RAIO, bola.z + RAIO) };
    const dt = t - this.t;
    if (this.t < 0 || dt < 0 || dt > 1.2) {
      this.recomecar(t, q, b, gestos);
      return;
    }
    if (dt <= 0) return;
    if (this.parado) {
      this.parado = false;
      this.festa = null;
      for (const a of this.atores) {
        const p = this.lugar(q, a.i);
        if (p && Math.hypot(p.x - a.corpo.x, p.y - a.corpo.y) > 4) this.surgir(a, p, b);
        a.caiuEm = 0;
      }
    }
    for (const g of gestos)
      if (g.n > this.vistos) {
        this.vistos = g.n;
        if (g.tipo === "derrubado") {
          if (this.faltas.size > 20) this.faltas.clear();
          this.faltas.add(`${g.i}|${g.t}`);
        }
        if (g.t > t - 0.12) this.pendentes.push(g);
      }
    const n = Math.max(1, Math.round(dt / PASSO));
    const de = this.atores.map((a) => ({ x: a.alvo.x - a.desvio.x, y: a.alvo.y - a.desvio.y }));
    const novo = this.atores.map((a) => this.lugar(q, a.i));
    for (const a of this.atores) {
      const p = novo[a.i];
      if (!a.recem || !p) continue;
      a.recem = false;
      const v = { x: (p.x - de[a.i]!.x) / dt, y: (p.y - de[a.i]!.y) / dt };
      if (Math.hypot(v.x, v.y) > 11) continue;
      a.vel = v;
      a.corpo.embalar(v);
    }
    for (let k = 1; k <= n; k++) {
      const f = k / n;
      this.t += dt / n;
      for (const a of this.atores) {
        const p = novo[a.i];
        if (!p) {
          a.presente = false;
          continue;
        }
        if (!a.presente || Math.hypot(p.x - de[a.i]!.x, p.y - de[a.i]!.y) > 3 + 12 * dt) {
          if (k === 1) this.surgir(a, p, b);
          continue;
        }
        const passo = dt / n;
        this.desviar(a, passo);
        const x = de[a.i]!.x + (p.x - de[a.i]!.x) * f + a.desvio.x;
        const y = de[a.i]!.y + (p.y - de[a.i]!.y) * f + a.desvio.y;
        const segue = 1 - 0.86 ** (passo / PASSO);
        a.vel.x += ((x - a.alvo.x) / passo - a.vel.x) * segue;
        a.vel.y += ((y - a.alvo.y) / passo - a.vel.y) * segue;
        a.alvo = { x, y };
      }
      if (k % 2 === 1) this.ensaiar(q, b);
      for (const a of this.atores) if (a.presente) this.mover(a, b, q, dt / n);
      if (k % 2 === 0) this.separar();
    }
    this.t = t;
    this.pendentes = this.pendentes.filter((g) => g.t > t - 0.05);
    this.porBola(q, b, dt);
  }

  /**
   * Com quem a bola está neste instante. O quadro diz só de décimo em décimo; o toque diz a hora
   * certa: antes do domínio ela ainda está solta, e depois do chute já saiu.
   */
  private comQuem(t: number, q: QuadroDoMotor, gestos: readonly GestoTR[]): QuadroDoMotor {
    let { dono } = q;
    for (let k = gestos.length - 1; k >= 0 && k > gestos.length - 14; k--) {
      const g = gestos[k]!;
      if (g.toca === false || g.i !== dono || Math.abs(g.t - t) > 0.16) continue;
      if (g.t <= t && SOLTAM.has(g.tipo)) dono = null;
      else if (g.t > t && (g.tipo === "dominio" || g.segura)) dono = null;
      break;
    }
    return dono === q.dono ? q : { posicoes: q.posicoes, dono };
  }

  /** O desvio vai para onde o contato pede, sem passar de uma passada mais larga. */
  private desviar(a: Ator, dt: number) {
    const dx = a.quer.x - a.desvio.x;
    const dy = a.quer.y - a.desvio.y;
    const d = Math.hypot(dx, dy);
    if (d < 1e-4) return;
    const k = Math.min(1, ((a.quer.x || a.quer.y ? 4.2 : 1.5) * dt) / d);
    a.desvio.x += dx * k;
    a.desvio.y += dy * k;
  }

  /** Onde cada um precisa estar para o contato que vem aí. */
  private aproximar() {
    for (const a of this.atores) a.quer = { x: 0, y: 0 };
    const vindo = [...this.pendentes];
    for (const a of this.atores)
      if (a.gesto && a.corpo.tocaEm >= 0 && !vindo.includes(a.gesto)) vindo.push(a.gesto);
    for (const g of vindo) {
      const a = this.atores[g.i];
      const falta = g.t - this.t;
      if (!a?.presente || falta < 0 || !RECEITA[g.tipo] || DO_GOLEIRO.has(g.tipo)) continue;
      if (a.quer.x || a.quer.y) continue;
      const c = this.pontoDoGesto(a, g);
      const px = a.alvo.x - a.desvio.x + a.vel.x * falta;
      const py = a.alvo.y - a.desvio.y + a.vel.y * falta;
      const d = Math.hypot(c.x - px, c.y - py);
      const perto = this.faltas.has(`${g.outro}|${g.t}`) ? 0.3 : 0.5;
      if (d <= perto) continue;
      const k = Math.min(1.7, d - perto) / d;
      a.quer = { x: (c.x - px) * k, y: (c.y - py) * k };
    }
  }

  /**
   * O relógio da partida está parado (placa na tela, intervalo): os corpos seguem vivos. Quem corria
   * freia; depois de um gol, um time comemora e o outro lamenta.
   */
  respirar(dt: number, gol?: { autor: number; time: readonly number[] } | null): void {
    const tempo = Math.min(0.2, dt);
    const n = Math.max(1, Math.round(tempo / PASSO));
    const h = tempo / n;
    if (gol && this.festa?.autor !== gol.autor) this.festa = { ...gol, em: 0 };
    if (!gol) this.festa = null;
    for (let k = 0; k < n; k++) {
      if (this.festa) this.festa.em += h;
      for (const a of this.atores) {
        if (!a.presente) continue;
        const c = a.corpo;
        if (c.deitado) {
          a.caiuEm += h;
          if (a.caiuEm > 0.5) {
            a.caiuEm = 0;
            c.levantar(false);
          }
        } else if (this.festa && c.livre) this.comemorar(a, this.festa);
        else if (c.livre) c.parar({ x: this.bola.x, y: this.bola.y });
        c.andar(h);
      }
      this.separar();
    }
    this.parado = true;
  }
  private festa: { autor: number; time: readonly number[]; em: number } | null = null;
  private parado = false;

  private comemorar(a: Ator, f: { autor: number; time: readonly number[]; em: number }) {
    const c = a.corpo;
    const autor = this.atores[f.autor];
    if (!f.time.includes(a.i)) {
      // Quem levou o gol para, e alguns põem a mão na cabeça.
      if (f.em > 0.6 + (a.i % 5) * 0.3 && c.velocidade < 1 && a.i % 3 !== 0)
        c.agir(clipe("celebration/sad_normal/000"));
      else c.parar({ x: this.bola.x, y: this.bola.y });
      return;
    }
    const canto = { x: Math.sign(this.bola.x || 1) * 45, y: Math.sign(autor?.corpo.y || 1) * 27 };
    if (!autor || a === autor) {
      if (f.em > 1.1 && c.velocidade > 4)
        c.agir(clipe("celebration/happy_extreme/000_decel_decel"));
      else if (f.em > 2.6 && c.velocidade < 1.5) c.agir(clipe("celebration/happy_normal/000"));
      else c.irPara(canto, 0.75);
      return;
    }
    if (a.goleiro) {
      if (f.em > 0.3) c.agir(clipe("celebration/happy_normal/000"));
      return;
    }
    // Os companheiros chegam em volta de quem marcou, cada um no seu lugar da roda.
    const roda = (f.time.indexOf(a.i) / Math.max(1, f.time.length)) * Math.PI * 2;
    const p = {
      x: autor.corpo.x + Math.cos(roda) * 1.7,
      y: autor.corpo.y + Math.sin(roda) * 1.7,
    };
    const d = Math.hypot(p.x - c.x, p.y - c.y);
    if (d < 0.9 && f.em > 1) c.agir(clipe("celebration/happy_normal/000"));
    else c.irPara(p, d > 25 ? 0.6 : 0.8);
  }

  /** Dois corpos não ocupam o mesmo lugar. */
  private separar() {
    for (let i = 0; i < this.atores.length; i++)
      for (let j = i + 1; j < this.atores.length; j++) {
        const [p, q] = [this.atores[i]!, this.atores[j]!];
        if (!p.presente || !q.presente) continue;
        const dx = q.corpo.x - p.corpo.x;
        const dy = q.corpo.y - p.corpo.y;
        const d = Math.hypot(dx, dy);
        if (d >= 0.62 || d === 0) continue;
        const f = ((0.62 - d) / d) * 0.08;
        p.corpo.x -= dx * f;
        p.corpo.y -= dy * f;
        q.corpo.x += dx * f;
        q.corpo.y += dy * f;
      }
  }

  private lugar(q: QuadroDoMotor, i: number): V2 | null {
    const x = q.posicoes[i * 2] ?? NaN;
    const y = q.posicoes[i * 2 + 1] ?? NaN;
    return Number.isNaN(x) || Number.isNaN(y) ? null : { x: x - MEIO_X, y: y - MEIO_Y };
  }

  private surgir(a: Ator, p: V2, b: V3) {
    if (a.presente) this.cortes++;
    a.presente = true;
    a.desvio = { x: 0, y: 0 };
    a.quer = { x: 0, y: 0 };
    a.alvo = { ...p };
    a.vel = { x: 0, y: 0 };
    a.gesto = null;
    a.recem = true;
    a.corpo.colocar(p.x, p.y, rumoDe(b.x - p.x, b.y - p.y));
  }

  private recomecar(t: number, q: QuadroDoMotor, b: V3, gestos: readonly GestoTR[]) {
    this.t = t;
    for (const a of this.atores) {
      const p = this.lugar(q, a.i);
      if (p) this.surgir(a, p, b);
      else a.presente = false;
    }
    this.pendentes = gestos.filter((g) => g.t > t);
    this.vistos = gestos.reduce((m, g) => Math.max(m, g.n), this.vistos);
    this.leva = null;
    this.bola = { ...b };
    this.modo = "";
    this.crua = null;
    this.resto = { x: 0, y: 0, z: 0, vz: 0, falta: 0 };
    this.aparece = 1;
    this.cortes++;
  }

  // ---------- os gestos

  /** Vê os toques que vêm aí e começa cada movimento na hora de ele chegar na bola. */
  private ensaiar(q: QuadroDoMotor, b: V3) {
    const resta: GestoTR[] = [];
    for (const g of this.pendentes) {
      const a = this.atores[g.i];
      if (!a?.presente || g.t < this.t - 0.05) continue;
      const falta = g.t - this.t;
      const ocupado =
        a.corpo.deitado !== null ||
        (a.gesto !== null && a.gesto !== g && a.corpo.tocaEm >= 0 && a.gesto.t < g.t);
      if (ocupado && falta > 0.08) {
        resta.push(g);
        continue;
      }
      if (!this.tentar(a, g, falta)) resta.push(g);
    }
    this.pendentes = resta;
    this.aproximar();
    this.conduzir(q, b);
  }

  /** Devolve `true` quando o gesto já foi resolvido (começou ou não tem o que mostrar). */
  private tentar(a: Ator, g: GestoTR, falta: number): boolean {
    if (g.tipo === "desarmado" || g.tipo === "driblado" || g.tipo === "derrubado") {
      if (falta > 0.02) return false;
      this.tropecar(a, g);
      return true;
    }
    if (g.tipo === "barreira") {
      const c = clipe("interfere/idle/000_header_jump");
      if (falta > 0.43) return false;
      a.corpo.agir(c);
      a.corpo.quadro = limita(43 - falta * 100, 0, 42);
      a.gesto = g;
      return true;
    }
    const alvo = this.pontoDoGesto(a, g);
    if (g.tipo === "lateral" || g.tipo === "reposicao") {
      arremessos ??= clipesDoTipo("lancamento", "passe").filter((c) => c.toque && deMao(c));
      const e = this.escolher(a.corpo, arremessos, falta, alvo, this.direcao(g), 2);
      return this.executar(a, g, e, falta);
    }
    const r = RECEITA[g.tipo];
    if (!r) return true;
    // No peito até onde ele alcança; acima disso (e nas outras bolas altas), de cabeça.
    const cima =
      g.tipo !== "carrinho" &&
      g.tipo !== "bloqueio" &&
      g.z > (g.tipo === "dominio" ? 1.62 : g.tipo === "chute" ? 1.4 : 1.15);
    // Bola no alto fora do goleiro: vai de cabeça, seja qual for o nome do gesto.
    const receita =
      cima && !DO_GOLEIRO.has(g.tipo) && r.filtro !== deCabeca ? RECEITA.cabeceio! : r;
    const lista = clipesComToque(receita.tipos).filter(receita.filtro ?? (() => true));
    const segura = g.segura === true;
    const e = this.escolher(
      a.corpo,
      DO_GOLEIRO.has(g.tipo) && segura ? lista.filter((c) => c.segura) : lista,
      falta,
      alvo,
      this.direcao(g),
      receita.altura ?? 0.5,
    );
    return this.executar(a, g, e, falta);
  }

  private executar(a: Ator, g: GestoTR, e: Escolha | null, falta: number): boolean {
    if (!e) return falta < 0.06;
    if (e.espera > 0.015 && falta > 0.12) return false;
    a.corpo.executar(e);
    a.gesto = g;
    if (e.clipe.deita || DO_GOLEIRO.has(g.tipo)) a.chaoAte = g.ate ?? g.t + 0.6;
    return true;
  }

  private direcao(g: GestoTR): number | null {
    if (!g.para || g.tipo === "dominio") return null;
    const dx = g.para.x - g.x;
    const dy = g.para.y - g.y;
    return Math.hypot(dx, dy) > 0.5 ? rumoDe(dx, dy) : null;
  }

  private pontoDoGesto(a: Ator, g: GestoTR): V3 {
    const p = { x: g.x - MEIO_X, y: g.y - MEIO_Y, z: g.z + RAIO };
    // A falta: o pé (ou o corpo) chega em quem sofre, não na bola.
    const vitima = g.toca === false && g.outro !== undefined ? this.atores[g.outro] : null;
    const sofreu =
      vitima?.presente &&
      g.tipo !== "disputa" &&
      this.faltas.has(`${g.outro}|${g.t}`) &&
      !DO_GOLEIRO.has(g.tipo);
    if (vitima && sofreu) {
      const falta = Math.max(0, g.t - this.t);
      return {
        x: vitima.corpo.x + vitima.corpo.vx * falta,
        y: vitima.corpo.y + vitima.corpo.vy * falta,
        z: RAIO + 0.1,
      };
    }
    if (g.toca === false && DO_GOLEIRO.has(g.tipo)) {
      // Não chegou: a mão fica a um palmo da bola.
      const dx = a.corpo.x - p.x;
      const dy = a.corpo.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(0.5, d * 0.4) / d;
      return { x: p.x + dx * k, y: p.y + dy * k, z: Math.max(RAIO, p.z - 0.12) };
    }
    return p;
  }

  /** O melhor movimento para tocar em `alvo` daqui a `falta` segundos, começando agora ou já já. */
  private escolher(
    corpo: Corpo,
    lista: readonly Clipe[],
    falta: number,
    alvo: V3,
    direcao: number | null,
    altura: number,
  ): Escolha | null {
    let melhor: Escolha | null = null;
    const v = corpo.velocidade;
    const frente = corpo.frente;
    for (let espera = 0; espera <= Math.max(0, falta - 0.09); espera += 0.08) {
      const tempo = Math.max(0.05, falta - espera);
      const x0 = corpo.x + corpo.vx * espera;
      const y0 = corpo.y + corpo.vy * espera;
      for (const c of lista) {
        const toque = c.toque!;
        const taxa = toque.quadro / 100 / tempo;
        if (taxa < 0.6 || taxa > 2.1) continue;
        const dz = Math.abs(toque.z - alvo.z);
        if (dz > altura) continue;
        const v0 = Math.hypot(c.vx0, c.vy0);
        const escala = v0 > 1.4 ? limita(v / (v0 * taxa), 0.6, 1.35) : 1;
        const difV = Math.abs(v0 * taxa * escala - v);
        let rumo = corpo.rumoPara(c);
        let torce = 0;
        if (direcao !== null && c.saida) {
          // Vira o corpo o que der para a bola sair para o lado certo.
          const erro = volta(direcao - rumo - rumoDe(c.saida.x, c.saida.y));
          torce = limita(erro, -0.55, 0.55);
          rumo = volta(rumo + torce);
        } else if (direcao === null && v < 1.2) {
          // Parado: vira para a bola encaixar no ponto do movimento.
          const q = toque.quadro * POR_QUADRO;
          const doClipe = rumoDe(toque.x - c.poses[0]!, toque.y - c.poses[1]!);
          const daBola = rumoDe(alvo.x - x0, alvo.y - y0);
          if (Math.hypot(c.poses[q]!, c.poses[q + 1]!) < 9)
            torce = limita(volta(daBola - doClipe - rumo), -0.7, 0.7);
          rumo = volta(rumo + torce);
        }
        const torto = Math.abs(volta(frente - rumo - c.olha0));
        if (torto > 1.5) continue;
        const q = toque.quadro * POR_QUADRO;
        const g = gira(
          c.poses[q]! * escala + (toque.x - c.poses[q]!),
          c.poses[q + 1]! * escala + (toque.y - c.poses[q + 1]!),
          rumo,
        );
        const ajuste = { x: alvo.x - x0 - g.x, y: alvo.y - y0 - g.y };
        const folga = Math.hypot(ajuste.x, ajuste.y);
        // Ninguém desliza até a bola: o que o corpo se ajeita cabe numa passada.
        // (Na última hora, melhor esticar do que a bola sair sozinha.)
        if (folga / tempo > (falta < 0.2 ? 11 : 5) && folga > 0.12) continue;
        const saida = c.saida ? volta(rumo + rumoDe(c.saida.x, c.saida.y)) : null;
        let custo =
          folga * 1.5 +
          (folga / tempo) * 0.12 +
          dz * 1.6 +
          difV * 0.2 +
          torto * 0.7 +
          Math.abs(torce) * 0.3 +
          Math.abs(Math.log(taxa)) * (taxa < 1 ? 2.4 : 1.2) +
          (c.esticado ? 0.4 : 0) +
          espera * 0.1;
        if (direcao !== null && saida !== null) custo += Math.abs(volta(saida - direcao)) * 0.9;
        if (!melhor || custo < melhor.custo)
          melhor = {
            clipe: c,
            rumo,
            escala,
            taxa,
            ajuste,
            tempo,
            custo,
            saida,
            folga,
            espera,
          };
      }
    }
    return melhor;
  }

  /** Perdeu a bola ou foi driblado: o corpo sente, e às vezes cai. */
  private tropecar(a: Ator, g: GestoTR) {
    const c = a.corpo;
    // A pancada interrompe o que ele fazia; só quem já está no chão não sente.
    if (c.deitado || (c.acao?.deita ?? null)) return;
    const v = c.velocidade;
    const o = g.outro === undefined ? null : this.atores[g.outro];
    const batida = o ? volta(rumoDe(c.x - o.corpo.x, c.y - o.corpo.y) - c.frente) : 0;
    // Entrada de carrinho derruba; o resto só desequilibra.
    const derruba =
      g.tipo === "derrubado"
        ? g.ate !== undefined
        : o?.gesto?.tipo === "carrinho" && Math.abs(o.gesto.t - g.t) < 0.3;
    let melhor: Clipe | null = null;
    let menor = Infinity;
    for (const q of clipesDoTipo("tropeco")) {
      if ((q.deita !== null) !== derruba) continue;
      const v0 = Math.hypot(q.vx0, q.vy0);
      const lado = q.trombada
        ? Math.abs(volta(rumoDe(q.trombada.x, q.trombada.y) - q.olha0 - batida))
        : 1;
      const custo = Math.abs(v0 - v) * 0.6 + lado * 0.6 + (q.espelhado ? 0.01 * (g.n % 3) : 0);
      if (custo < menor) {
        menor = custo;
        melhor = q;
      }
    }
    if (!melhor) return;
    const v0 = Math.hypot(melhor.vx0, melhor.vy0);
    c.agir(melhor, undefined, v0 > 1.4 ? limita(v / v0, 0.6, 1.3) : 1);
    a.gesto = g;
    a.chaoAte = g.ate ?? g.t + 1.2;
  }

  // ---------- a condução

  private conduzir(q: QuadroDoMotor, b: V3) {
    const i = q.maos ? null : q.dono;
    const a = i === null ? null : this.atores[i];
    if (!a?.presente) {
      this.leva = null;
      return;
    }
    const v = Math.hypot(a.vel.x, a.vel.y);
    const proximo = this.pendentes.reduce((m, g) => (g.i === i ? Math.min(m, g.t) : m), Infinity);
    if (this.leva?.i !== i) this.leva = { i: i!, de: this.t, ate: this.t + 0.3, pronto: false };
    const l = this.leva!;
    if (this.t >= l.ate) {
      l.de = l.ate;
      l.ate = Math.max(this.t + 0.2, l.de + TOQUE_DA_CONDUCAO);
      l.pronto = false;
    }
    // Vem um passe ou chute: um toque só até ele.
    if (proximo < l.ate + 0.35 && proximo > this.t) {
      l.ate = proximo;
      l.pronto = true;
    }
    if (l.pronto || v < 1.2 || !a.corpo.livre) return;
    const falta = l.ate - this.t;
    if (falta > 0.46) return;
    const f = { x: a.vel.x / v, y: a.vel.y / v };
    const alvo = {
      x: a.alvo.x + a.vel.x * falta + f.x * 0.5,
      y: a.alvo.y + a.vel.y * falta + f.y * 0.5,
      z: b.z < 0.4 ? RAIO : b.z,
    };
    const e = this.escolher(a.corpo, clipesComToque(["conducao"]), falta, alvo, null, 0.5);
    if (!e || e.espera > 0.015) return;
    if (e.custo < 2.2) {
      a.corpo.executar(e);
      a.gesto = null;
      if (this.guardar) this.toques.push({ tipo: "conducao", erro: 0, taxa: e.taxa });
    }
    l.pronto = true;
  }

  // ---------- o corpo

  private mover(a: Ator, b: V3, q: QuadroDoMotor, h: number) {
    const c = a.corpo;
    const ex = a.alvo.x - c.x;
    const ey = a.alvo.y - c.y;
    const longe = Math.hypot(ex, ey);
    if (longe > LONGE && c.livre) {
      this.surgir(a, a.alvo, b);
      return;
    }
    c.comBola = q.maos === true && q.dono === a.i;
    const v = Math.hypot(a.vel.x, a.vel.y);
    // Vai no passo do motor, mais o que falta para chegar no lugar dele.
    const puxa = 2.1 * limita((longe - 0.06) / 0.25, 0, 1);
    let qx = a.vel.x + ex * puxa;
    let qy = a.vel.y + ey * puxa;
    const quer = Math.hypot(qx, qy);
    if (quer < 0.35) qx = qy = 0;
    c.quer = { x: qx, y: qy };
    // Devagar, olha a bola (anda de lado e de costas); correndo, olha para onde corre.
    const aBola = Math.hypot(b.x - c.x, b.y - c.y);
    if (v < 2.8) a.encara = true;
    else if (v > 4.2) a.encara = false;
    c.olhar = a.encara && q.dono !== a.i && aBola > 0.6 ? rumoDe(b.x - c.x, b.y - c.y) : null;
    const tocou = c.andar(h);
    if (tocou && this.guardar && a.gesto && c.clipe.toque) {
      const p = c.pontoDoToque()!;
      const g = this.pontoDoGesto(a, a.gesto);
      this.toques.push({
        tipo: a.gesto.tipo,
        erro: Math.hypot(p.x - g.x, p.y - g.y, (p.z - g.z) * 0.7),
        taxa: c.taxa,
      });
    }
    // O pouco que sobra ele acerta deslizando, devagar demais para se ver; na ação, só depois do toque.
    if (c.deitado === null && !(c.acao && c.tocaEm >= 0)) {
      const k = Math.min(
        longe,
        (h / PASSO) * (0.012 * (0.35 + 0.16 * v) * (c.acao ? 1.6 : 1) + longe * 0.004),
      );
      if (longe > 0.02) {
        c.x += (ex / longe) * k;
        c.y += (ey / longe) * k;
      }
    }
    if (c.deitado) {
      if (a.caiuEm === 0) a.caiuEm = this.t;
      // Levanta a tempo de estar de pé quando o motor diz.
      if (this.t > a.caiuEm + 0.12 && this.t > a.chaoAte - 0.55) {
        a.caiuEm = 0;
        c.levantar(c.comBola);
      }
    } else a.caiuEm = 0;
    if (c.livre) a.gesto = null;
  }

  // ---------- a bola na tela

  /** Com quem a bola está na tela (nas mãos, no pé, solta), para emendar sem salto. */
  private modo = "";
  private crua: V3 | null = null;
  /** O que falta para a bola da tela chegar na do motor depois de uma emenda, e em quanto tempo. */
  private resto = { x: 0, y: 0, z: 0, vz: 0, falta: 0 };
  /** A bola trocada de lugar com o jogo parado: some e aparece. */
  private troca: { de: V3; em: number } | null = null;

  /** O próximo toque na bola (s): até lá a bola da tela precisa estar na do motor. */
  private proximoToque(): number {
    let em = Infinity;
    const ver = (g: GestoTR | null) => {
      if (g && g.toca !== false && g.t > this.t) em = Math.min(em, g.t - this.t);
    };
    this.pendentes.forEach(ver);
    for (const a of this.atores) ver(a.gesto);
    return em;
  }

  private nasMaos(c: Corpo): V3 {
    const e = c.junta(MAO_ESQUERDA, 0, 0, -0.33);
    const d = c.junta(MAO_DIREITA, 0, 0, -0.33);
    return { x: (e.x + d.x) / 2, y: (e.y + d.y) / 2, z: Math.max(RAIO, (e.z + d.z) / 2) };
  }

  private porBola(q: QuadroDoMotor, b: V3, dt: number) {
    // Nas mãos: do goleiro que segurou (desde o toque) e de quem arma o arremesso.
    let dono = q.maos && q.dono !== null ? q.dono : -1;
    for (const a of this.atores) {
      const g = a.gesto;
      if (!g) continue;
      const arma = (g.tipo === "lateral" || g.tipo === "reposicao") && a.corpo.tocaEm >= 0;
      const segurou = g.segura === true && this.t >= g.t && this.t < g.t + 0.35;
      if (arma || segurou) dono = a.i;
    }
    // O arremesso: ele pega a bola antes de armar o braço.
    if (dono < 0)
      for (const g of this.pendentes)
        if (g.tipo === "lateral" && g.t - this.t < 0.52 && q.dono === g.i) dono = g.i;
    const a = this.atores[dono]?.presente ? this.atores[dono]! : null;
    this.naMao = a ? dono : -1;
    let modo: string;
    let p: V3;
    const l = this.leva;
    if (a) {
      modo = `mao${dono}`;
      p = this.nasMaos(a.corpo);
      const g = a.gesto;
      const falta = g?.tipo === "chutao" ? g.t - this.t : Infinity;
      if (g && falta < 0.32 && falta > 0) {
        // O chutão: ele solta a bola, e ela cai até o pé.
        const u = 1 - falta / 0.32;
        const c = this.pontoDoGesto(a, g);
        p = {
          x: p.x + (c.x - p.x) * u,
          y: p.y + (c.y - p.y) * u,
          z: p.z + (c.z - p.z) * u * u,
        };
      }
    } else if (l && this.atores[l.i]) {
      modo = `pe${l.i}`;
      p = { ...b };
      const c = this.atores[l.i]!;
      const v = Math.hypot(c.vel.x, c.vel.y);
      if (v > 1) {
        // Cada toque solta a bola na frente, e ele chega nela de novo.
        const u = limita((this.t - l.de) / Math.max(0.1, l.ate - l.de), 0, 1);
        const solta = SOLTA * limita((v - 1) / 5, 0, 1.2) * limita((l.ate - l.de) / 0.5, 0, 1);
        const extra = Math.sin(Math.PI * u) * solta;
        p.x += (c.vel.x / v) * extra;
        p.y += (c.vel.y / v) * extra;
      }
      // Sai do corpo da tela, que pode estar um pouco fora do lugar do motor.
      const k = limita((l.ate - this.t) / 0.25, 0, 1) * limita((this.t - l.de) / 0.2, 0, 1) * 0.8;
      p.x += (c.corpo.x - c.alvo.x) * k;
      p.y += (c.corpo.y - c.alvo.y) * k;
    } else {
      modo = "solta";
      p = { ...b };
    }

    const r = this.resto;
    const salto = this.crua ? Math.hypot(b.x - this.crua.x, b.y - this.crua.y) : 0;
    const pulou = salto > 42 * dt + 0.2;
    if (this.crua && pulou && salto > 12) {
      // A bola foi reposta longe: some aqui e aparece lá.
      this.troca = { de: { ...this.bola }, em: 0 };
      Object.assign(r, { x: 0, y: 0, z: 0, vz: 0, falta: 0 });
    } else if (this.crua && !this.troca && (modo !== this.modo || pulou)) {
      // Trocar de estado (sair das mãos, chegar no pé) não dá salto: o que falta ela anda.
      r.x = this.bola.x - p.x;
      r.y = this.bola.y - p.y;
      r.z = this.bola.z - p.z;
      if (modo !== this.modo && !this.modo.startsWith("solta")) r.vz = 0;
      const d = Math.hypot(r.x, r.y);
      r.falta = Math.min(this.proximoToque(), limita(d / (d > 2 ? 9 : 5), a ? 0.25 : 0.1, 1.5));
    }
    this.modo = modo;
    this.crua = { ...b };
    if (r.falta > 0) {
      const k = Math.max(0, 1 - dt / r.falta);
      r.x *= k;
      r.y *= k;
      // Descer é com a gravidade; subir (para as mãos) é com o braço.
      if (r.z > 0 && !a) {
        r.vz -= 9.81 * dt;
        r.z = Math.max(0, r.z + r.vz * dt);
      } else r.z *= k;
      r.falta -= dt;
      if (r.falta <= 0) {
        r.x = r.y = 0;
        if (r.z > 0 && !a) r.falta = 0.001;
        else r.z = 0;
      }
    }
    if (r.z <= 0) r.vz = 0;
    this.bola = { x: p.x + r.x, y: p.y + r.y, z: Math.max(RAIO, p.z + r.z) };
    if (this.troca) {
      const m = this.troca;
      m.em += dt;
      this.aparece = Math.abs(1 - m.em / 0.16);
      if (m.em < 0.16) this.bola = { ...m.de };
      if (m.em >= 0.32) {
        this.troca = null;
        this.aparece = 1;
      }
    } else this.aparece = 1;
  }
}
