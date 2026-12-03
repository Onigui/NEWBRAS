import { describe, expect, it } from "vitest";
import type { Clube, Jogador, Pais } from "@newbras/data";
import type { Carreira, Mundo } from "./carreira";
import {
  assistirCerimonia,
  cerimoniaPendente,
  diaDoMelhorDoMundo,
  votarNoMelhorDoMundo,
  votoPendente,
} from "./melhorDoMundo";
import type { Premiado, PremiosDaLiga } from "./premios";

const PAISES = ["BRA", "ARG", "FRA", "ESP", "ENG"];
const clubes = ["c1", "c2", "c3", "c4"].map(
  (id) => ({ id, nome: id, nomeCurto: id.toUpperCase(), pais: "ESP" }) as unknown as Clube,
);
const jogadores: Jogador[] = Array.from({ length: 48 }, (_, i) => ({
  id: `j${i}`,
  nome: `Jogador ${i}`,
  posicao: (["G", "Z", "L", "M", "A"] as const)[i % 5],
  nacionalidade: PAISES[i % PAISES.length],
  clube: clubes[i % clubes.length]!.id,
  forca: 90 - (i % 20),
  potencial: 92,
  nascimento: "1998-01-01",
})) as unknown as Jogador[];
const porId = new Map(jogadores.map((j) => [j.id, j]));
const mundo = {
  competicoes: [],
  competicao: () => undefined,
  clube: (id: string) => clubes.find((c) => c.id === id),
  jogador: (id: string) => porId.get(id),
  elenco: (id: string) => jogadores.filter((j) => j.clube === id),
  pais: (codigo: string) => ({ codigo, nome: codigo, grupoNomes: "en" }) as unknown as Pais,
  clubesDoPais: () => clubes,
  datasFifa: [],
  clubes,
} as unknown as Mundo;

const premiado = (j: Jogador, nota: number): Premiado => ({
  jogador: j.id,
  nome: j.nome,
  clube: j.clube!,
  posicao: j.posicao,
  nota,
});
const liga: PremiosDaLiga = {
  competicao: "liga",
  temporada: "2025/26",
  data: "2026-05-30",
  forcaDaLiga: 80,
  tabela: ["c1", "c2", "c3", "c4"],
  craque: premiado(jogadores[0]!, 95),
  selecao: jogadores.slice(0, 40).map((j, i) => premiado(j, 95 - i * 0.5)),
  revelacao: premiado(jogadores[7]!, 80),
  tecnico: { clube: "c1", nome: "Técnico Um", humano: false },
};

const carreira = (): Carreira =>
  ({
    semente: "mm",
    inicio: "2026-01-01",
    clube: "c1",
    tecnico: "Você",
    capitao: "j4",
    jogadores: Object.fromEntries(
      jogadores.filter((j) => j.clube === "c1").map((j) => [j.id, { jogos: 20, moral: 60 }]),
    ),
    competicoes: { historico: [] },
    premios: { ligas: [liga], mundo: [] },
    noticias: [],
  }) as unknown as Carreira;

function rodar(votar?: string[]) {
  let c = carreira();
  const dia = (data: string) => {
    const r = diaDoMelhorDoMundo(c, mundo, data);
    c = r.carreira;
    return r;
  };
  const cem = dia("2026-08-10");
  dia("2026-08-24");
  const trinta = dia("2026-09-07");
  const pendenteAntes = votoPendente(c);
  if (votar) c = votarNoMelhorDoMundo(c, votar);
  dia("2026-10-05");
  dia("2026-10-19");
  const cerimonia = dia("2026-10-26");
  return { c, cem, trinta, cerimonia, pendenteAntes };
}

