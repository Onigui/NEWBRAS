import { describe, expect, it } from "vitest";
import {
  avancarAteJogo,
  avancarDia,
  compromissoDoDia,
  estadoDe,
  formatoDoTreino,
  mundoDoBanco,
  mundoNaData,
  novaCarreira,
  partidaDoColetivo,
  partidaDoCompromisso,
  registrarJogo,
  simularPartidaTR,
  type Carreira,
} from "@newbras/engine";
import { montarBanco } from "./index";

const banco = montarBanco();
const base = mundoDoBanco(banco);

describe("jogos do treino no motor (17m)", () => {
  it(
    "os dias de jogo reduzido e de coletivo são jogados, o jogo assistido é o do relatório e os destaques ganham moral",
    { timeout: 300_000 },
    () => {
      let c: Carreira = novaCarreira(base, {
        id: "t",
        semente: "treino-em-jogo",
        tecnico: "T",
        clube: "bra-palmeiras",
        referencia: "2026-07-01",
        versaoBanco: banco.meta.versao,
      });
      // Passa das férias de fim de ano (sem treino) jogando o que aparecer.
      for (let i = 0; i < 30 && c.data < "2027-01-20"; i++) {
        c = avancarAteJogo(c, base).carreira;
        const x = compromissoDoDia(c);
        if (!x) break;
        const m = mundoNaData(base, c, c.data);
        c = registrarJogo(c, m, x.id, simularPartidaTR(partidaDoCompromisso(c, m, x)));
        c = avancarDia(c, base).carreira;
      }
      const vistos = new Set<string>();
      let comparado = false;
      let moralConferida = false;
      for (let i = 0; i < 60 && (vistos.size < 2 || !comparado || !moralConferida); i++) {
        const x = compromissoDoDia(c);
        if (x) {
          const m = mundoNaData(base, c, c.data);
          c = registrarJogo(c, m, x.id, simularPartidaTR(partidaDoCompromisso(c, m, x)));
        }
        const antes = c;
        c = avancarDia(c, base).carreira;
        // Os destaques de ontem ganham moral hoje.
        if (antes.treinoEmJogo && !moralConferida) {
          for (const d of antes.treinoEmJogo.jogos.flatMap((j) => j.destaques)) {
            const de = estadoDe(antes, d.id).moral ?? 60;
            if (de < 95) expect(estadoDe(c, d.id).moral ?? 60).toBeGreaterThan(de - 1);
          }
          moralConferida = true;
        }
        const hoje = c.treinoEmJogo;
        if (!hoje) continue;
        expect(hoje.data).toBe(c.data);
        expect(formatoDoTreino(c)).toBe(hoje.jogos[0]!.formato);
        vistos.add(hoje.jogos[0]!.formato);
        if (!comparado) {
          const m = mundoNaData(base, c, c.data);
          const r = simularPartidaTR(partidaDoColetivo(c, m)!);
          expect([r.placar[0], r.placar[1]]).toEqual(hoje.jogos[0]!.placar);
          comparado = true;
        }
      }
      expect(vistos.size).toBeGreaterThanOrEqual(2);
      expect(comparado).toBe(true);
      expect(c.noticias.some((n) => /^Coletivo:|^Jogo reduzido/.test(n.texto))).toBe(true);
    },
  );
});
