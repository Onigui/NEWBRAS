/**
 * As cenas da 2.5D fora do lance: a entrada em campo, a saída e a volta do intervalo e o fim de
 * jogo. Cada cena é uma coreografia que depende só do tempo desde o começo dela e das posições de
 * partida dos jogadores, sem sorteio: o motor não muda e a cena é a mesma toda vez.
 *
 * O túnel fica no meio da lateral de baixo da câmera de TV, como na transmissão: os times saem de
 * costas para a câmera e se perfilam de frente para ela.
 */

export type TipoDeCena = "entrada" | "intervalo" | "volta" | "fim";

/** Um jogador ou árbitro na cena: onde está, para onde olha e a animação. */
export interface AtorDaCena {
  /** Índice do jogador (0 a 2 × jogadores por time − 1) ou árbitro (a partir de ARBITROS). */
  i: number;
  x: number;
  y: number;
  anim: string;
  /** Segundos de animação já tocados (a tela converte em quadro pela duração da animação). */
  tempo: number;
  /** A animação repete (andar, correr, fila) ou para no último quadro (lamentar, aperto de mão). */
  repete: boolean;
  angulo: number;
}

export interface QuadroDaCena {
  atores: AtorDaCena[];
  /** Para onde a câmera olha e quanto aproxima (1 é a distância do jogo). */
  foco: readonly [number, number];
  zoom: number;
  /** Escurecimento da tela (0 a 1): corte para o pontapé inicial. */
  escuro: number;
  /** A cena terminou (a partida segue). */
  acabou: boolean;
}

export const COMPRIMENTO = 105;
export const LARGURA = 68;
const MEIO_X = COMPRIMENTO / 2;
/** Boca do túnel, na lateral de perto da câmera de TV. */
export const TUNEL = [MEIO_X, -2] as const;
/** Índice do primeiro árbitro (o juiz; os dois seguintes são os assistentes). */
export const ARBITROS = 100;
/** Olhando para a câmera de TV (para a lateral de perto). */
const PARA_A_CAMERA = -Math.PI / 2;
/** Linha onde os times se perfilam, no campo do lado do túnel. */
const LINHA_Y = 14;
const ANDAR = 2.4;
/** Na entrada andam mais rápido, para a cena não ficar longa. */
const ANDAR_NA_ENTRADA = 3;
const CORRER = 6.5;

/** Quanto dura cada cena, em ms (o intervalo não acaba sozinho: termina quando o jogo volta). */
export const DURACAO_DA_CENA: Record<TipoDeCena, number> = {
  entrada: 18500,
  intervalo: Infinity,
  volta: 4500,
  fim: 10000,
};
const CORTE = 600;

type Ponto = readonly [number, number];

/** Caminhando em linha reta de `de` para `para`, saindo em `inicio` (s), na velocidade `v`. */
function caminho(de: Ponto, para: Ponto, inicio: number, v: number, s: number) {
  const dist = Math.hypot(para[0] - de[0], para[1] - de[1]);
  const andou = Math.max(0, Math.min(dist, (s - inicio) * v));
  const f = dist ? andou / dist : 1;
  return {
    x: de[0] + (para[0] - de[0]) * f,
    y: de[1] + (para[1] - de[1]) * f,
    andando: s > inicio && andou < dist,
    chegou: andou >= dist,
    angulo: Math.atan2(para[1] - de[1], para[0] - de[0]),
    /** Segundos andando (para o passo da animação). */
    passos: Math.max(0, Math.min(s - inicio, dist / v)),
  };
}

/** Lugar de cada um na fila do perfilamento: a casa à esquerda do juiz, o visitante à direita. */
function lugarNaFila(i: number, porTime: number): Ponto {
  const fora = i >= porTime;
  const k = i % porTime;
  return [MEIO_X + (fora ? 1 : -1) * (2.3 + k * 1.15), LINHA_Y];
}

const LUGAR_DOS_ARBITROS: readonly Ponto[] = [
  [MEIO_X, LINHA_Y],
  [MEIO_X - 1, LINHA_Y],
  [MEIO_X + 1, LINHA_Y],
];
/** No intervalo e no fim, o trio sai do meio de campo. */
const ARBITROS_NO_MEIO: readonly Ponto[] = [
  [MEIO_X, LARGURA / 2],
  [MEIO_X - 1.5, LARGURA / 2 - 0.5],
  [MEIO_X + 1.5, LARGURA / 2 - 0.5],
];

/** Posição de cada jogador (NaN: fora de campo, expulso). */
export type Posicoes = readonly number[];

