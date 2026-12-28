/**
 * As cenas fora do lance, com os corpos da partida: a entrada em campo com os cumprimentos, a saída e a
 * volta do intervalo e o fim de jogo. Seguem a coreografia aprovada na 2.5D (`cenas25d.ts`). Não mexem
 * no jogo: cada um ganha um corpo só para a cena, e o motor fica parado enquanto ela passa.
 *
 * O túnel fica no meio da lateral de cá, a da câmera da TV.
 */
import {
  apontar,
  clipesDoTipo,
  Corpo,
  LATERAL,
  olharDe,
  PASSO,
  POR_QUADRO,
  doRumo,
  rumoDe,
  type Clipe,
  type Jogo3D,
  type V2,
} from "@newbras/engine/futebol3d";
import type { CorpoNaTela, Tomada } from "./cena3d";
import type { Ponto3 } from "./escanteio3d";

export type TipoDeCena3D = "entrada" | "intervalo" | "volta" | "fim";

const TUNEL: V2 = { x: 0, y: -LATERAL - 1.6 };
/** Onde os times se perfilam, e a distância entre um e outro. */
const FILA_Y = -20;
const VAO = 1.12;
/** O visitante passa à frente da fila, a um braço de distância. */
const PASSA_Y = FILA_Y - 0.95;
const DURA: Record<TipoDeCena3D, number> = { entrada: 21, intervalo: 9, volta: 5.6, fim: 11.5 };
/** O escurecer do fim da cena (s). */
const APAGA = 0.5;
/** Na entrada: quando começam os cumprimentos, e de quanto em quanto tempo sai o próximo. */
const CUMPRIMENTO = 9;
const ENTRE = 0.72;
const PASSEIO = 1.95;

interface Ator {
  corpo: Corpo;
  /** 0 e 1: os times. 2: o trio. */
  lado: 0 | 1 | 2;
  /** O lugar dele no time, a partir do goleiro. */
  k: number;
  fila: V2;
  na: CorpoNaTela;
  /** A passada da caminhada (rad), o quanto ele está andando (0 a 1) e a rapidez (m/s). */
  passada: number;
  anda: number;
  rapidez: number;
  /** Já está no lugar dele na fila. */
  chegou: boolean;
  /** Já entrou no túnel. */
  sumiu: boolean;
}

const daComemoracao = (nome: string) =>
  clipesDoTipo("comemoracao").filter((c) => c.nome.includes(nome));

export class CenaDeCampo {
  /** Quem joga, na ordem do jogo; depois, o trio. */
  readonly jogadores: CorpoNaTela[];
  readonly trio: CorpoNaTela[];
  /** Quanto a tela está apagada (0 a 1). */
  preto = 0;
  acabou = false;
  private s = 0;
  private sobra = 0;
  private readonly atores: Ator[];
  private readonly felizes: Clipe[] = daComemoracao("happy");
  private readonly tristes: Clipe[] = daComemoracao("sad");

  constructor(
    readonly tipo: TipoDeCena3D,
    jogo: Jogo3D,
    trio: readonly V2[],
    /** Quem ganhou, no fim (null: empate). */
    private readonly vencedor: 0 | 1 | null = null,
  ) {
    const contam = [0, 0];
    const doJogo = jogo.jogadores.map((j): Ator => {
      const k = j.fora ? 0 : contam[j.time]!++;
      // O goleiro é o primeiro da fila, ao lado do trio.
      const x = (j.time ? 1 : -1) * (2.6 + k * VAO);
      const a = this.ator(j.time, k, { x, y: FILA_Y }, j.corpo.fisico.altura, j.corpo);
      a.sumiu = j.fora;
      return a;
    });
    const doTrio = trio.map((p, k) =>
      this.ator(2, k, { x: [0, -1.1, 1.1][k]!, y: FILA_Y }, 1.8, { ...p, frente: 0 }),
    );
    this.atores = [...doJogo, ...doTrio];
    this.jogadores = doJogo.map((a) => a.na);
    this.trio = doTrio.map((a) => a.na);
    if (tipo === "entrada" || tipo === "volta") {
      // Saem do túnel, um atrás do outro.
      for (const a of this.atores) {
        const c = a.corpo;
        a.fila = tipo === "volta" ? { x: c.x, y: c.y } : a.fila;
        c.colocar(a.lado === 2 ? (a.k - 1) * 0.8 : a.lado ? 1 : -1, TUNEL.y - 0.6, rumoDe(0, 1));
      }
    }
    this.mostrar();
  }

