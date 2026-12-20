/**
 * Motor em tempo real (17p), etapa 2: as disputas. Cada lance decidido pelos sub-atributos dos
 * dois lados, como o dono pediu: a velocidade pura só decide quando não há disputa (a bola em
 * profundidade sem ninguém no caminho). Conduzir rápido depende do controle e do drible; a
 * dividida e o ombro tiram velocidade; zagueiros e volantes ganham pelos atributos deles (força,
 * desarme, marcação, interceptação, tempo de bola). Toda sorte passa pelo `Rng`.
 */
import type { Rng } from "../rng";
import { aceleracaoMaxima, velocidadeMaxima } from "./fisica";

/** Os sub-atributos de linha que as disputas usam (0 a 100). */
export interface Valencias {
  aceleracao: number;
  pique: number;
  forca: number;
  impulsao: number;
  agressividade: number;
  drible: number;
  controle: number;
  agilidade: number;
  equilibrio: number;
  desarme: number;
  carrinho: number;
  marcacao: number;
  interceptacao: number;
  reacao: number;
  precisaoDeCabeca: number;
  tempoDeBola: number;
}

/** Média ponderada de sub-atributos, de 0 a 1. */
function nota(v: Valencias, pesos: Partial<Record<keyof Valencias, number>>): number {
  let soma = 0;
  let total = 0;
  for (const [k, p] of Object.entries(pesos) as [keyof Valencias, number][]) {
    soma += v[k] * p;
    total += p;
  }
  return total ? soma / total / 100 : 0;
}

/** Chance de quem tem `a` ganhar de quem tem `b` (notas de 0 a 1); `inclinacao` é o peso da diferença. */
export function chanceDeVencer(a: number, b: number, inclinacao = 6, base = 0): number {
  return 1 / (1 + Math.exp(-(inclinacao * (a - b) + base)));
}

/**
 * Condução: com a bola no pé, ninguém corre no máximo. Quem controla e dribla bem chega perto da
 * velocidade dele (até 95%); o rápido sem controle perde muito (até 72%), porque a bola foge e
 * ele precisa frear para tocar de novo.
 */
export function conducao(v: Valencias): { maxima: number; aceleracao: number } {
  const toque = nota(v, { controle: 0.45, drible: 0.25, agilidade: 0.15, equilibrio: 0.15 });
  return {
    maxima: velocidadeMaxima(v.pique) * (0.72 + 0.23 * toque),
    aceleracao: aceleracaoMaxima(v.aceleracao) * (0.75 + 0.2 * toque),
  };
}

/** Resultado de uma disputa: quem ganhou e quanto cada um perde de velocidade (fração mantida). */
export interface Disputa {
  venceu: "ataque" | "defesa";
  /** Fração da velocidade que cada um mantém logo depois do contato (0 a 1). */
  velocidadeAtaque: number;
  velocidadeDefesa: number;
  falta: boolean;
}

/**
 * Ombro a ombro, correndo lado a lado: vence a força, o equilíbrio e quem chega embalado. Os dois
 * perdem velocidade no choque; quem perde perde muito mais (e às vezes a bola).
 */
export function disputaDeOmbro(ataque: Valencias, defesa: Valencias, rng: Rng): Disputa {
  const peso = { forca: 0.45, equilibrio: 0.35, pique: 0.1, agressividade: 0.1 };
  const p = chanceDeVencer(nota(ataque, peso), nota(defesa, peso), 7);
  const venceu = rng.chance(p) ? "ataque" : "defesa";
  // Falta no ombro: quem chega agressivo e sem equilíbrio exagera (raro).
  const falta = rng.chance(0.04 * (defesa.agressividade / 100) * (1.5 - defesa.equilibrio / 100));
  return {
    venceu,
    velocidadeAtaque: venceu === "ataque" ? 0.85 : 0.55,
    velocidadeDefesa: venceu === "defesa" ? 0.85 : 0.6,
    falta,
  };
}

/**
 * Desarme em pé ou de carrinho em quem conduz. A defesa usa o desarme, a marcação, a reação e a
 * força; o ataque, o drible, o controle, a agilidade e o equilíbrio. Chegar por trás e chegar
 * atrasado (o atacante mais rápido) pioram a chance e aumentam a falta; o carrinho ganha mais
 * vezes, mas erra feio e faz mais falta.
 */
export function desarme(
  ataque: Valencias,
  defesa: Valencias,
  rng: Rng,
  situacao: { porTras?: boolean; atrasado?: number; carrinho?: boolean } = {},
): Disputa {
  const def = nota(defesa, {
    desarme: situacao.carrinho ? 0.25 : 0.45,
    carrinho: situacao.carrinho ? 0.3 : 0,
    marcacao: 0.2,
    reacao: 0.15,
    forca: 0.1,
    agilidade: 0.1,
  });
  const atq = nota(ataque, { drible: 0.35, controle: 0.3, agilidade: 0.15, equilibrio: 0.2 });
  // Atrasado: de 0 (chegou junto) a 1 (o atacante já passou).
  const atraso = Math.max(0, Math.min(1, situacao.atrasado ?? 0));
  const base = (situacao.carrinho ? 0.35 : 0) - (situacao.porTras ? 0.6 : 0) - 1.4 * atraso;
  const p = chanceDeVencer(def, atq, 6, base);
  const venceu = rng.chance(p) ? "defesa" : "ataque";
  const pFalta =
    venceu === "ataque"
      ? (0.1 + 0.3 * atraso + (situacao.porTras ? 0.25 : 0) + (situacao.carrinho ? 0.15 : 0)) *
        (0.5 + defesa.agressividade / 100) *
        (1.3 - defesa.desarme / 100)
      : 0.03;
  return {
    venceu,
    velocidadeAtaque: venceu === "ataque" ? 0.75 : 0.4,
    velocidadeDefesa: situacao.carrinho ? 0.1 : venceu === "defesa" ? 0.6 : 0.5,
    falta: rng.chance(Math.min(0.85, pFalta)),
  };
}

