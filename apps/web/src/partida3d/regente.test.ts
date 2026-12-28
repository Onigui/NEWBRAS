import { describe, expect, it } from "vitest";
import type { LadoCampo, OpcoesPartida } from "@newbras/engine";
import { timeDeExibicao } from "@newbras/engine/futebol3d";
import { alturaDe, aparenciaDe } from "./aparencia3d";
import type { Cena3D } from "./cena3d";
import { Regente, type Aspecto } from "./regente";

const roupa = {
  camisa: "#c8262d",
  detalhe: "#111111",
  calcao: "#111111",
  meias: "#c8262d",
  numero: "#ffffff",
  estilo: "lisa",
} as const;
const aspecto: Aspecto = {
  uniforme: () => roupa,
  aparencia: (id) => aparenciaDe(undefined, id),
  altura: (id) => alturaDe(undefined, id),
};
/** Uma cena que só conta o que mandaram pintar. */
function palco() {
  const p = { corte: 0, pintados: 0, corpos: 0, escalados: 0 };
  const cena = {
    corte: 0,
    pintar: (q: { corpos: unknown[] }) => {
      p.pintados++;
      p.corpos = q.corpos.length;
    },
    escalar: (l: unknown[]) => (p.escalados = l.length),
    escalarTrio: () => undefined,
  };
  return { p, cena: cena as unknown as Cena3D };
}
const opcoes = (humano: LadoCampo): OpcoesPartida => ({
  semente: "regente",
  casa: { ...timeDeExibicao("Rubro", 78, "4-3-3"), cpu: humano !== "casa" },
  fora: { ...timeDeExibicao("Celeste", 78, "4-4-2"), cpu: humano !== "fora" },
});

describe("partida em tela cheia: quem rege o jogo", () => {
  it("para na lesão e no intervalo, põe quem entrou na cena e pula o resto do jogo", () => {
    const r = new Regente(opcoes("casa"), aspecto, "casa");
    const { p, cena } = palco();
    const { partida } = r;
    const ate = (quando: () => boolean, quadros = 20000) => {
      for (let k = 0; k < quadros && !quando(); k++) r.quadro(0.05, cena);
      return quando();
    };
    expect(ate(() => partida.jogo.arbitro.fase === "jogo")).toBe(true);
    expect(p.escalados).toBe(22);

    const sai = partida.jogo.doTime(0)[6]!;
    partida.jogo.lesionar(sai);
    expect(ate(() => r.decisao !== null)).toBe(true);
    expect(r.decisao).toEqual({ tipo: "lesao", id: sai.id });
    // Parado, o jogo não anda.
    const t = partida.jogo.t;
    for (let k = 0; k < 10; k++) r.quadro(0.05, cena);
    expect(partida.jogo.t).toBe(t);
    expect(partida.substituir("casa", sai.id, partida.reservas("casa")[0]!)).toBe(true);
    r.seguir();
    // Outra parada pode vir antes de a bola sair: segue, e a troca entra do mesmo jeito.
    expect(
      ate(() => {
        if (r.decisao) r.seguir();
        return p.escalados > 22;
      }),
    ).toBe(true);
    expect(p.corpos).toBe(partida.jogo.jogadores.length);
    expect(r.placas.some((x) => x.tipo === "troca")).toBe(true);

    expect(
      ate(() => {
        if (r.decisao) r.seguir();
        return r.momento !== null;
      }),
    ).toBe(true);
    expect(r.momento).toBe("intervalo");
    r.seguir();
    ate(() => partida.jogo.arbitro.periodo === 2 && partida.relogio.minuto > 47);
    const { minuto } = partida.relogio;
    const placar = [...partida.placar];
    r.pular();
    expect(partida.relogio.minuto).toBe(minuto);
    expect(ate(() => r.momento === "fim")).toBe(true);
    expect(partida.terminada).toBe(true);
    expect(partida.placar[0]).toBeGreaterThanOrEqual(placar[0]!);
    expect(partida.placar[1]).toBeGreaterThanOrEqual(placar[1]!);
  }, 60_000);

  it("o gol que entra depois da defesa tem placa, com o nome da jogada", () => {
    const r = new Regente(opcoes("casa"), aspecto, null);
    const { cena } = palco();
    for (let k = 0; k < 60; k++) r.quadro(0.05, cena);
    // Como a súmula faz: a defesa já foi lida pela tela quando dá lugar ao gol.
    const { lances } = r.partida.jogo.sumula;
    const base = { periodo: 1, segundo: 3, minuto: 1, time: "casa", jogador: "x" } as const;
    lances.push({ ...base, tipo: "defesa", outro: "y" });
    r.quadro(0.05, cena);
    expect(r.placas.some((p) => p.tipo === "gol")).toBe(false);
    lances.pop();
    lances.push({ ...base, tipo: "gol", gesto: "bicicleta" });
    r.quadro(0.05, cena);
    r.quadro(0.05, cena);
    const gols = r.placas.filter((p) => p.tipo === "gol");
    expect(gols.map((p) => p.titulo)).toEqual(["Gol de bicicleta"]);
  });

  it("o nome fica em quem conduz, passa para quem recebe e some com a bola solta", () => {
    const r = new Regente(opcoes("casa"), aspecto, null);
    const { cena } = palco();
    const { jogo } = r.partida;
    for (let k = 0; k < 400 && jogo.arbitro.fase !== "jogo"; k++) r.quadro(0.05, cena);
    const [dono, recebe] = [jogo.doTime(0)[7]!, jogo.doTime(0)[9]!];
    dono.corpo.colocar(0, 0, 0);
    recebe.corpo.colocar(15, 0, 0);
    jogo.ultimo = dono.i;
    jogo.destinatario = -1;
    jogo.bola.p = { x: 0.6, y: 0, z: 0.11 };
    expect(r.quemTemNome()).toBe(dono);
    jogo.bola.p = { x: 7, y: 0, z: 0.11 };
    expect(r.quemTemNome()).toBeNull();
    jogo.destinatario = recebe.i;
    expect(r.quemTemNome()).toBe(recebe);
    // Se quem ia receber é do outro time, o passe foi cortado: ninguém.
    jogo.destinatario = jogo.doTime(1)[5]!.i;
    expect(r.quemTemNome()).toBeNull();

    const tela = { ...cena, naTela: () => [0.5, 0.25] } as unknown as Cena3D;
    jogo.bola.p = { x: 0.6, y: 0, z: 0.11 };
    expect(r.nomeNaTela(tela)).toEqual({ j: dono, x: 0.5, y: 0.25 });
    expect(r.nomeNaTela({ ...cena, naTela: () => null } as unknown as Cena3D)).toBeNull();
    r.pular();
    expect(r.quemTemNome()).toBeNull();
  });
});
