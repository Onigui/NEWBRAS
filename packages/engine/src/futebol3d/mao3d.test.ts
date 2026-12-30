import { describe, expect, it } from "vitest";
import { timeDeExibicao } from "./elencos";
import { Jogo3D } from "./jogo3d";
import { cuidadoComOBraco, ehInfracao, tiraOBraco, tocaNoBraco, type ToqueNoBraco } from "./mao3d";

function jogando(semente: string, nota = 80) {
  const g = new Jogo3D({
    semente,
    neutro: true,
    diaNormal: true,
    casa: timeDeExibicao("A", nota, "4-3-3"),
    fora: timeDeExibicao("B", nota, "4-4-2"),
  });
  while (g.arbitro.fase !== "jogo") g.umPasso();
  for (let i = 0; i < 60; i++) g.umPasso();
  return g;
}
const braco = (aberto: number, noAlto = false): ToqueNoBraco => ({
  ponto: { x: 0, y: 0, z: 1 },
  aberto,
  noAlto,
});

describe("bola na mão", () => {
  it("só conta quando a bola encosta mesmo no braço", () => {
    const g = jogando("braco");
    const c = g.doTime(0)[4]!.corpo;
    const mao = c.junta(4, 0, 0, -0.25);
    expect(tocaNoBraco(c, mao, mao)).not.toBeNull();
    const longe = { x: mao.x + 0.4, y: mao.y + 0.4, z: mao.z };
    expect(tocaNoBraco(c, longe, longe)).toBeNull();
    // No alto da cabeça e no pé não é braço.
    const cabeca = c.junta(2, 0, 0, 0.25);
    expect(tocaNoBraco(c, cabeca, cabeca)).toBeNull();
    const pe = c.junta(9);
    expect(tocaNoBraco(c, pe, pe)).toBeNull();
  });

  it("braço colado segue; aberto ou no alto é falta; de muito perto, o juiz entende", () => {
    const g = jogando("regra");
    const j = g.doTime(1)[4]!;
    const rival = g.doTime(0)[8]!;
    j.corpo.colocar(0, 0, 0);
    g.ultimo = rival.i;
    g.ultimoToque = "chute";
    g.ultimoEm = g.t - 0.6;
    expect(ehInfracao(g, j, braco(0))).toBe(false);
    expect(ehInfracao(g, j, braco(0.9))).toBe(true);
    expect(ehInfracao(g, j, braco(0.4, true))).toBe(true);
    g.ultimoEm = g.t - 0.08;
    expect(ehInfracao(g, j, braco(0.6))).toBe(false);
    expect(ehInfracao(g, j, braco(0.6, true))).toBe(true);
  });

  it("quem é frio e tem domínio tira o braço mais vezes", () => {
    const vezes = (nota: number) => {
      const g = jogando(`tira-${nota}`, nota);
      const j = g.doTime(0)[5]!;
      g.ultimo = g.doTime(1)[5]!.i;
      g.ultimoEm = g.t - 0.7;
      let n = 0;
      for (let k = 0; k < 400; k++) if (tiraOBraco(g, j)) n++;
      return [n / 400, cuidadoComOBraco(j)] as const;
    };
    const [ruim, bom] = [vezes(50), vezes(95)];
    expect(bom[1]).toBeGreaterThan(ruim[1] + 0.2);
    expect(bom[0]).toBeGreaterThan(ruim[0] + 0.15);
  });

  it("na própria área é pênalti; fora dela, tiro livre para o outro time", () => {
    for (const dentro of [true, false]) {
      const g = jogando(`area-${dentro}`);
      const j = g.doTime(1)[4]!;
      const s = g.ataca[1];
      // Todo mundo longe, para não haver vantagem.
      for (const o of g.jogadores)
        if (o !== j && !o.goleiro) o.corpo.colocar(s * 20, o.i * 2 - 20, 0);
      j.corpo.colocar(-s * (dentro ? 44 : 25), 3, 0);
      g.bola.p = { x: j.corpo.x, y: 3.3, z: 1 };
      g.bola.tocar({ x: 0, y: 0, z: 0 });
      g.ultimo = j.i;
      expect(g.arbitro.mao(j)).toBe(true);
      for (let i = 0; i < 80 && g.arbitro.fase === "jogo"; i++) g.umPasso();
      expect(g.arbitro.parada?.tipo).toBe(dentro ? "penalti" : "falta");
      expect(g.arbitro.parada?.time).toBe(0);
      expect(g.sumula.lances.findLast((l) => l.tipo === "falta")?.mao).toBe("falta");
    }
  });

  it("gol de quem teve a bola no braço logo antes não vale, mesmo sem querer", () => {
    for (const encostou of [true, false]) {
      const g = jogando("anulado");
      const j = g.doTime(0)[9]!;
      const s = g.ataca[0];
      for (const o of g.jogadores) if (o !== j) o.corpo.colocar(-s * 20, o.i * 2 - 20, 0);
      j.corpo.colocar(s * 46, 0, 0);
      g.bola.p = { x: s * 48, y: 0, z: 0.3 };
      g.tocou(j, "chute");
      if (encostou) g.arbitro.encostou = { quem: j.i, em: g.t - 0.5 };
      g.bola.tocar({ x: s * 22, y: 0, z: 1 });
      for (let i = 0; i < 60; i++) g.umPasso();
      expect(g.placar[0]).toBe(encostou ? 0 : 1);
      if (encostou) {
        expect(g.arbitro.parada?.tipo).toBe("falta");
        expect(g.arbitro.parada?.time).toBe(1);
      }
    }
  });
});
