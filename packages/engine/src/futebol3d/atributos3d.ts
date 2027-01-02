/**
 * O que cada um é, no corpo: as notas de 0 a 1 que saem dos atributos, as especialidades e o fôlego.
 * Regra do projeto: a nota muda a execução (força, mira, alcance, velocidade), nunca o juízo. O pior
 * jogador do mundo sabe para quem deve tocar; só que a bola dele sai pior.
 */
import type { Detalhes, Especialidade, Especialidades } from "@newbras/data";
import { DADOS_ESPECIALIDADE } from "@newbras/data";
import type { Jogador3 } from "./jogo3d";
import { limita } from "./vetor";

/** Notas de 0 a 1 (0 é o fraco para um profissional; 1, o melhor do mundo). */
export interface NotasDoCorpo {
  velocidade: number;
  /** Os primeiros metros. */
  arranque: number;
  agilidade: number;
  tecnica: number;
  drible: number;
  passe: number;
  lancamento: number;
  cruzamento: number;
  chute: number;
  longe: number;
  potencia: number;
  voleio: number;
  forca: number;
  cabeca: number;
  impulsao: number;
  visao: number;
  /** Em quanto tempo percebe que a jogada mudou. */
  reacao: number;
  desarme: number;
  carrinho: number;
  /** Bola parada: a falta direta e o pênalti. */
  falta: number;
  penalti: number;
  marcacao: number;
  posicao: number;
  agressividade: number;
  frieza: number;
  folego: number;
  recuperacao: number;
  reflexo: number;
  /** Mão do goleiro: segurar a bola e, quando não dá, mandar para onde ninguém aproveita. */
  maos: number;
  saida: number;
}

/** De um atributo (0 a 100) para 0 a 1, como o motor usa: 40 já é fraco para um profissional. */
const deNota = (n: number) => limita((n - 40) / 59, 0, 1);

export function notasDe(d: Detalhes, goleiro: boolean, esp: Especialidades): NotasDoCorpo {
  const n = (k: string, padrao = 50) => (d as Record<string, number>)[k] ?? padrao;
  const m = (...pares: [string, number][]) =>
    deNota(pares.reduce((s, [k, p]) => s + n(k) * p, 0) / pares.reduce((s, [, p]) => s + p, 0));
  // As especialidades que valem o tempo todo entram direto na nota; as de situação, em `nivel`.
  const mais = (e: Especialidade, x: number) => Math.min(1.12, x + 0.05 * (esp[e] ?? 0));
  const g = goleiro ? 45 : 50;
  return {
    // O goleiro não é velocista, mas o mais solto do elenco arranca bem nos primeiros passos.
    velocidade: goleiro
      ? 0.25 + 0.3 * m(["elasticidade", 0.6], ["saida", 0.4])
      : mais("velocista", m(["pique", 1])),
    arranque: goleiro
      ? 0.35 + 0.55 * m(["elasticidade", 0.7], ["reflexo", 0.3])
      : mais("explosao", m(["aceleracao", 0.8], ["agilidade", 0.2])),
    agilidade: goleiro ? deNota(n("elasticidade", 60)) : m(["agilidade", 0.7], ["equilibrio", 0.3]),
    tecnica: goleiro ? 0.25 : m(["controle", 0.65], ["drible", 0.35]),
    drible: goleiro ? 0.1 : m(["drible", 0.7], ["agilidade", 0.3]),
    passe: goleiro ? deNota(n("reposicao", g)) : m(["passeCurto", 1]),
    lancamento: goleiro ? mais("goleiroArmador", deNota(n("reposicao", g))) : m(["passeLongo", 1]),
    cruzamento: goleiro ? 0 : m(["cruzamento", 0.7], ["efeito", 0.3]),
    chute: goleiro ? 0 : m(["finalizacao", 1]),
    longe: goleiro ? 0 : m(["chuteLonge", 1]),
    potencia: goleiro ? 0.4 : m(["forcaDoChute", 1]),
    voleio: goleiro ? 0 : m(["voleio", 1]),
    forca: goleiro ? 0.5 : m(["forca", 0.6], ["equilibrio", 0.4]),
    cabeca: goleiro ? 0.1 : m(["precisaoDeCabeca", 0.5], ["tempoDeBola", 0.5]),
    impulsao: goleiro ? 0.5 : m(["impulsao", 1]),
    visao: goleiro ? 0.4 : m(["visao", 0.7], ["reacao", 0.3]),
    reacao: goleiro ? deNota(n("reflexo", 60)) : m(["reacao", 1]),
    desarme: goleiro ? 0.1 : m(["desarme", 1]),
    carrinho: goleiro ? 0.1 : m(["carrinho", 1]),
    falta: goleiro ? 0 : m(["cobrancaDeFalta", 0.7], ["efeito", 0.3]),
    penalti: goleiro ? 0 : m(["batidaDePenalti", 1]),
    marcacao: goleiro ? 0.1 : m(["marcacao", 0.6], ["interceptacao", 0.4]),
    posicao: goleiro ? deNota(n("colocacao", 60)) : m(["posicionamento", 1]),
    agressividade: goleiro ? 0.2 : m(["agressividade", 1]),
    frieza: deNota(n("frieza", 60)),
    folego: mais("incansavel", m(["folego", 1])),
    recuperacao: mais("incansavel", m(["recuperacao", 1])),
    reflexo: goleiro ? mais("paredao", m(["reflexo", 0.8], ["encaixe", 0.2])) : 0.1,
    maos: goleiro
      ? mais("maosSeguras", m(["encaixe", 0.65], ["reflexo", 0.2], ["elasticidade", 0.15]))
      : 0.1,
    saida: goleiro ? mais("goleiroDeSaida", deNota(n("saida", 60))) : 0,
  };
}

