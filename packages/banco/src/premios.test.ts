import { describe, expect, it } from "vitest";
import {
  aceitarConvite,
  anoDaTemporada,
  avancarAteJogo,
  compromissoDoDia,
  diaDoMelhorDoMundo,
  notasDoAno,
  mundoDoBanco,
  mundoNaData,
  nomearTecnicos,
  novaCarreira,
  partidaDoCompromisso,
  rankingDeClubes,
  rankingDeTecnicos,
  registrarJogo,
  simularPartida,
  type Carreira,
} from "@newbras/engine";
import { montarBanco } from "./index";

const banco = montarBanco();
const base = mundoDoBanco(banco);
const nova = (clube: string) =>
  novaCarreira(base, {
    id: "t",
    semente: "premios",
    tecnico: "T",
    clube,
    referencia: "2026-07-01",
    versaoBanco: banco.meta.versao,
  });

/** Joga a carreira até a data, com as partidas do técnico simuladas. */
function jogarAte(c0: Carreira, ate: string): Carreira {
  let c = c0;
  while (c.data < ate) {
    const x = compromissoDoDia(c);
    if (x) {
      const m = mundoNaData(base, c, c.data);
      c = registrarJogo(c, m, x.id, simularPartida(partidaDoCompromisso(c, m, x)));
      continue;
    }
    const r = avancarAteJogo(c, base);
    // Demitido (a meta pode falhar com as escalações automáticas): aceita o primeiro convite e
    // segue, porque os prêmios do mundo continuam saindo.
    const demitido = r.carreira.perfil?.demitido;
    const convite = r.carreira.perfil?.convites?.[0];
    if (demitido && convite) {
      c = aceitarConvite(r.carreira, mundoNaData(base, r.carreira, r.carreira.data), convite.id);
      continue;
    }
    if (r.carreira === c || demitido) return r.carreira;
    c = r.carreira;
  }
  return c;
}

describe("prêmios e rankings", () => {
  it("ano da temporada", () => {
    expect(anoDaTemporada("2026/27")).toBe(2027);
    expect(anoDaTemporada("2027")).toBe(2027);
    expect(anoDaTemporada("1999/00")).toBe(2000);
  });

  it(
    "a liga que acaba dá Bola de Ouro, Bola de Prata, artilheiro, revelação e técnico",
    { timeout: 300_000 },
    () => {
      const c = jogarAte(nova("eng-arsenal"), "2027-06-15");
      const p = c.premios?.ligas.find((x) => x.competicao === "eng-premier-league");
      expect(p).toBeDefined();
      if (!p) return;
      expect(p.temporada).toBe("2026/27");
      expect(p.craque).toBeDefined();
      const porPosicao = (pos: string) => p.selecao.filter((x) => x.posicao === pos).length;
      expect([
        porPosicao("G"),
        porPosicao("L"),
        porPosicao("Z"),
        porPosicao("M"),
        porPosicao("A"),
      ]).toEqual([1, 2, 2, 3, 3]);
      expect(p.artilheiro?.gols ?? 0).toBeGreaterThan(5);
      expect(p.tecnico?.nome).toBeTruthy();
      expect(p.tabela).toHaveLength(10);
      // O craque é o de maior nota da seleção.
      expect(Math.max(...p.selecao.map((x) => x.nota))).toBe(p.craque!.nota);
      expect(c.noticias.some((n) => n.texto.startsWith("Bola de Ouro da {liga}"))).toBe(true);
      // Rankings: ordenados, com o técnico e o clube dele.
      const m = mundoNaData(base, c, c.data);
      const clubes = rankingDeClubes(c, m, banco.clubes, c.data);
      expect(clubes[0]!.pontos).toBeGreaterThanOrEqual(clubes[1]!.pontos);
      expect(clubes.findIndex((x) => x.id === "eng-arsenal")).toBeLessThan(60);
      const tecnicos = rankingDeTecnicos(c, m, banco.clubes, c.data);
      expect(tecnicos.filter((x) => x.humano)).toHaveLength(1);
      expect(tecnicos).toHaveLength(banco.clubes.length);
      const nomes = nomearTecnicos(tecnicos.slice(0, 5), m, c.semente);
      expect(nomes.every((x) => x.humano || x.nome.length > 3)).toBe(true);
      // O nome do técnico da CPU não muda de um dia para o outro.
      expect(nomearTecnicos(tecnicos.slice(0, 5), m, c.semente)).toEqual(nomes);
    },
  );

  it("o melhor do mundo (17e) só vale para o ano inteiro na carreira e pesa a força da liga", () => {
    const c = nova("eng-arsenal");
    const premiado = (jogador: string, clube: string, nota: number) => ({
      jogador,
      nome: jogador,
      clube,
      posicao: "A" as const,
      nota,
    });
    const comPremios: Carreira = {
      ...c,
      premios: {
        ligas: [
          {
            competicao: "eng-premier-league",
            temporada: "2026/27",
            data: "2027-05-30",
            forcaDaLiga: 84,
            tabela: [],
            selecao: [premiado("a", "eng-arsenal", 100), premiado("b", "eng-chelsea", 99)],
          },
          {
            competicao: "bra-serie-a",
            temporada: "2027",
            data: "2027-12-08",
            forcaDaLiga: 70,
            tabela: [],
            selecao: [premiado("c", "bra-flamengo", 101)],
          },
        ],
        mundo: [],
      },
    };
    const m = mundoNaData(base, c, c.data);
    // 2026: a carreira começou em julho, sem a temporada inteira (17e: nem a lista dos 100 sai).
    expect(diaDoMelhorDoMundo(comPremios, m, "2026-12-15").carreira).toBe(comPremios);
    // A liga mais forte pesa: o da Premier League passa o do Brasileirão com nota maior.
    expect(notasDoAno(comPremios, m, 2027).map((x) => x.jogador)).toEqual(["a", "b", "c"]);
    const r = diaDoMelhorDoMundo(comPremios, m, "2027-12-15");
    expect(r.carreira.premios?.edicao?.listas[0]?.jogadores.map((x) => x.jogador)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(r.noticias.some((n) => n.texto.startsWith("Melhor do mundo"))).toBe(true);
    expect(r.evento).toBe(true);
  });
});
