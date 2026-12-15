import { describe, expect, it } from "vitest";
import { simularPartida } from "./motor";
import { timeDeTeste } from "./teste-utils";

describe("saída do goleiro (pedido do dono, 14/12)", () => {
  it("o goleiro sai nos pés poucas vezes por jogo e ganha boa parte com as mãos", () => {
    let ganhas = 0;
    const jogos = 40;
    for (let i = 0; i < jogos; i++) {
      const r = simularPartida({
        semente: `goleiro-${i}`,
        casa: timeDeTeste("a", 72),
        fora: timeDeTeste("b", 70),
      });
      for (const j of r.jogadores) if (j.papel?.posicao === "GOL") ganhas += j.desarmes;
    }
    // Antes, ele dividia como zagueiro (com o desarme, baixo) e quase nunca ganhava.
    const porJogo = ganhas / jogos;
    expect(porJogo).toBeGreaterThan(0.8);
    expect(porJogo).toBeLessThan(5);
  });

  it("quase nenhum gol sai logo depois de o goleiro de quem sofre ficar com a bola", () => {
    // Antes (15/12), o goleiro repunha curto para quem estava marcado, o passe era cortado na
    // área e saía gol: 15% dos gols vinham até 15 segundos depois da posse dele.
    let gols = 0;
    let logoDepois = 0;
    for (let i = 0; i < 25; i++) {
      const r = simularPartida({
        semente: `reposicao-${i}`,
        casa: timeDeTeste("a", 72),
        fora: timeDeTeste("b", 70),
        gravarQuadros: true,
      });
      const quadros = r.quadros ?? [];
      const porTime = (quadros[0]?.posicoes.length ?? 44) / 4;
      for (const e of r.eventos.filter((x) => x.tipo === "gol")) {
        gols++;
        const t = (e.periodo === 1 ? 0 : 45 * 60) + e.segundo;
        const goleiroDeQuemSofre = e.time === "casa" ? porTime : 0;
        // Com a bola: ela está nos pés (ou nas mãos) do goleiro.
        const comOGoleiro = (q: (typeof quadros)[number]) => {
          const gx = q.posicoes[goleiroDeQuemSofre * 2] ?? NaN;
          const gy = q.posicoes[goleiroDeQuemSofre * 2 + 1] ?? NaN;
          return Math.hypot(q.bola[0] - gx, q.bola[1] - gy) < 1;
        };
        // Segurou a bola (dois quadros seguidos com ela), não só um toque ou uma defesa.
        const janela = quadros.filter((q) => q.t >= t - 15 && q.t < t - 2);
        if (janela.some((q, k) => k > 0 && comOGoleiro(q) && comOGoleiro(janela[k - 1]!)))
          logoDepois++;
      }
    }
    expect(gols).toBeGreaterThan(30);
    // Nesta medida (bola parada no goleiro por dois quadros), antes eram 23%; agora uns 8%.
    expect(logoDepois / gols).toBeLessThan(0.12);
  });
});
