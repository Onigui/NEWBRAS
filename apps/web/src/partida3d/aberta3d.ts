/**
 * A câmera da bola parada de quem está com o controle na mão: aberta, do lado de sempre (a alavanca continua
 * apontando para o mesmo lugar da tela), com quem bate e quem pode receber à vista. Depois da batida ela
 * acompanha a bola e entrega, sem corte, para a câmera da TV.
 */
import { LINHA, type Jogo3D } from "@newbras/engine/futebol3d";
import type { Tomada } from "./cena3d";
import type { Ponto3 } from "./escanteio3d";

/** Depois do primeiro toque na área, ainda fica este tempo (s). */
const DEPOIS = 0.35;
/** Falta mais perto do gol do que isto também abre (m). */
const PERTO = 42;

interface Cena {
  chave: string;
  /** O lado do gol atacado por quem bate. */
  s: number;
  /** A saída de bola do goleiro: olha para o campo, não para a área. */
  saida: boolean;
  toque: number;
  bateu: number | null;
}

export class CameraAberta {
  private c: Cena | null = null;

  tomada(g: Jogo3D): Tomada | null {
    const cena = this.queCena(g);
    if (cena && this.c?.chave !== cena.chave) this.c = { ...cena, toque: g.ultimoEm, bateu: null };
    const c = this.c;
    if (!c) return null;
    if (!cena) {
      if (c.bateu === null) [c.bateu, c.toque] = [g.t, g.ultimoEm];
      const tocou = g.ultimoEm > c.toque + 0.02 && g.t - g.ultimoEm > DEPOIS;
      const passou = g.t - c.bateu > (c.saida ? 0.9 : 3.5);
      if (tocou || passou || g.arbitro.fase !== "jogo") return (this.c = null);
    }
    return c.saida ? this.daSaida(g, c) : this.daArea(g, c);
  }

  private queCena(g: Jogo3D): Pick<Cena, "chave" | "s" | "saida"> | null {
    const p = g.arbitro.parada;
    const time = g.controle?.time;
    if (!p) {
      const dono = g.naMao >= 0 ? g.jogadores[g.naMao] : undefined;
      if (!dono || dono.time !== time) return null;
      return { chave: `aberta-mao-${g.maosDesde.toFixed(2)}`, s: g.ataca[dono.time], saida: true };
    }
    if (!p.arrumada) return null;
    const s = g.ataca[p.time];
    const saida = p.tipo === "meta" && p.time === time;
    const perto = Math.hypot(s * LINHA - p.ponto.x, p.ponto.y) < PERTO;
    const abre =
      saida ||
      p.tipo === "escanteio" ||
      p.tipo === "penalti" ||
      ((p.tipo === "falta" || p.tipo === "indireto") && perto);
    return abre ? { chave: `aberta-${p.desde.toFixed(2)}`, s, saida } : null;
  }

  private daSaida(g: Jogo3D, { chave, s }: Cena): Tomada {
    const { p: b } = g.bola;
    return {
      chave,
      olho: [-s * 24, -64, 32],
      alvo: [-s * 27, 0, 0],
      pontos: [
        [b.x, b.y, Math.min(4, b.z) + 1],
        [-s * (LINHA - 2), 0, 2.4],
        // Até o círculo central, de lado a lado: quem pode receber.
        [-s * 6, -24, 0],
        [-s * 6, 26, 1.8],
      ],
      fluida: true,
      desliza: true,
    };
  }

  private daArea(g: Jogo3D, { chave, s }: Cena): Tomada {
    const { p: b } = g.bola;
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
      chave,
      olho: [s * 33, -58, 30],
      alvo: [s * 42, 0, 0],
      pontos,
      fluida: true,
      desliza: true,
    };
  }
}