function presentes(base: Posicoes, porTime: number): number[] {
  const r: number[] = [];
  for (let i = 0; i < porTime * 2; i++)
    if (!Number.isNaN(base[i * 2] ?? NaN) && !Number.isNaN(base[i * 2 + 1] ?? NaN)) r.push(i);
  return r;
}

function andando(
  i: number,
  c: ReturnType<typeof caminho>,
  v: number,
  parado: Omit<AtorDaCena, "i" | "x" | "y">,
): AtorDaCena {
  if (c.andando)
    return {
      i,
      x: c.x,
      y: c.y,
      anim: v > 4 ? "correr" : "andar",
      tempo: c.passos * (v > 4 ? v / 6.5 : v / 1.6),
      repete: true,
      angulo: c.angulo,
    };
  return { i, x: c.x, y: c.y, ...parado };
}

/** Um trecho do caminho do visitante no cumprimento: até `x, y`, parando `parada` segundos. */
interface PassoDaTrilha {
  x: number;
  y: number;
  parada: number;
  /** Com quem cumprimenta na parada (índice do ator), se for o caso. */
  com?: number;
}

/** Onde está quem segue a trilha no instante `s`, andando a `v` e parando onde ela manda. */
function naTrilha(
  de: Ponto,
  trilha: readonly PassoDaTrilha[],
  inicio: number,
  v: number,
  s: number,
) {
  let t = inicio;
  let atual: Ponto = de;
  for (const passo of trilha) {
    const dist = Math.hypot(passo.x - atual[0], passo.y - atual[1]);
    const chega = t + dist / v;
    if (s < chega) {
      const f = s <= t ? 0 : (s - t) / (chega - t);
      return {
        x: atual[0] + (passo.x - atual[0]) * f,
        y: atual[1] + (passo.y - atual[1]) * f,
        andando: s > t,
        angulo: Math.atan2(passo.y - atual[1], passo.x - atual[0]),
        passos: Math.max(0, s - t),
        cumprimenta: undefined as number | undefined,
        desde: 0,
      };
    }
    if (s < chega + passo.parada)
      return {
        x: passo.x,
        y: passo.y,
        andando: false,
        angulo: Math.atan2(passo.y - atual[1], passo.x - atual[0]),
        passos: 0,
        cumprimenta: passo.com,
        desde: s - chega,
      };
    t = chega + passo.parada;
    atual = [passo.x, passo.y];
  }
  return {
    x: atual[0],
    y: atual[1],
    andando: false,
    angulo: Math.PI,
    passos: 0,
    cumprimenta: undefined,
    desde: 0,
  };
}

/** Os tempos da entrada (segundos). */
const ENTRADA = {
  /** A fila do visitante começa a passar cumprimentando o trio e a casa. */
  cumprimento: 10.4,
  /** Intervalo entre um visitante e o próximo na fila do cumprimento. */
  entreVisitantes: 0.75,
  /** Quanto dura cada aperto de mão. */
  aperto: 0.4,
  /** Andando de um cumprimento para o outro. */
  andar: 1.9,
};
/** A fila do cumprimento passa à frente da fila parada, a esta distância (mais perto da câmera). */
export const FRENTE_DO_CUMPRIMENTO = 1.0;
/** Deslocamento de lado de quem cumprimenta: as duas mãos direitas se encontram no meio. */
export const LADO_DO_CUMPRIMENTO = 0.45;

/**
 * A entrada em campo, como na transmissão: o trio e os dois times saem do túnel e se perfilam de
 * frente para a câmera (casa à esquerda do trio, visitante à direita). Depois a fila do
 * visitante passa à frente da fila parada cumprimentando o trio e cada jogador da casa (os dois
 * de frente um para o outro, a mão direita de cada um), e a tela corta para o pontapé inicial.
 */
