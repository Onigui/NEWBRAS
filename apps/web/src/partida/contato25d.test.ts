import { describe, expect, it } from "vitest";
import { CONTATO_DA_ACAO, deslocamentoDeContato } from "./contato25d";

describe("contato nas disputas da 2.5D", () => {
  const de = { x: 50, y: 30 };
  const alvo = { x: 52.4, y: 31.2 };
  const distancia = (prog: number, contato: number) => {
    const [dx, dy] = deslocamentoDeContato(de, alvo, contato, prog);
    return Math.hypot(alvo.x - (de.x + dx), alvo.y - (de.y + dy));
  };

  it("na dividida e no carrinho, os corpos encostam no meio da ação", () => {
    for (const anim of ["dividida", "carrinho"]) {
      const contato = CONTATO_DA_ACAO[anim]!;
      for (const prog of [0.45, 0.6, 0.75])
        expect(distancia(prog, contato)).toBeCloseTo(contato, 5);
    }
  });

  it("começa e termina na posição do motor (sem pulo)", () => {
    expect(deslocamentoDeContato(de, alvo, 0.75, 0)).toEqual([0, 0]);
    const [dx, dy] = deslocamentoDeContato(de, alvo, 0.75, 1);
    expect(Math.hypot(dx, dy)).toBeLessThan(1e-9);
    // Sem saltos: de um quadro para o outro (60 por segundo numa ação de 0,8 s) anda pouco.
    let antes = deslocamentoDeContato(de, alvo, 0.75, 0);
    for (let k = 1; k <= 48; k++) {
      const agora = deslocamentoDeContato(de, alvo, 0.75, k / 48);
      expect(Math.hypot(agora[0] - antes[0], agora[1] - antes[1])).toBeLessThan(0.25);
      antes = agora;
    }
  });

  it("longe demais ou já encostado, não mexe", () => {
    expect(deslocamentoDeContato(de, { x: 60, y: 30 }, 0.75, 0.5)).toEqual([0, 0]);
    expect(deslocamentoDeContato(de, { x: 50.5, y: 30 }, 0.75, 0.5)).toEqual([0, 0]);
  });
});
