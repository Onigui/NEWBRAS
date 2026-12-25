import { describe, expect, it } from "vitest";
import { FORMACOES } from "../partida/formacoes";
import { COMPORTAMENTO } from "../partida/funcoes";
import { INSTRUCOES_PADRAO, type Instrucoes } from "../partida/tatica";
import { alvoSemBola, ritmoAte, type SituacaoDoTime } from "./forma";

const [goleiro, lateral, zagueiro, , , , volante, , , atacante] = FORMACOES["4-4-2"];
const inst = (mudar: Partial<Instrucoes> = {}): Instrucoes => ({ ...INSTRUCOES_PADRAO, ...mudar });
const atacando = (bola = { x: 60, y: 34 }): SituacaoDoTime => ({
  fase: "ataque",
  bola,
  linhaDoAdversario: 80,
});
const defendendo = (bola = { x: 45, y: 34 }): SituacaoDoTime => ({
  fase: "defesa",
  bola,
  linhaDoAdversario: 80,
});

describe("motor em tempo real: movimento sem a bola pela tática", () => {
  it("no ataque, o ala sobe muito mais que o lateral defensivo", () => {
    const ala = alvoSemBola(lateral!, COMPORTAMENTO.ala, inst(), atacando());
    const fixo = alvoSemBola(lateral!, COMPORTAMENTO["lateral-defensivo"], inst(), atacando());
    const naDefesa = alvoSemBola(lateral!, COMPORTAMENTO.ala, inst(), defendendo());
    expect(ala.x - fixo.x).toBeGreaterThan(10);
    expect(ala.x - naDefesa.x).toBeGreaterThan(15);
  });

  it("linha adiantada sobe a zaga; bloco baixo recua o time todo", () => {
    const alta = alvoSemBola(zagueiro!, COMPORTAMENTO.zagueiro, inst({ linha: 1 }), defendendo());
    const baixa = alvoSemBola(zagueiro!, COMPORTAMENTO.zagueiro, inst({ linha: -1 }), defendendo());
    // (±5 m na linha e ±6 m no bloco, como no motor de lances: com mais, o bloco alto com a linha
    // alta sufocava o adversário.)
    expect(alta.x - baixa.x).toBeGreaterThan(8);
    const recuado = alvoSemBola(volante!, COMPORTAMENTO.volante, inst({ bloco: -1 }), defendendo());
    const normal = alvoSemBola(volante!, COMPORTAMENTO.volante, inst(), defendendo());
    expect(normal.x - recuado.x).toBeGreaterThan(5);
  });

  it("bloco baixo com linha baixa não leva a zaga para a linha do gol (antes ia)", () => {
    const segurar = inst({ bloco: -1, linha: -1 });
    // Bola longe: a zaga para no piso da linha baixa (12 m do gol), não na pequena área.
    for (const bola of [
      { x: 45, y: 34 },
      { x: 30, y: 20 },
    ]) {
      const z = alvoSemBola(zagueiro!, COMPORTAMENTO.zagueiro, segurar, defendendo(bola));
      expect(z.x).toBeGreaterThanOrEqual(12);
    }
    // Bola já perto do gol: aí a zaga desce com ela.
    const perto = alvoSemBola(
      zagueiro!,
      COMPORTAMENTO.zagueiro,
      segurar,
      defendendo({ x: 9, y: 34 }),
    );
    expect(perto.x).toBeLessThan(12);
  });

  it("defendendo, o time desliza para o lado da bola e fica compacto", () => {
    const longe = alvoSemBola(volante!, COMPORTAMENTO.volante, inst(), defendendo({ x: 45, y: 6 }));
    const perto = alvoSemBola(
      volante!,
      COMPORTAMENTO.volante,
      inst(),
      defendendo({ x: 45, y: 62 }),
    );
    expect(perto.y - longe.y).toBeGreaterThan(15);
  });

  it("atacando aberto, o time abre; a ponta abre e o ponta invertido fecha", () => {
    const aberto = alvoSemBola(lateral!, COMPORTAMENTO.lateral, inst({ largura: 1 }), atacando());
    const fechado = alvoSemBola(lateral!, COMPORTAMENTO.lateral, inst({ largura: -1 }), atacando());
    expect(Math.abs(aberto.y - 34)).toBeGreaterThan(Math.abs(fechado.y - 34) + 5);
    const meiaAberta = FORMACOES["4-4-2"][5]!;
    const ponta = alvoSemBola(meiaAberta, COMPORTAMENTO.ponta, inst(), atacando());
    const invertido = alvoSemBola(meiaAberta, COMPORTAMENTO["ponta-invertido"], inst(), atacando());
    expect(Math.abs(ponta.y - 34)).toBeGreaterThan(Math.abs(invertido.y - 34) + 8);
  });

  it("o centroavante joga no limite do impedimento, sempre em condição", () => {
    for (const linha of [55, 65, 75, 90]) {
      const alvo = alvoSemBola(atacante!, COMPORTAMENTO.centroavante, inst(), {
        ...atacando({ x: 70, y: 34 }),
        linhaDoAdversario: linha,
      });
      expect(alvo.x).toBeLessThan(linha);
      expect(alvo.x).toBeGreaterThan(linha - 3);
    }
  });

  it("o goleiro fica perto do gol", () => {
    for (const bola of [
      { x: 10, y: 10 },
      { x: 95, y: 60 },
    ]) {
      const alvo = alvoSemBola(goleiro!, COMPORTAMENTO.goleiro, inst(), atacando(bola));
      expect(alvo.x).toBeLessThan(13);
      expect(Math.abs(alvo.y - 34)).toBeLessThanOrEqual(4);
    }
  });

  it("ritmo: ajusta andando, vai trotando e só dispara na transição", () => {
    expect(ritmoAte(0.3, false)).toBe(0);
    expect(ritmoAte(2, false)).toBeLessThan(2);
    expect(ritmoAte(8, false)).toBeGreaterThan(3);
    expect(ritmoAte(20, false)).toBe(6);
    expect(ritmoAte(20, true)).toBeGreaterThan(9);
    // Sem degraus: 10 cm a mais nunca muda a passada de repente.
    for (const transicao of [false, true])
      for (let d = 0; d < 20; d += 0.1)
        expect(ritmoAte(d + 0.1, transicao) - ritmoAte(d, transicao)).toBeLessThan(0.3);
  });
});
