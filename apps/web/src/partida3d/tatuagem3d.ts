/**
 * As tatuagens: formas grandes desenhadas num pano que veste o braço, para combinar com o corpo de
 * facetas. Quem não tem tatuagem não paga nada por isto; quem tem ganha uma malha a mais.
 */
import * as THREE from "three";
import type { Aparencia, Tatuagem } from "@newbras/data";

type Ficha = Pick<
  Aparencia,
  | "tatuagemBracoE"
  | "tatuagemAntebracoE"
  | "tatuagemBracoD"
  | "tatuagemAntebracoD"
  | "corDaTatuagem"
>;
const LUGARES = [
  ["tatuagemBracoE", 0, 0],
  ["tatuagemAntebracoE", 0, 1],
  ["tatuagemBracoD", 1, 0],
  ["tatuagemAntebracoD", 1, 1],
] as const;
export const temTatuagem = (a: Ficha) => LUGARES.some(([k]) => a[k] && a[k] !== "sem");

/** O eixo do braço esquerdo no modelo: do começo do braço ao punho (m). */
const OMBRO = [0.278, 0.066, 1.345] as const;
const PUNHO = [0.484, 0, 0.985] as const;
const EIXO = PUNHO.map((v, i) => v - OMBRO[i]!) as [number, number, number];
const COMPRIDO = Math.hypot(...EIXO);
/** Onde fica o cotovelo nesse caminho (0 a 1). */
export const COTOVELO = 0.42;

function naVolta(x: number, y: number, z: number): [number, number] {
  const d = [Math.abs(x) - OMBRO[0], y - OMBRO[1], z - OMBRO[2]];
  const e = EIXO.map((v) => v / COMPRIDO);
  const t = d[0]! * e[0]! + d[1]! * e[1]! + d[2]! * e[2]!;
  const fora = [d[0]! - e[0]! * t, d[1]! - e[1]! * t, d[2]! - e[2]! * t];
  // 0 é o lado de fora do braço; a emenda cai do lado de dentro, onde ninguém vê.
  const lado = fora[0]! * -e[2]! + fora[2]! * e[0]!;
  return [Math.atan2(fora[1]!, lado) / (2 * Math.PI) + 0.5, t / COMPRIDO];
}

/** Onde este ponto do braço cai no pano (o esquerdo na metade de cima, o direito na de baixo). */
export function uvDoBraco(pos: Float32Array, i: number): [number, number] {
  const f = Math.floor(i / 3) * 3;
  const us = [0, 1, 2].map((k) => {
    const p = (f + k) * 3;
    return naVolta(pos[p]!, pos[p + 1]!, pos[p + 2]!);
  });
  const [u0, t] = us[i - f]!;
  // O triângulo que passa pela emenda não pode atravessar o pano inteiro.
  const cruza = Math.max(...us.map((q) => q[0])) - Math.min(...us.map((q) => q[0])) > 0.5;
  const u = cruza && u0 < 0.5 ? u0 + 1 : u0;
  const direito = pos[f * 3]! < 0;
  const v = Math.min(0.995, Math.max(0.005, t));
  return [direito ? 1 - u : u, 1 - (v + (direito ? 1 : 0)) / 2];
}

const L = 256;
const A = 512;

