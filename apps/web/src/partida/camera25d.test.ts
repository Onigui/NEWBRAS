import { describe, expect, it } from "vitest";
import {
  alturaDoLance,
  cameraDoModo,
  estadoInicial,
  projetor,
  seguir,
  type ModoDaCamera,
} from "./camera25d";

describe("câmera da partida em 2.5D", () => {
  it("na TV, o lado de perto fica embaixo, a esquerda à esquerda e o que está mais longe fica menor", () => {
    const p = projetor(cameraDoModo("tv", estadoInicial()), 1600, 900);
    const perto = p(52.5, 5)!;
    const longe = p(52.5, 63)!;
    const esquerda = p(30, 34)!;
    const direita = p(75, 34)!;
    expect(perto.y).toBeGreaterThan(longe.y);
    expect(esquerda.x).toBeLessThan(direita.x);
    expect(perto.prof).toBeLessThan(longe.prof);
    // Um jogador de 1,8 m parece maior perto do que longe.
    const altura = (y: number) => p(52.5, y)!.y - p(52.5, y, 1.8)!.y;
    expect(altura(5)).toBeGreaterThan(altura(63));
    // O meio do campo cai perto do meio da tela.
    const meio = p(52.5, 34)!;
    expect(Math.abs(meio.x - 800)).toBeLessThan(40);
  });

  it("todas as câmeras enxergam a bola no centro do lance", () => {
    for (const modo of ["tv", "alto"] as ModoDaCamera[]) {
      let e = estadoInicial();
      for (let i = 0; i < 200; i++) e = seguir(e, [80, 40], false, 16);
      const p = projetor(cameraDoModo(modo, e), 1600, 900);
      const bola = p(80, 40);
      expect(bola, modo).not.toBeNull();
      expect(bola!.x).toBeGreaterThan(0);
      expect(bola!.x).toBeLessThan(1600);
      expect(bola!.y).toBeGreaterThan(0);
      expect(bola!.y).toBeLessThan(900);
    }
  });

  it("segue a bola sem tranco e aproxima no lance de perigo", () => {
    const e = estadoInicial();
    const um = seguir(e, [100, 34], false, 16);
    expect(um.cx).toBeGreaterThan(e.cx);
    expect(um.cx).toBeLessThan(60);
    let perigo = e;
    for (let i = 0; i < 300; i++) perigo = seguir(perigo, [98, 34], true, 16);
    expect(perigo.zoom).toBeGreaterThan(1.3);
  });

  it("a bola sobe nos lançamentos e cruzamentos e vai rasteira no passe curto", () => {
    expect(alturaDoLance(8, 0.5, "passe")).toBe(0);
    expect(alturaDoLance(35, 0.5, "passe")).toBeGreaterThan(3);
    expect(alturaDoLance(30, 0.5, "cruzamento")).toBeGreaterThan(alturaDoLance(30, 0.5, "chute"));
    expect(alturaDoLance(40, 0, "cruzamento")).toBe(0);
    expect(alturaDoLance(40, 1, "cruzamento")).toBe(0);
  });
});

describe("câmera mostra o lance inteiro, até nos cantos", () => {
  it("o jogador com a bola aparece inteiro (pés e cabeça) em qualquer canto e lateral", () => {
    const pontos: [number, number][] = [
      [0.5, 0.5],
      [104.5, 0.5],
      [0.5, 67.5],
      [104.5, 67.5],
      [52.5, 0.5],
      [52.5, 67.5],
      [0.5, 34],
      [104.5, 34],
      [11, 34],
      [20, 3],
    ];
    for (const modo of ["tv", "alto"] as ModoDaCamera[])
      for (const [w, h] of [
        [1600, 900],
        [1280, 800],
        [1000, 700],
      ] as const)
        for (const perigo of [false, true])
          for (const [x, y] of pontos) {
            let e = estadoInicial();
            for (let i = 0; i < 400; i++) e = seguir(e, [x, y], perigo, 16);
            const p = projetor(cameraDoModo(modo, e), w, h);
            const rotulo = `${modo} ${w}x${h} perigo=${perigo} (${x}, ${y})`;
            for (const z of [0, 2.6]) {
              const q = p(x, y, z);
              expect(q, rotulo).not.toBeNull();
              expect(q!.x, rotulo).toBeGreaterThan(w * 0.04);
              expect(q!.x, rotulo).toBeLessThan(w * 0.96);
              expect(q!.y, rotulo).toBeGreaterThan(h * 0.04);
              expect(q!.y, rotulo).toBeLessThan(h * 0.96);
            }
          }
  });
});
