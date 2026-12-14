/**
 * Câmera da partida em 2.5D: projeção em perspectiva do campo (x de 0 a 105, y de 0 a 68, z para
 * cima, em metros do quadro do motor) para a tela, e o movimento suave de cada câmera.
 *
 * Contas puras, sem tela: testadas em Node.
 */

export type ModoDaCamera = "tv" | "alto" | "gol";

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

/** Estado suavizado da câmera: o centro que ela segue, o zoom e de que lado está (atrás do gol). */
export interface EstadoDaCamera {
  cx: number;
  cy: number;
  zoom: number;
  /** Atrás de qual gol fica a câmera "gol": 1 = atrás do gol da direita, olhando para a esquerda. */
  ladoDoGol: 1 | -1;
}

export const estadoInicial = (): EstadoDaCamera => ({
  cx: COMPRIMENTO / 2,
  cy: LARGURA / 2,
  zoom: 1,
  ladoDoGol: 1,
});

const limitar = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * Anda a câmera na direção da bola, sem tranco (quanto maior `dt`, mais perto chega). No lance de
 * perigo, aproxima. Na câmera atrás do gol, troca de lado só quando a bola passa bem do meio.
 */
export function seguir(
  e: EstadoDaCamera,
  bola: readonly [number, number],
  perigo: boolean,
  dt: number,
): EstadoDaCamera {
  const [bx, by] = bola;
  if (Number.isNaN(bx) || Number.isNaN(by)) return e;
  const k = 1 - Math.exp(-dt / 450);
  const kZoom = 1 - Math.exp(-dt / 700);
  const pertoDoGol = bx < 24 || bx > COMPRIMENTO - 24;
  const zoomAlvo = perigo ? 1.45 : pertoDoGol ? 1.18 : 1;
  const ladoDoGol: 1 | -1 =
    e.ladoDoGol === 1 && bx < COMPRIMENTO / 2 - 12
      ? -1
      : e.ladoDoGol === -1 && bx > COMPRIMENTO / 2 + 12
        ? 1
        : e.ladoDoGol;
  return {
    cx: e.cx + (bx - e.cx) * k,
    cy: e.cy + (by - e.cy) * k,
    zoom: e.zoom + (zoomAlvo - e.zoom) * kZoom,
    ladoDoGol,
  };
}

/** A câmera de cada modo, a partir do estado suavizado. */
export function cameraDoModo(modo: ModoDaCamera, e: EstadoDaCamera): Camera {
  if (modo === "alto") {
    // Do alto, quase de cima, um pouco inclinada para dar volume.
    const cx = limitar(e.cx, 30, COMPRIMENTO - 30);
    return {
      pos: { x: cx, y: -16, z: 70 },
      alvo: { x: cx, y: LARGURA / 2 - 1, z: 0 },
      foco: 1.15 * e.zoom,
    };
  }
  if (modo === "gol") {
    // Atrás do gol, olhando o campo de comprido, centrada no meio entre a bola e o gol.
    const atras = e.ladoDoGol === 1 ? COMPRIMENTO + 20 : -20;
    const alvoX = e.ladoDoGol === 1 ? Math.min(e.cx, COMPRIMENTO - 14) : Math.max(e.cx, 14);
    return {
      pos: { x: atras, y: LARGURA / 2, z: 13 },
      alvo: { x: alvoX, y: LARGURA / 2 + (e.cy - LARGURA / 2) * 0.45, z: 0 },
      foco: 1.15 * e.zoom,
    };
  }
  // TV: do alto da arquibancada, na lateral, acompanhando a bola.
  const cx = limitar(e.cx, 18, COMPRIMENTO - 18);
  return {
    pos: { x: cx, y: -24, z: 21 },
    alvo: { x: cx, y: LARGURA * 0.44 + (e.cy - LARGURA / 2) * 0.4, z: 0 },
    foco: 1.75 * e.zoom,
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
