/**
 * Técnicos de verdade (17e), da fotografia do momento real: o nome e a reputação de quem comanda
 * os clubes grandes e as seleções. Quem não está na fotografia ganha um nome gerado pelo país.
 */
import type { Momento } from "@newbras/data";
import type { Mundo } from "./carreira";

type TecnicoReal = Momento["tecnicos"][number];
const GUARDADOS = new WeakMap<
  Momento,
  { clubes: Map<string, TecnicoReal>; selecoes: Map<string, TecnicoReal> }
>();

function mapas(momento: Momento) {
  let m = GUARDADOS.get(momento);
  if (!m) {
    m = { clubes: new Map(), selecoes: new Map() };
    for (const t of momento.tecnicos ?? []) {
      if (t.clube) m.clubes.set(t.clube, t);
      if (t.selecao) m.selecoes.set(t.selecao, t);
    }
    GUARDADOS.set(momento, m);
  }
  return m;
}

/** O técnico de verdade do clube, se a fotografia tiver. */
export function tecnicoRealDoClube(
  mundo: Pick<Mundo, "momento">,
  clube: string,
): TecnicoReal | undefined {
  return mundo.momento ? mapas(mundo.momento).clubes.get(clube) : undefined;
}

/** O técnico de verdade da seleção, se a fotografia tiver. */
export function tecnicoRealDaSelecao(
  mundo: Pick<Mundo, "momento">,
  pais: string,
): TecnicoReal | undefined {
  return mundo.momento ? mapas(mundo.momento).selecoes.get(pais) : undefined;
}

/** A reputação (0 a 5) vira pontos do ranking de técnicos (a escala do tamanho do clube). */
export const PONTOS_DA_REPUTACAO = [38, 48, 58, 68, 76, 84] as const;
