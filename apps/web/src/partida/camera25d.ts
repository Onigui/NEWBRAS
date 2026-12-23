/**
 * Câmera da partida em 2.5D: projeção em perspectiva do campo (x de 0 a 105, y de 0 a 68, z para
 * cima, em metros do quadro do motor) para a tela, e o movimento suave de cada câmera.
 *
 * Contas puras, sem tela: testadas em Node.
 */

export type ModoDaCamera = "tv" | "alto";

export interface Ponto3 {
  x: number;
  y: number;
  z: number;
}

/** Onde a câmera está, para onde olha e o zoom (foco em alturas de tela por metro de profundidade). */
export interface Camera {
  pos: Ponto3;
  alvo: Ponto3;
  foco: number;
}

/** Ponto na tela: x e y em pixels e a profundidade (metros à frente da câmera). */
export interface NaTela {
  x: number;
  y: number;
  prof: number;
}

const COMPRIMENTO = 105;
const LARGURA = 68;
/** Mais perto que isso, o ponto está atrás (ou em cima) da câmera e não é desenhado. */
export const PROFUNDIDADE_MINIMA = 0.5;

const sub = (a: Ponto3, b: Ponto3): Ponto3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const escalar = (a: Ponto3, b: Ponto3) => a.x * b.x + a.y * b.y + a.z * b.z;
const vetorial = (a: Ponto3, b: Ponto3): Ponto3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const normalizar = (a: Ponto3): Ponto3 => {
  const n = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / n, y: a.y / n, z: a.z / n };
};

/**
 * O tamanho que o foco multiplica: a altura da tela, ou menos numa tela estreita (lado a lado, no
 * celular em pé), para o campo não ficar cortado dos lados.
 */
export const escalaDaTela = (w: number, h: number): number => Math.min(h, w / 1.6);

/**
 * Prepara a projeção da câmera para uma tela de largura `w` e altura `h`. A função devolvida
 * projeta um ponto do campo (ou `null`, se ele estiver atrás da câmera).
 */
