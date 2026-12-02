import { describe, expect, it } from "vitest";
import { escalacaoAutomatica } from "./escalacao";
import { aproveitamentoNoConfronto, medirEquilibrio } from "./equilibrio";
import type { Vaga } from "./formacoes";
import { simularPartida } from "./motor";
import { timeDeTeste } from "./teste-utils";

describe("equilíbrio das táticas (17c)", () => {
  it(
    "nenhum estilo pronto vence todos, e cada um tem um confronto ruim",
    { timeout: 180_000 },
    () => {
      // Lote pequeno, com folga para o acaso. O lote grande sai de `pnpm equilibrio`
      // (docs/EQUILIBRIO.md), com a meta de nenhum estilo acima de 55% dos pontos.
      const e = medirEquilibrio(8, "ci");
      for (const a of e.estilos) {
        expect(e.aproveitamento[a], a).toBeLessThanOrEqual(0.62);
        expect(e.aproveitamento[a], a).toBeGreaterThanOrEqual(0.22);
        const pior = Math.min(
          ...e.estilos.filter((b) => b !== a).map((b) => aproveitamentoNoConfronto(e, a, b)),
        );
        expect(pior, a).toBeLessThan(0.5);
      }
    },
  );

  it("o 5-0-5 do Elifoot não quebra o jogo: meio vazio é punido", { timeout: 120_000 }, () => {
    const v = (posicao: Vaga["posicao"], lado: Vaga["lado"], x: number, y: number): Vaga => ({
      posicao,
      lado,
      x,
      y,
    });
    const vagas505: Vaga[] = [
      v("G", "C", 5, 34),
      v("L", "D", 24, 8),
      v("Z", "C", 22, 22),
      v("Z", "C", 20, 34),
      v("Z", "C", 22, 46),
      v("L", "E", 24, 60),
      v("A", "D", 72, 10),
      v("A", "C", 76, 24),
      v("A", "C", 78, 34),
      v("A", "C", 76, 44),
      v("A", "E", 72, 58),
    ];
    let pontos = 0;
    const n = 60;
    for (let i = 0; i < n; i++) {
      const base = timeDeTeste(`Q${i % 5}`, 70, { cpu: false });
      const quebrado = {
        ...base,
        escalacao: {
          ...escalacaoAutomatica(base.jogadores, "4-4-2"),
          formacao: "personalizada" as const,
          vagas: vagas505,
        },
      };
      const normal = timeDeTeste(`N${i % 4}`, 70, { cpu: false });
      const emCasa = i % 2 === 0;
      const r = simularPartida({
        semente: `505-${i}`,
        casa: emCasa ? quebrado : normal,
        fora: emCasa ? normal : quebrado,
      });
      const [a, b] = emCasa ? r.placar : [r.placar[1], r.placar[0]];
      pontos += a > b ? 3 : a === b ? 1 : 0;
    }
    // Contra um 4-4-2 da mesma força, o 5-0-5 faz menos da metade dos pontos (cerca de 44% hoje;
    // apertar mais o meio vazio fica para o ajuste fino da 16f).
    expect(pontos / (3 * n)).toBeLessThan(0.47);
  });
});
