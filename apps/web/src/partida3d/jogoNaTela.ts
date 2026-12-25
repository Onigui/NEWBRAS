/**
 * A partida com corpo na tela: o motor anda em passos fixos de 10 ms e a tela, no tempo dela. Entre
 * dois passos, cada corpo e a bola ficam no meio do caminho (sem isso, o movimento treme).
 */
import { LINHA, misturarPose, PASSO, POR_QUADRO, type Jogo3D } from "@newbras/engine/futebol3d";
import type { CenaPronta, CorpoNaTela } from "./cena3d";

/** Quanto a bola leva para sumir e aparecer quando é reposta em outro lugar (s). */
const TROCA = 0.16;

interface Antes {
  x: number;
  y: number;
  rumo: number;
  clipe: unknown;
  pose: Float32Array;
}

export class JogoNaTela {
  private acumulado = 0;
  private readonly antes: Antes[];
  private bolaAntes: { x: number; y: number; z: number };
  private readonly corpos: CorpoNaTela[];
  private cortes: number;
  private reposicoes: number;
  private troca: { de: { x: number; y: number; z: number }; em: number } | null = null;

  constructor(readonly jogo: Jogo3D) {
    this.antes = jogo.jogadores.map(() => ({
      x: 0,
      y: 0,
      rumo: 0,
      clipe: null,
      pose: new Float32Array(POR_QUADRO),
    }));
    this.corpos = jogo.jogadores.map(() => ({
      presente: true,
      x: 0,
      y: 0,
      rumo: 0,
      pose: new Float32Array(POR_QUADRO),
    }));
    this.bolaAntes = { ...jogo.bola.p };
    this.cortes = jogo.cortes;
    this.reposicoes = jogo.reposicoes;
    this.guardar();
  }

  private guardar() {
    this.jogo.jogadores.forEach((j, i) => {
      const a = this.antes[i]!;
      const c = j.corpo;
      a.x = c.x;
      a.y = c.y;
      a.rumo = c.rumo;
      a.clipe = c.clipe;
      a.pose.set(c.pose);
    });
    this.bolaAntes = { ...this.jogo.bola.p };
  }

  /** Anda `dt` segundos e devolve a cena pronta para desenhar. */
  avancar(dt: number, camera: CenaPronta["camera"]): CenaPronta {
    const g = this.jogo;
    this.acumulado += dt;
    while (this.acumulado >= PASSO && !g.arbitro.acabou) {
      this.acumulado -= PASSO;
      this.guardar();
      g.umPasso();
      if (g.reposicoes !== this.reposicoes) {
        this.reposicoes = g.reposicoes;
        this.troca = { de: { ...this.bolaAntes }, em: 0 };
        this.bolaAntes = { ...g.bola.p };
      }
    }
    if (g.arbitro.acabou) this.acumulado = 0;
    const corta = g.cortes !== this.cortes;
    this.cortes = g.cortes;
    const f = corta ? 1 : Math.min(1, this.acumulado / PASSO);
    g.jogadores.forEach((j, i) => {
      const a = this.antes[i]!;
      const c = j.corpo;
      const t = this.corpos[i]!;
      t.presente = !j.fora;
      const pulou = corta || Math.hypot(c.x - a.x, c.y - a.y) > 1;
      const k = pulou ? 1 : f;
      t.x = a.x + (c.x - a.x) * k;
      t.y = a.y + (c.y - a.y) * k;
      t.pose.set(c.pose);
      t.rumo = c.rumo;
      // Na troca de movimento, a pose de antes está em outro giro: vale a de agora.
      if (a.clipe === c.clipe && !pulou) {
        misturarPose(a.pose, t.pose, k);
        t.rumo = a.rumo + (c.rumo - a.rumo) * k;
      }
    });
    const p = g.bola.p;
    const b = this.bolaAntes;
    let bola = {
      x: b.x + (p.x - b.x) * f,
      y: b.y + (p.y - b.y) * f,
      z: b.z + (p.z - b.z) * f,
    };
    let aparece = 1;
    if (this.troca) {
      this.troca.em += dt;
      aparece = Math.min(1, Math.abs(1 - this.troca.em / TROCA));
      if (this.troca.em < TROCA) bola = { ...this.troca.de };
      else if (this.troca.em >= TROCA * 2) this.troca = null;
    }
    const { arbitro } = g;
    const chutou =
      arbitro.fase === "jogo" &&
      (g.ultimoToque === "chute" || g.ultimoToque === "cabeceio") &&
      g.t - g.ultimoEm < 1.3;
    const quem = g.jogadores[g.ultimo];
    const autor = arbitro.fase === "gol" && g.t - arbitro.faseEm > 0.9 ? arbitro.autorDoGol : -1;
    return {
      corpos: this.corpos,
      bola,
      aparece,
      velocidade: [g.bola.v.x, g.bola.v.y],
      chute: chutou && quem ? [g.golDe(quem.time).x, 0] : null,
      perigo: Math.abs(p.x) > LINHA - 24,
      festa: arbitro.fase === "gol",
      autor: this.corpos[autor] ?? null,
      camera,
      corta,
    };
  }
}
