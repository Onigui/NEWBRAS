import { describe, expect, it } from "vitest";
import { ganhaDoMarcador, gestoDoChute, ORDEM_DOS_GESTOS } from "./efeito3d";
import { timeDeExibicao } from "./elencos";
import { Jogo3D } from "./jogo3d";

const novo = (semente: string, casa: number, fora: number, efeito: -1 | 0 | 1) => {
  const g = new Jogo3D({
    semente,
    casa: timeDeExibicao("Rubro", casa, "4-3-3"),
    fora: timeDeExibicao("Celeste", fora, "4-4-2"),
  });
  for (const j of g.jogadores) j.ind = { ...j.ind, efeito };
  return g;
};

describe("bicicleta, voleio e peixinho no jogo de verdade", () => {
  it("quem arrisca costuma chegar na bola: a zaga não tira todas antes", () => {
    let tentou = 0;
    let pegou = 0;
    for (let k = 0; k < 14; k++) {
      const g = novo(`ac${k}`, 95, 65, 1);
      while (!g.arbitro.acabou && g.t < 900) g.umPasso();
      for (const [i, e] of g.eventos.entries()) {
        if (e.tipo !== "efeito") continue;
        tentou++;
        const chute = g.eventos
          .slice(i + 1, i + 12)
          .find((o) => (o.tipo === "chute" || o.tipo === "cabeceio") && o.jogador === e.jogador);
        if (!chute || chute.t - e.t > 0.7) continue;
        pegou++;
        expect(gestoDoChute(g.eventos, chute)).toBe(ORDEM_DOS_GESTOS[e.valor!]);
      }
    }
    expect(tentou, `${pegou}/${tentou}`).toBeGreaterThanOrEqual(3);
    expect(pegou / tentou).toBeGreaterThan(0.3);
  }, 400_000);

  it("no duelo com o marcador pesa o talento dos dois", () => {
    const g = novo("duelo", 80, 80, 0);
    const [j, m] = [g.jogadores[9]!, g.jogadores[13]!];
    const nota = (alvo: typeof j, q: number) =>
      Object.assign(alvo.notas, {
        voleio: q,
        agilidade: q,
        impulsao: q,
        frieza: q,
        cabeca: q,
        desarme: q,
      });
    const duelo = (a: number, b: number) => {
      nota(j, a);
      nota(m, b);
      return ganhaDoMarcador(j, m);
    };
    expect(duelo(0.95, 0.5)).toBeGreaterThan(0.75);
    expect(duelo(0.5, 0.95)).toBeLessThan(0.1);
    expect(duelo(0.7, 0.7)).toBeGreaterThan(0.25);
    expect(duelo(0.7, 0.7)).toBeLessThan(0.5);
  });
});