/**
 * O drible no um contra um: o atacante parte para cima do marcador parado à frente dele. A
 * velocidade ajuda (aceleração), mas pesa mais o drible, a agilidade e o controle; do outro lado,
 * a marcação, a reação, a agilidade e o desarme.
 */
export function dribleUmContraUm(ataque: Valencias, defesa: Valencias, rng: Rng): Disputa {
  const atq = nota(ataque, {
    drible: 0.4,
    agilidade: 0.2,
    controle: 0.2,
    aceleracao: 0.1,
    equilibrio: 0.1,
  });
  const def = nota(defesa, { marcacao: 0.35, reacao: 0.25, agilidade: 0.2, desarme: 0.2 });
  // Sem vantagem nenhuma, o defensor leva um pouco de vantagem (o drible é risco).
  const p = chanceDeVencer(atq, def, 6, -0.25);
  const venceu = rng.chance(p) ? "ataque" : "defesa";
  return {
    venceu,
    velocidadeAtaque: venceu === "ataque" ? 0.8 : 0.4,
    velocidadeDefesa: venceu === "ataque" ? 0.3 : 0.7,
    falta: venceu === "ataque" && rng.chance(0.08 * (defesa.agressividade / 100 + 0.5)),
  };
}

/**
 * Bola dividida no alto (cabeceio de ataque contra zagueiro): impulsão, tempo de bola, força e a
 * altura alcançada. Quem ganha cabeceia com direção; quem perde só atrapalha.
 */
export function cabeceioDividido(ataque: Valencias, defesa: Valencias, rng: Rng): Disputa {
  const peso = { impulsao: 0.35, tempoDeBola: 0.3, forca: 0.2, precisaoDeCabeca: 0.15 };
  // Na área, o zagueiro ataca a bola de frente: leve vantagem para a defesa.
  const p = chanceDeVencer(nota(ataque, peso), nota(defesa, peso), 7, -0.3);
  const venceu = rng.chance(p) ? "ataque" : "defesa";
  return {
    venceu,
    velocidadeAtaque: 0.3,
    velocidadeDefesa: 0.3,
    falta: rng.chance(0.05 * (0.5 + (defesa.agressividade + ataque.agressividade) / 200)),
  };
}

/**
 * Tempo de reação (s) de quem lê o lance para interceptar ou sair na bola: os melhores na
 * interceptação e na reação saem antes. Somado ao tempo de chegar (`tempoAte`), decide quem corta
 * o passe.
 */
export function tempoDeReacao(v: Valencias): number {
  return 0.45 - 0.3 * nota(v, { interceptacao: 0.5, reacao: 0.5 });
}

/** Um jogador na hora do passe, para o impedimento: posição no comprimento e se é do ataque. */
export interface NaLinha {
  x: number;
  ataque: boolean;
}

/**
 * Impedimento (regra 11) na hora do passe, com o ataque indo para x crescente: o recebedor está
 * impedido se estiver no campo adversário, à frente da bola e do penúltimo defensor (o goleiro
 * conta). Linha alta deixa o penúltimo defensor mais à frente: o rápido que insiste na bola
 * enfiada cai mais vezes.
 */
export function impedido(
  recebedor: number,
  bolaX: number,
  defensores: readonly number[],
  meio = 52.5,
): boolean {
  if (recebedor <= meio) return false;
  const ordenados = [...defensores].sort((a, b) => b - a);
  const penultimo = ordenados[1] ?? ordenados[0] ?? 105;
  return recebedor > Math.max(bolaX, penultimo);
}

/**
 * A arrancada atrás da linha na hora do passe: quem lê a linha (visão, posicionamento, reação)
 * sai no tempo certo e fica em condição, com metros de vantagem; quem lê mal sai antes (impedido)
 * ou depois (sem vantagem). Do outro lado, a organização da zaga (marcação, reação e
 * posicionamento dos defensores) e a linha adiantada deixam a linha perigosa para o atacante.
 * O velocista não fica sempre impedido: depende de quem é melhor nessa leitura.
 */
export function arrancada(
  atacante: { leituraDaLinha: number; aceleracao: number },
  zaga: { organizacao: number; linha: -1 | 0 | 1 },
  rng: Rng,
): { emCondicao: boolean; vantagem: number } {
  // A linha alta pega mais gente impedida, mas quem sai no tempo certo tem o campo todo nas costas
  // da zaga (mais metros de vantagem); na linha baixa, quase não há espaço atrás.
  const p = chanceDeVencer(atacante.leituraDaLinha, zaga.organizacao, 6, 1.2 - 0.25 * zaga.linha);
  if (!rng.chance(p)) return { emCondicao: false, vantagem: 0 };
  // Em condição: sai junto com o passe e ganha metros enquanto a zaga reage.
  const vantagem =
    (0.4 + 2.6 * atacante.leituraDaLinha) *
    (0.6 + 0.4 * (atacante.aceleracao / 100)) *
    (1 + 0.5 * zaga.linha);
  return { emCondicao: true, vantagem };
}

/** Organização da linha (0 a 1) pelos defensores: marcação, reação e posicionamento. */
export function organizacaoDaZaga(
  defensores: readonly { marcacao: number; reacao: number; interceptacao: number }[],
): number {
  if (!defensores.length) return 0.5;
  const soma = defensores.reduce(
    (t, d) => t + 0.45 * d.marcacao + 0.35 * d.reacao + 0.2 * d.interceptacao,
    0,
  );
  return soma / defensores.length / 100;
}
