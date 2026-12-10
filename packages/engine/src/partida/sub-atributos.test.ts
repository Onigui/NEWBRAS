/**
 * Garantia pedida pelo dono: todo sub-atributo tem efeito na partida. O primeiro teste confere
 * que o motor lê cada um deles num lote de jogos (nenhum fica só na ficha); os outros conferem,
 * com o mesmo time e as mesmas sementes, que subir um sub-atributo mexe no lance dele.
 */
import { describe, expect, it } from "vitest";
import { detalhesDaPosicao, detalhesDosAtributos, type Detalhe } from "@newbras/data";
import { Partida } from "./motor";
import { timeDeTeste } from "./teste-utils";
import type { ResultadoPartida, TimePartida } from "./tipos";

/** O time com um sub-atributo mexido em todos os jogadores (cravado na ficha). */
function comDetalhe(time: TimePartida, d: Detalhe | null, delta: number): TimePartida {
  if (!d) return time;
  return {
    ...time,
    jogadores: time.jogadores.map((j) => {
      const base = detalhesDosAtributos(j.id, j.posicao, j.atributos);
      if (base[d] === undefined) return j;
      return { ...j, detalhes: { ...base, [d]: Math.max(1, Math.min(100, base[d] + delta)) } };
    }),
  };
}

function lote(d: Detalhe | null, delta: number, n: number): ResultadoPartida[] {
  const out: ResultadoPartida[] = [];
  for (let i = 0; i < n; i++) {
    const casa = comDetalhe(timeDeTeste(`A${i % 3}`, 72), d, delta);
    const fora = timeDeTeste(`B${i % 4}`, 72);
    out.push(new Partida({ semente: `sub-${i}`, casa, fora }).simular());
  }
  return out;
}

const somaCasa = (rs: ResultadoPartida[], f: (r: ResultadoPartida) => number) =>
  rs.reduce((s, r) => s + f(r), 0);

describe("sub-atributos na partida", () => {
  it("o motor lê todos os sub-atributos (nenhum fica só na ficha)", { timeout: 60_000 }, () => {
    const lidos = new Set<Detalhe>();
    // Alguns sub-atributos só aparecem em lances raros (o voleio, por exemplo): 20 jogos.
    for (let i = 0; i < 20; i++) {
      const p = new Partida({
        semente: `leitura-${i}`,
        casa: timeDeTeste(`L${i}`, 70),
        fora: timeDeTeste(`M${i}`, 70),
      });
      const registro = p.registrarLeituras();
      p.simular();
      for (const d of registro) lidos.add(d);
    }
    const todos = [...detalhesDaPosicao("A"), ...detalhesDaPosicao("G"), "frieza"] as Detalhe[];
    const faltando = todos.filter((d) => !lidos.has(d));
    expect(faltando).toEqual([]);
  });

  const casos: [Detalhe, string, (r: ResultadoPartida) => number, "sobe" | "desce"][] = [
    ["interceptacao", "interceptações", (r) => r.estatisticas.casa.interceptacoes, "sobe"],
    ["agressividade", "faltas cometidas", (r) => r.estatisticas.casa.faltas, "sobe"],
    ["passeCurto", "passes certos", (r) => r.estatisticas.casa.passesCertos, "sobe"],
    ["finalizacao", "gols", (r) => r.placar[0], "sobe"],
    ["desarme", "desarmes", (r) => r.estatisticas.casa.desarmes, "sobe"],
    [
      "folego",
      "fôlego no fim",
      (r) =>
        r.jogadores
          .filter((j) => j.time === "casa" && j.minutos >= 90)
          .reduce((s, j) => s + j.condicaoFinal, 0),
      "sobe",
    ],
  ];
  for (const [d, nome, medida, sentido] of casos)
    it(`${d} mexe em ${nome}`, { timeout: 60_000 }, () => {
      const n = 80;
      const normal = somaCasa(lote(null, 0, n), medida);
      const forte = somaCasa(lote(d, 25, n), medida);
      if (sentido === "sobe") expect(forte).toBeGreaterThan(normal);
      else expect(forte).toBeLessThan(normal);
    });
});