export function projetor(
  camera: Camera,
  w: number,
  h: number,
): (x: number, y: number, z?: number) => NaTela | null {
  const frente = normalizar(sub(camera.alvo, camera.pos));
  const direita = normalizar(vetorial(frente, { x: 0, y: 0, z: 1 }));
  const cima = vetorial(direita, frente);
  const f = camera.foco * escalaDaTela(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const { pos } = camera;
  return (x, y, z = 0) => {
    const p = { x: x - pos.x, y: y - pos.y, z: z - pos.z };
    const prof = escalar(p, frente);
    if (prof < PROFUNDIDADE_MINIMA) return null;
    return {
      x: cx + (f * escalar(p, direita)) / prof,
      y: cy - (f * escalar(p, cima)) / prof,
      prof,
    };
  };
}

/** Estado suavizado da câmera: o centro que ela segue e o zoom. */
export interface EstadoDaCamera {
  cx: number;
  cy: number;
  zoom: number;
}

export const estadoInicial = (): EstadoDaCamera => ({
  cx: COMPRIMENTO / 2,
  cy: LARGURA / 2,
  zoom: 1,
});

const limitar = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * Anda a câmera na direção da bola, sem tranco (quanto maior `dt`, mais perto chega). No lance de
 * perigo, aproxima.
 */
export function seguir(
  e: EstadoDaCamera,
  bola: readonly [number, number],
  perigo: boolean,
  dt: number,
  /** Nas cenas (entrada, fim), a aproximação vem da cena. */
  zoomDaCena?: number,
  /** Chute no gol: a câmera corre para mostrar a bola e o goleiro juntos. */
  chute = false,
): EstadoDaCamera {
  const [bx, by] = bola;
  if (Number.isNaN(bx) || Number.isNaN(by)) return e;
  const k = 1 - Math.exp(-dt / (chute ? 210 : 420));
  const kZoom = 1 - Math.exp(-dt / (chute ? 450 : 700));
  const pertoDoGol = bx < 24 || bx > COMPRIMENTO - 24;
  const zoomAlvo = zoomDaCena ?? (chute ? 1.8 : perigo ? 1.65 : pertoDoGol ? 1.42 : 1.25);
  return {
    cx: e.cx + (bx - e.cx) * k,
    cy: e.cy + (by - e.cy) * k,
    zoom: e.zoom + (zoomAlvo - e.zoom) * kZoom,
  };
}

/** Abaixo disso (metros da lateral de perto), a câmera de TV ajusta o olhar para o canto. */
const PERTO_DA_LATERAL = 16;

/**
 * Para onde a câmera olha com a bola em jogo: um pouco à frente dela, no sentido em que ela vai. No
 * chute (ou cabeçada) no gol e na defesa, entre a bola e o gol, para o goleiro estar na tela antes
 * de a bola chegar (antes ela seguia só a bola, chegava atrasada e a defesa saía do quadro).
 */
export function focoDaCamera(
  bola: readonly [number, number],
  velocidade: readonly [number, number],
  gol: readonly [number, number] | null,
): [number, number] {
  if (gol) return [bola[0] + (gol[0] - bola[0]) * 0.65, bola[1] + (gol[1] - bola[1]) * 0.5];
  const adiante = (v: number) => limitar(v * 0.35, -6, 6);
  return [
    limitar(bola[0] + adiante(velocidade[0]), 0, COMPRIMENTO),
    limitar(bola[1] + adiante(velocidade[1]) * 0.6, 0, LARGURA),
  ];
}

/** A câmera de cada modo, a partir do estado suavizado. */
export function cameraDoModo(modo: ModoDaCamera, e: EstadoDaCamera): Camera {
  if (modo === "alto") {
    // Do alto, quase de cima, um pouco inclinada para dar volume.
    // Nos cantos e nas laterais, a câmera vai mais para o lado e acompanha mais a bola.
    const cx = limitar(e.cx, 12, COMPRIMENTO - 12);
    return {
      pos: { x: cx, y: -8 + (e.cy - LARGURA / 2) * 0.7, z: 50 },
      alvo: { x: cx, y: LARGURA / 2 - 2 + (e.cy - LARGURA / 2) * 0.7, z: 0 },
      foco: 1.6 * e.zoom,
    };
  }
  // TV: do alto da arquibancada, na lateral, acompanhando a bola. Perto da lateral de baixo
  // (a mais perto da câmera) o campo visível é mais estreito: a câmera desce o olhar e chega mais
  // perto do canto, para quem bate o escanteio ou cobra o lateral aparecer inteiro.
  const perto = limitar((PERTO_DA_LATERAL - e.cy) / PERTO_DA_LATERAL, 0, 1);
  const margem = 10 - 8 * perto;
  const cx = limitar(e.cx, margem, COMPRIMENTO - margem);
  return {
    pos: { x: cx, y: -24, z: 21 },
    alvo: {
      x: cx,
      y: LARGURA * 0.44 + (e.cy - LARGURA / 2) * 0.4 - 14 * perto,
      z: 0,
    },
    foco: 1.75 * e.zoom * (1 - 0.18 * perto),
  };
}

/**
 * A altura da bola (só para a tela): o motor é 2D, então a altura sai do tamanho do lance. Passe
 * curto vai rasteiro; lançamento e cruzamento sobem em arco.
 */
export function alturaDoLance(
  distancia: number,
  fracao: number,
  tipo: "passe" | "cruzamento" | "chute",
): number {
  const f = limitar(fracao, 0, 1);
  const pico =
    tipo === "cruzamento"
      ? 0.14 * distancia
      : tipo === "chute"
        ? 0.05 * distancia
        : distancia > 14
          ? 0.11 * distancia
          : 0;
  return Math.min(18, pico) * 4 * f * (1 - f);
}
