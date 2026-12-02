/**
 * Matriz de confrontos das táticas (17c): os estilos prontos uns contra os outros, com times de
 * mesma força, para conferir que nenhum vence todos e que cada um tem um confronto ruim.
 * `pnpm equilibrio` roda o lote grande e grava docs/EQUILIBRIO.md; o teste roda um lote pequeno.
 */
import { Rng } from "../rng";
import { simularPartida } from "./motor";
import { ESTILOS_PRONTOS, taticaDoEstilo, type EstiloPronto, type Tatica } from "./tatica";
import { timeDeTeste } from "./teste-utils";

export interface Confronto {
  jogos: number;
  /** Pontos do estilo da linha contra o da coluna (vitória 3, empate 1). */
  pontos: number;
  golsPro: number;
  golsContra: number;
}

export interface Equilibrio {
  estilos: readonly EstiloPronto[];
  /** confrontos[a][b]: o estilo a contra o b. */
  confrontos: Record<string, Record<string, Confronto>>;
  /** Parte dos pontos possíveis que cada estilo fez contra todos (0 a 1). */
  aproveitamento: Record<string, number>;
}

/** Joga `porPar` jogos em cada par de estilos (metade com cada um em casa). */
export function medirEquilibrio(
  porPar: number,
  semente = "equilibrio",
  estilos: readonly EstiloPronto[] = ESTILOS_PRONTOS,
): Equilibrio {
  const rng = new Rng(semente);
  const confrontos: Equilibrio["confrontos"] = {};
  const vazio = (): Confronto => ({ jogos: 0, pontos: 0, golsPro: 0, golsContra: 0 });
  for (const a of estilos) {
    confrontos[a] = {};
    for (const b of estilos) if (a !== b) confrontos[a][b] = vazio();
  }
  for (let i = 0; i < estilos.length; i++)
    for (let j = i + 1; j < estilos.length; j++) {
      const a = estilos[i] as EstiloPronto;
      const b = estilos[j] as EstiloPronto;
      for (let k = 0; k < porPar; k++) {
        const forca = rng.int(60, 80);
        const aEmCasa = k % 2 === 0;
        // Sem o técnico da CPU: cada time fica no estilo até o fim.
        const time = (id: string, tatica: Tatica) => timeDeTeste(id, forca, { tatica, cpu: false });
        const ta = time(`E${k % 6}`, taticaDoEstilo(a));
        const tb = time(`D${k % 5}`, taticaDoEstilo(b));
        const r = simularPartida({
          semente: `${semente}-${a}-${b}-${k}`,
          casa: aEmCasa ? ta : tb,
          fora: aEmCasa ? tb : ta,
        });
        const [gc, gf] = r.placar;
        const ga = aEmCasa ? gc : gf;
        const gb = aEmCasa ? gf : gc;
        const ca = confrontos[a]![b]!;
        const cb = confrontos[b]![a]!;
        ca.jogos++;
        cb.jogos++;
        ca.golsPro += ga;
        ca.golsContra += gb;
        cb.golsPro += gb;
        cb.golsContra += ga;
        ca.pontos += ga > gb ? 3 : ga === gb ? 1 : 0;
        cb.pontos += gb > ga ? 3 : ga === gb ? 1 : 0;
      }
    }
  const aproveitamento: Record<string, number> = {};
  for (const a of estilos) {
    const lista = Object.values(confrontos[a]!);
    const jogos = lista.reduce((s, c) => s + c.jogos, 0);
    const pontos = lista.reduce((s, c) => s + c.pontos, 0);
    aproveitamento[a] = jogos ? pontos / (3 * jogos) : 0;
  }
  return { estilos, confrontos, aproveitamento };
}

/** Aproveitamento de um estilo contra outro (0 a 1). */
export function aproveitamentoNoConfronto(e: Equilibrio, a: string, b: string): number {
  const c = e.confrontos[a]?.[b];
  return c && c.jogos ? c.pontos / (3 * c.jogos) : 0;
}
