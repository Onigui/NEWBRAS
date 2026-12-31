/**
 * O replay e as câmeras da bola parada na partida com corpo. A tela guarda os últimos segundos do
 * jogo (cada corpo e a bola) e, quando a cena corta, mostra de novo o que valeu a pena, de perto e
 * mais devagar, enquanto o motor já deixou todo mundo no lugar da cobrança.
 */
import {
  LATERAL,
  LINHA,
  misturarPose,
  POR_QUADRO,
  type Jogo3D,
  type Repeticao,
} from "@newbras/engine/futebol3d";
import type { CorpoNaTela, Tomada } from "./cena3d";

/** Um quadro guardado a cada 20 ms, por 10 segundos. */
const PASSOS = 2;
const GUARDA = 10 / (PASSOS * 0.01);

interface Quadro {
  t: number;
  bola: { x: number; y: number; z: number };
  /** Por jogador: x, y, rumo e a pose. */
  dados: Float32Array;
  clipes: unknown[];
  presentes: boolean[];
}

const POR_CORPO = 3 + POR_QUADRO;

export class Gravador {
  private readonly quadros: Quadro[] = [];

  gravar(g: Jogo3D) {
    if (g.passo % PASSOS !== 0) return;
    // Reaproveita o quadro mais velho, para não encher a memória.
    const q: Quadro =
      this.quadros.length >= GUARDA
        ? this.quadros.shift()!
        : {
            t: 0,
            bola: { x: 0, y: 0, z: 0 },
            dados: new Float32Array(g.jogadores.length * POR_CORPO),
            clipes: [],
            presentes: [],
          };
    // Entrou alguém do banco: o quadro reaproveitado não tem lugar para ele.
    if (q.dados.length < g.jogadores.length * POR_CORPO)
      q.dados = new Float32Array(g.jogadores.length * POR_CORPO);
    q.t = g.t;
    q.bola.x = g.bola.p.x;
    q.bola.y = g.bola.p.y;
    q.bola.z = g.bola.p.z;
    g.jogadores.forEach((j, i) => {
      const o = i * POR_CORPO;
      q.dados[o] = j.corpo.x;
      q.dados[o + 1] = j.corpo.y;
      q.dados[o + 2] = j.corpo.rumo;
      q.dados.set(j.corpo.pose, o + 3);
      q.clipes[i] = j.corpo.clipe;
      q.presentes[i] = !j.fora;
    });
    this.quadros.push(q);
  }

  get vazio(): boolean {
    return this.quadros.length === 0;
  }

  esquecer() {
    this.quadros.length = 0;
  }

  /** O pedaço que dá para mostrar, dentro do que foi pedido (null: não gravou o bastante). */
  trecho(r: Repeticao): { de: number; ate: number } | null {
    const [a, b] = [this.quadros[0], this.quadros.at(-1)];
    if (!a || !b) return null;
    const de = Math.max(r.de, a.t);
    const ate = Math.min(r.ate, b.t);
    return ate - de > 0.8 ? { de, ate } : null;
  }

  /** Põe em `corpos` e devolve a bola como estavam no instante `t`. */
  mostrar(t: number, corpos: CorpoNaTela[]): { x: number; y: number; z: number } {
    const l = this.quadros;
    let k = l.findIndex((q) => q.t >= t);
    if (k < 0) k = l.length - 1;
    const b = l[k]!;
    const a = l[Math.max(0, k - 1)]!;
    const f = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 1;
    corpos.forEach((c, i) => {
      const o = i * POR_CORPO;
      // Quem ainda não tinha entrado não aparece no que passou.
      c.presente = !!b.presentes[i] && a.presentes[i] !== undefined;
      if (!c.presente) return;
      c.x = a.dados[o]! + (b.dados[o]! - a.dados[o]!) * f;
      c.y = a.dados[o + 1]! + (b.dados[o + 1]! - a.dados[o + 1]!) * f;
      c.rumo = b.dados[o + 2]!;
      c.pose.set(b.dados.subarray(o + 3, o + POR_CORPO));
      // Na troca de movimento, a pose de antes está em outro giro: vale a de depois.
      if (a.clipes[i] === b.clipes[i] && a.dados[o + 2] === b.dados[o + 2])
        misturarPose(a.dados.subarray(o + 3, o + POR_CORPO), c.pose, f);
    });
    return {
      x: a.bola.x + (b.bola.x - a.bola.x) * f,
      y: a.bola.y + (b.bola.y - a.bola.y) * f,
      z: a.bola.z + (b.bola.z - a.bola.z) * f,
    };
  }
}

/** No impedimento a imagem para no instante do passe, e as linhas são traçadas (s). */
export const CONGELA = 3.6;
/** Quanto cada linha já foi traçada, `s` segundos depois de a imagem parar. */
export function tracado(s: number): { defesa: number; ataque: number } {
  const macio = (x: number) => {
    const k = limita(x, 0, 1);
    return k * k * (3 - 2 * k);
  };
  return { defesa: macio((s - 0.4) / 0.6), ataque: macio((s - 1.2) / 0.6) };
}

const limita = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Quanto do fim do gol passa de novo, de trás da rede (s). */
export const SEGUNDO_ANGULO = 2;

