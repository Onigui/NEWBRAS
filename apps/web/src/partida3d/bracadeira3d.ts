/** A braçadeira de capitão: uma faixa em volta da manga esquerda, com a letra C. */
import * as THREE from "three";
import type { Modelo } from "./jogador3d";

/** Amarela, a não ser que suma na cor da manga. */
const CORES = ["#ffd21f", "#ffffff", "#d8323c"];
const VOLTA = 24;
/** Onde ela começa e a altura dela, ao longo do braço (m), e a folga sobre o pano. */
const COMECA = 0.115;
const ALTURA = 0.062;
const FOLGA = 0.005;

const longe = (a: string, b: string): number => {
  const [x, y] = [new THREE.Color(a), new THREE.Color(b)];
  return Math.hypot(x.r - y.r, x.g - y.g, x.b - y.b);
};
export const corDaBracadeira = (manga: string): string =>
  CORES.find((c) => longe(c, manga) > 0.55) ?? CORES[2]!;

function pano(cor: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 64;
  const x = c.getContext("2d")!;
  x.fillStyle = cor;
  x.fillRect(0, 0, c.width, c.height);
  const tinta = cor === CORES[2] ? "#ffffff" : "#16181c";
  x.fillStyle = tinta;
  x.fillRect(0, 0, c.width, 5);
  x.fillRect(0, c.height - 5, c.width, 5);
  x.font = "900 50px Arial, sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  // Uma letra em cada terço da volta: de onde se olhe, aparece uma.
  for (const k of [0.5, 1.5, 2.5]) x.fillText("C", (k * c.width) / 3, c.height / 2 + 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/**
 * `osso` é onde o braço esquerdo fica com o jogador parado na pose de origem; a faixa sai na medida da manga
 * dele e vai presa nesse osso.
 */
export function fazerBracadeira(
  modelo: Modelo,
  molda: (x: number, y: number, z: number) => [number, number, number],
  osso: THREE.Matrix4,
  manga: string,
): { malha: THREE.Mesh; lixo: { dispose(): void }[] } {
  const ombro = new THREE.Vector3().setFromMatrixPosition(osso);
  const cotovelo = new THREE.Vector3(...molda(...modelo.ossos[4]!.x));
  const eixo = cotovelo.clone().sub(ombro).normalize();
  // Duas direções atravessadas ao braço: para a frente e para fora.
  const fora = new THREE.Vector3(1, 0, 0).addScaledVector(eixo, -eixo.x).normalize();
  const lado = new THREE.Vector3().crossVectors(eixo, fora);
  const raio = [0, 1].map(() => new Float32Array(VOLTA));
  const p = new THREE.Vector3();
  for (const nome of ["camisa", "bracos"]) {
    const pos = modelo.pecas.get(nome)?.pos;
    if (!pos) continue;
    for (let i = 0; i < pos.length; i += 3) {
      if (pos[i]! < 0.15) continue;
      p.set(...molda(pos[i]!, pos[i + 1]!, pos[i + 2]!)).sub(ombro);
      const ao = p.dot(eixo);
      if (ao < COMECA - 0.05 || ao > COMECA + ALTURA + 0.05) continue;
      const [a, b] = [p.dot(fora), p.dot(lado)];
      const r = Math.hypot(a, b);
      if (r > 0.13) continue;
      const k = Math.round((Math.atan2(b, a) / (2 * Math.PI)) * VOLTA + VOLTA) % VOLTA;
      // Cada ponto do pano empurra também os vizinhos: a malha é mais larga que os gomos.
      for (const q of [k - 1, k, k + 1])
        for (const [n, onde] of [COMECA, COMECA + ALTURA].entries())
          if (Math.abs(ao - onde) < 0.055) {
            const g = (q + VOLTA) % VOLTA;
            raio[n]![g] = Math.max(raio[n]![g]!, r);
          }
    }
  }
  const pos: number[] = [];
  const uv: number[] = [];
  const faces: number[] = [];
  for (let n = 0; n < 2; n++) {
    const r = raio[n]!;
    const media = r.reduce((a, b) => a + b, 0) / (r.filter((v) => v > 0).length || 1);
    for (let k = 0; k <= VOLTA; k++) {
      const a = (k / VOLTA) * 2 * Math.PI;
      const v = [-1, 0, 1].map((d) => r[(k + d + VOLTA) % VOLTA]! || media);
      const R = Math.max(v[1]!, (v[0]! + v[1]! + v[2]!) / 3) + FOLGA;
      p.copy(ombro)
        .addScaledVector(eixo, COMECA + n * ALTURA)
        .addScaledVector(fora, Math.cos(a) * R)
        .addScaledVector(lado, Math.sin(a) * R);
      pos.push(p.x, p.y, p.z);
      uv.push(1 / 6 - k / VOLTA, 1 - n);
      if (n || k === VOLTA) continue;
      const b = VOLTA + 1;
      faces.push(k, k + 1, k + b, k + 1, k + b + 1, k + b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  g.applyMatrix4(osso.clone().invert());
  g.computeVertexNormals();
  const mapa = pano(corDaBracadeira(manga));
  const m = new THREE.MeshLambertMaterial({ map: mapa, side: THREE.DoubleSide });
  const malha = new THREE.Mesh(g, m);
  malha.castShadow = true;
  malha.frustumCulled = false;
  return { malha, lixo: [g, m, mapa] };
}
