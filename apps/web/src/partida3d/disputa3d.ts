/**
 * A disputa de pênaltis na tela: os times abraçados no meio do campo e uma câmera para cada momento da
 * cobrança. Antes: os companheiros (na primeira e nas que podem decidir) e quem vai bater, de frente.
 * Na batida: de trás da bola. Depois: quem festeja, e o meio do campo. Não mexe no jogo.
 */
import { apontar, LINHA, type Jogo3D } from "@newbras/engine/futebol3d";
import type { CorpoNaTela, Tomada } from "./cena3d";
import { emPe } from "./cenas3d";
import type { Ponto3 } from "./escanteio3d";

/** Quanto cada tomada dura (s). */
const OS_TIMES = 2.1;
const O_BATEDOR = 1.6;
const DEPOIS_DA_BATIDA = 0.75;
const QUEM_FESTEJA = 1.7;

/** Quem espera a cobrança fica reto e com os braços nos ombros dos vizinhos. */
export function abracar(g: Jogo3D, corpos: readonly CorpoNaTela[]) {
  const { arbitro } = g;
  if (!arbitro.disputa || arbitro.fase === "gol" || arbitro.fase === "fim") return;
  const esperam = g.jogadores.filter(
    (j) => !j.fora && !j.goleiro && Math.abs(j.corpo.x) < 2 && j.i !== arbitro.disputa!.batedor,
  );
  for (const j of esperam) {
    const eu = corpos[j.i];
    if (!eu || !j.corpo.livre || j.corpo.velocidade > 0.5) continue;
    emPe(eu.pose);
    for (const o of esperam) {
      const d = o.corpo.y - j.corpo.y;
      if (o === j || o.time !== j.time || Math.abs(d) > 1.1) continue;
      // Ele olha para +x, então a esquerda dele é +y.
      const para = { x: -0.12, y: d, z: 0.02 };
      apontar(eu.pose, eu.rumo, para, 1, d > 0 ? "esquerdo" : "direito");
    }
  }
}

/** A câmera da disputa neste instante (null: não há disputa). */
export function tomadaDaDisputa(g: Jogo3D): Tomada | null {
  const { arbitro } = g;
  const d = arbitro.disputa;
  const batedor = d && g.jogadores[d.batedor];
  if (!d || !batedor || arbitro.fase === "fim") return null;
  const n = d.cobrancas[0].length + d.cobrancas[1].length - (d.resolvida === null ? 0 : 1);
  const uma = (nome: string, olho: Ponto3, pontos: Ponto3[]): Tomada => ({
    chave: `disputa-${n}-${nome}`,
    olho,
    alvo: pontos[0]!,
    pontos,
    fluida: true,
  });
  const deTras: Tomada = {
    chave: `disputa-${n}-batida`,
    olho: [LINHA - 21, 1.4, 2.3],
    alvo: [LINHA, 0, 1],
  };
  /** Os companheiros de um time, no meio do campo; `k` (0 a 1) passeia pela fila. */
  const fila = (nome: string, time: 0 | 1, k: number, abre: number, longe: number) => {
    const lado = time ? 1 : -1;
    const y = lado * (3 + k * 4.4);
    return uma(
      nome,
      [longe, y - lado * 1.5, 1.75],
      [
        [0.4, y - abre, 0.55],
        [0.4, y + abre, 1.95],
      ],
    );
  };

  if (arbitro.fase === "parada") {
    const p = arbitro.parada;
    if (!p) return null;
    let s = g.t - p.desde;
    if (d.suspense) {
      if (s < OS_TIMES) return fila("times", batedor.time, s / OS_TIMES, 2.6, 6.5);
      s -= OS_TIMES;
    }
    if (s < O_BATEDOR && p.apito === null) {
      // De frente, baixinha: a bola na marca, ele atrás dela e os companheiros lá no meio.
      const { x, y } = batedor.corpo;
      return uma(
        "batedor",
        [p.ponto.x + 4.4 - s * 0.5, p.ponto.y - 1.5, 0.75],
        [
          [p.ponto.x, p.ponto.y, 0],
          [x, y - 0.6, 0.2],
          [x, y + 0.6, 2.05],
        ],
      );
    }
    return deTras;
  }
  if (d.resolvida === null) return deTras;
  const passou = g.t - d.resolvida;
  if (passou < DEPOIS_DA_BATIDA) return deTras;
  const heroi = g.jogadores[arbitro.autorDoGol] ?? batedor;
  if (passou < DEPOIS_DA_BATIDA + QUEM_FESTEJA || d.acabou) {
    const { x, y } = heroi.corpo;
    // De frente para ele, com o gol no fundo. Na decisiva abre, para ver os companheiros chegando.
    const longe = d.acabou ? 10 : 6.5;
    const pontos: Ponto3[] = [
      [x, y - (d.acabou ? 2.4 : 1.3), 0.1],
      [x, y + (d.acabou ? 2.4 : 1.3), 2.2],
    ];
    if (heroi !== batedor && !d.acabou) {
      const { x: bx, y: by } = batedor.corpo;
      const lado = Math.sign(by - y) || 1;
      pontos.push([bx, by + lado * 0.7, 0.4], [bx, by, 1.95]);
    }
    const olhoX = Math.min(x, heroi === batedor || d.acabou ? x : batedor.corpo.x) - longe;
    return uma("festa", [olhoX, y - 2.6, 1.9], pontos);
  }
  const bem = arbitro.timeDoGol;
  return fila("vibram", bem, 0.45, 4.6, 9.5);
}