/** A especialidade no lance (0 a 3), já sem o que o adversário que responde tira dela. */
export function nivel(j: Jogador3, e: Especialidade, rival?: Jogador3 | null): number {
  const n = j.esp[e] ?? 0;
  if (!n || !rival) return n;
  let tira = 0;
  for (const a of DADOS_ESPECIALIDADE[e].anuladaPor) tira = Math.max(tira, rival.esp[a] ?? 0);
  return Math.max(0, n - tira);
}

/** Uma nota com a especialidade do lance por cima. */
export function comEsp(j: Jogador3, nota: number, e: Especialidade, rival?: Jogador3 | null) {
  return nota + 0.08 * nivel(j, e, rival);
}

// ---------- velocidade e cansaço

/**
 * O passe escondido (s): o bom passador olha para um lado e toca para o outro, e quem marca sai atrasado;
 * o ruim arma tanto o passe que o marcador sai antes.
 */
export const disfarceDe = (passe: number) => 0.34 * (limita(passe, 0, 1.1) - 0.5);

/** Quanto demora para responder a uma jogada que não era para ele (s): do craque ao desligado. */
export const reacaoDe = (reacao: number) => 0.09 + 0.21 * (1 - limita(reacao, 0, 1));

/**
 * Velocidade máxima inteiro (m/s): de 28 km/h, o mais lento dos profissionais, a 35 km/h, o mais rápido.
 * Com uma diferença maior que essa, a corrida decidia o jogo sozinha.
 */
export const maximaDe = (velocidade: number) => 7.8 + 1.9 * velocidade;

/** Quanto rende o corpo de quem segue machucado. */
const NO_SACRIFICIO = 0.6;

/** As notas que o cansaço derruba. */
const CANSAM = [
  "tecnica",
  "drible",
  "passe",
  "lancamento",
  "cruzamento",
  "chute",
  "longe",
  "desarme",
  "carrinho",
  "marcacao",
  "agilidade",
  "arranque",
] as const;

/**
 * O fôlego em dois tempos: o `arranco` (os piques seguidos, que volta em alguns segundos) e o `gas`
 * (a partida inteira, que quase não volta). Chamado dez vezes por segundo de jogo. `animo`: o grito do
 * técnico. Machucado, ele joga no sacrifício.
 */
export function cansar(j: Jogador3, dt: number, esforco: number, animo = 1) {
  const c = j.corpo;
  const v = c.velocidade;
  const inteiro = maximaDe(j.base.velocidade);
  const pique = limita((v / inteiro - 0.68) / 0.27, 0, 1);
  const { folego, recuperacao } = j.base;
  // De um pique de 7 s (sem fôlego) a um de 13 s; recupera andando.
  j.arranco = limita(
    j.arranco -
      (pique * dt) / (7 + 6 * folego) +
      (v < 4 ? ((1 - v / 4) * dt * (0.6 + 0.8 * recuperacao)) / 13 : 0),
    0,
    1,
  );
  // O esforço é o quanto ele corre do que pode: o veloz não cansa mais por ser veloz.
  const ritmo = (v / inteiro) * 8.6;
  const trabalho = 0.12 * limita(ritmo / 3, 0, 1) + limita((ritmo - 3) / 5, 0, 1.3) ** 2;
  j.gas = limita(j.gas - trabalho * dt * 0.0037 * (1.5 - 0.95 * folego) * esforco, 0, 1);
  // Até uns 55% de gás a queda é suave; esgotado, cai de vez.
  const esgotado = limita(1 - j.gas / 0.5, 0, 1);
  const corre = 0.87 + 0.13 * j.gas - 0.1 * esgotado;
  const dor = j.lesionado ? NO_SACRIFICIO : 1;
  c.fisico.maxima = dor * inteiro * corre * (0.86 + 0.14 * limita(j.arranco / 0.45, 0, 1));
  const pesa = 0.82 + 0.18 * limita(j.gas / 0.7, 0, 1);
  for (const k of CANSAM) j.notas[k] = j.base[k] * pesa * animo;
  c.fisico.agil = j.notas.agilidade * dor;
  c.fisico.arranque = j.notas.arranque * (0.7 + 0.3 * j.arranco) * dor;
}
