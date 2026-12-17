import { describe, expect, it } from "vitest";
import { Rng } from "../rng";
import {
  cabeceioDividido,
  conducao,
  desarme,
  disputaDeOmbro,
  dribleUmContraUm,
  impedido,
  tempoDeReacao,
  type Disputa,
  type Valencias,
} from "./duelos";
import { velocidadeMaxima } from "./fisica";

const jogador = (base: number, extra: Partial<Valencias> = {}): Valencias => ({
  aceleracao: base,
  pique: base,
  forca: base,
  impulsao: base,
  agressividade: 50,
  drible: base,
  controle: base,
  agilidade: base,
  equilibrio: base,
  desarme: base,
  carrinho: base,
  marcacao: base,
  interceptacao: base,
  reacao: base,
  precisaoDeCabeca: base,
  tempoDeBola: base,
  ...extra,
});

/** Em quantos de 2.000 lances cada lado vence, e quantas faltas. */
function taxa(lance: (rng: Rng) => Disputa, semente: string) {
  const rng = new Rng(semente);
  let ataque = 0;
  let faltas = 0;
  const n = 2000;
  for (let i = 0; i < n; i++) {
    const r = lance(rng);
    if (r.venceu === "ataque") ataque++;
    if (r.falta) faltas++;
  }
  return { ataque: ataque / n, faltas: faltas / n };
}

describe("motor em tempo real: disputas pelos atributos", () => {
  it("velocidade com a bola depende do controle: o rápido sem toque conduz mais devagar", () => {
    const velocista = jogador(45, { pique: 95, aceleracao: 95 });
    const habilidoso = jogador(90, { pique: 75, aceleracao: 75 });
    expect(velocidadeMaxima(velocista.pique)).toBeGreaterThan(velocidadeMaxima(habilidoso.pique));
    expect(conducao(habilidoso).maxima).toBeGreaterThan(conducao(velocista).maxima);
    // Ninguém conduz no máximo dele.
    expect(conducao(habilidoso).maxima).toBeLessThan(velocidadeMaxima(habilidoso.pique));
  });

  it("no ombro, o zagueiro forte ganha do ponta rápido e franzino", () => {
    const ponta = jogador(60, { pique: 95, forca: 40, equilibrio: 55 });
    const zagueiro = jogador(60, { pique: 60, forca: 90, equilibrio: 80 });
    const r = taxa((rng) => disputaDeOmbro(ponta, zagueiro, rng), "ombro");
    expect(r.ataque).toBeLessThan(0.3);
    // Os dois perdem velocidade no choque.
    const d = disputaDeOmbro(ponta, zagueiro, new Rng("x"));
    expect(d.velocidadeAtaque).toBeLessThan(1);
    expect(d.velocidadeDefesa).toBeLessThan(1);
  });

  it("o bom desarmador ganha mais; chegar por trás ou atrasado custa caro e faz falta", () => {
    const atacante = jogador(65);
    const zagueiro = jogador(65, { desarme: 92, marcacao: 88, reacao: 85 });
    const deFrente = taxa((rng) => desarme(atacante, zagueiro, rng), "frente");
    const porTras = taxa((rng) => desarme(atacante, zagueiro, rng, { porTras: true }), "tras");
    const atrasado = taxa((rng) => desarme(atacante, zagueiro, rng, { atrasado: 0.8 }), "atraso");
    expect(1 - deFrente.ataque).toBeGreaterThan(0.6);
    expect(porTras.ataque).toBeGreaterThan(deFrente.ataque + 0.1);
    expect(atrasado.ataque).toBeGreaterThan(deFrente.ataque + 0.2);
    expect(porTras.faltas).toBeGreaterThan(deFrente.faltas);
    expect(atrasado.faltas).toBeGreaterThan(deFrente.faltas);
  });

  it("drible: o craque passa pelo marcador comum, mas não pelo marcador de elite", () => {
    const craque = jogador(70, { drible: 95, agilidade: 92, controle: 92 });
    const comum = jogador(65);
    const elite = jogador(70, { marcacao: 95, reacao: 92, agilidade: 85, desarme: 90 });
    expect(taxa((rng) => dribleUmContraUm(craque, comum, rng), "a").ataque).toBeGreaterThan(0.6);
    expect(taxa((rng) => dribleUmContraUm(comum, elite, rng), "b").ataque).toBeLessThan(0.25);
  });

  it("no alto, quem tem impulsão e tempo de bola ganha", () => {
    const baixinho = jogador(70, { impulsao: 45, tempoDeBola: 55, forca: 50 });
    const zagueirao = jogador(70, { impulsao: 90, tempoDeBola: 88, forca: 88 });
    expect(taxa((rng) => cabeceioDividido(baixinho, zagueirao, rng), "c").ataque).toBeLessThan(0.2);
  });

  it("quem lê o jogo melhor reage antes para cortar o passe", () => {
    expect(tempoDeReacao(jogador(90))).toBeLessThan(tempoDeReacao(jogador(50)) - 0.08);
  });

  it("impedimento: linha alta pega o rápido que só vive de bola enfiada", () => {
    const goleiro = 100;
    // Linha alta: zagueiros em 62; o atacante arranca de 66 e a bola sai de 50.
    expect(impedido(66, 50, [goleiro, 62, 62.5, 61, 63])).toBe(true);
    // Linha baixa: zagueiros em 84; o mesmo atacante em 66 está em condição.
    expect(impedido(66, 50, [goleiro, 84, 85, 83, 84.5])).toBe(false);
    // No próprio campo, nunca; atrás da bola, nunca.
    expect(impedido(50, 40, [goleiro, 45, 46])).toBe(false);
    expect(impedido(70, 72, [goleiro, 60, 61])).toBe(false);
  });
});
