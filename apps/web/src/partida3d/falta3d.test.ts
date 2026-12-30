import { Jogo3D, LINHA, timeDeExibicao } from "@newbras/engine/futebol3d";
import { describe, expect, it } from "vitest";
import { enquadrarPontos, type Ponto3 } from "./escanteio3d";
import { CameraDaFalta } from "./falta3d";

/** O ângulo entre para onde a câmera olha e a bola (graus). */
function desvio(olho: Ponto3, alvo: Ponto3, b: Ponto3) {
  const u = alvo.map((x, i) => x - olho[i]!);
  const v = b.map((x, i) => x - olho[i]!);
  const ponto = u.reduce((s, x, i) => s + x * v[i]!, 0);
  return (Math.acos(ponto / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI;
}

describe("câmera da falta e do pênalti", () => {
  it.each(["falta", "penalti"] as const)(
    "na %s, a bola nunca sai da tela",
    (tipo) => {
      for (const y of tipo === "falta" ? [-14, 0, 12] : [0]) {
        const g = new Jogo3D({
          semente: `falta-${y}`,
          diaNormal: true,
          neutro: true,
          casa: timeDeExibicao("Rubro", 78, "4-3-3"),
          fora: timeDeExibicao("Celeste", 78, "4-4-2"),
        });
        const camera = new CameraDaFalta();
        g.avancar(3);
        const x = tipo === "falta" ? LINHA - 23 : LINHA - 11;
        g.arbitro.parar(tipo, 0, { x: x * g.ataca[0], y });
        let antes = 0;
        let depois = 0;
        for (let k = 0; k < 3000; k++) {
          g.umPasso();
          const t = camera.tomada(g);
          if (!t) {
            if (depois) break;
            continue;
          }
          if (g.arbitro.parada) antes++;
          else depois++;
          const { alvo, abertura } = enquadrarPontos(t.olho, t.pontos!, 16 / 9);
          const { p } = g.bola;
          expect(desvio(t.olho, alvo, [p.x, p.y, p.z])).toBeLessThan(abertura * 0.95);
        }
        expect(antes).toBeGreaterThan(50);
        // (Se a barreira corta, a TV assume logo.)
        expect(depois).toBeGreaterThan(10);
        // E larga o lugar da cobrança: não fica olhando para onde a bola não está mais.
        expect(depois).toBeLessThan(230);
      }
    },
    60_000,
  );
});
