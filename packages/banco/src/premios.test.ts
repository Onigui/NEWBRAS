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
  simularPartidaTR,
  tecnicoDaCpu,
  type Carreira,
} from "@newbras/engine";
import { montarBanco } from "./index";

const banco = montarBanco({ nomesReais: true });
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
      c = registrarJogo(c, m, x.id, simularPartidaTR(partidaDoCompromisso(c, m, x)));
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
    "a liga que acaba dá o melhor e a seleção da temporada, artilheiro, revelação e técnico",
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
      expect(c.noticias.some((n) => n.texto.startsWith("Melhor da temporada na {liga}"))).toBe(
        true,
      );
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

  it("o melhor do mundo (17e) vale de agosto a julho e pesa a força da liga", () => {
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
    // A liga mais forte pesa: o da Premier League passa o do Brasileirão com nota maior. A
    // temporada do prêmio vai de agosto a julho: a Premier de maio de 2027 e o Brasileirão de
    // dezembro de 2027 caem em prêmios diferentes (2027 e 2028).
    expect(notasDoAno(comPremios, m, 2027).map((x) => x.jogador)).toEqual(["a", "b"]);
    expect(notasDoAno(comPremios, m, 2028).map((x) => x.jogador)).toEqual(["c"]);
    const r = diaDoMelhorDoMundo(comPremios, m, "2027-08-10");
    expect(r.carreira.premios?.edicao?.listas[0]?.jogadores.map((x) => x.jogador)).toEqual([
      "a",
      "b",
    ]);
    expect(r.noticias.some((n) => n.texto.startsWith("Melhor do mundo"))).toBe(true);
    expect(r.evento).toBe(true);
  });

  it("a carreira começa com o momento real: temporadas, ranking e melhores do mundo de verdade", () => {
    const c = nova("eng-arsenal");
    // A temporada 2025/26 da Premier League, com o Arsenal campeão e o Haaland artilheiro.
    const pl = c.premios?.ligas.find((p) => p.competicao === "eng-premier-league");
    expect(pl?.tabela[0]).toBe("eng-arsenal");
    expect(pl?.artilheiro?.nome).toBe("Erling Haaland");
    // O melhor do mundo de 2025 (antes da carreira) já está no histórico.
    expect(c.premios?.mundo.find((x) => x.ano === 2025)?.ranking[0]?.nome).toBe("Ousmane Dembélé");
    // O de 2026 sai na carreira, com o ranking real.
    const m = mundoNaData(base, c, c.data);
    expect(
      notasDoAno(c, m, 2026)
        .slice(0, 3)
        .map((x) => x.nome),
    ).toEqual(["Harry Kane", "Kylian Mbappé", "Lamine Yamal"]);
    // Ranking de clubes: o bicampeão europeu na frente.
    expect(rankingDeClubes(c, m, m.clubes ?? [], c.data)[0]?.id).toBe("fra-psg");
    // Ranking da Fifa oficial (a Espanha, campeã do mundo, em primeiro) e técnicos de verdade.
    const fifa = Object.entries(c.rankingFifa?.pontos ?? {}).sort((a, b) => b[1] - a[1]);
    expect(fifa[0]?.[0]).toBe("ESP");
    expect(fifa.length).toBeGreaterThanOrEqual(211);
    expect(tecnicoDaCpu(m, m.clube("esp-real-madrid")!, c.semente)).toBe("José Mourinho");
    const tecnicos = rankingDeTecnicos(c, m, m.clubes ?? [], c.data);
    expect(tecnicos.slice(0, 15).some((x) => x.clube === "esp-real-madrid")).toBe(true);
    // O técnico do ano da CPU sobe no ranking de técnicos.
    const antes = tecnicos.find((x) => x.clube === "ita-como")!.reputacao;
    const premiado: Carreira = {
      ...c,
      premios: {
        ...c.premios!,
        mundo: [
          ...(c.premios?.mundo ?? []),
          {
            ano: 2026,
            data: "2026-10-26",
            ranking: [],
            tecnico: { clube: "ita-como", nome: "X", humano: false },
          },
        ],
      },
    };
    const depois = rankingDeTecnicos(premiado, m, m.clubes ?? [], c.data).find(
      (x) => x.clube === "ita-como",
    )!.reputacao;
    expect(depois).toBeGreaterThan(antes + 5);
  });
});
