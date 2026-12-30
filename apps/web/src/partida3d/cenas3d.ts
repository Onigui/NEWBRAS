/**
 * As cenas fora do lance, com os corpos da partida: a entrada em campo com os cumprimentos, a saída e a
 * volta do intervalo e o fim de jogo. Seguem a coreografia aprovada na 2.5D (`cenas25d.ts`). Não mexem
 * no jogo: cada um ganha um corpo só para a cena, e o motor fica parado enquanto ela passa.
 *
 * O túnel fica no meio da lateral de cá, a da câmera da TV.
 */
import {
  apontar,
  aVontade,
  cabisbaixo,
  clipesDoTipo,
  Corpo,
  LATERAL,
  palmas,
  PASSO,
  POR_QUADRO,
  pulinho,
  rumoDe,
  type Clipe,
  type Jeito,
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
const DURA: Record<TipoDeCena3D, number> = { entrada: 21, intervalo: 9, volta: 6.4, fim: 13.6 };
/** O escurecer do fim da cena (s). */
const APAGA = 0.5;
/** Na entrada: quando começam os cumprimentos, e de quanto em quanto tempo sai o próximo. */
const CUMPRIMENTO = 9;
const ENTRE = 0.72;
const PASSEIO = 1.95;
/** No fim: até quando dura a roda dos campeões, e quando todo mundo começa a sair (s). */
const RODA = 6.6;
const SAIDA = 9.6;

interface Ator {
  corpo: Corpo;
  /** 0 e 1: os times. 2: o trio. */
  lado: 0 | 1 | 2;
  /** O lugar dele no time, a partir do goleiro. */
  k: number;
  fila: V2;
  na: CorpoNaTela;
  /** O jeito de cada um (0 a 1): o passo, a pressa, para onde olha. */
  sorte: number;
  /** Quanto já entrou na roda do time (0 a 1). */
  naRoda: number;
  /** Já está no lugar dele na fila. */
  chegou: boolean;
  /** Já entrou no túnel. */
  sumiu: boolean;
}

const MAXIMA = 7.4;
/** Um número de 0 a 1 para cada um, sempre o mesmo. */
const sorteDe = (k: number, lado: number) => (k * 0.618034 + lado * 0.37 + 0.13) % 1;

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
    const corpo = new Corpo({ maxima: MAXIMA, agil: 0.6, altura });
    corpo.alerta = 0;
    corpo.colocar(em.x, em.y, em.frente);
    corpo.respirar((k * 0.37 + lado * 0.21) % 1);
    const na = { presente: false, x: 0, y: 0, rumo: 0, pose: new Float32Array(POR_QUADRO) };
    return {
      corpo,
      lado,
      k,
      fila,
      na,
      sorte: sorteDe(k, lado),
      naRoda: 0,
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
        a.corpo.vista = null;
        if (this.tipo === "entrada") this.entrar(a);
        else if (this.tipo === "volta") this.voltar(a);
        else if (this.tipo === "intervalo") this.sair(a, 0.3 + a.sorte * 1.8);
        else this.terminar(a);
        a.corpo.andar();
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
      if (c.livre) this.bracos(a);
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
    c.parar({ x: c.x, y: c.y - 10 });
    // O trio e quem espera o cumprimento olham quem vem; os outros, a torcida e o companheiro do lado.
    const vem = this.quemVem();
    if (vem && a.lado !== 1 && Math.hypot(vem.x - c.x, vem.y - c.y) < 7)
      c.vista = rumoDe(vem.x - c.x, vem.y - c.y);
    else {
      const passeia = Math.sin(this.s * (0.35 + 0.3 * a.sorte) + a.sorte * 9);
      c.vista = rumoDe(0, -1) + 0.8 * Math.tanh(3 * passeia - 1.2);
    }
  }

  /** Quem puxa a fila dos cumprimentos. */
  private quemVem(): V2 | null {
    let menor: Ator | null = null;
    for (const o of this.atores)
      if (this.passando(o) && !o.sumiu && o.corpo.x > -14 && (!menor || o.corpo.x < menor.corpo.x))
        menor = o;
    return menor?.corpo ?? null;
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
    const vai = v * freio;
    c.quer = { x: (dx / d) * vai, y: (dy / d) * vai };
    c.olhar = null;
  }

  /** Do túnel para o seu lugar, trotando, cada um no seu ritmo. */
  private voltar(a: Ator) {
    if (!this.jaSaiu(a)) return;
    const c = a.corpo;
    const falta = Math.hypot(a.fila.x - c.x, a.fila.y - c.y);
    if (falta < 0.6) return c.parar({ x: 0, y: 0 });
    this.caminhar(a, a.fila, Math.min(3.3 + 2 * a.sorte, 0.7 + falta * 1.2));
  }

  // ---------- a saída

  private sair(a: Ator, em: number) {
    const c = a.corpo;
    if (!c.livre) return;
    if (this.s < em) return c.parar();
    // Uns trotam, a maioria anda; cada um olha um companheiro ou o adversário mais perto.
    const v = a.sorte > 0.75 ? 3.1 : 1.6 + a.sorte;
    this.caminhar(a, { x: TUNEL.x + ((a.k % 4) - 1.5) * 0.7, y: TUNEL.y - 1 }, v);
    const o = this.vizinho(a);
    if (o && Math.sin(this.s * 0.8 + a.sorte * 12) > 0.2) c.vista = rumoDe(o.x - c.x, o.y - c.y);
    if (c.y < TUNEL.y + 0.3 && Math.abs(c.x) < 3) a.sumiu = true;
  }

  private vizinho(a: Ator): V2 | null {
    let perto: V2 | null = null;
    let menor = 4;
    for (const o of this.atores) {
      if (o === a || o.sumiu) continue;
      const d = Math.hypot(o.corpo.x - a.corpo.x, o.corpo.y - a.corpo.y);
      if (d < menor) [menor, perto] = [d, o.corpo];
    }
    return perto;
  }

  /** A roda dos campeões, o lamento de quem perdeu ou o aperto de mão do empate; depois, a saída. */
  private terminar(a: Ator) {
    const c = a.corpo;
    if (this.s > SAIDA) return this.sair(a, SAIDA + a.sorte);
    if (a.lado === 2) return c.parar({ x: 0, y: -30 });
    if (this.vencedor === null) {
      // Vão para perto do meio e agradecem à torcida.
      const junta = { x: c.x * 0.3 + (a.lado === 1 ? 2.5 : -2.5), y: c.y * 0.3 - 3 };
      if (this.s < 4.5 && Math.hypot(junta.x - c.x, junta.y - c.y) > 1)
        return this.caminhar(a, junta, 1.9 + a.sorte);
      return c.parar({ x: c.x, y: c.y - 10 });
    }
    if (a.lado === this.vencedor) return this.festejar(a);
    // Quem perdeu: uns caem no chão, outros ficam com as mãos na cabeça ou na cintura.
    if (!c.livre) return;
    const clipe = this.tristes[a.k % this.tristes.length];
    if (a.sorte < 0.34 && clipe && this.s > 0.2 + a.sorte && this.s < 1.6) return c.agir(clipe);
    if (a.sorte > 0.7 && this.s > 1 + a.sorte) {
      this.caminhar(a, { x: c.x + (c.x > 0 ? -3 : 3), y: c.y - 2 }, 0.9);
      return;
    }
    c.parar();
  }

  private festejar(a: Ator) {
    const c = a.corpo;
    if (!c.livre) return;
    const meio = (this.meioDaRoda ??= this.centro(a.lado as 0 | 1));
    const n = this.atores.filter((o) => o.lado === a.lado && !o.sumiu).length;
    // Uma roda fechada, ombro com ombro, na ordem em que eles já estão em volta do meio.
    const vez = this.ordemNaRoda(a.lado as 0 | 1).indexOf(a);
    const giro = (vez / n) * 2 * Math.PI - Math.PI;
    const raio = Math.max(1, (n * 0.66) / (2 * Math.PI));
    const lugar = { x: meio.x + Math.cos(giro) * raio, y: meio.y + Math.sin(giro) * raio };
    const falta = Math.hypot(lugar.x - c.x, lugar.y - c.y);
    if (this.s > RODA) return c.parar({ x: c.x, y: c.y - 10 });
    if (falta > 0.35) {
      c.irPara(lugar, 0.62 + 0.3 * a.sorte);
      return;
    }
    a.naRoda = Math.min(1, a.naRoda + PASSO / 0.35);
    c.parar(meio);
  }
  private meioDaRoda: V2 | null = null;
  private roda: Ator[] | null = null;
  private ordemNaRoda(lado: 0 | 1): Ator[] {
    const m = this.meioDaRoda!;
    return (this.roda ??= this.atores
      .filter((o) => o.lado === lado && !o.sumiu)
      .sort(
        (p, q) =>
          Math.atan2(p.corpo.y - m.y, p.corpo.x - m.x) -
          Math.atan2(q.corpo.y - m.y, q.corpo.x - m.x),
      ));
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
    if (this.tipo === "intervalo" || (this.tipo === "fim" && this.s > SAIDA)) {
      // Cansado: a cabeça baixa de uns, a mão na cintura de outros.
      if (a.lado !== 2 && a.sorte > 0.35 && a.sorte < 0.6) cabisbaixo(na.pose, 0.6);
      return;
    }
    if (this.tipo !== "fim" || a.lado === 2) return;
    const perdeu = this.vencedor !== null && a.lado !== this.vencedor;
    if (perdeu) {
      const jeito: Jeito = a.sorte < 0.55 ? "maos-na-cabeca" : "cintura";
      const parado = suave((this.s - 0.5) / 0.5) * suave(1 - c.velocidade / 0.6);
      const ainda = jeito === "cintura" ? 1 : suave((4.6 - this.s) / 0.5);
      aVontade(na.pose, this.s + a.sorte * 9, jeito, parado * ainda);
      cabisbaixo(na.pose, suave((this.s - 1) / 0.8));
      return;
    }
    if (a.naRoda > 0 && this.s < RODA + 0.3) {
      // Todos pulam juntos, com os braços nos ombros dos vizinhos.
      const k = suave(a.naRoda) * suave((RODA + 0.3 - this.s) / 0.3);
      const sobe = Math.abs(Math.sin(this.s * 6.6 + a.sorte * 0.5));
      pulinho(na.pose, 0.2 * sobe * sobe, k);
      const roda = this.roda!;
      const vez = roda.indexOf(a);
      for (const [braco, o] of [
        ["esquerdo", roda.at(vez - 1)!],
        ["direito", roda[(vez + 1) % roda.length]!],
      ] as const) {
        const d = { x: o.corpo.x - c.x, y: o.corpo.y - c.y, z: -0.05 };
        if (Math.hypot(d.x, d.y) < 1.3) apontar(na.pose, na.rumo, d, k * o.naRoda, braco);
      }
      return;
    }
    // Palmas para a torcida, no alto.
    const de = this.vencedor === null ? 1.4 : RODA + 0.3;
    const k = suave((this.s - de - a.sorte * 0.6) / 0.4) * suave((SAIDA + 1 - this.s) / 0.4);
    palmas(na.pose, this.s + a.sorte * 5, 1, k);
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
    if (this.tipo === "fim" && s < SAIDA) {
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

const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
function limita(x: number): number {
  return Math.min(1, Math.max(0, x));
}
function suave(x: number): number {
  const t = limita(x);
  return t * t * (3 - 2 * t);
}
