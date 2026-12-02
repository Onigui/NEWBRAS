/** Pênalti esperando a cobrança: os jogadores obedecem a regra 14 (fora da área, atrás da marca). */
import { describe, expect, it } from "vitest";
import { Partida } from "./motor";
import { timeDeTeste } from "./teste-utils";

describe("posicionamento no pênalti", () => {
  it("só o batedor e o goleiro ficam na área; ninguém a menos de 9,15 m da marca", () => {
    let conferidos = 0;
    for (let i = 0; i < 80 && conferidos < 5; i++) {
      const p = new Partida({
        semente: `penalti-${i}`,
        casa: timeDeTeste(`P${i % 3}`, 72),
        fora: timeDeTeste(`Q${i % 4}`, 70),
      });
      while (!p.terminada) {
        const novos = p.avancar(1);
        const pen = novos.find((ev) => ev.tipo === "penalti");
        if (!pen?.time) continue;
        // Uns 25 segundos depois da marcação, já arrumados e antes do chute.
        p.avancar(25);
        const q = p.instantaneo();
        const ataca = pen.time;
        // A marca e a área no campo de quem cobra.
        const direita =
          ataca === "casa" ? p.relogio.periodo % 2 === 1 : p.relogio.periodo % 2 === 0;
        const marcaX = direita ? 105 - 11 : 11;
        const naArea = (x: number, y: number) =>
          (direita ? x > 105 - 16.5 : x < 16.5) && Math.abs(y - 34) < 20.16;
        let naMarca = 0;
        let dentro = 0;
        for (let k = 0; k < 22; k++) {
          const x = q.posicoes[k * 2];
          const y = q.posicoes[k * 2 + 1];
          if (x === undefined || y === undefined || Number.isNaN(x)) continue;
          const goleiro = k === 0 || k === 11;
          const defensor = (k < 11 ? "casa" : "fora") !== ataca;
          if (goleiro && defensor) continue;
          if (Math.hypot(x - marcaX, y - 34) < 0.5) {
            naMarca++;
            continue;
          }
          if (naArea(x, y) || Math.hypot(x - marcaX, y - 34) < 9.15) dentro++;
        }
        expect(naMarca).toBe(1);
        expect(dentro).toBe(0);
        conferidos++;
        break;
      }
    }
    expect(conferidos).toBeGreaterThan(0);
  });
});
