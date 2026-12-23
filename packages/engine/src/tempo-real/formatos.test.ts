import { describe, expect, it } from "vitest";
import { escalacaoAutomatica } from "../partida/escalacao";
import { FORMACOES } from "../partida/formacoes";
import {
  escalaDoFormato,
  FORMACOES_REDUZIDAS,
  FORMATOS,
  type TipoDeColetivo,
} from "../partida/formatos";
import { simularPartidaTR as simularPartida } from "../tempo-real/oficial";
import { timeDeTeste } from "../partida/teste-utils";
import type { Vaga } from "../partida/formacoes";

const VAGAS: Record<TipoDeColetivo, readonly Vaga[]> = {
  "5x5": FORMACOES_REDUZIDAS["5x5"]["1-2-1"],
  "8x8": FORMACOES_REDUZIDAS["8x8"]["2-3-2"],
  "11x11": FORMACOES["4-4-2"],
};

function jogar(tipo: TipoDeColetivo, semente: string, quadros = false) {
  const { jogadores: _, ...formato } = FORMATOS[tipo];
  const time = (id: string) => {
    const t = timeDeTeste(id, 70);
    return { ...t, escalacao: escalacaoAutomatica(t.jogadores, VAGAS[tipo], { reservas: 0 }) };
  };
  return simularPartida({
    semente,
    casa: time("a"),
    fora: time("b"),
    neutro: true,
    formato,
    ...(quadros ? { gravarQuadros: true } : {}),
  });
}

describe("motor em tempo real: coletivos em campo reduzido", () => {
  it("as medidas mantêm a proporção do campo inteiro", () => {
    expect(escalaDoFormato(FORMATOS["11x11"])).toBe(1);
    for (const tipo of ["5x5", "8x8"] as const) {
      const f = FORMATOS[tipo];
      expect(Math.abs(f.comprimento / 105 - f.largura / 68)).toBeLessThan(0.01);
      expect(VAGAS[tipo]).toHaveLength(f.jogadores);
    }
  });

  it("cada formato joga o tempo dele, com o número certo de jogadores", () => {
    for (const tipo of ["5x5", "8x8", "11x11"] as const) {
      const f = FORMATOS[tipo];
      const r = jogar(tipo, `tempo-${tipo}`, true);
      const fim = r.eventos.at(-1)!;
      expect(fim.tipo).toBe("fim");
      // Sem acréscimo: o técnico apita na hora (um lance já armado ainda sai).
      expect(fim.minuto).toBe(2 * f.minutosPorTempo);
      expect(r.eventos.some((e) => e.tipo === "acrescimo" && e.valor)).toBe(false);
      expect(r.quadros?.[0]?.posicoes).toHaveLength(4 * f.jogadores);
      expect(r.jogadores.filter((j) => j.minutos > 0)).toHaveLength(2 * f.jogadores);
    }
  });

  it("5 contra 5 sem impedimento e com mais gols por minuto que o campo inteiro", () => {
    const placar = (tipo: TipoDeColetivo, n: number) => {
      let gols = 0;
      let impedimentos = 0;
      for (let i = 0; i < n; i++) {
        const r = jogar(tipo, `gols-${tipo}-${i}`);
        gols += r.placar[0] + r.placar[1];
        impedimentos += r.estatisticas.casa.impedimentos + r.estatisticas.fora.impedimentos;
      }
      return { porMinuto: gols / n / (2 * FORMATOS[tipo].minutosPorTempo), impedimentos };
    };
    const cinco = placar("5x5", 30);
    const onze = placar("11x11", 15);
    expect(cinco.impedimentos).toBe(0);
    expect(cinco.porMinuto).toBeGreaterThan(onze.porMinuto);
    // Uns 2 gols em 20 minutos no 5 contra 5 (entre 1 e 4 na média).
    expect(cinco.porMinuto * 20).toBeGreaterThan(1);
    expect(cinco.porMinuto * 20).toBeLessThan(4);
  });

  it("no coletivo ninguém é expulso, e o jogo vai até o fim", () => {
    // Bug achado em 23/12: no 5 contra 5 o time ficava só com o goleiro e a partida quebrava.
    for (let k = 0; k < 60; k++) {
      const r = jogar("5x5", `sem-vermelho-${k}`);
      expect(r.eventos.some((e) => e.tipo === "cartao-vermelho")).toBe(false);
    }
  });

  it("no campo pequeno, cada um corre menos metros de verdade que no campo inteiro", () => {
    const media = (tipo: TipoDeColetivo) => {
      const r = jogar(tipo, `dist-${tipo}`);
      const em = r.jogadores.filter((j) => j.minutos > 0);
      return (
        em.reduce((s, j) => s + j.distancia, 0) / em.length / (2 * FORMATOS[tipo].minutosPorTempo)
      );
    };
    expect(media("5x5")).toBeLessThan(media("11x11"));
  });
});
