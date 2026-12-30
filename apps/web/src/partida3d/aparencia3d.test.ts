import { readFileSync } from "node:fs";
import { BARBAS, COMEMORACOES_DO_JOGO, CORTES, TATUAGENS } from "@newbras/data";
import { COMEMORACOES, comemoracaoDe } from "@newbras/engine/futebol3d";
import { describe, expect, it } from "vitest";
import { aparenciaDe, aparenciaSugerida, vestir } from "./aparencia3d";
import { temTatuagem, uvDoBraco } from "./tatuagem3d";

const indice = JSON.parse(
  readFileSync(new URL("../../public/3d/jogador.json", import.meta.url), "utf8"),
) as { pecas: { nome: string; pontos: number; pos: number }[] };
const pecas = new Map(indice.pecas.map((p) => [p.nome, p]));

describe("aparência na partida em 3D", () => {
  it("tudo o que o editor oferece existe no arquivo de peças", () => {
    for (const c of CORTES) if (c !== "careca") expect(pecas.has(`cabelo_${c}`), c).toBe(true);
    for (const b of BARBAS) if (b !== "sem") expect(pecas.has(`barba_${b}`), b).toBe(true);
    for (const p of [
      "faixa",
      "oculos",
      "mascara",
      "munhequeira",
      "punho_da_luva",
      "atadura_punho",
      "atadura_antebraco",
      "atadura_joelho",
      "atadura_coxa",
      "laco",
      "elastico",
      "canelas",
      "meias_baixas",
    ])
      expect(pecas.has(p), p).toBe(true);
    expect(COMEMORACOES.map((c) => c.id)).toEqual([...COMEMORACOES_DO_JOGO]);
  });

  it("a sugestão é sempre a mesma, e a ficha manda no que ela diz", () => {
    const antes = aparenciaSugerida(undefined, "joao");
    expect(aparenciaDe(undefined, "joao")).toEqual(antes);
    const v = vestir(antes, { corte: "dreads", porte: 110, barba: "sem", comemoracao: "ceu" });
    expect(v).toMatchObject({ corte: "dreads", peso: 1.1, barba: "sem", pele: antes.pele });
    expect(vestir(antes, undefined)).toBe(antes);
  });

  it("a comemoração escolhida vale; sem escolha, é a de sempre dele", () => {
    const de = (aparencia?: { comemoracao: "coracao" }) =>
      comemoracaoDe({ id: "joao", dados: aparencia ? { aparencia } : {} }).id;
    expect(de({ comemoracao: "coracao" })).toBe("coracao");
    expect(de()).toBe(de());
  });

  it("a tatuagem veste o braço inteiro, cada lado na sua metade do pano", () => {
    expect(temTatuagem({ tatuagemBracoE: "sem" })).toBe(false);
    for (const t of TATUAGENS) expect(temTatuagem({ tatuagemAntebracoD: t })).toBe(t !== "sem");
    const { pos, pontos } = pecas.get("bracos")!;
    const bruto = readFileSync(new URL("../../public/3d/jogador.bin", import.meta.url));
    const p = new Float32Array(pontos * 3);
    for (let i = 0; i < p.length; i++) p[i] = bruto.readInt16LE(pos + i * 2) / 10000;
    const vs = { e: [1, 0], d: [1, 0] };
    for (let i = 0; i < pontos; i++) {
      const [u, v] = uvDoBraco(p, i);
      const lado = p[Math.floor(i / 3) * 9]! > 0 ? "e" : "d";
      expect(u).toBeGreaterThan(-0.51);
      expect(u).toBeLessThan(1.51);
      vs[lado] = [Math.min(vs[lado][0]!, v), Math.max(vs[lado][1]!, v)];
    }
    expect(vs.e[0]).toBeGreaterThanOrEqual(0.5);
    expect(vs.d[1]).toBeLessThanOrEqual(0.5);
    expect(vs.e[1]! - vs.e[0]!).toBeGreaterThan(0.45);
  });
});