function entrada(s: number, base: Posicoes, porTime: number): QuadroDaCena {
  const atores: AtorDaCena[] = [];
  const saida = (k: number) => 0.6 + k * 0.18;
  const jogadores = presentes(base, porTime);
  const casa = jogadores.filter((i) => i < porTime);
  const visitantes = jogadores.filter((i) => i >= porTime);
  // Quem fica parado na fila e recebe os cumprimentos: o trio (do juiz para a esquerda) e a casa.
  const parados: { i: number; lugar: Ponto }[] = [
    { i: ARBITROS + 2, lugar: LUGAR_DOS_ARBITROS[2]! },
    { i: ARBITROS, lugar: LUGAR_DOS_ARBITROS[0]! },
    { i: ARBITROS + 1, lugar: LUGAR_DOS_ARBITROS[1]! },
    ...casa.map((i) => ({ i, lugar: lugarNaFila(i, porTime) })),
  ];
  const yDaFrente = LINHA_Y - FRENTE_DO_CUMPRIMENTO;
  const trilha: PassoDaTrilha[] = parados.map((p) => ({
    x: p.lugar[0] - LADO_DO_CUMPRIMENTO,
    y: yDaFrente,
    parada: ENTRADA.aperto,
    com: p.i,
  }));
  trilha.push({ x: MEIO_X - 22, y: yDaFrente, parada: 99 });
  // Onde cada visitante está e com quem cumprimenta agora.
  const apertando = new Map<number, number>();
  const visitante = new Map<number, ReturnType<typeof naTrilha>>();
  visitantes.forEach((i, ordem) => {
    const lugar = lugarNaFila(i, porTime);
    const inicio = ENTRADA.cumprimento + ordem * ENTRADA.entreVisitantes;
    const n = naTrilha(
      lugar,
      [{ x: lugar[0], y: yDaFrente, parada: 0 }, ...trilha],
      inicio,
      ENTRADA.andar,
      s,
    );
    visitante.set(i, n);
    if (n.cumprimenta !== undefined) apertando.set(n.cumprimenta, i);
  });
  // O trio e a casa: saem do túnel, ficam na fila e cumprimentam quem passa, de frente.
  const naFila = (i: number, de: Ponto, lugar: Ponto, sai: number, k: number) => {
    const c = caminho(de, lugar, sai, ANDAR_NA_ENTRADA, s);
    const aperta = apertando.has(i);
    atores.push(
      andando(i, c, ANDAR_NA_ENTRADA, {
        anim: aperta ? "apertoDeMao" : "fila",
        tempo: aperta ? 0.35 : s + k * 0.2,
        repete: !aperta,
        angulo: PARA_A_CAMERA,
      }),
    );
  };
  for (let a = 0; a < 3; a++)
    naFila(ARBITROS + a, [TUNEL[0] + (a - 1) * 0.7, TUNEL[1]], LUGAR_DOS_ARBITROS[a]!, a * 0.3, a);
  for (const i of casa)
    naFila(i, [TUNEL[0] - 0.8, TUNEL[1]], lugarNaFila(i, porTime), saida(i % porTime), i % porTime);
  // O visitante: sai do túnel, perfila e depois passa cumprimentando, de costas para a câmera.
  for (const i of visitantes) {
    const k = i % porTime;
    const lugar = lugarNaFila(i, porTime);
    const c = caminho([TUNEL[0] + 0.8, TUNEL[1]], lugar, saida(k), ANDAR_NA_ENTRADA, s);
    const n = visitante.get(i)!;
    if (
      s < ENTRADA.cumprimento ||
      (!n.andando && n.cumprimenta === undefined && n.x === lugar[0] && n.y === lugar[1])
    ) {
      atores.push(
        andando(i, c, ANDAR_NA_ENTRADA, {
          anim: "fila",
          tempo: s + k * 0.2,
          repete: true,
          angulo: PARA_A_CAMERA,
        }),
      );
      continue;
    }
    if (n.andando) {
      atores.push({
        i,
        x: n.x,
        y: n.y,
        anim: "andar",
        tempo: n.passos * (ENTRADA.andar / 1.6),
        repete: true,
        angulo: n.angulo,
      });
      continue;
    }
    atores.push({
      i,
      x: n.x,
      y: n.y,
      anim: n.cumprimenta !== undefined ? "apertoDeMao" : "parado",
      tempo: 0.35,
      repete: false,
      // De costas para a câmera, de frente para quem está na fila.
      angulo: -PARA_A_CAMERA,
    });
  }
  const ms = s * 1000;
  const fimDaCena = DURACAO_DA_CENA.entrada;
  return {
    atores,
    // No cumprimento, a câmera acompanha a fila do visitante passando.
    foco: [MEIO_X - Math.min(7, Math.max(0, s - ENTRADA.cumprimento - 1) * 1.1), LINHA_Y + 2],
    zoom: s < 6 ? 1.2 : 1.55,
    escuro: Math.max(0, Math.min(1, (ms - (fimDaCena - CORTE)) / CORTE)),
    acabou: ms >= fimDaCena,
  };
}