  private ator(
    lado: Ator["lado"],
    k: number,
    fila: V2,
    altura: number,
    em: V2 & { frente: number },
  ): Ator {
    const corpo = new Corpo({ maxima: 7.4, agil: 0.6, altura });
    corpo.colocar(em.x, em.y, em.frente);
    corpo.respirar((k * 0.37 + lado * 0.21) % 1);
    const na = { presente: false, x: 0, y: 0, rumo: 0, pose: new Float32Array(POR_QUADRO) };
    return {
      corpo,
      lado,
      k,
      fila,
      na,
      passada: k,
      anda: 0,
      rapidez: 0,
      chegou: false,
      sumiu: false,
    };
  }

  pular() {
    this.acabou = true;
    this.preto = 1;
  }

  andar(dt: number) {
    this.sobra += dt;
    while (this.sobra >= PASSO) {
      this.sobra -= PASSO;
      this.s += PASSO;
      for (const a of this.atores) {
        if (a.sumiu) continue;
        a.rapidez = 0;
        if (this.tipo === "entrada") this.entrar(a);
        else if (this.tipo === "volta") a.corpo.irPara(a.fila, 0.92);
        else if (this.tipo === "intervalo") this.sair(a, 0.2 + (a.k % 5) * 0.22);
        else this.terminar(a);
        a.corpo.andar();
        a.anda += (Math.min(1, a.rapidez / 1.2) - a.anda) * 0.07;
        a.passada += a.rapidez * 4.3 * PASSO;
      }
    }
    const fim = DURA[this.tipo];
    const some = this.tipo === "entrada" || this.tipo === "volta";
    this.preto = some ? limita((this.s - fim + APAGA) / APAGA) : 0;
    if (this.s >= fim) this.acabou = true;
    this.mostrar();
  }

  private mostrar() {
    for (const a of this.atores) {
      const { corpo: c, na } = a;
      na.presente = !a.sumiu && this.jaSaiu(a);
      na.x = c.x;
      na.y = c.y;
      na.rumo = c.rumo;
      na.pose.set(c.pose);
      if (!na.presente) continue;
      if (c.livre && c.velocidade < 0.6) emPe(na.pose);
      caminhada(na.pose, a.passada, a.anda, a.rapidez);
      this.bracos(a);
    }
  }

  // ---------- a entrada

  private saiEm(a: Ator): number {
    if (this.tipo === "volta") return a.k * 0.09;
    return a.lado === 2 ? a.k * 0.12 : 0.7 + a.k * 0.34;
  }
  private jaSaiu(a: Ator): boolean {
    if (this.tipo !== "entrada" && this.tipo !== "volta") return true;
    return this.s >= this.saiEm(a);
  }
  /** O visitante já deixou o lugar para cumprimentar. */
  private passando(a: Ator): boolean {
    return a.lado === 1 && this.s > CUMPRIMENTO + a.k * ENTRE;
  }

  private entrar(a: Ator) {
    const c = a.corpo;
    if (!this.jaSaiu(a)) return;
    if (this.passando(a)) {
      // Dá um passo à frente e segue pela fila, do trio até passar do último da casa.
      const desce = c.y > PASSA_Y + 0.12 && c.x > 2.2;
      if (c.x > -17)
        this.caminhar(
          a,
          desce ? { x: c.x - 1.4, y: PASSA_Y } : { x: c.x - 3, y: PASSA_Y },
          PASSEIO,
        );
      return;
    }
    const falta = Math.hypot(a.fila.x - c.x, a.fila.y - c.y);
    if (falta > 0.12 && !a.chegou) {
      // Reto até perto da fila e então abre para o lugar, como quem segue o da frente.
      const abre = c.y < FILA_Y - 7 ? 0.35 : 1;
      this.caminhar(
        a,
        { x: c.x + (a.fila.x - c.x) * abre, y: a.fila.y },
        Math.min(2.6, 0.6 + falta * 2),
      );
      return;
    }
    a.chegou = true;
    this.virar(c, rumoDe(0, -1), 0.06);
  }

  /** Vira o corpo para o rumo `para` (rad), um pouco por passo. */
  private virar(c: Corpo, para: number, k: number) {
    let d = para - c.frente;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    c.rumo += d * k;
  }

