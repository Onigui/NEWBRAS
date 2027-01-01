/**
 * A bancada de jogadas: cada jogada do futebol montada no campo do mesmo jeito, muitas vezes, com a conta de
 * quantas deram certo. Serve para achar o que o motor faz de errado sem depender de ver o lance passar num
 * jogo. As faixas saem do que se vê nos jogos estudados (`docs/ESTUDO-YOUTUBE.md`) e do que é absurdo em
 * qualquer futebol. `pnpm --filter @newbras/engine jogadas` mostra a tabela; `jogadas3d.test.ts` vigia.
 *
 * Tudo aqui é no quadro de quem ataca: o time 0 ataca para x positivo.
 */
import { mirar } from "./bola";
import { timeDeExibicao } from "./elencos";
import { Jogo3D, type EventoDoJogo, type Jogador3 } from "./jogo3d";
import { dist, limita, rumoDe, type V2 } from "./vetor";

export type Fim = "certo" | "errado" | "normal";
export interface Jogada {
  nome: string;
  /** O que se espera, em uma linha. */
  espera: string;
  /** Mínimo de vezes em que dá certo e máximo em que dá errado (0 a 1), com times iguais. */
  certo: number;
  errado: number;
  roda(b: Bancada): { fim: Fim; conta: string };
}

/** Meio-campo de um lado do outro: x de 0 (fundo) a 1 (frente). */
const FRENTE: Record<string, number> = { G: 0, Z: 0.05, L: 0.15, M: 0.55, A: 1 };

export class Bancada {
  readonly g: Jogo3D;
  readonly s: 1 | -1;
  constructor(semente: string, nota: number, deles = nota) {
    const g = (this.g = new Jogo3D({
      semente,
      neutro: true,
      diaNormal: true,
      casa: timeDeExibicao("Rubro", nota, "4-3-3"),
      fora: timeDeExibicao("Celeste", deles, "4-4-2"),
    }));
    while (g.arbitro.fase !== "jogo") g.umPasso();
    for (let i = 0; i < 50; i++) g.umPasso();
    this.s = g.ataca[0];
  }

  /** Os dois times armados em volta da bola, como no meio de uma jogada. */
  armar(bola: V2): void {
    const { g } = this;
    for (const j of g.jogadores) {
      if (!j.ativo || j.fora) continue;
      const u = FRENTE[j.vaga.posicao] ?? 0.5;
      const largo = ((j.vaga.y - 34) / 34) * 27;
      if (j.goleiro)
        this.por(j, { x: j.time ? 50 : -50 + limita((bola.x + 10) / 50, 0, 1) * 9, y: 0 });
      else if (j.time === 0)
        this.por(j, { x: limita(bola.x - 20 + 36 * u, -44, 43), y: largo + bola.y * 0.12 });
      else
        this.por(j, {
          x: limita(bola.x + 24 - 24 * u, -30, 42),
          y: -largo * 0.72 + bola.y * 0.25,
        });
      j.intencao = null;
    }
  }

  /** Põe o jogador em `p`, olhando para `olha` (por padrão, para o gol que ele ataca), já a `vel` m/s. */
  por(j: Jogador3, p: V2, olha?: V2, vel = 0): void {
    const a = this.noCampo(p);
    const o = this.noCampo(olha ?? { x: j.time ? -52 : 52, y: p.y });
    j.corpo.colocar(a.x, a.y, rumoDe(o.x - a.x, o.y - a.y));
    const d = dist(a, o) || 1;
    if (vel) j.corpo.embalar({ x: ((o.x - a.x) / d) * vel, y: ((o.y - a.y) / d) * vel });
  }

  /** A bola no pé dele, com ele de dono. */
  noPe(j: Jogador3): void {
    const { g, s } = this;
    const lado = j.time ? -s : s;
    g.bola.p = { x: j.corpo.x + 0.45 * lado, y: j.corpo.y, z: 0.11 };
    g.bola.tocar({ x: j.corpo.vx, y: j.corpo.vy, z: 0 });
    g.tocou(j, "toque");
    g.posse = j.time;
    g.destinatario = -1;
    // (Quem deu a saída de bola já pode tocar nela de novo.)
    g.arbitro.cobrou = -1;
    g.ultimo = j.i;
    g.ultimoEm = g.posseEm = g.donoDesde = g.t;
  }

  /** Passe de `de` para `para`, rasteiro a `vel` m/s ou pelo alto em `alto` segundos. */
  passe(de: Jogador3, para: Jogador3, vel: number, alto = 0, onde?: V2): void {
    const { g } = this;
    this.noPe(de);
    const a = onde ? this.noCampo(onde) : para.corpo;
    const d = dist(g.bola.p, a) || 1;
    g.bola.tocar(
      alto
        ? mirar(g.bola.p, { x: a.x, y: a.y, z: 1.2 }, d / alto)
        : { x: ((a.x - g.bola.p.x) / d) * vel, y: ((a.y - g.bola.p.y) / d) * vel, z: 0 },
    );
    g.tocou(de, "passe", para.i);
  }

  noCampo(p: V2): V2 {
    return { x: p.x * this.s, y: p.y * this.s };
  }
  /** Um ângulo a partir da direção do gol atacado (positivo para y crescente), como rumo no campo. */
  rumo(a: number): number {
    return rumoDe(Math.cos(a) * this.s, Math.sin(a) * this.s);
  }
  /** Um ponto do campo no quadro de quem ataca. */
  q(p: V2): V2 {
    return { x: p.x * this.s, y: p.y * this.s };
  }
  /** O jogador do time na posição, o mais perto de `p`. */
  quem(time: 0 | 1, posicao: string, p: V2 = { x: 0, y: 0 }): Jogador3 {
    const a = this.noCampo(p);
    return this.g
      .doTime(time)
      .filter((j) => j.vaga.posicao === posicao)
      .sort((x, y) => dist(x.corpo, a) - dist(y.corpo, a))[0]!;
  }

  /** Roda até `s` segundos ou até `para` devolver alguma coisa. Devolve também o que aconteceu. */
  rodar<T>(s: number, para: (novos: EventoDoJogo[]) => T | undefined): { r?: T; t: number } {
    const { g } = this;
    let vistos = g.eventos.length;
    const t0 = g.t;
    while (g.t - t0 < s) {
      g.umPasso();
      const novos = g.eventos.slice(vistos);
      vistos = g.eventos.length;
      const r = para(novos);
      if (r !== undefined) return { r, t: g.t - t0 };
    }
    return { t: g.t - t0 };
  }
}
