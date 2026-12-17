/**
 * A pintura das folhas de sprite com as cores do uniforme, sem DOM: serve tanto ao Worker
 * (`pintura.worker.ts`, que pinta sem travar a tela) quanto ao caminho de reserva na própria
 * página, nos navegadores sem `OffscreenCanvas`.
 */

export interface Uniforme {
  camisa: string;
  calcao: string;
  meia: string;
}

export const rgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) || 0) as [number, number, number];
};

/**
 * Pinta a base com as cores do uniforme pela máscara: o vermelho da máscara é a camisa, o verde o
 * calção e o azul a meia; multiplica a luz da base (branca, 0,86) pela cor. Altera `base` no lugar.
 */
export function pintarPixels(base: Uint8ClampedArray, mascara: Uint8ClampedArray, u: Uniforme) {
  const [cr, cg, cb] = rgb(u.camisa);
  const [kr, kg, kb] = rgb(u.calcao);
  const [mr, mg, mb] = rgb(u.meia);
  const luz = 1 / 0.86 / 255;
  for (let i = 0; i < base.length; i += 4) {
    if (base[i + 3] === 0) continue;
    const r = mascara[i]! / 255;
    const g = mascara[i + 1]! / 255;
    const a = mascara[i + 2]! / 255;
    const resto = Math.max(0, 1 - r - g - a);
    if (resto >= 0.999) continue;
    base[i] = base[i]! * (resto + luz * (r * cr + g * kr + a * mr));
    base[i + 1] = base[i + 1]! * (resto + luz * (r * cg + g * kg + a * mg));
    base[i + 2] = base[i + 2]! * (resto + luz * (r * cb + g * kb + a * mb));
  }
}