  /** Vai andando, sem correr, na direção de `p`. */
  private caminhar(a: Ator, p: V2, v: number) {
    const c = a.corpo;
    const [dx, dy] = [p.x - c.x, p.y - c.y];
    const d = Math.hypot(dx, dy);
    if (d < 0.02) return;
    // Quem vai na frente está perto demais: encurta o passo.
    let freio = 1;
    for (const o of this.atores) {
      if (o === a || o.sumiu || (this.tipo === "entrada" && !this.jaSaiu(o))) continue;
      const [ox, oy] = [o.corpo.x - c.x, o.corpo.y - c.y];
      const ao = (ox * dx + oy * dy) / d;
      const lado = Math.abs(ox * dy - oy * dx) / d;
      if (ao > 0 && ao < 0.95 && lado < 0.42)
        freio = Math.min(freio, Math.max(0.15, (ao - 0.45) * 2));
    }
    a.rapidez = v * freio;
    c.quer = { x: 0, y: 0 };
    c.x += (dx / d) * a.rapidez * PASSO;
    c.y += (dy / d) * a.rapidez * PASSO;
    this.virar(c, rumoDe(dx, dy), 0.07);
  }

  // ---------- a saída

  private sair(a: Ator, em: number) {
    const c = a.corpo;
    if (this.s < em) return c.parar();
    if (!c.livre) return;
    this.caminhar(a, { x: TUNEL.x + ((a.k % 4) - 1.5) * 0.7, y: TUNEL.y - 1 }, 2.3);
    if (c.y < TUNEL.y + 0.3 && Math.abs(c.x) < 3) a.sumiu = true;
  }

  /** Segundos em que ele ainda está na festa (ou no lamento) antes de aplaudir e sair. */
  private terminar(a: Ator) {
    const c = a.corpo;
    if (this.s > 7.4) return this.sair(a, 7.4 + (a.k % 4) * 0.25);
    const ganhou = a.lado === this.vencedor;
    if (a.lado !== 2 && this.vencedor !== null && this.s < (ganhou ? 4.6 : 7)) {
      if (!c.livre) return;
      const lista = ganhou ? this.felizes : this.tristes;
      const clipe = lista[a.k % lista.length];
      // Quem perdeu lamenta uma vez e fica de cabeça baixa; quem ganhou festeja junto.
      if (ganhou) {
        const meio = this.centro(a.lado);
        // Cada um tem o seu lugar numa roda bem fechada: ninguém entra em ninguém.
        const giro = a.k * 2.4;
        const raio = 0.75 + 0.62 * Math.sqrt(a.k);
        const lugar = { x: meio.x + Math.cos(giro) * raio, y: meio.y + Math.sin(giro) * raio };
        if (Math.hypot(lugar.x - c.x, lugar.y - c.y) > 0.9 && this.s < 2.6)
          return void c.irPara(lugar, 0.8);
        if (clipe) c.agir(clipe);
      } else if (clipe && this.s > 0.2 + (a.k % 5) * 0.3 && this.s < 2) c.agir(clipe);
      else c.parar();
      return;
    }
    // Empate (ou o fim da festa): se juntam no meio e agradecem à torcida.
    const junta = { x: c.x * 0.3 + (a.lado === 1 ? 2.5 : -2.5), y: c.y * 0.3 - 3 };
    if (
      a.lado !== 2 &&
      this.vencedor === null &&
      this.s < 4.5 &&
      Math.hypot(junta.x - c.x, junta.y - c.y) > 1
    )
      return this.caminhar(a, junta, 2.6);
    c.parar();
    this.virar(c, rumoDe(0, -1), 0.05);
  }

  /** O meio do time, sem o goleiro. */
  private centro(lado: 0 | 1): V2 {
    const l = this.atores.filter((o) => o.lado === lado && !o.sumiu && o.k > 0);
    const n = l.length || 1;
    return {
      x: l.reduce((s, o) => s + o.corpo.x, 0) / n,
      y: l.reduce((s, o) => s + o.corpo.y, 0) / n,
    };
  }

  // ---------- os braços