/** Desenha num pedaço do pano: a volta do braço na largura `l`, o comprimento em `h`. */
function desenhar(c: CanvasRenderingContext2D, qual: Tatuagem, l: number, h: number) {
  const forma = (...p: [number, number][]) => {
    c.beginPath();
    p.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
    c.fill();
  };
  const estrela = (x: number, y: number, r: number) =>
    forma(
      ...Array.from({ length: 10 }, (_, k): [number, number] => {
        const q = k % 2 ? r * 0.42 : r;
        const g = (k * Math.PI) / 5 - Math.PI / 2;
        return [x + Math.cos(g) * q, y + Math.sin(g) * q];
      }),
    );
  if (qual === "faixas") {
    c.fillRect(0, h * 0.16, l, h * 0.2);
    c.fillRect(0, h * 0.44, l, h * 0.08);
    c.fillRect(0, h * 0.6, l, h * 0.22);
  } else if (qual === "tribal") {
    // Garras que descem em volta do braço.
    for (let k = 0; k < 4; k++) {
      const x = (k * l) / 4;
      const w = l / 4;
      forma(
        [x, h * 0.08],
        [x + w * 0.95, h * 0.2],
        [x + w * 0.5, h * 0.42],
        [x + w * 1.05, h * 0.62],
        [x + w * 0.35, h * 0.94],
        [x + w * 0.55, h * 0.64],
        [x + w * 0.05, h * 0.46],
        [x + w * 0.42, h * 0.28],
      );
    }
  } else if (qual === "geometrica") {
    const n = 4;
    for (let k = 0; k < n; k++)
      for (let q = 0; q < 2; q++) {
        const x = ((k + (q % 2) * 0.5) * l) / n;
        const y = h * (0.08 + q * 0.44);
        const [w, a] = [l / n, h * 0.4];
        forma(
          [x + w / 2, y],
          [x + w * 0.94, y + a / 2],
          [x + w / 2, y + a],
          [x + w * 0.06, y + a / 2],
        );
        c.save();
        c.globalCompositeOperation = "destination-out";
        forma(
          [x + w / 2, y + a * 0.3],
          [x + w * 0.7, y + a / 2],
          [x + w / 2, y + a * 0.7],
          [x + w * 0.3, y + a / 2],
        );
        c.restore();
      }
  } else if (qual === "ondas") {
    c.lineWidth = h * 0.085;
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      for (let x = 0; x <= l; x += 4)
        c.lineTo(x, h * (0.17 + k * 0.22) + Math.sin((x / l) * Math.PI * 6 + k) * h * 0.065);
      c.stroke();
    }
  } else if (qual === "estrelas") {
    for (const [x, y, r] of [
      [0.14, 0.3, 0.13],
      [0.42, 0.62, 0.17],
      [0.66, 0.26, 0.11],
      [0.9, 0.68, 0.14],
    ] as const)
      estrela(x * l, y * h, r * l * 0.8);
  } else if (qual === "folhas") {
    for (let k = 0; k < 3; k++) {
      const x = ((k + 0.5) * l) / 3;
      c.fillRect(x - l * 0.012, h * 0.06, l * 0.024, h * 0.88);
      for (let q = 0; q < 4; q++)
        for (const s of [-1, 1]) {
          const y = h * (0.2 + q * 0.21);
          forma(
            [x, y],
            [x + s * l * 0.08, y - h * 0.12],
            [x + s * l * 0.145, y - h * 0.09],
            [x + s * l * 0.09, y],
          );
        }
    }
  } else if (qual === "fechada") {
    // Braço fechado: tinta quase toda, com respiros de pele que desenham escamas.
    c.fillRect(0, 0, l, h);
    c.save();
    c.globalCompositeOperation = "destination-out";
    c.lineWidth = 5;
    const n = 6;
    for (let q = 0; q < 7; q++)
      for (let k = -1; k <= n; k++) {
        c.beginPath();
        c.arc(((k + (q % 2) * 0.5 + 0.5) * l) / n, (q * h) / 6, l / n / 1.9, 0, Math.PI);
        c.stroke();
      }
    c.restore();
  }
}

/** O pano dos dois braços: branco onde é pele, porque a cor da pele vem do corpo. */
export function panoDaTatuagem(a: Ficha): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = L;
  c.height = A;
  const x = c.getContext("2d")!;
  for (const [k, lado, parte] of LUGARES) {
    const qual = a[k];
    if (!qual || qual === "sem") continue;
    const de = parte ? COTOVELO + 0.05 : 0;
    const ate = parte ? 0.99 : COTOVELO - 0.03;
    const folha = document.createElement("canvas");
    folha.width = L;
    folha.height = Math.round((ate - de) * (A / 2));
    const y = folha.getContext("2d")!;
    y.fillStyle = y.strokeStyle = a.corDaTatuagem ?? "#1f2b33";
    desenhar(y, qual, folha.width, folha.height);
    x.globalAlpha = 0.86;
    x.drawImage(folha, 0, (lado * A) / 2 + de * (A / 2));
  }
  x.globalCompositeOperation = "destination-over";
  x.globalAlpha = 1;
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, L, A);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
