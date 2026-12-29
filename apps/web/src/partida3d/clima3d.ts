/** A chuva e a neve que caem, em volta de onde a câmera olha, e o reflexo do campo molhado. */
import * as THREE from "three";
import { RUIDO, type Ambiente } from "./materia3d";
import type { Gramado } from "./gramado3d";

const CAIXA = 46;
const ALTA = 26;

function queda(neve: boolean, noite: boolean) {
  const N = neve ? 12000 : 15000;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); // prettier-ignore
  const s = new Float32Array(N * 4);
  let k = 99;
  for (let i = 0; i < s.length; i++)
    s[i] = (k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 4294967296;
  g.setAttribute("onde", new THREE.InstancedBufferAttribute(s, 4));
  g.instanceCount = N;
  const u = {
    tempo: { value: 0 },
    centro: { value: new THREE.Vector3() },
    fino: { value: 0.001 },
    larga: { value: 1 },
    cor: { value: new THREE.Color(neve ? "#f2f6fb" : "#c9d8e8").multiplyScalar(noite ? 1.5 : 1) },
  };
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: u,
    vertexShader: `attribute vec4 onde; uniform float tempo, fino, larga; uniform vec3 centro; varying vec2 vQ; varying float vF;
      void main(){
        vec3 cx = vec3(${CAIXA}., ${CAIXA}., ${ALTA}.) * larga;
        vec3 v = ${neve ? "vec3(.9, .35, -1.5 - onde.w * .9)" : "vec3(1.6, .5, -15. - 4. * onde.w)"};
        vec3 p = onde.xyz * cx + v * tempo ${neve ? "+ vec3(sin(tempo * 1.3 + onde.w * 40.), cos(tempo * 1.1 + onde.w * 31.), 0.) * .5" : ""};
        vec3 lo = centro - cx * .5; lo.z = 0.;
        p = lo + mod(p - lo, cx);
        float d = distance(cameraPosition, p); vec3 olha = normalize(cameraPosition - p);
        vF = smoothstep(1.2, 4., d) * (1. - smoothstep(${(CAIXA * 0.36).toFixed(2)}, ${(CAIXA * 0.5).toFixed(2)}, length(p.xy - centro.xy) / larga));
        vQ = position.xy;
        ${
          neve
            ? `vec3 lado = normalize(cross(olha, vec3(0., 0., 1.))), cima = cross(lado, olha); float r = max(.014 + .016 * onde.x, d * fino * 1.7);
        p += lado * position.x * r + cima * (position.y * 2. - 1.) * r;`
            : `vec3 cai = normalize(v); vec3 lado = normalize(cross(olha, cai)); float r = max(.0022, d * fino * .55);
        p += lado * position.x * r - cai * position.y * (.45 + .4 * onde.w);`
        }
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `uniform vec3 cor; varying vec2 vQ; varying float vF;
      void main(){ float a = ${neve ? "smoothstep(1., .25, length(vec2(vQ.x, vQ.y * 2. - 1.))) * .92" : `(1. - abs(vQ.x)) * sin(vQ.y * 3.14159) * ${noite ? ".5" : ".42"}`}; gl_FragColor = vec4(cor, a * vF); }`,
  });
  const malha = new THREE.Mesh(g, m);
  malha.frustumCulled = false;
  malha.renderOrder = 8;
  return { malha, u };
}

/** Os pingos que estouram no chão. */
function respingos(noite: boolean) {
  const N = 5200;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); // prettier-ignore
  const s = new Float32Array(N * 4);
  let k = 5;
  for (let i = 0; i < s.length; i++)
    s[i] = (k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 4294967296;
  g.setAttribute("onde", new THREE.InstancedBufferAttribute(s, 4));
  g.instanceCount = N;
  const u = {
    tempo: { value: 0 },
    centro: { value: new THREE.Vector3() },
    fino: { value: 0.001 },
    larga: { value: 1 },
    cor: { value: new THREE.Color("#dfeaf5").multiplyScalar(noite ? 1.2 : 0.95) },
  };
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: u,
    vertexShader: `attribute vec4 onde; uniform float tempo, fino; uniform vec3 centro; varying vec2 vQ; varying float vV; ${RUIDO}
      void main(){ float t = tempo * 3.4 + onde.z * 40.; float v = fract(t); vec2 o = fract(onde.xy + vec2(sorteia(vec2(floor(t), onde.w * 91.)), sorteia(vec2(onde.w * 77., floor(t)))));
        vec2 lo = centro.xy - 17.; vec2 b = lo + mod(o * 34. - lo, 34.); vV = v; vQ = position.xy;
        float d = distance(cameraPosition, vec3(b, 0.)); vec3 lado = normalize(cross(vec3(b, 0.) - cameraPosition, vec3(0., 0., 1.)));
        float r = max((.012 + .028 * v), d * fino * .8); vec3 p = vec3(b, .008) + lado * position.x * r + vec3(0., 0., position.y * max(.045 * sin(v * 3.14), d * fino * .8));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform vec3 cor; varying vec2 vQ; varying float vV;
      void main(){ float c = abs(vQ.x); float a = smoothstep(.28, 0., abs(vQ.y - c * c)) * (1. - vV); gl_FragColor = vec4(cor, a * .5); }`,
  });
  const malha = new THREE.Mesh(g, m);
  malha.frustumCulled = false;
  malha.renderOrder = 7;
  return { malha, u };
}

export class Clima3D {
  private readonly partes: ReturnType<typeof queda>[] = [];
  private readonly espelho: THREE.WebGLRenderTarget | null = null;
  private readonly virada = new THREE.PerspectiveCamera();
  private readonly v = new THREE.Vector3();

  constructor(
    cena: THREE.Scene,
    a: Ambiente,
    private readonly gramado: Gramado,
  ) {
    const noite = a.hora === "noite";
    if (a.tempo === "chuva" || a.tempo === "neve")
      this.partes.push(queda(a.tempo === "neve", noite));
    if (a.tempo === "chuva") {
      this.partes.push(respingos(noite));
      this.espelho = new THREE.WebGLRenderTarget(1024, 576, {
        type: THREE.HalfFloatType,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
      });
      gramado.reflexo.value = this.espelho.texture;
    }
    for (const p of this.partes) cena.add(p.malha);
  }

  avancar(c: THREE.PerspectiveCamera, alvo: THREE.Vector3, t: number, altura: number) {
    const longe = c.position.distanceTo(alvo);
    // A chuva fica entre a câmera e o lance, nunca só no fundo.
    const k = Math.max(0, 1 - (CAIXA * 0.42) / Math.max(1, longe));
    for (const [i, p] of this.partes.entries()) {
      p.u.tempo.value = t;
      p.u.fino.value = (2 * Math.tan((c.fov * Math.PI) / 360)) / Math.max(1, altura);
      p.u.centro.value.copy(alvo);
      // No plano aberto, a chuva cobre o estádio inteiro.
      p.u.larga.value = Math.max(1, longe / 34);
      if (i === 0)
        p.u.centro.value.lerpVectors(
          alvo,
          c.position,
          longe > CAIXA * 0.4 ? Math.max(0.42, k * 0.35) : 0.5,
        );
    }
  }

  /** Desenha a cena de cabeça para baixo, para a água refletir. */
  refletir(r: THREE.WebGLRenderer, cena: THREE.Scene, c: THREE.PerspectiveCamera) {
    if (!this.espelho) return;
    const w = this.virada;
    w.projectionMatrix.copy(c.projectionMatrix);
    w.projectionMatrixInverse.copy(c.projectionMatrixInverse);
    w.position.set(c.position.x, c.position.y, -c.position.z);
    c.getWorldDirection(this.v);
    w.up.set(0, 0, -1);
    w.lookAt(w.position.x + this.v.x, w.position.y + this.v.y, w.position.z - this.v.z);
    w.updateMatrixWorld();
    w.matrixWorldInverse.copy(w.matrixWorld).invert();
    this.gramado.matriz.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(w.projectionMatrix)
      .multiply(w.matrixWorldInverse);
    const some = [this.gramado.grupo, ...this.partes.map((p) => p.malha)];
    const antes = some.map((o) => o.visible);
    some.forEach((o) => (o.visible = false));
    r.setRenderTarget(this.espelho);
    r.clear();
    r.render(cena, w);
    r.setRenderTarget(null);
    some.forEach((o, i) => (o.visible = antes[i]!));
  }
  descartar() {
    this.espelho?.dispose();
  }
}