describe("melhor do mundo com listas, votação e cerimônia (17e)", () => {
  it("as listas encolhem, a votação fecha, a lista vaza e a cerimônia acontece", () => {
    const { c, cem, trinta, cerimonia, pendenteAntes } = rodar(["j10", "j11", "j12"]);
    const e = c.premios!.edicao!;
    expect(e.listas.map((l) => l.jogadores.length)).toEqual([40, 40, 30, 3]);
    // Cada lista sai da anterior.
    const de30 = new Set(e.listas[2]!.jogadores.map((x) => x.jogador));
    expect(e.listas[3]!.jogadores.every((x) => de30.has(x.jogador))).toBe(true);
    expect(cem.noticias.length).toBeGreaterThan(0);
    // Na lista dos 30 o avanço para (votação aberta); depois do voto, não há pendência.
    expect(cem.evento).toBe(true);
    expect(trinta.evento).toBe(true);
    expect(pendenteAntes).toBe(true);
    expect(e.voto).toEqual(["j10", "j11", "j12"]);
    expect(e.vazada?.jogadores).toHaveLength(10);
    // Cerimônia: o resultado entra no histórico com os votos.
    expect(cerimonia.evento).toBe(true);
    const ano = c.premios!.mundo[0]!;
    expect(ano.ano).toBe(2026);
    expect(ano.ranking).toHaveLength(30);
    expect(ano.revelacao?.jogador).toBe("j7");
    expect(ano.tecnico?.nome).toBe("Técnico Um");
    const humano = ano.votos!.find((v) => v.humano);
    expect(humano?.votos).toEqual(["j10", "j11", "j12"]);
    // Ninguém das seleções vota em compatriota, nem o capitão em si mesmo.
    for (const v of ano.votos!) {
      expect(v.votos).toHaveLength(3);
      if (v.pais) for (const id of v.votos) expect(porId.get(id)?.nacionalidade).not.toBe(v.pais);
    }
    // A votação pesa pouco: a ordem segue de perto a nota do ano.
    expect(ano.ranking.slice(0, 3).map((x) => x.jogador)).toContain("j0");
    expect(cerimoniaPendente(c)).toBe(true);
    expect(cerimoniaPendente(assistirCerimonia(c))).toBe(false);
    // Os jogadores do técnico ganharam moral pelas listas.
    expect(c.jogadores.j0!.moral).toBeGreaterThan(60);
  });

  it("é determinístico e não aceita voto fora da lista dos 30", () => {
    expect(rodar(["j10", "j11", "j12"]).c).toEqual(rodar(["j10", "j11", "j12"]).c);
    const sem = rodar(["j10", "j10", "j45"]).c;
    expect(sem.premios!.edicao!.voto).toBeUndefined();
    expect(sem.premios!.mundo[0]!.votos!.some((v) => v.humano)).toBe(false);
  });

  it("sem premiados na temporada do prêmio (agosto a julho), não sai lista", () => {
    const c = carreira();
    // A liga terminou em maio de 2026: vale para o prêmio de 2026, não para o de 2027.
    expect(diaDoMelhorDoMundo(c, mundo, "2027-08-10").carreira).toBe(c);
  });

  it("com a edição real na fotografia do momento, o resultado é o de verdade", () => {
    const real = ["j30", "j31", "j32", "j33"];
    const comMomento = {
      ...mundo,
      momento: {
        data: "2026-07-01",
        melhoresDoMundo: [
          {
            ano: 2026,
            data: "2026-10-26",
            ranking: real,
            revelacao: "j31",
            tecnico: { nome: "Real" },
          },
        ],
        temporadas: [],
      },
    } as unknown as Mundo;
    let c = carreira();
    for (const d of ["2026-08-10", "2026-08-24", "2026-09-07", "2026-10-05", "2026-10-26"])
      c = diaDoMelhorDoMundo(c, comMomento, d).carreira;
    const ano = c.premios!.mundo[0]!;
    expect(ano.ranking.slice(0, 4).map((x) => x.jogador)).toEqual(real);
    expect(ano.tecnico?.nome).toBe("Real");
    expect(ano.revelacao?.jogador).toBe("j31");
  });
});
