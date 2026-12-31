import { Jogo3D, timeDeExibicao } from "@newbras/engine/futebol3d";
import { describe, expect, it } from "vitest";
import { JogoNaTela } from "./jogoNaTela";
import { CONGELA, tomadaDoReplay, tracado } from "./replay3d";

describe("replay do impedimento", () => {
  it("para no instante do passe, traça a linha da defesa, depois a do ataque, e segue", () => {
    let achou = false;
    for (let k = 0; k < 12 && !achou; k++) {
      const g = new Jogo3D({
        semente: `var-${k}`,
        casa: timeDeExibicao("Rubro", 80, "4-3-3"),
        fora: timeDeExibicao("Celeste", 80, "4-4-2"),
      });
      const tela = new JogoNaTela(g);
      while (!g.arbitro.acabou && g.t < 900 && !achou) {
        tela.avancar(0.04, "tv");
        if (g.eventos.at(-1)?.tipo !== "impedimento" && !tela.replay) continue;
        if (!tela.replay) continue;
        const l = g.arbitro.linhas;
        if (!l) {
          tela.pularReplay();
          continue;
        }
        let parada = 0;
        let antes = "";
        let viuAsDuas = 0;
        let ordem = true;
        for (let q = 0; q < 400 && tela.replay; q++) {
          const c = tela.avancar(0.04, "tv");
          if (!c.linhas) break;
          const agora = c.corpos.map((x) => `${x.x.toFixed(3)},${x.y.toFixed(3)}`).join("|");
          if (agora === antes) parada += 0.04;
          antes = agora;
          if (c.linhas.ataque > 0 && c.linhas.defesa < 1) ordem = false;
          if (tela.impedimento) viuAsDuas++;
        }
        if (!parada) continue;
        achou = true;
        expect(parada).toBeGreaterThan(CONGELA - 0.3);
        expect(ordem).toBe(true);
        expect(viuAsDuas).toBeGreaterThan(20);
      }
    }
    expect(achou).toBe(true);
  }, 240_000);

  it("a linha azul termina antes de a vermelha começar", () => {
    expect(tracado(0)).toEqual({ defesa: 0, ataque: 0 });
    expect(tracado(1.1)).toEqual({ defesa: 1, ataque: 0 });
    expect(tracado(2)).toEqual({ defesa: 1, ataque: 1 });
  });
});

describe("replay do gol de longe e de falta", () => {
  it("a câmera fica atrás de quem bate, com o gol na imagem do começo ao fim", () => {
    for (const lado of [1, -1])
      for (const y of [-9, 0, 9]) {
        const chute = { x: 30 * lado, y };
        const ponto = { x: 53 * lado, y: 2 };
        for (let k = 0; k <= 1; k += 0.25) {
          const bola = { x: chute.x + (ponto.x - chute.x) * k, y: y + (2 - y) * k, z: 1.5 };
          const { olho, alvo } = tomadaDoReplay(
            { tipo: "gol", de: 0, ate: 4, quem: -1, ponto, chute },
            [],
            bola,
          );
          // Olha para o gol: a bola e o centro dele ficam à frente, dentro do quadro.
          const mira = Math.atan2(alvo[1] - olho[1], (alvo[0] - olho[0]) * lado);
          for (const q of [bola, { x: 52.5 * lado, y: 0 }]) {
            const la = Math.atan2(q.y - olho[1], (q.x - olho[0]) * lado);
            expect(Math.abs(la - mira)).toBeLessThan(0.45);
          }
          expect(olho[0] * lado).toBeLessThan(bola.x * lado);
        }
      }
  });
});

describe("replay do gol em dois ângulos", () => {
  it("passa a jogada e, depois, o fim dela de trás da rede", () => {
    const r = {
      tipo: "gol",
      de: 0,
      ate: 5,
      quem: -1,
      ponto: { x: 53, y: 1 },
      chute: { x: 38, y: 6 },
    } as const;
    const { olho, alvo } = tomadaDoReplay(r, [], { x: 45, y: 3, z: 1 }, 1);
    expect(olho[0]).toBeGreaterThan(54);
    expect(alvo[0]).toBeLessThan(olho[0]);
    const g = new Jogo3D({
      semente: "dois-angulos",
      casa: timeDeExibicao("Rubro", 90, "4-3-3"),
      fora: timeDeExibicao("Celeste", 70, "4-4-2"),
    });
    const tela = new JogoNaTela(g);
    const chaves: string[] = [];
    while (!g.arbitro.acabou && g.t < 900 && !chaves.includes("replay-rede")) {
      const c = tela.avancar(0.04, "tv");
      const chave = c.tomada?.chave ?? "";
      if (g.placar[0] + g.placar[1] > 0 && chaves.at(-1) !== chave) chaves.push(chave);
      if (tela.replay && g.placar[0] + g.placar[1] === 0) tela.pularReplay();
    }
    // A festa em dois planos, a jogada e o gol visto de trás da rede.
    expect(chaves.indexOf("festa-perto")).toBeGreaterThan(chaves.indexOf("festa"));
    expect(chaves.at(-1)).toBe("replay-rede");
    expect(chaves.at(-2)).toBe("replay");
  }, 240_000);
});
