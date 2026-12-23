import { describe, expect, it } from "vitest";
import { gerarAtributos, type Lado, type Posicao } from "@newbras/data";
import {
  bolaNoInstante,
  escalacaoAutomatica,
  PartidaTR,
  type GestoTR,
  type TimePartida,
} from "@newbras/engine";
import { BOLA_NO_QUADRO } from "./bolaNoSprite";
import { cameraDoModo, estadoInicial, focoDaCamera, projetor, seguir } from "./camera25d";
import { duracaoDoGesto, gestoAgora, golNoLance, poseDoGesto } from "./gestos25d";

const ELENCO = "G L Z Z L M M M M A A G Z M A".split(" ") as Posicao[];
function time(id: string): TimePartida {
  const jogadores = ELENCO.map((posicao, i) => ({
    id: `${id}-${i}`,
    nome: `${id} ${i}`,
    posicao,
    lado: (posicao === "L" ? (i === 1 ? "D" : "E") : "C") as Lado,
    forca: 70,
    atributos: gerarAtributos({ semente: `${id}-${i}`, posicao, forca: 70 }),
  }));
  return { id, nome: id, jogadores, escalacao: escalacaoAutomatica(jogadores, "4-4-2"), cpu: true };
}

/**
 * A tela da partida viva (reclamação do dono em 23/12): o corpo começa antes do toque, está na bola
 * no toque e, no goleiro, vai para o lado dela.
 */
const g = (extra: Partial<GestoTR> = {}): GestoTR => ({
  n: 1,
  tipo: "mergulho",
  i: 0,
  t: 10,
  x: 1,
  y: 36,
  z: 1.2,
  desde: 9.6,
  ate: 11,
  lado: 1,
  toca: true,
  segura: true,
  ...extra,
});