/** Quanto o replay desacelera: quase parado no contato, mais solto no resto. */
export function andamento(r: Repeticao, t: number, fim: number, angulo: 0 | 1 = 0): number {
  if (angulo) return 0.42;
  if (r.efeito) {
    const d = t - r.efeito.em;
    return d > -0.55 && d < 0.18 ? 0.22 : d < 0 ? 0.65 : 0.8;
  }
  if (r.tipo === "falta") return Math.abs(t - (r.de + 1.5)) < 0.35 ? 0.3 : 0.65;
  // A jogada do gol começa na velocidade do jogo e só depois desacelera.
  if (r.tipo === "gol") return fim - t < 1 ? 0.45 : t - r.de < 1.6 ? 1 : 0.7;
  return 0.55;
}

/** De onde a câmera vê o replay. */
export function tomadaDoReplay(
  r: Repeticao,
  corpos: readonly CorpoNaTela[],
  bola: { x: number; y: number; z: number },
  angulo: 0 | 1 = 0,
): Tomada {
  if (angulo) {
    // De trás da rede, um pouco de lado: a bola vem na direção de quem vê.
    const s = Math.sign(r.ponto.x) || 1;
    const de = r.chute ?? { x: s * 38, y: 0 };
    const lado = de.y > 0 ? -1 : 1;
    return {
      chave: "replay-rede",
      olho: [s * (LINHA + 4.6), lado * 3.4, 2.7],
      alvo: [
        bola.x + (de.x - bola.x) * 0.35,
        bola.y + (de.y - bola.y) * 0.35,
        limita(bola.z * 0.5, 0.6, 1.6) + 0.3,
      ],
    };
  }
  const quem = corpos[r.quem];
  const p = quem ?? r.ponto;
  if (r.tipo === "falta") {
    // De perto, na altura do joelho, sempre do lado de dentro do campo.
    const lado = r.ponto.y > -24 ? -1 : 1;
    return {
      chave: "replay",
      olho: [r.ponto.x - Math.sign(r.ponto.x || 1) * 4, r.ponto.y + lado * 9, 2.1],
      alvo: [p.x, p.y, 0.8],
    };
  }
  if (r.linhas) {
    // Da lateral, na altura da linha: ela aparece reta, e dá para ver quem está à frente de quem.
    const { atacante, defensor, s } = r.linhas;
    const l = defensor.p.x;
    const [a, b] = [atacante.p, defensor.i < 0 ? atacante.p : defensor.p];
    const perto = Math.min(a.y, b.y);
    return {
      chave: "replay",
      olho: [l - s * 1.6, Math.max(perto - 17, -LATERAL - 10), 5.2],
      alvo: [l, (a.y + b.y) / 2, 1],
      pontos: [
        [l - s * 4.5, perto, 0],
        [a.x + s * 2.5, perto, 0],
        [a.x, a.y, 2.1],
        [b.x, b.y, 2.1],
      ],
      fluida: true,
    };
  }
  if (r.tipo === "impedimento")
    return { chave: "replay", olho: [p.x, -LATERAL - 2, 13], alvo: [p.x, p.y * 0.4 + 4, 0] };
  // Bicicleta, voleio e peixinho: de perto e de lado, em quem faz; depois do contato, a bola indo.
  if (r.efeito) {
    const { ponto } = r.efeito;
    const s = Math.sign(ponto.x) || 1;
    const lado = ponto.y > 0 ? -1 : 1;
    const dele = corpos[r.efeito.quem];
    const foi = Math.hypot(bola.x - ponto.x, bola.y - ponto.y) > 1.6 && bola.x * s > ponto.x * s;
    const olho: [number, number, number] = [ponto.x - s * 2.6, ponto.y + lado * 7.4, 1.25];
    return {
      chave: "replay",
      olho,
      alvo:
        foi || !dele
          ? [bola.x, bola.y, limita(bola.z, 0.8, 2.4)]
          : [dele.x + (ponto.x - dele.x) * 0.35, dele.y + (ponto.y - dele.y) * 0.35, 1.35],
    };
  }
  const s = Math.sign(r.tipo === "gol" ? r.ponto.x : bola.x) || 1;
  // De longe (e de falta): por trás de quem bate, indo com a bola, sempre com o gol na imagem.
  const de = r.chute ?? r.ponto;
  if ((r.tipo === "chute" || r.chute) && LINHA - de.x * s > 13.5) {
    const [dx, dy] = [LINHA * s - de.x, -de.y];
    const n = Math.hypot(dx, dy);
    const [ux, uy] = [dx / n, dy / n];
    const foi = limita((bola.x - de.x) * ux + (bola.y - de.y) * uy, 0, n);
    // Um pouco de lado, para o corpo de quem bate não tampar a bola.
    const lado = de.y > 0 ? 1 : -1;
    const atras = foi * 0.5 - 8.6;
    return {
      chave: "replay",
      olho: [
        de.x + ux * atras - uy * 3.3 * lado * s,
        de.y + uy * atras + ux * 3.3 * lado * s,
        2.6 + foi * 0.03,
      ],
      alvo: [
        bola.x + (LINHA * s - bola.x) * 0.45,
        bola.y * 0.55,
        limita(bola.z * 0.55, 0.4, 1.6) + 0.6,
      ],
    };
  }
  // Chute e gol de perto: da lateral da pequena área, acompanhando a bola.
  const lado = r.tipo === "gol" ? -1 : -Math.sign(r.ponto.y || 1);
  return {
    chave: "replay",
    olho: [s * 47, lado * 18, 3.2],
    alvo: [limita(bola.x, -LINHA, LINHA), bola.y, limita(bola.z, 0.8, 3)],
  };
}
