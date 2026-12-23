/**
 * O contato nas disputas da 2.5D: no motor, quem desarma ou faz a falta pode estar a alguns metros
 * do adversário. Na tela, o corpo de quem entra na bola chega até encostar no outro durante a
 * ação e volta para a posição do motor no fim, sem pulo.
 */

const suave = (t: number) => t * t * (3 - 2 * t);

/** Mais longe que isso, a disputa não puxa o corpo (seria esticar demais). */
export const ALCANCE_DO_CONTATO = 6;
/** O corpo anda no máximo isso para encostar. */
const MAXIMO = 3;

/**
 * Deslocamento (metros, no campo) de quem entra na disputa, para ficar a `contato` metros do alvo.
 * `prog` é o andamento da ação (0 a 1): chega até a metade, fica encostado e volta no fim.
 */
export function deslocamentoDeContato(
  de: { x: number; y: number },
  alvo: { x: number; y: number },
  contato: number,
  prog: number,
): [number, number] {
  const vx = alvo.x - de.x;
  const vy = alvo.y - de.y;
  const d = Math.hypot(vx, vy);
  if (!(d > contato) || d > ALCANCE_DO_CONTATO) return [0, 0];
  const p = Math.max(0, Math.min(1, prog));
  const peso = p < 0.45 ? suave(p / 0.45) : p < 0.75 ? 1 : 1 - suave((p - 0.75) / 0.25);
  const anda = Math.min(MAXIMO, d - contato) * peso;
  return [(vx / d) * anda, (vy / d) * anda];
}

/** A que distância cada ação de disputa encosta no adversário. */
export const CONTATO_DA_ACAO: Readonly<Record<string, number>> = {
  // O salto na bola alta: as mãos ficam em cima da cabeça.
  gSalto: 0.15,
  dividida: 0.75,
  carrinho: 0.35,
  // No chute, no passe e no cabeceio, o corpo vai até a bola (o pé ou a cabeça nela).
  chute: 0.45,
  passe: 0.45,
  cabeceio: 0.25,
  gChutao: 0.4,
  ombro: 0.7,
  cabeceioDisputa: 0.6,
};
