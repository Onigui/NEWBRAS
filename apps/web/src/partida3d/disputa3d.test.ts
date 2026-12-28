import { Jogo3D, pontoDaJunta, timeDeExibicao } from "@newbras/engine/futebol3d";
import { describe, expect, it } from "vitest";
import { abracar, tomadaDaDisputa } from "./disputa3d";
import { JogoNaTela } from "./jogoNaTela";

/** Uma partida que já começa na disputa de pênaltis. */
function disputa(semente: string) {
  const g = new Jogo3D({
    semente,
    casa: timeDeExibicao("Rubro", 78, "4-3-3"),
    fora: timeDeExibicao("Celeste", 78, "4-4-2"),
    desempate: "penaltis",
  });
  (g.arbitro as unknown as { comecarDisputa(): void }).comecarDisputa();
  return g;
}
const batidas = (g: Jogo3D) =>
  g.arbitro.disputa!.cobrancas[0].length + g.arbitro.disputa!.cobrancas[1].length;

describe("disputa de pênaltis na tela", () => {
  it("quem espera fica abraçado no meio, sem buraco no lugar de quem foi bater", () => {
    const g = disputa("abraco");
    const tela = new JogoNaTela(g);
    let cena = tela.avancar(0.04, "tv");
    for (let k = 0; k < 40; k++) cena = tela.avancar(0.04, "tv");
    const { batedor } = g.arbitro.disputa!;
    for (const time of [0, 1] as const) {
      const fila = g
        .doTime(time)
        .filter((j) => !j.goleiro && j.i !== batedor)
        .sort((a, b) => a.corpo.y - b.corpo.y);
      expect(fila.length).toBeGreaterThanOrEqual(9);
      for (let k = 1; k < fila.length; k++) {
        const [a, b] = [fila[k - 1]!, fila[k]!];
        expect(b.corpo.y - a.corpo.y).toBeLessThan(1.05);
        // O cotovelo do de baixo passa da metade do caminho, na altura do ombro do vizinho.
        const c = cena.corpos[a.i]!;
        const mao = pontoDaJunta(c.pose, 4, 0, 0, -0.27);
        expect(mao.z).toBeGreaterThan(1.2);
        const y = c.y + mao.x * Math.sin(c.rumo) + mao.y * Math.cos(c.rumo);
        expect(y - a.corpo.y).toBeGreaterThan(0.4);
      }
    }
  });

  it("a câmera mostra os times, o batedor, a batida e a festa, e não sobra tempo morto", () => {
    const vistas = new Set<string>();
    let maior = 0;
    for (const semente of ["um", "dois", "tres"]) {
      const g = disputa(semente);
      let desde = g.t;
      let antes = 0;
      while (!g.arbitro.acabou && g.t < 400) {
        g.umPasso();
        const t = tomadaDaDisputa(g);
        if (g.arbitro.fase !== "fim") {
          expect(t).not.toBeNull();
          for (const n of [...t!.olho, ...(t!.pontos ?? []).flat()])
            expect(Number.isFinite(n)).toBe(true);
          vistas.add(t!.chave.split("-")[2]!);
        }
        if (batidas(g) > antes) {
          antes = batidas(g);
          maior = Math.max(maior, g.t - desde);
          desde = g.t;
        }
      }
      const d = g.arbitro.disputa!;
      expect(d.acabou).toBe(true);
      const fez = d.cobrancas.map((c) => c.filter(Boolean).length);
      expect(fez[0]).not.toBe(fez[1]);
      // Na decisiva, os companheiros correm para quem decidiu, e o herói sai da área.
      const heroi = g.jogadores[g.arbitro.autorDoGol]!;
      const perto = g
        .doTime(heroi.time)
        .filter((j) => Math.hypot(j.corpo.x - heroi.corpo.x, j.corpo.y - heroi.corpo.y) < 9);
      expect(perto.length).toBeGreaterThanOrEqual(7);
    }
    expect([...vistas].sort()).toEqual(["batedor", "batida", "festa", "times", "vibram"]);
    // De uma cobrança para a outra, no máximo uns 12 segundos.
    expect(maior).toBeLessThan(13);
  }, 60_000);

  it("fora da disputa não muda nada", () => {
    const g = new Jogo3D({
      semente: "normal",
      casa: timeDeExibicao("Rubro", 78, "4-3-3"),
      fora: timeDeExibicao("Celeste", 78, "4-4-2"),
    });
    expect(tomadaDaDisputa(g)).toBeNull();
    const pose = new Float32Array(200).fill(0.5);
    abracar(g, [{ presente: true, x: 0, y: 0, rumo: 0, pose }]);
    expect(pose.every((x) => x === 0.5)).toBe(true);
  });
});
