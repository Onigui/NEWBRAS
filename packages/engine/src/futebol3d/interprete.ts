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

let arremessos: Clipe[] | null = null;

/** O movimento escolhido e daqui a quanto tempo ele deve começar (s). */
type Escolha = JeitoDeTocar & { espera: number };

export class Interprete {
  readonly atores: Ator[] = [];
  /** Onde desenhar a bola (no centro do campo), já nas mãos ou solta do pé na condução. */
  bola: V3 = { x: 0, y: 0, z: RAIO };
  /** Quem está com a bola nas mãos na tela. */
  naMao = -1;
  t = -1;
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
  avancar(t: number, q: QuadroDoMotor, bola: V3, gestos: readonly GestoTR[]): void {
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
        if (g.t > t - 0.12) this.pendentes.push(g);
      }
    const n = Math.max(1, Math.round(dt / PASSO));
    const de = this.atores.map((a) => ({ ...a.alvo }));
    const novo = this.atores.map((a) => this.lugar(q, a.i));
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
        const x = de[a.i]!.x + (p.x - de[a.i]!.x) * f;
        const y = de[a.i]!.y + (p.y - de[a.i]!.y) * f;
        const passo = dt / n;
        a.vel.x += ((x - a.alvo.x) / passo - a.vel.x) * 0.14;
        a.vel.y += ((y - a.alvo.y) / passo - a.vel.y) * 0.14;
        a.alvo = { x, y };
      }
      if (k % 2 === 1) this.ensaiar(q, b);
      for (const a of this.atores) if (a.presente) this.mover(a, b, q);
      if (k % 2 === 0) this.separar();
    }
    this.t = t;
    this.pendentes = this.pendentes.filter((g) => g.t > t - 0.05);
    this.porBola(q, b);
  }

  /**
   * O relógio da partida está parado (placa na tela, intervalo): os corpos seguem vivos. Quem corria
   * freia; depois de um gol, um time comemora e o outro lamenta.
   */
  respirar(dt: number, gol?: { autor: number; time: readonly number[] } | null): void {
    const n = Math.max(1, Math.round(Math.min(0.2, dt) / PASSO));
    if (gol && this.festa?.autor !== gol.autor) this.festa = { ...gol, em: 0 };
    if (!gol) this.festa = null;
    for (let k = 0; k < n; k++) {
      if (this.festa) this.festa.em += PASSO;
      for (const a of this.atores) {
        if (!a.presente) continue;
        const c = a.corpo;
        if (c.deitado) {
          a.caiuEm += PASSO;
          if (a.caiuEm > 0.5) {
            a.caiuEm = 0;
            c.levantar(false);
          }
        } else if (this.festa && c.livre) this.comemorar(a, this.festa);
        else if (c.livre) c.parar({ x: this.bola.x, y: this.bola.y });
        c.andar();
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
    a.presente = true;
    a.alvo = { ...p };
    a.vel = { x: 0, y: 0 };
    a.gesto = null;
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
    this.conduzir(q, b);
  }

  /** Devolve `true` quando o gesto já foi resolvido (começou ou não tem o que mostrar). */
  private tentar(a: Ator, g: GestoTR, falta: number): boolean {
    if (g.tipo === "desarmado" || g.tipo === "driblado") {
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
    const cima = g.tipo !== "carrinho" && g.tipo !== "bloqueio" && g.z > 1.15;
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
    if (!c.livre) return;
    const v = c.velocidade;
    const o = g.outro === undefined ? null : this.atores[g.outro];
    const batida = o ? volta(rumoDe(c.x - o.corpo.x, c.y - o.corpo.y) - c.frente) : 0;
    // Entrada de carrinho derruba; o resto só desequilibra.
    const derruba = o?.gesto?.tipo === "carrinho" && Math.abs(o.gesto.t - g.t) < 0.3;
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
    a.chaoAte = g.t + 1.2;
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

  private mover(a: Ator, b: V3, q: QuadroDoMotor) {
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
    const puxa = longe > 0.25 ? 2.1 : longe > 0.1 ? 1 : 0;
    let qx = a.vel.x + ex * puxa;
    let qy = a.vel.y + ey * puxa;
    const quer = Math.hypot(qx, qy);
    if (quer < 0.35) qx = qy = 0;
    c.quer = { x: qx, y: qy };
    // Devagar, olha a bola (anda de lado e de costas); correndo, olha para onde corre.
    const aBola = Math.hypot(b.x - c.x, b.y - c.y);
    c.olhar = v < 3.4 && q.dono !== a.i && aBola > 0.6 ? rumoDe(b.x - c.x, b.y - c.y) : null;
    const tocou = c.andar();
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
      const k = Math.min(longe, 0.012 * (0.35 + 0.16 * v) * (c.acao ? 1.6 : 1) + longe * 0.004);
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

  private porBola(q: QuadroDoMotor, b: V3) {
    // Nas mãos: do goleiro que segurou e de quem arma o arremesso.
    let dono = q.maos && q.dono !== null ? q.dono : -1;
    for (const a of this.atores)
      if (
        a.gesto &&
        (a.gesto.tipo === "lateral" || a.gesto.tipo === "reposicao") &&
        a.corpo.tocaEm >= 0
      )
        dono = a.i;
    const c = this.atores[dono]?.presente ? this.atores[dono]!.corpo : null;
    this.naMao = c ? dono : -1;
    if (c) {
      const e = c.junta(MAO_ESQUERDA, 0, 0, -0.33);
      const d = c.junta(MAO_DIREITA, 0, 0, -0.33);
      const alvo = {
        x: (e.x + d.x) / 2,
        y: (e.y + d.y) / 2,
        z: Math.max(RAIO, (e.z + d.z) / 2),
      };
      const k = Math.hypot(alvo.x - this.bola.x, alvo.y - this.bola.y) > 3 ? 1 : 0.5;
      this.bola = {
        x: this.bola.x + (alvo.x - this.bola.x) * k,
        y: this.bola.y + (alvo.y - this.bola.y) * k,
        z: this.bola.z + (alvo.z - this.bola.z) * k,
      };
      return;
    }
    const l = this.leva;
    let [x, y] = [b.x, b.y];
    if (l) {
      const a = this.atores[l.i]!;
      const v = Math.hypot(a.vel.x, a.vel.y);
      if (v > 1) {
        // Cada toque solta a bola na frente, e ele chega nela de novo.
        const u = limita((this.t - l.de) / Math.max(0.1, l.ate - l.de), 0, 1);
        const solta = SOLTA * limita(v / 6, 0, 1.2) * limita((l.ate - l.de) / 0.5, 0, 1);
        const extra = Math.sin(Math.PI * u) * solta;
        // Sai do corpo da tela, que pode estar um pouco fora do lugar do motor.
        const k = limita((l.ate - this.t) / 0.25, 0, 1);
        x += (a.vel.x / v) * extra + (a.corpo.x - a.alvo.x) * k * 0.8;
        y += (a.vel.y / v) * extra + (a.corpo.y - a.alvo.y) * k * 0.8;
      }
    }
    // Trocar de estado (sair das mãos, começar a conduzir) não pode dar salto na bola.
    this.bola = { x, y, z: b.z };
  }
}
