/** A câmera da comemoração: perto do chão, do lado do campo, com quem fez o gol e a torcida atrás. */
import { LATERAL, LINHA, type Jogo3D } from "@newbras/engine/futebol3d";
import type { Tomada } from "./cena3d";

export function tomadaDaFesta(g: Jogo3D): Tomada | null {
  const { arbitro } = g;
  const autor = g.jogadores[arbitro.autorDoGol];
  if (!arbitro.comemora || !autor) return null;
  const { x, y } = autor.corpo;
  // Do meio do campo para ele: a arquibancada e as placas ficam no fundo.
  const s = Math.sign(x) || 1;
  const lado = Math.sign(y) || 1;
  const perto = g
    .doTime(autor.time)
    .filter((j) => j !== autor && Math.hypot(j.corpo.x - x, j.corpo.y - y) < 3.2)
    .map(({ corpo }): [number, number, number] => [corpo.x, corpo.y, 1.4]);
  // No meio da festa a câmera troca de lado e chega mais perto, com os companheiros em volta.
  if (g.t - arbitro.faseEm > 4.6)
    return {
      chave: "festa-perto",
      olho: [
        Math.max(-LINHA + 2, Math.min(LINHA - 2, x + s * 2.5)),
        Math.max(-LATERAL + 2, Math.min(LATERAL - 2, y - lado * 7.2)),
        1.5,
      ],
      alvo: [x, y, 1.15],
      pontos: [
        [x - 0.8, y - 0.8, 0.2],
        [x + 0.8, y + 0.8, 2.3],
        ...perto.slice(0, 2),
        [x, y, 1.15],
      ],
      fluida: true,
      time: autor.time,
    };
  return {
    chave: "festa",
    olho: [
      Math.max(-LINHA + 3, Math.min(LINHA - 3, x - s * 9.5)),
      Math.max(-LATERAL + 2, Math.min(LATERAL - 2, y - lado * 5.5)),
      2.3,
    ],
    alvo: [x, y, 1.1],
    pontos: [[x - 0.9, y - 0.9, 0], [x + 0.9, y + 0.9, 2.5], ...perto, [x, y, 1.1]],
    fluida: true,
    time: autor.time,
  };
}
