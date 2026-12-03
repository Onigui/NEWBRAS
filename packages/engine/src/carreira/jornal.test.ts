import { describe, expect, it } from "vitest";
import type { Clube } from "@newbras/data";
import type { Carreira, Mundo, Noticia } from "./carreira";
import { editoriaDa, manchete, materias, PERFIS, postsDaRede } from "./jornal";
import { VEICULOS } from "./imprensa";

const n = (
  data: string,
  texto: string,
  params = {},
  tipo: Noticia["tipo"] = "carreira",
): Noticia => ({
  data,
  tipo,
  texto,
  params,
});

const clubes = [
  { id: "nosso", nome: "Nosso FC", nomeCurto: "Nosso" },
  { id: "rival", nome: "Rival FC", nomeCurto: "Rival" },
] as unknown as Clube[];
const mundo = {
  clubes,
  clube: (id: string) => clubes.find((c) => c.id === id),
} as unknown as Mundo;

const carreira = (noticias: Noticia[]) =>
  ({ semente: "s", clube: "nosso", noticias }) as unknown as Carreira;

describe("jornal (17h)", () => {
  it("cada notícia cai na sua editoria", () => {
    expect(editoriaDa(n("2027-01-01", "Contratado: {jogador} chega do {clube} por {valor}."))).toBe(
      "mercado",
    );
    expect(editoriaDa(n("2027-01-01", "Melhor do mundo de {ano}: {jogador} ({clube})."))).toBe(
      "premios",
    );
    expect(editoriaDa(n("2027-01-01", "Lista vazada: o top 10 do melhor do mundo."))).toBe(
      "boatos",
    );
    expect(editoriaDa(n("2027-01-01", "A diretoria elogia o trabalho do técnico."))).toBe("clube");
    expect(editoriaDa(n("2027-01-01", "Começa a temporada {temporada}.", {}, "calendario"))).toBe(
      "agenda",
    );
  });

  it("matérias têm veículo fictício, horário e o clube citado; a manchete é a mais importante", () => {
    const c = carreira([
      n("2027-03-10", "Começa a temporada {temporada}.", { temporada: "2027" }, "calendario"),
      n("2027-03-09", "Campeão: o {clube} conquistou o título!", { clube: "Rival" }),
      n("2027-03-08", "Contratado: {jogador} chega do {clube} por {valor}.", { clube: "Rival" }),
    ]);
    const lista = materias(c, mundo);
    expect(lista).toHaveLength(3);
    for (const m of lista) {
      expect(VEICULOS).toContain(m.veiculo);
      expect(m.hora).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
    }
    expect(lista[1]?.clube).toBe("rival");
    expect(lista[1]?.tom).toBe("boa");
    expect(manchete(lista)?.noticia.texto).toMatch(/Campeão/);
    // Sempre o mesmo jornal para a mesma carreira.
    expect(materias(c, mundo)).toEqual(lista);
  });

  it("a rede reage às matérias do clube com perfis fictícios", () => {
    const noticias = Array.from({ length: 12 }, (_, i) =>
      n(
        `2027-03-${String(20 - i).padStart(2, "0")}`,
        "Vitória por {pro} a {contra} sobre o {adversario}.",
        {
          adversario: "Rival",
          k: i,
        },
      ),
    );
    const c = carreira(noticias);
    const posts = postsDaRede(c, mundo, materias(c, mundo));
    expect(posts.length).toBeGreaterThan(3);
    for (const p of posts) {
      expect(PERFIS).toContain(p.perfil);
      expect(p.params.clube).toBe("Nosso");
    }
  });
});
