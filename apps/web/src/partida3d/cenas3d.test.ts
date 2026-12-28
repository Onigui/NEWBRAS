import type { LadoCampo, OpcoesPartida } from "@newbras/engine";
import { Jogo3D, LATERAL, pontoDaJunta, timeDeExibicao } from "@newbras/engine/futebol3d";
import { describe, expect, it } from "vitest";
import { alturaDe, aparenciaDe } from "./aparencia3d";
import type { Cena3D, CorpoNaTela } from "./cena3d";
import { CenaDeCampo } from "./cenas3d";
import { Regente } from "./regente";

const jogo = () =>
  new Jogo3D({
    semente: "cenas",
    casa: timeDeExibicao("Rubro", 78, "4-3-3"),
    fora: timeDeExibicao("Celeste", 78, "4-4-2"),
  });
const TRIO = [
  { x: 0, y: 0 },
  { x: 40, y: 35 },
  { x: -40, y: -35 },
];
const dist = (a: CorpoNaTela, b: CorpoNaTela) => Math.hypot(a.x - b.x, a.y - b.y);
/** Para onde o peito aponta, pela linha dos ombros. */
function olha(c: CorpoNaTela) {
  const e = pontoDaJunta(c.pose, 3);
  const d = pontoDaJunta(c.pose, 5);
  const a = Math.atan2(e.y - d.y, e.x - d.x) - Math.PI / 2 + c.rumo;
  return { x: Math.cos(a), y: Math.sin(a) };
}

describe("cenas fora do lance", () => {
  it("na entrada, perfilam de frente para a câmera e o visitante cumprimenta todo mundo", () => {
    const cena = new CenaDeCampo("entrada", jogo(), TRIO);
    const casa = cena.jogadores.slice(0, 11);
    const fora = cena.jogadores.slice(11, 22);
    const cumprimentou = new Set<number>();
    let encosta = 9;
    for (let t = 0; t < 20.4; t += 0.04) {
      cena.andar(0.04);
      if (t > 8.9 && t < 8.95) {
        // Quem está perto do trio já está na fila, reto e de frente para a câmera (-y).
        for (const c of [...cena.trio, ...casa.slice(0, 3), ...fora.slice(0, 3)]) {
          expect(Math.abs(c.y - cena.trio[0]!.y)).toBeLessThan(0.3);
          expect(olha(c).y).toBeLessThan(-0.85);
        }
        expect(casa[1]!.x).toBeLessThan(casa[0]!.x - 0.8);
        expect(fora[1]!.x).toBeGreaterThan(fora[0]!.x + 0.8);
      }
      const todos = [...cena.jogadores, ...cena.trio].filter((c) => c.presente && c.y > -LATERAL);
      for (let a = 0; a < todos.length; a++)
        for (let b = a + 1; b < todos.length; b++)
          encosta = Math.min(encosta, dist(todos[a]!, todos[b]!));
      if (t > 9) casa.forEach((c, i) => dist(c, fora[0]!) < 1.1 && cumprimentou.add(i));
    }
    expect(cumprimentou.size).toBe(11);
    // Ninguém atravessa ninguém.
    expect(encosta).toBeGreaterThan(0.3);
  });

  it("no intervalo todos vão para o túnel; no fim, quem ganhou festeja", () => {
    const g = jogo();
    g.avancar(8);
    const saida = new CenaDeCampo("intervalo", g, TRIO);
    const longe = (l: readonly CorpoNaTela[]) =>
      l.filter((c) => c.presente).reduce((s, c) => s + Math.hypot(c.x, c.y + LATERAL), 0);
    const antes = longe(saida.jogadores);
    for (let k = 0; k < 200; k++) saida.andar(0.04);
    expect(longe(saida.jogadores)).toBeLessThan(antes * 0.75);

    const fim = new CenaDeCampo("fim", g, TRIO, 0);
    for (let k = 0; k < 150; k++) fim.andar(0.04);
    // As mãos no alto: aplaudem a torcida.
    const maos = (c: CorpoNaTela) => pontoDaJunta(c.pose, 6, 0, 0, -0.27).z;
    const alto = (l: readonly CorpoNaTela[]) => l.filter((c) => maos(c) > 1.7).length;
    expect(alto(fim.jogadores.slice(1, 11))).toBeGreaterThanOrEqual(6);
    expect(alto(fim.jogadores.slice(11))).toBe(0);
  });

  it("a partida espera a entrada, passa pelo intervalo e a volta, e mostra os números no fim", () => {
    const roupa = {
      camisa: "#c8262d",
      detalhe: "#111111",
      calcao: "#111111",
      meias: "#c8262d",
      numero: "#ffffff",
      estilo: "lisa",
    } as const;
    const opcoes: OpcoesPartida = {
      semente: "cenas",
      casa: timeDeExibicao("Rubro", 78, "4-3-3"),
      fora: timeDeExibicao("Celeste", 78, "4-4-2"),
    };
    const r = new Regente(
      opcoes,
      {
        uniforme: (_: LadoCampo) => roupa,
        aparencia: (id) => aparenciaDe(undefined, id),
        altura: (id) => alturaDe(undefined, id),
      },
      null,
      true,
    );
    const nada = () => undefined;
    const palco = { corte: 0, pintar: nada, escalar: nada, escalarTrio: nada } as unknown as Cena3D;
    const vistas: string[] = [];
    const { jogo: g } = r.partida;
    const ate = (quando: () => boolean) => {
      for (let k = 0; k < 40000 && !quando(); k++) {
        r.quadro(0.05, palco);
        const tipo = r.cena?.tipo;
        if (tipo && vistas.at(-1) !== tipo) vistas.push(tipo);
      }
      return quando();
    };
    for (let k = 0; k < 40; k++) r.quadro(0.05, palco);
    expect(r.cena?.tipo).toBe("entrada");
    expect(g.t).toBe(0);
    r.pularCena();
    expect(ate(() => r.momento === "intervalo")).toBe(true);
    r.seguir();
    expect(r.cena?.tipo).toBe("volta");
    expect(g.arbitro.periodo).toBe(2);
    expect(ate(() => r.momento === "fim")).toBe(true);
    expect(vistas).toEqual(["intervalo", "volta", "fim"]);
  }, 60_000);
});
