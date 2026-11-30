import { describe, expect, it } from "vitest";
import { gerarAtributos } from "./atributos";
import {
  DETALHES_GOLEIRO,
  DETALHES_LINHA,
  detalhesDaNota,
  detalhesDaPosicao,
  detalhesDosAtributos,
  NOTAS_GOLEIRO,
  NOTAS_LINHA,
  notasDoCartao,
  type Detalhe,
} from "./detalhes";
import { POSICOES } from "./football";

const media = (d: Record<string, number | undefined>, filhos: readonly string[]) =>
  filhos.reduce((s, k) => s + (d[k] ?? 0), 0) / filhos.length;

describe("sub-atributos", () => {
  it("a média de cada grupo bate com o atributo, em todas as posições e idades", () => {
    for (const posicao of POSICOES)
      for (const forca of [20, 55, 80, 95])
        for (const idade of [17, 25, 34]) {
          const semente = `t-${posicao}-${forca}`;
          const atributos = gerarAtributos({ semente, posicao, forca });
          const d = detalhesDosAtributos(semente, posicao, atributos, idade);
          const grupos = posicao === "G" ? DETALHES_GOLEIRO : DETALHES_LINHA;
          for (const [a, filhos] of Object.entries(grupos))
            expect(media(d, filhos)).toBe(atributos[a as keyof typeof atributos]);
          for (const k of detalhesDaPosicao(posicao)) {
            expect(d[k]).toBeGreaterThanOrEqual(1);
            expect(d[k]).toBeLessThanOrEqual(100);
          }
        }
  });

  it("é sempre igual para o mesmo jogador e muda de um jogador para outro", () => {
    const atributos = gerarAtributos({ semente: "x", posicao: "A", forca: 70 });
    const a = detalhesDosAtributos("x", "A", atributos, 24);
    expect(detalhesDosAtributos("x", "A", atributos, 24)).toEqual(a);
    const b = detalhesDosAtributos("y", "A", atributos, 24);
    expect(b).not.toEqual(a);
  });

  it("acompanha o atributo quando ele evolui", () => {
    const antes = { velocidade: 60 } as const;
    const depois = { velocidade: 70 } as const;
    const a = detalhesDosAtributos("v", "A", antes, 24);
    const b = detalhesDosAtributos("v", "A", depois, 24);
    expect(b.aceleracao! - a.aceleracao!).toBe(10);
    expect(b.pique! - a.pique!).toBe(10);
  });

  it("o veterano perde arranque antes do pique; o garoto ainda lê menos o jogo", () => {
    const atributos = { velocidade: 70, finalizacao: 70 } as const;
    const jovem = detalhesDosAtributos("i", "A", atributos, 25);
    const velho = detalhesDosAtributos("i", "A", atributos, 35);
    expect(velho.aceleracao!).toBeLessThan(jovem.aceleracao!);
    expect(velho.pique!).toBeGreaterThan(jovem.pique!);
    const garoto = detalhesDosAtributos("i", "A", atributos, 18);
    expect(garoto.posicionamento!).toBeLessThan(jovem.posicionamento!);
  });

  it("monta as 6 notas do cartão de linha e de goleiro", () => {
    const tudo = Object.fromEntries(
      [...detalhesDaPosicao("M"), "frieza", "cobrancaDeFalta", "batidaDePenalti"].map((k) => [
        k,
        80,
      ]),
    ) as Record<Detalhe, number>;
    expect(Object.values(notasDoCartao("M", tudo))).toEqual([80, 80, 80, 80, 80, 80]);
    const goleiro = notasDoCartao("G", { elasticidade: 90, encaixe: 70 });
    expect(goleiro.ELA).toBe(90);
    expect(goleiro.ENC).toBe(70);
    expect(Object.keys(goleiro)).toHaveLength(6);
  });

  it("cada sub-atributo de linha está em uma nota só", () => {
    const nas = NOTAS_LINHA.flatMap((n) => detalhesDaNota(n));
    expect(new Set(nas).size).toBe(nas.length);
    expect([...nas].sort()).toEqual(
      [...detalhesDaPosicao("A"), "frieza", "cobrancaDeFalta", "batidaDePenalti"].sort(),
    );
    const doGoleiro = NOTAS_GOLEIRO.flatMap((n) => detalhesDaNota(n));
    expect([...doGoleiro].sort()).toEqual([...detalhesDaPosicao("G")].sort());
  });
});
