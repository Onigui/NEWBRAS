import { describe, expect, it } from "vitest";
import {
  avancarAteJogo,
  avancarDia,
  compromissoDoDia,
  estaEmAlta,
  mundoDoBanco,
  mundoNaData,
  novaCarreira,
  partidaDoCompromisso,
  registrarJogo,
  simularPartidaTR,
} from "@newbras/engine";
import { montarBanco } from "./index";

const banco = montarBanco();
const base = mundoDoBanco(banco);

describe("seleção da rodada (17o)", () => {
  it(
    "quando a rodada da liga termina, sai o time da rodada num 4-3-3 e quem entra fica em alta",
    { timeout: 300_000 },
    () => {
      let c = novaCarreira(base, {
        id: "t",
        semente: "rodada",
        tecnico: "T",
        clube: "bra-flamengo",
        referencia: "2026-07-01",
        versaoBanco: banco.meta.versao,
      });
      for (let i = 0; i < 12 && !c.selecaoDaRodada; i++) {
        c = avancarAteJogo(c, base).carreira;
        const x = compromissoDoDia(c);
        if (!x) break;
        const m = mundoNaData(base, c, c.data);
        c = registrarJogo(c, m, x.id, simularPartidaTR(partidaDoCompromisso(c, m, x)));
        c = avancarDia(c, base).carreira;
      }
      const s = c.selecaoDaRodada;
      expect(s).toBeDefined();
      expect(s!.jogadores).toHaveLength(11);
      expect(s!.jogadores.map((x) => x.posicao)).toEqual([
        "G",
        "L",
        "L",
        "Z",
        "Z",
        "M",
        "M",
        "M",
        "A",
        "A",
        "A",
      ]);
      expect(s!.jogadores.some((x) => x.jogador === s!.craque)).toBe(true);
      expect(estaEmAlta(c, s!.craque)).toBe(true);
      expect(estaEmAlta({ ...c, data: "2099-01-01" }, s!.craque)).toBe(false);
      expect(c.noticias.some((n) => n.texto.startsWith("Seleção da"))).toBe(true);
    },
  );
});