describe("gestos da partida em tempo real", () => {
  it("o voo sai antes da bola, estica no toque e só segura depois dele", () => {
    const pose = (t: number) => poseDoGesto(g(), t, 1, 34, 0);
    expect(pose(9.5).plano).toBeUndefined();
    expect(pose(9.9).plano).toBe(1);
    expect(Math.floor(pose(9.98).prog * 5)).toBe(2);
    expect(Math.floor(pose(10.02).prog * 5)).toBe(3);
    expect(pose(10).dz).toBeGreaterThan(0.3);
    expect(pose(10).mao).toBeGreaterThan(0.95);
    // Levanta abraçado com a bola; sem ela, usa a folha comum de levantar.
    for (const t of [10.6, 10.75, 10.95]) {
      const p = pose(t);
      expect(BOLA_NO_QUADRO[p.anim]).toContain(Math.floor(p.prog * 5));
    }
    expect(poseDoGesto(g({ segura: false }), 10.95, 1, 34, 0).anim).toBe("levantar");
  });

  it("o lado do voo é o da bola, nos dois gols", () => {
    for (const lado of [-1, 1] as const)
      for (const campo of [0, Math.PI])
        expect(poseDoGesto(g({ lado }), 9.95, 1, 34, campo).plano).toBe(lado);
  });

  it("esperando o chute, o goleiro olha para a bola, nunca de costas para ela", () => {
    // O ponto do toque fica atrás dele (adiantado); a bola vem de frente.
    const p = poseDoGesto(g({ x: 0.5, y: 34, lado: 0 }), 9.45, 3, 34, 0, undefined, [20, 34]);
    expect(Math.cos(p.angulo)).toBeGreaterThan(0.9);
  });

  it("na cabeçada e na disputa, os pés saem do chão antes da bola chegar", () => {
    for (const tipo of ["cabeceio", "disputa"] as const) {
      const c = g({ tipo, z: 2, desde: undefined, ate: undefined, lado: undefined } as never);
      expect(poseDoGesto(c, 9.9, 1, 34, 0).dz).toBeGreaterThan(0.15);
      expect(poseDoGesto(c, 10, 1, 34, 0).dz).toBeGreaterThan(0.25);
      expect(poseDoGesto(c, 10.4, 1, 34, 0).dz).toBe(0);
    }
  });

  it("a perna arma antes do chute e o pé está na bola no toque", () => {
    const c = g({ tipo: "chute", para: { x: 105, y: 34 } });
    expect(duracaoDoGesto(c).inicio).toBeLessThan(9.7);
    expect(poseDoGesto(c, 10, 1, 34, 0).prog).toBeCloseTo(0.5);
    expect(poseDoGesto(c, 10, 1, 34, 0).encosta).toBe(1);
  });

  it("a defesa manda no domínio que vem junto", () => {
    const defesa = g();
    const dominio = g({ n: 2, tipo: "dominio", t: 10.02 });
    expect(gestoAgora([defesa, dominio], 0, 10.02)?.tipo).toBe("mergulho");
  });

  it("na bola por cima da cabeça, o goleiro salta com os dois braços esticados", () => {
    // Reclamação do dono (23/12): a falta que vinha por cima ele "defendia de cabeça".
    for (const tipo of ["agarra-alto", "espalma"] as const)
      for (const segura of [true, false]) {
        const alta = g({ tipo, segura, z: 2.5, y: 34, lado: 0 });
        const pose = (t: number) => poseDoGesto(alta, t, 1, 34, 0);
        const quadro = (t: number) => Math.floor(pose(t).prog * 5);
        expect(pose(9.95).anim).toBe("gSalto");
        expect(quadro(9.95)).toBe(2);
        expect(quadro(10.05)).toBe(segura ? 3 : 2);
        expect(pose(10).dz).toBeGreaterThan(0.3);
        // Quem não segurou pousa sem bola nas mãos (os quadros 3 e 4 têm a bola).
        if (!segura) for (let t = 9.7; t < 10.9; t += 0.05) expect(quadro(t)).toBeLessThan(3);
      }
    // Na altura do peito, continua sendo a defesa de frente.
    expect(poseDoGesto(g({ tipo: "espalma", z: 1.2, lado: 0 }), 9.95, 1, 34, 0).anim).toBe(
      "gEspalma",
    );
  });

  it("a bola passa pela mão do goleiro, sem cortar caminho", () => {
    const b = bolaNoInstante(
      { t: 9.95, bola: [3, 36, 1.4] },
      { t: 10.05, bola: [1, 34, 0] },
      [g()],
      10,
    );
    expect(b).toEqual([1, 36, 1.2]);
  });

  it("no chute, a câmera já mostra a bola e o goleiro quando ela chega", () => {
    const chute = g({ tipo: "chute", t: 9, x: 82, y: 20, para: { x: 105, y: 36 } });
    for (const modo of ["tv", "alto"] as const) {
      let e = estadoInicial();
      for (let k = 0; k < 120; k++) e = seguir(e, [70, 20], false, 16);
      let bola: [number, number] = [82, 20];
      for (let t = 9; t < 9.9; t += 0.016) {
        const f = (t - 9) / 0.9;
        bola = [82 + 21 * f, 20 + 15 * f];
        const gol = golNoLance([chute], t);
        e = seguir(e, focoDaCamera(bola, [23, 17], gol), true, 16, undefined, gol !== null);
      }
      const p = projetor(cameraDoModo(modo, e), 1600, 900);
      for (const ponto of [bola, [102, 34], [105, 30.3], [105, 37.7]] as const) {
        const s = p(ponto[0], ponto[1])!;
        expect(s.x, modo).toBeGreaterThan(40);
        expect(s.x, modo).toBeLessThan(1560);
        expect(s.y, modo).toBeGreaterThan(40);
        expect(s.y, modo).toBeLessThan(860);
      }
    }
  });
});

describe("uma partida inteira na tela", () => {
  it("ninguém dá tranco: o quadro sai no instante certo entre dois passos do motor", () => {
    const p = new PartidaTR({ semente: "tela-viva", casa: time("A"), fora: time("B") });
    let antes: ReturnType<typeof p.instantaneo> | null = null;
    let quadros = 0;
    let trancos = 0;
    while (!p.terminada && p.relogio.periodo === 1) {
      p.avancar(1);
      const q = p.instantaneo();
      if (antes && q.tr > antes.tr) {
        quadros++;
        const dt = q.tr - antes.tr;
        // O tranco: alguém que corre anda muito mais (ou muito menos) que a velocidade dele.
        for (let i = 0; i < 22; i++) {
          const d = Math.hypot(
            q.posicoes[2 * i]! - antes.posicoes[2 * i]!,
            q.posicoes[2 * i + 1]! - antes.posicoes[2 * i + 1]!,
          );
          if (d / dt > 13 && d < 1.6) trancos++;
        }
      }
      antes = q;
    }
    expect(quadros).toBeGreaterThan(2000);
    expect(trancos / quadros).toBeLessThan(0.02);
  });
});
