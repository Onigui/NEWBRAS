/**
 * A câmera da bola parada de quem está com o controle na mão: aberta, do lado de sempre (a alavanca continua
 * apontando para o mesmo lugar da tela), com a área, quem bate e os dois times à vista. Depois da batida ela
 * acompanha a bola e entrega, sem corte, para a câmera da TV.
 */
import { LINHA, type Jogo3D } from "@newbras/engine/futebol3d";
import type { Tomada } from "./cena3d";
import type { Ponto3 } from "./escanteio3d";

/** Depois do primeiro toque na área, ainda fica este tempo (s). */
const DEPOIS = 0.35;
/** Falta mais perto do gol do que isto também abre (m). */
const PERTO = 42;

export class CameraAberta {
  private c: { chave: string; s: number; toque: number; bateu: number | null } | null = null;

  tomada(g: Jogo3D): Tomada | null {
    const p = g.arbitro.parada;
    if (p) {
      const s = g.ataca[p.time];
      const perto = Math.hypot(s * LINHA - p.ponto.x, p.ponto.y) < PERTO;
      const abre =
        p.arrumada &&
        (p.tipo === "escanteio" || p.tipo === "penalti" || (p.tipo === "falta" && perto));
      if (!abre) return (this.c = null);
      const chave = `aberta-${p.desde.toFixed(2)}`;
      if (this.c?.chave !== chave) this.c = { chave, s, toque: g.ultimoEm, bateu: null };
    }
    const c = this.c;
    if (!c) return null;
    const { p: b } = g.bola;
    if (!p) {
      if (c.bateu === null) [c.bateu, c.toque] = [g.t, g.ultimoEm];
      const tocou = g.ultimoEm > c.toque + 0.02 && g.t - g.ultimoEm > DEPOIS;
      if (tocou || g.arbitro.fase !== "jogo" || g.t - c.bateu > 3.5) return (this.c = null);
    }
    const { s } = c;
    const sy = Math.sign(b.y) || 1;
    const cai = g.bola.prever(0.9);
    const pontos: Ponto3[] = [
      [s * LINHA, 6, 2.4],
      [s * LINHA, -6, 0],
      // A entrada da área e o lado de lá: é onde sobra gente livre.
      [s * (LINHA - 23), -sy * 17, 0],
      [s * (LINHA - 23), sy * 10, 1.8],
      [cai.x, cai.y, Math.min(3, cai.z)],
      [b.x, b.y, Math.min(4, b.z) + 0.6],
    ];
    return {
      chave: c.chave,
      olho: [s * 33, -58, 30],
      alvo: [s * 42, 0, 0],
      pontos,
      fluida: true,
      desliza: true,
    };
  }
}
