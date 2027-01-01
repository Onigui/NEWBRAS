/** Quem usa a braçadeira em campo. */
import { Rng } from "../rng";
import type { JogadorPartida, TimePartida } from "./tipos";

const DA_POSICAO: Record<JogadorPartida["posicao"], number> = { G: 3, Z: 5, L: 0, M: 3, A: 0 };

/** Sem a lista da carreira (amistoso): os mais fortes e mais frios, com um pouco do jeito de cada um. */
const respeito = (j: JogadorPartida): number =>
  j.forca * 0.5 +
  ((j.frieza ?? 55) - 55) * 0.3 +
  DA_POSICAO[j.posicao] +
  new Rng(`lideranca:${j.id}`).float(-5, 5);

/**
 * O capitão entre quem está em campo: o primeiro da lista do time (`capitaes`) que esteja jogando. Se ele sai
 * ou é expulso, a braçadeira passa para o seguinte.
 */
export function capitaoEmCampo(
  time: Pick<TimePartida, "capitaes" | "jogadores">,
  emCampo: readonly string[],
): string | undefined {
  const estao = new Set(emCampo);
  const daLista = time.capitaes?.find((id) => estao.has(id));
  if (daLista) return daLista;
  return time.jogadores
    .filter((j) => estao.has(j.id))
    .sort((a, b) => respeito(b) - respeito(a) || a.id.localeCompare(b.id))[0]?.id;
}