  private bracos(a: Ator) {
    const { corpo: c, na } = a;
    if (this.tipo === "entrada") {
      const outro = this.maoDe(a);
      if (outro) {
        const d = Math.hypot(outro.x - c.x, outro.y - c.y);
        const k = suave((1.5 - d) / 0.42);
        apontar(na.pose, na.rumo, { x: outro.x - c.x, y: outro.y - c.y, z: -0.42 }, k);
      }
      return;
    }
    if (this.tipo !== "fim" || a.lado === 2 || !c.livre) return;
    // Palmas para a torcida, no alto.
    const aplaude = this.vencedor === null || a.lado === this.vencedor;
    const k =
      suave((this.s - (this.vencedor === null ? 1.2 : 4.7)) / 0.4) * suave((9.4 - this.s) / 0.4);
    if (!aplaude || k <= 0) return;
    // Para onde ele olha, e o lado esquerdo dele.
    const f = doRumo(c.frente);
    const bate = 0.1 + 0.22 * Math.abs(Math.sin(this.s * 8.5 + a.k * 1.7));
    for (const [braco, s] of [
      ["direito", 1],
      ["esquerdo", -1],
    ] as const) {
      const lado = { x: -f.y * s, y: f.x * s };
      apontar(
        na.pose,
        na.rumo,
        {
          x: f.x * 0.45 + lado.x * (0.32 - bate),
          y: f.y * 0.45 + lado.y * (0.32 - bate),
          z: 0.85,
        },
        k,
        braco,
      );
    }
  }

  /** Quem está de frente com ele no cumprimento. */
  private maoDe(a: Ator): V2 | null {
    if (this.s < CUMPRIMENTO) return null;
    const passa = this.passando(a) && a.corpo.y < PASSA_Y + 0.35;
    if (a.lado === 1 && !passa) return null;
    let perto: V2 | null = null;
    let menor = 1.5;
    for (const o of this.atores) {
      if (o === a || o.sumiu) continue;
      const vale = passa ? o.lado !== 1 : this.passando(o) && o.corpo.y < PASSA_Y + 0.35;
      if (!vale) continue;
      const d = Math.hypot(o.corpo.x - a.corpo.x, o.corpo.y - a.corpo.y);
      if (d < menor) {
        menor = d;
        perto = o.corpo;
      }
    }
    return perto;
  }

  // ---------- a câmera

  tomada(): Tomada {
    const { s } = this;
    const vivos = this.atores.filter((a) => !a.sumiu && this.jaSaiu(a));
    const pontos = (l: readonly Ator[]): Ponto3[] =>
      l.flatMap((a): Ponto3[] => [
        [a.corpo.x, a.corpo.y, 0.1],
        [a.corpo.x, a.corpo.y, 1.95],
      ]);
    const uma = (chave: string, olho: Ponto3, p: Ponto3[], desliza = false): Tomada => ({
      chave: `${this.tipo}-${chave}`,
      olho,
      alvo: p[0]!,
      pontos: p,
      fluida: true,
      desliza,
    });
    if (this.tipo === "entrada") {
      // 1. Do gramado, a boca do túnel: eles vêm na direção da câmera.
      if (s < 4.6)
        return uma(
          "tunel",
          [6.5 - s * 0.5, -15.5, 2.1],
          [
            [-2.4, -34, 0.2],
            [2.6, -34, 2.3],
            [0, FILA_Y - 6, 0.6],
          ],
        );
      // 2. Os dois times se perfilando, do alto da lateral de cá.
      if (s < 7.6)
        return uma(
          "fila",
          [-3 + (s - 4.6) * 1.6, -43, 7],
          [
            [-15, FILA_Y, 0],
            [15, FILA_Y, 2],
          ],
        );
      // 3. Os rostos, passando pela fila da casa até o trio.
      if (s < CUMPRIMENTO + 0.6) {
        const x = 0.5 - (s - 7.6) * 3.4;
        return uma(
          "rostos",
          [x + 1.5, FILA_Y - 5.6, 1.75],
          [
            [x - 2.6, FILA_Y, 0.75],
            [x + 2.6, FILA_Y, 2.05],
          ],
        );
      }
      // 4. Os cumprimentos: a câmera acompanha quem puxa a fila.
      const x = Math.max(-9, 1.5 - (s - CUMPRIMENTO - 0.6) * 1.15);
      return uma(
        "maos",
        [x + 5.2, FILA_Y - 7.2, 2.5],
        [
          [x - 3.4, FILA_Y, 0.2],
          [x + 3, FILA_Y, 2.1],
        ],
      );
    }
    if (this.tipo === "fim" && s < 7.4) {
      const quem = this.vencedor;
      const grupo = quem === null ? vivos : vivos.filter((a) => a.lado === quem && a.k > 0);
      const meio = quem === null ? { x: 0, y: -3 } : this.centro(quem);
      const perto = grupo
        .slice()
        .sort(
          (a, b) =>
            Math.hypot(a.corpo.x - meio.x, a.corpo.y - meio.y) -
            Math.hypot(b.corpo.x - meio.x, b.corpo.y - meio.y),
        )
        .slice(0, 7);
      const gira = -1.9 + s * 0.09;
      const r = 17;
      return uma(
        "festa",
        [meio.x + Math.cos(gira) * r, Math.max(-35, meio.y + Math.sin(gira) * r), 4.6],
        pontos(perto),
      );
    }
    if (this.tipo === "volta") {
      // Voltando: a boca do túnel, e depois os dois times tomando o campo.
      if (s > 1.9)
        return uma(
          "campo",
          [-6 + s * 1.2, -58, 21],
          [
            [-24, -8, 0],
            [24, -8, 0],
            [0, 14, 2],
          ],
        );
      const x = Math.sin(s * 0.25) * 3;
      return uma(
        "tunel",
        [x + 9, -14 + s * 2.2, 5 + s],
        [
          [-7, TUNEL.y, 0],
          [7, TUNEL.y, 2.4],
          [0, FILA_Y - 3, 0.5],
        ],
      );
    }
    // Saindo: por trás de quem vai, com o túnel no fundo.
    const perto = vivos
      .slice()
      .sort(
        (a, b) =>
          Math.hypot(a.corpo.x, a.corpo.y - TUNEL.y) - Math.hypot(b.corpo.x, b.corpo.y - TUNEL.y),
      )
      .slice(0, 6);
    const n = perto.length || 1;
    const x = perto.reduce((q, a) => q + a.corpo.x, 0) / n;
    const y = perto.reduce((q, a) => q + a.corpo.y, 0) / n;
    return uma(
      "saida",
      [x * 0.6 + 5, limitar(y + 15, -16, 14), 6.5],
      [[-3, TUNEL.y, 0], [3, TUNEL.y, 2.2], ...pontos(perto)],
    );
  }
}