function intervalo(s: number, base: Posicoes, porTime: number): QuadroDaCena {
  const atores: AtorDaCena[] = [];
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (const i of presentes(base, porTime)) {
    const de: Ponto = [base[i * 2]!, base[i * 2 + 1]!];
    // Saem aos poucos: quem está mais perto do túnel sai primeiro, sem fila.
    const c = caminho(de, TUNEL, 0.4 + (i % 5) * 0.25, ANDAR, s);
    if (c.chegou) continue;
    atores.push(andando(i, c, ANDAR, { anim: "parado", tempo: s, repete: true, angulo: c.angulo }));
    sx += c.x;
    sy += c.y;
    n++;
  }
  for (let a = 0; a < 3; a++) {
    const c = caminho(ARBITROS_NO_MEIO[a]!, TUNEL, 1.5, ANDAR, s);
    if (!c.chegou)
      atores.push(
        andando(ARBITROS + a, c, ANDAR, {
          anim: "parado",
          tempo: s,
          repete: true,
          angulo: c.angulo,
        }),
      );
  }
  return {
    atores,
    foco: n ? [sx / n, sy / n] : [MEIO_X, LARGURA / 2],
    zoom: 1,
    escuro: 0,
    acabou: false,
  };
}

function volta(s: number, base: Posicoes, porTime: number): QuadroDaCena {
  const atores: AtorDaCena[] = [];
  for (const i of presentes(base, porTime)) {
    const para: Ponto = [base[i * 2]!, base[i * 2 + 1]!];
    const fora = i >= porTime;
    const de: Ponto = [TUNEL[0] + (fora ? 0.8 : -0.8), TUNEL[1]];
    const c = caminho(de, para, (i % porTime) * 0.15, CORRER, s);
    atores.push(
      andando(i, c, CORRER, { anim: "parado", tempo: s, repete: true, angulo: PARA_A_CAMERA }),
    );
  }
  const ms = s * 1000;
  const fimDaCena = DURACAO_DA_CENA.volta;
  return {
    atores,
    foco: [MEIO_X, LARGURA * 0.4],
    zoom: 1,
    escuro: Math.max(0, Math.min(1, (ms - (fimDaCena - CORTE)) / CORTE)),
    acabou: ms >= fimDaCena,
  };
}

function fim(
  s: number,
  base: Posicoes,
  porTime: number,
  vencedor: "casa" | "fora" | null,
): QuadroDaCena {
  const atores: AtorDaCena[] = [];
  const reacao = 4;
  const saida = 7;
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (const i of presentes(base, porTime)) {
    const lado = i >= porTime ? "fora" : "casa";
    const de: Ponto = [base[i * 2]!, base[i * 2 + 1]!];
    const c = caminho(de, TUNEL, saida + (i % 4) * 0.3, ANDAR, s);
    if (c.chegou) continue;
    // Quem ganhou comemora e depois aplaude a torcida; quem perdeu só lamenta, até sair; no
    // empate, todos aplaudem a torcida.
    const anim =
      vencedor === null
        ? "aplaudir"
        : vencedor !== lado
          ? "lamentar"
          : s >= reacao
            ? "aplaudir"
            : "comemorar";
    atores.push(
      andando(i, c, ANDAR, {
        anim,
        tempo: s + (i % 3) * 0.3,
        repete: anim !== "lamentar",
        angulo: PARA_A_CAMERA,
      }),
    );
    sx += c.x;
    sy += c.y;
    n++;
  }
  for (let a = 0; a < 3; a++) {
    const c = caminho(ARBITROS_NO_MEIO[a]!, TUNEL, saida, ANDAR, s);
    if (!c.chegou)
      atores.push(
        andando(ARBITROS + a, c, ANDAR, {
          anim: "parado",
          tempo: s,
          repete: true,
          angulo: PARA_A_CAMERA,
        }),
      );
  }
  return {
    atores,
    foco: n ? [sx / n, sy / n] : [MEIO_X, LARGURA / 2],
    zoom: s < saida ? 1.5 : 1.1,
    escuro: 0,
    acabou: s * 1000 >= DURACAO_DA_CENA.fim,
  };
}

/** A cena no instante `ms` desde o começo dela. */
export function quadroDaCena(
  tipo: TipoDeCena,
  ms: number,
  base: Posicoes,
  porTime: number,
  vencedor: "casa" | "fora" | null = null,
): QuadroDaCena {
  const s = Math.max(0, ms) / 1000;
  if (tipo === "entrada") return entrada(s, base, porTime);
  if (tipo === "intervalo") return intervalo(s, base, porTime);
  if (tipo === "volta") return volta(s, base, porTime);
  return fim(s, base, porTime, vencedor);
}
