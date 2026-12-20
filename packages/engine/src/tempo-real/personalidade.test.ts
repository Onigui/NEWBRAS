import { describe, expect, it } from "vitest";
import { FORMACOES } from "../partida/formacoes";
import { COMPORTAMENTO } from "../partida/funcoes";
import { INSTRUCOES_PADRAO } from "../partida/tatica";
import { Rng } from "../rng";
import { arrancada, organizacaoDaZaga } from "./duelos";
import { cansar, corpoDoJogador, fatorDoCansaco, moverCorpo, PASSO } from "./fisica";
import { alvoSemBola } from "./forma";
import { desvioPessoal, personalidade, type BaseDaPersonalidade } from "./personalidade";

const base = (v: number, extra: Partial<BaseDaPersonalidade> = {}): BaseDaPersonalidade => ({
  drible: v,
  agilidade: v,
  finalizacao: v,
  chuteLonge: v,
  visao: v,
  passeLongo: v,
  marcacao: v,
  folego: v,
  pique: v,
  posicionamento: v,
  reacao: v,
  ...extra,
});

describe("motor em tempo real: cada jogador do seu jeito", () => {
  it("a personalidade é fixa por jogador e muda de um para outro, mesmo com os mesmos números", () => {
    expect(personalidade("j1", base(70))).toEqual(personalidade("j1", base(70)));
    const outros = ["j2", "j3", "j4", "j5"].map((id) => personalidade(id, base(70)).ousadia);
    expect(new Set(outros.map((v) => v.toFixed(3))).size).toBe(4);
  });

  it("os atributos puxam o jeito: o driblador tende a ser ousado, o marcador disciplinado", () => {
    const media = (f: (id: string) => number) =>
      Array.from({ length: 200 }, (_, i) => f(`p${i}`)).reduce((a, b) => a + b, 0) / 200;
    const ousadiaDoDriblador = media(
      (id) => personalidade(id, base(60, { drible: 95, agilidade: 92 })).ousadia,
    );
    const ousadiaDoZagueiro = media(
      (id) => personalidade(id, base(60, { drible: 35, agilidade: 40 })).ousadia,
    );
    expect(ousadiaDoDriblador - ousadiaDoZagueiro).toBeGreaterThan(0.2);
  });

  it("sem a bola, cada um passeia do seu jeito em volta do lugar; o disciplinado quase não sai", () => {
    const [, , , , , , volante] = FORMACOES["4-4-2"];
    const s = { fase: "defesa" as const, bola: { x: 45, y: 34 }, linhaDoAdversario: 80 };
    const disciplinado = { ...personalidade("a", base(70)), disciplina: 0.95, inquieto: 0.2 };
    const solto = { ...personalidade("b", base(70)), disciplina: 0.2, inquieto: 0.9 };
    const espalhar = (id: string, p: typeof solto) => {
      let max = 0;
      for (let t = 0; t < 600; t += 5) {
        const d = desvioPessoal(id, p, t);
        max = Math.max(max, Math.hypot(d.x, d.y));
      }
      return max;
    };
    expect(espalhar("b", solto)).toBeGreaterThan(espalhar("a", disciplinado) * 2);
    // Dois jogadores na mesma vaga e mesma tática não ficam no mesmo ponto.
    const um = alvoSemBola(volante!, COMPORTAMENTO.volante, INSTRUCOES_PADRAO, s, {
      id: "x",
      p: solto,
      t: 100,
    });
    const outro = alvoSemBola(volante!, COMPORTAMENTO.volante, INSTRUCOES_PADRAO, s, {
      id: "y",
      p: solto,
      t: 100,
    });
    expect(Math.hypot(um.x - outro.x, um.y - outro.y)).toBeGreaterThan(0.3);
  });

  it("subir e descer cansa: o ala no pique o tempo todo chega mais cansado; o fôlego ajuda", () => {
    const jogo = (folego: number, sobeEDesce: boolean) => {
      const c = { ...corpoDoJogador({ x: 30, y: 8 }, 80, 80), energia: 1 };
      for (let t = 0; t < 600; t += PASSO) {
        // A cada 30 s, o ala dispara 45 m para o ataque e volta trotando; o lateral fixo só
        // ajusta trotando perto do lugar.
        const fase = t % 30;
        const ala = fase < 7 ? { x: 75, y: 8 } : { x: 30, y: 8 };
        const fixo = { x: fase < 15 ? 34 : 30, y: 8 };
        moverCorpo(c, sobeEDesce ? ala : fixo, sobeEDesce && fase < 7 ? "pique" : "trote");
        cansar(c, folego, 70);
      }
      return c.energia;
    };
    const ala = jogo(70, true);
    const fixo = jogo(70, false);
    expect(fixo - ala).toBeGreaterThan(0.15);
    expect(ala).toBeGreaterThan(0.1);
    expect(jogo(92, true)).toBeGreaterThan(ala + 0.05);
    // Cansado, corre menos.
    expect(fatorDoCansaco(0.3).velocidade).toBeLessThan(fatorDoCansaco(1).velocidade);
  });

  it("impedimento: quem lê a linha sai em condição; a zaga organizada e adiantada pega mais", () => {
    const taxa = (leitura: number, organizacao: number, linha: -1 | 0 | 1, semente: string) => {
      const rng = new Rng(semente);
      let ok = 0;
      for (let i = 0; i < 2000; i++)
        if (
          arrancada({ leituraDaLinha: leitura, aceleracao: 85 }, { organizacao, linha }, rng)
            .emCondicao
        )
          ok++;
      return ok / 2000;
    };
    expect(taxa(0.9, 0.5, 0, "a")).toBeGreaterThan(0.85);
    expect(taxa(0.35, 0.85, 1, "b")).toBeLessThan(0.4);
    // Mesmo atacante, linha baixa: menos impedimento que na linha alta (a armadilha da linha alta
    // não pega sempre: quem sai no tempo certo tem o campo todo nas costas da zaga).
    expect(taxa(0.6, 0.7, -1, "c")).toBeGreaterThan(taxa(0.6, 0.7, 1, "d") + 0.1);
    expect(
      organizacaoDaZaga([
        { marcacao: 90, reacao: 85, interceptacao: 88 },
        { marcacao: 88, reacao: 86, interceptacao: 84 },
      ]),
    ).toBeGreaterThan(0.85);
  });
});
