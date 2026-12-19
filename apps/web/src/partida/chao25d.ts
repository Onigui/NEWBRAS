/**
 * Quem cai na 2.5D fica onde caiu. O motor não sabe da animação de queda e continua levando o
 * jogador para o lugar da cobrança, e a tela desenhava o corpo deitado deslizando pela grama (visto
 * pelo dono em 18/12). Agora o corpo fica preso no ponto da queda enquanto está no chão (queda,
 * caído e levantando); depois de levantar, ele corre até onde o motor está, na velocidade de uma
 * corrida, e só então volta a seguir o motor.
 */

/** As ações em que o jogador está no chão. */
export const NO_CHAO = new Set(["queda", "caido", "levantar"]);

/** Velocidade da corrida de volta (m/s), depois de levantar. */
export const VOLTA_CORRENDO = 6;

interface Volta {
  /** De onde ele sai (onde levantou). */
  x: number;
  y: number;
  inicio: number;
}

export class Chao {
  private presos = new Map<number, { x: number; y: number }>();
  private voltas = new Map<number, Volta>();

  /** O jogador começou a cair aqui (onde está desenhado agora). */
  cair(i: number, x: number, y: number): void {
    // Caindo de novo antes de levantar, fica onde já estava.
    const antes = this.presos.get(i);
    this.presos.set(i, antes ?? { x, y });
    this.voltas.delete(i);
  }

  /**
   * Onde desenhar o jogador agora, a partir de onde o motor o põe (`x`, `y`): preso no ponto da
   * queda enquanto `noChao`; depois, correndo de volta. `correndo` traz o ângulo da corrida.
   */
  onde(
    i: number,
    agora: number,
    x: number,
    y: number,
    noChao: boolean,
  ): { x: number; y: number; correndo?: number } {
    const preso = this.presos.get(i);
    if (noChao && preso) return preso;
    if (preso) {
      // Levantou: começa a voltar.
      this.presos.delete(i);
      this.voltas.set(i, { x: preso.x, y: preso.y, inicio: agora });
    }
    const v = this.voltas.get(i);
    if (!v) return { x, y };
    const falta = Math.hypot(x - v.x, y - v.y);
    const andou = (VOLTA_CORRENDO * (agora - v.inicio)) / 1000;
    if (andou >= falta) {
      this.voltas.delete(i);
      return { x, y };
    }
    const f = andou / falta;
    return {
      x: v.x + (x - v.x) * f,
      y: v.y + (y - v.y) * f,
      correndo: Math.atan2(y - v.y, x - v.x),
    };
  }

  /** Esquece um jogador (posto em outro lugar pelo motor: não volta correndo de onde caiu). */
  esquecer(i: number): void {
    this.presos.delete(i);
    this.voltas.delete(i);
  }

  /** Esquece todos (vista reaberta, outro jogo). */
  limpar(): void {
    this.presos.clear();
    this.voltas.clear();
  }
}

/**
 * Um salto do motor maior que isso (metros, de um quadro para o seguinte) não é corrida: é o
 * jogador posto em outro lugar (saída depois do gol, cobrador longe da bola). A tela não o arrasta
 * pelo campo: ele aparece no lugar novo, surgindo aos poucos.
 */
export const SALTO_NA_TELA = 3;
/** Quanto dura o surgir (ms). */
export const SURGIR = 300;

export function saltou(ax: number, ay: number, bx: number, by: number): boolean {
  return !Number.isNaN(ax) && !Number.isNaN(bx) && Math.hypot(bx - ax, by - ay) > SALTO_NA_TELA;
}

/** A opacidade de quem surgiu em `desde` (1 depois do surgir). */
export function opacidadeAoSurgir(agora: number, desde: number | undefined): number {
  if (desde === undefined) return 1;
  return Math.max(0, Math.min(1, (agora - desde) / SURGIR));
}
