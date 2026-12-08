import { describe, expect, it } from "vitest";
import type { ResultadoPartida } from "../partida/tipos";
import type { Carreira, Compromisso, Mundo } from "./carreira";
import { amarelosZeram, indisponiveisNaSelecao, registrarJogoDaSelecao } from "./selecaoDoTecnico";

const convocados = ["a", "b", "c"].map((id) => ({ id, nome: id.toUpperCase(), clube: "outro" }));
const mundo = {
  elenco: (id: string) => (id === "BRA" ? convocados : []),
  jogador: (id: string) => convocados.find((j) => j.id === id),
  clube: (id: string) => ({ id, nomeCurto: id, nivel: 70, reputacao: 3, pais: "BRA" }),
  pais: (id: string) => ({ codigo: id, nome: id }),
  competicao: () => undefined,
  selecao: () => undefined,
} as unknown as Mundo;

const base = {
  data: "2030-06-14",
  clube: "nosso",
  semente: "s",
  jogadores: {},
  noticias: [],
  competicoes: { competicoes: {} },
  perfil: { reputacao: 60, passagens: [] },
  selecao: {
    pais: "BRA",
    confianca: 60,
    jogos: 0,
    vitorias: 0,
    empates: 0,
    derrotas: 0,
  },
} as unknown as Carreira;

const jogo = (i: number) =>
  ({
    id: `s${i}`,
    data: base.data,
    tipo: "oficial",
    selecao: "BRA",
    competicao: "copa",
    adversario: "ARG",
    mando: "casa",
  }) as Compromisso;

function resultado(cartoes: Record<string, { amarelos?: number; vermelho?: boolean }>) {
  return {
    placar: [1, 0],
    eventos: [],
    jogadores: convocados.map((j) => ({
      id: j.id,
      time: "casa",
      papel: j.id === "c" ? null : "M",
      gols: 0,
      assistencias: 0,
      amarelos: cartoes[j.id]?.amarelos ?? 0,
      vermelho: cartoes[j.id]?.vermelho ?? false,
    })),
  } as unknown as ResultadoPartida;
}

describe("cartões e suspensões nos jogos de seleção (17j)", () => {
  it("vermelho suspende na hora; 2 amarelos na competição suspendem; quem não jogou cumpre", () => {
    let c = registrarJogoDaSelecao(
      base,
      mundo,
      jogo(1),
      resultado({ a: { vermelho: true }, b: { amarelos: 1 } }),
      "Copa",
    );
    expect(indisponiveisNaSelecao(c, mundo, c.data, "copa")).toEqual(new Set(["a"]));
    expect(indisponiveisNaSelecao(c, mundo, c.data, "amistoso")).toEqual(new Set());
    expect(c.noticias.some((n) => n.texto.includes("suspenso"))).toBe(true);
    // Próximo jogo: A (suspenso) fica fora e cumpre; B leva o 2º amarelo.
    const r2 = resultado({ b: { amarelos: 1 } });
    r2.jogadores.find((j) => j.id === "a")!.papel = null;
    c = registrarJogoDaSelecao(c, mundo, jogo(2), r2, "Copa");
    expect(indisponiveisNaSelecao(c, mundo, c.data, "copa")).toEqual(new Set(["b"]));
  });

  it("depois das quartas, os amarelos zeram (no jogo de volta, se for ida e volta)", () => {
    const def = { fases: [{ id: "grupos" }, { id: "quartas" }, { id: "semifinal" }] };
    expect(amarelosZeram(def, { fase: 1 })).toBe(true);
    expect(amarelosZeram(def, { fase: 1, perna: 1 })).toBe(false);
    expect(amarelosZeram(def, { fase: 1, perna: 2 })).toBe(true);
    expect(amarelosZeram(def, { fase: 0 })).toBe(false);
    expect(amarelosZeram(undefined, { fase: 1 })).toBe(false);
  });
});