/** O giro no eixo que atravessa o corpo: positivo joga a ponta para trás (ele olha para -y no clipe). */
function dobrar(p: Float32Array, junta: number, graus: number, k: number) {
  const q = 3 + junta * 4;
  const m = (graus * Math.PI) / 360;
  const alvo = [Math.sin(m), 0, 0, Math.cos(m)];
  const s = p[q]! * alvo[0]! + p[q + 3]! * alvo[3]! < 0 ? -1 : 1;
  let n = 0;
  for (let i = 0; i < 4; i++) {
    p[q + i] = p[q + i]! * (1 - k) + alvo[i]! * s * k;
    n += p[q + i]! ** 2;
  }
  n = Math.sqrt(n);
  for (let i = 0; i < 4; i++) p[q + i] = p[q + i]! / n;
}

/** Fora do jogo ninguém fica agachado, pronto para arrancar: pernas esticadas e tronco reto. */
export function emPe(p: Float32Array) {
  const gira = olharDe(p, 3) / 2;
  p.set([0, 0, Math.sin(gira), Math.cos(gira)], 3);
  for (const j of [7, 8, 9, 10, 11, 12]) dobrar(p, j, 0, 1);
  dobrar(p, 1, 0, 0.8);
  p[2] = -0.012;
}

/**
 * A caminhada: a biblioteca só tem corrida. Por cima da pose parada, as pernas e os braços balançam na
 * passada `f` (rad). `k` (0 a 1) é o quanto ele está andando.
 */
function caminhada(p: Float32Array, f: number, k: number, v: number) {
  if (k < 0.01) return;
  const abre = 17 + 4.5 * Math.min(2.6, v);
  for (const [lado, fase] of [
    [0, 0],
    [1, Math.PI],
  ] as const) {
    const s = Math.sin(f + fase);
    const c = Math.cos(f + fase);
    const coxa = -(abre * s + 4);
    const joelho = 7 + 46 * Math.max(0, Math.cos(f + fase - 0.35)) ** 1.6;
    const perna = lado ? 10 : 7;
    dobrar(p, perna, coxa, k);
    dobrar(p, perna + 1, joelho, k);
    // O pé fica quase chato no chão e aponta para baixo quando sai dele.
    dobrar(p, perna + 2, -(coxa + joelho) * 0.72 + 9 * Math.max(0, -s) * (c > 0 ? 1 : 0), k);
    // O braço vai com a perna do outro lado.
    const braco = lado ? 5 : 3;
    dobrar(p, braco, abre * 0.72 * s, k);
    dobrar(p, braco + 1, -16 - 8 * Math.max(0, -s), k);
  }
  p[2] = p[2]! * (1 - k) + (-0.022 - 0.016 * Math.cos(2 * f)) * k;
}

const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
function limita(x: number): number {
  return Math.min(1, Math.max(0, x));
}
function suave(x: number): number {
  const t = limita(x);
  return t * t * (3 - 2 * t);
}
