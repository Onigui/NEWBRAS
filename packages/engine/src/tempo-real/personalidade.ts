/**
 * Motor em tempo real (17p), etapa 2: a personalidade de cada jogador. O dono não quer bonecos
 * repetindo as mesmas coisas: cada um tem o seu jeito, que vem dos atributos e de um traço
 * próprio (fixo pelo id, o mesmo em toda partida e em todo save). O ousado parte para cima, o
 * egoísta chuta quando podia passar, o disciplinado não sai do lugar, o inquieto se mexe o tempo
 * todo, quem arrisca tenta o passe difícil. Nada disso é sorteado durante o jogo: a partida só
 * sorteia pelo `Rng` dela, e a personalidade é a mesma sempre.
 */
import { Rng } from "../rng";

/** Os sub-atributos que a personalidade usa (0 a 100). */
export interface BaseDaPersonalidade {
  drible: number;
  agilidade: number;
  finalizacao: number;
  chuteLonge: number;
  visao: number;
  passeLongo: number;
  marcacao: number;
  folego: number;
  pique: number;
  posicionamento: number;
  reacao: number;
}

/** Cada traço vai de 0 a 1. */
export interface Personalidade {
  /** Parte para cima no drible em vez de tocar. */
  ousadia: number;
  /** Chuta quando podia passar (e o contrário: o generoso procura o companheiro). */
  egoismo: number;
  /** Segue a tática à risca (alto) ou sai da posição atrás do jogo (baixo). */
  disciplina: number;
  /** Arrisca o passe difícil (enfiada, inversão) em vez do seguro. */
  arrisca: number;
  /** Se mexe sem a bola, pede, dá opção (alto) ou espera parado no lugar (baixo). */
  inquieto: number;
  /** Lê a hora de sair atrás da linha de marcação para não ficar impedido. */
  leituraDaLinha: number;
}

const limitar = (v: number) => Math.max(0, Math.min(1, v));

/**
 * A personalidade do jogador: 60% vem dos atributos (o driblador tende a ser ousado) e 40% de um
 * traço só dele, fixo pelo id (dois dribladores iguais nos números não jogam igual).
 */
export function personalidade(id: string, b: BaseDaPersonalidade): Personalidade {
  const traco = new Rng(`${id}:personalidade`);
  const mistura = (deAtributo: number) => limitar(0.6 * deAtributo + 0.4 * traco.next());
  return {
    ousadia: mistura((0.6 * b.drible + 0.4 * b.agilidade) / 100),
    egoismo: mistura((0.5 * b.finalizacao + 0.3 * b.chuteLonge + 0.2 * (100 - b.visao)) / 100),
    disciplina: mistura((0.5 * b.marcacao + 0.3 * b.posicionamento + 0.2 * b.reacao) / 100),
    arrisca: mistura((0.6 * b.visao + 0.4 * b.passeLongo) / 100),
    inquieto: mistura((0.4 * b.folego + 0.3 * b.pique + 0.3 * b.visao) / 100),
    leituraDaLinha: mistura((0.4 * b.posicionamento + 0.35 * b.visao + 0.25 * b.reacao) / 100),
  };
}

/** Fase de cada jogador para o desvio pessoal (fixa pelo id). */
function fases(id: string): [number, number, number] {
  const r = new Rng(`${id}:deriva`);
  return [r.next() * Math.PI * 2, r.next() * Math.PI * 2, 0.6 + r.next() * 0.8];
}

/**
 * O desvio pessoal de posição (metros) no instante `t` (s): cada um passeia um pouco em volta do
 * lugar da tática, devagar e do seu jeito. O inquieto e o pouco disciplinado passeiam mais; o
 * disciplinado quase não sai. Sem sorteio: o desvio vem do tempo e das fases fixas dele.
 */
export function desvioPessoal(id: string, p: Personalidade, t: number): { x: number; y: number } {
  const [fx, fy, ritmo] = fases(id);
  const amplitude = 0.6 + 2.6 * p.inquieto * (1.2 - p.disciplina);
  const w = 0.07 * ritmo;
  return {
    x: amplitude * (0.7 * Math.sin(w * t + fx) + 0.3 * Math.sin(2.3 * w * t + fy)),
    y: amplitude * (0.7 * Math.sin(1.3 * w * t + fy) + 0.3 * Math.sin(3.1 * w * t + fx)),
  };
}
