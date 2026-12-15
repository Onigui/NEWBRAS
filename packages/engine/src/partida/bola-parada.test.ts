import { describe, expect, it } from "vitest";
import { simularPartida } from "./motor";
import { textoDoEvento } from "./narracao";
import { comBolaParada, TATICA_PADRAO } from "./tatica";
import { timeDeTeste } from "./teste-utils";
import type { Evento, Quadro, ResultadoPartida } from "./tipos";

/** Jogos com os quadros gravados (só o 1º tempo importa: o segundo de jogo é o índice). */
function jogos(n: number, semente: string, casa = timeDeTeste("A", 70)): ResultadoPartida[] {
  return Array.from({ length: n }, (_, i) =>
    simularPartida({
      semente: `${semente}-${i}`,
      casa,
      fora: timeDeTeste("B", 70),
      gravarQuadros: true,
    }),
  );
}

const ponto = (q: Quadro, i: number) => ({ x: q.posicoes[i * 2]!, y: q.posicoes[i * 2 + 1]! });
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
/** Índices das vagas de um time no quadro (0 a 10 casa, 11 a 21 fora). */
const vagas = (lado: "casa" | "fora") =>
  Array.from({ length: 11 }, (_, i) => (lado === "casa" ? i : i + 11));
const adversario = (e: Evento) => (e.time === "casa" ? "fora" : "casa");

describe("bola parada com as regras (17c)", () => {
  it("no escanteio, ninguém da defesa fica a menos de 9,15 m da bola e a área enche", () => {
    let vistos = 0;
    for (const r of jogos(12, "esc")) {
      for (const e of r.eventos) {
        if (e.tipo !== "escanteio" || e.periodo !== 1 || !e.time) continue;
        const q = r.quadros![e.segundo + 9];
        if (!q) continue;
        const bola = { x: q.bola[0], y: q.bola[1] };
        for (const i of vagas(adversario(e))) {
          const p = ponto(q, i);
          if (!Number.isNaN(p.x)) expect(dist(p, bola)).toBeGreaterThanOrEqual(9);
        }
        // Pelo menos 4 de quem cobra dentro da grande área adversária.
        const gol = bola.x > 52.5 ? 105 : 0;
        const naArea = vagas(e.time).filter((i) => {
          const p = ponto(q, i);
          return Math.abs(p.x - gol) <= 16.5 && Math.abs(p.y - 34) <= 20.16;
        }).length;
        expect(naArea).toBeGreaterThanOrEqual(4);
        vistos++;
      }
    }
    expect(vistos).toBeGreaterThan(10);
  });

  it("quantos vão para a área segue a bola parada do time", () => {
    const seis = timeDeTeste("A", 70, {
      tatica: comBolaParada(TATICA_PADRAO, { naArea: 6, batida: "fechada" }),
    });
    let vistos = 0;
    for (const r of jogos(10, "seis", seis)) {
      for (const e of r.eventos) {
        if (e.tipo !== "escanteio" || e.periodo !== 1 || e.time !== "casa") continue;
        const q = r.quadros![e.segundo + 9];
        if (!q) continue;
        const gol = q.bola[0] > 52.5 ? 105 : 0;
        const naArea = vagas("casa").filter((i) => {
          const p = ponto(q, i);
          return Math.abs(p.x - gol) <= 16.5 && Math.abs(p.y - 34) <= 20.16;
        }).length;
        // Às vezes um ainda está chegando: pelo menos 5 já dentro.
        expect(naArea).toBeGreaterThanOrEqual(5);
        vistos++;
      }
    }
    expect(vistos).toBeGreaterThan(3);
  });

  it("na falta direta, a barreira fica na distância e ninguém da defesa entra no raio", () => {
    let vistos = 0;
    for (const r of jogos(30, "falta")) {
      r.eventos.forEach((e, k) => {
        if (e.tipo !== "falta" || e.periodo !== 1 || !e.time) return;
        // Falta direta: o chute sai do lugar da falta uns 12 s depois.
        const chute = r.eventos
          .slice(k + 1, k + 4)
          .find(
            (x) =>
              x.segundo >= e.segundo + 11 &&
              x.segundo <= e.segundo + 13 &&
              x.x !== undefined &&
              e.x !== undefined &&
              Math.hypot(x.x - e.x, (x.y ?? 0) - (e.y ?? 0)) < 1,
          );
        if (!chute || chute.time === e.time) return;
        const q = r.quadros![e.segundo + 11];
        if (!q) return;
        const bola = { x: q.bola[0], y: q.bola[1] };
        // e.time é quem fez a falta (a defesa).
        const defesa = vagas(e.time);
        const perto = defesa.filter((i) => dist(ponto(q, i), bola) < 12).length;
        for (const i of defesa) {
          const p = ponto(q, i);
          if (!Number.isNaN(p.x)) expect(dist(p, bola)).toBeGreaterThanOrEqual(9);
        }
        expect(perto).toBeGreaterThanOrEqual(3);
        vistos++;
      });
    }
    expect(vistos).toBeGreaterThan(0);
  });
});

describe("pênalti (defesas e o goleiro que se joga)", () => {
  it("o goleiro defende alguns e o lance diz que foi de pênalti", { timeout: 120_000 }, () => {
    let penaltis = 0;
    let defendidos = 0;
    let gols = 0;
    for (let i = 0; i < 300 && (defendidos < 2 || gols <= defendidos); i++) {
      const r = simularPartida({
        semente: `pen${i}`,
        casa: timeDeTeste("A", 75),
        fora: timeDeTeste("B", 75),
      });
      for (const e of r.eventos) {
        if (e.tipo === "penalti") penaltis++;
        if (!e.penalti) continue;
        if (e.tipo === "gol") gols++;
        if (e.tipo === "defesa") {
          defendidos++;
          // A defesa é no canto da bola, em cima da linha do gol.
          expect(Math.abs(e.destino!.y - 34)).toBeLessThanOrEqual(3.1);
          expect(textoDoEvento(e, { nomes: new Map(), times: { casa: "A", fora: "B" } })).toContain(
            "pênalti",
          );
        }
      }
    }
    expect(penaltis).toBeGreaterThan(0);
    expect(gols).toBeGreaterThan(defendidos);
    expect(defendidos).toBeGreaterThanOrEqual(2);
  });
});
