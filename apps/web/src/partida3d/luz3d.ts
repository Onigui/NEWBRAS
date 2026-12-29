/**
 * A luz da partida: o céu de cada hora (que também ilumina a cena), o sol ou os refletores com as quatro
 * sombras, os fachos na névoa, e o acabamento da imagem (contato com o chão, brilho das lâmpadas, foco do
 * replay e correção de cor).
 */
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { RUIDO, type Ambiente } from "./materia3d";

interface Receita {
  topo: string;
  meio: string;
  baixo: string;
  /** De onde vem o sol e o tamanho do clarão. */
  sol: [number, number, number];
  corDoSol: string;
  forca: number;
  difusa: [string, string, number];
  ceu: number;
  nuvens: number;
  nevoa: [string, number];
  exposicao: number;
  /** O tom das sombras e das luzes, a saturação e o contraste. */
  sombras: [number, number, number];
  luzes: [number, number, number];
  saturacao: number;
  contraste: number;
  estrelas: number;
}
const LIMPO: Record<Ambiente["hora"], Receita> = {
  dia: {
    topo: "#2f6fc0",
    meio: "#7fb2e6",
    baixo: "#cfe0ee",
    sol: [-34, -30, 52],
    corDoSol: "#fff3dc",
    forca: 3.5,
    difusa: ["#cfe0ff", "#7e8a5c", 0.75],
    ceu: 0.55,
    nuvens: 0.5,
    nevoa: ["#c4d8ea", 0.0011],
    exposicao: 0.95,
    sombras: [0.97, 1.0, 1.06],
    luzes: [1.03, 1.01, 0.97],
    saturacao: 1.12,
    contraste: 1.06,
    estrelas: 0,
  },
  tarde: {
    topo: "#4f7fc2",
    meio: "#e6c4ac",
    baixo: "#ffb27c",
    sol: [-46, -34, 30],
    corDoSol: "#ffdcae",
    forca: 4.7,
    difusa: ["#c6d4ff", "#8d8a68", 1.0],
    ceu: 0.55,
    nuvens: 0.45,
    nevoa: ["#f0c9a0", 0.0016],
    exposicao: 0.96,
    sombras: [0.94, 0.99, 1.1],
    luzes: [1.04, 1.0, 0.95],
    saturacao: 1.06,
    contraste: 1.07,
    estrelas: 0,
  },
  noite: {
    topo: "#050a18",
    meio: "#0c1730",
    baixo: "#34436a",
    sol: [0, 0, 1],
    corDoSol: "#eef4ff",
    forca: 1.6,
    difusa: ["#8fa6d8", "#33402c", 0.26],
    ceu: 0.4,
    nuvens: 0.25,
    nevoa: ["#141d33", 0.0018],
    exposicao: 0.98,
    sombras: [0.94, 0.98, 1.12],
    luzes: [1.03, 0.99, 1.02],
    saturacao: 1.02,
    contraste: 1.09,
    estrelas: 1,
  },
};
/** O tempo mexe na receita da hora: céu fechado, sol coberto, névoa. */
export function receita(a: Ambiente): Receita {
  const r = { ...LIMPO[a.hora] };
  if (a.tempo === "limpo") return r;
  const noite = a.hora === "noite";
  const fechado = {
    chuva: ["#5d6a78", "#8794a0", "#a3adb5"],
    neve: ["#98a5b5", "#bcc6d1", "#d5dbe2"],
    neblina: ["#a4adb6", "#bcc3c9", "#ccd1d5"],
  }[a.tempo];
  if (noite) {
    r.estrelas = 0;
    r.nuvens = 1;
    r.nevoa = [
      a.tempo === "neve" ? "#2b3752" : "#1b2538",
      { chuva: 0.0042, neve: 0.0036, neblina: 0.0145 }[a.tempo],
    ];
    if (a.tempo === "neblina") r.nevoa[0] = "#66748c";
  } else {
    [r.topo, r.meio, r.baixo] = fechado as [string, string, string];
    r.nuvens = 1;
    r.forca = { chuva: 0.75, neve: 1.0, neblina: 0.7 }[a.tempo];
    r.corDoSol = "#f2f4f7";
    r.difusa = ["#dfe8f3", "#8b9382", { chuva: 1.25, neve: 1.55, neblina: 1.5 }[a.tempo]];
    r.nevoa = [
      { chuva: "#9aa6b0", neve: "#ccd4dd", neblina: "#c3c9ce" }[a.tempo],
      { chuva: 0.0032, neve: 0.0034, neblina: 0.0135 }[a.tempo],
    ];
    r.sombras = [0.96, 1, 1.06];
    r.luzes = [0.99, 1, 1.02];
    r.saturacao = 1.04;
    r.sol = [-20, -26, 60];
    if (a.tempo === "neve") r.exposicao = 1.12;
  }
  return r;
}

const linear = (c: string) => new THREE.Color(c);

function fazerCeu(r: Receita): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topo: { value: linear(r.topo) },
      meio: { value: linear(r.meio) },
      baixo: { value: linear(r.baixo) },
      sol: { value: new THREE.Vector3(...r.sol).normalize() },
      corSol: { value: linear(r.corDoSol) },
      claro: { value: r.estrelas || r.sol[2] === 1 ? 0 : r.forca / 4 },
      nuvens: { value: r.nuvens },
      estrelas: { value: r.estrelas },
      nevoa: { value: linear(r.nevoa[0]) },
      densa: { value: Math.min(1, r.nevoa[1] * 75) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 topo, meio, baixo, sol, corSol; uniform vec3 nevoa; uniform float claro, nuvens, estrelas, densa;
      ${RUIDO}
      void main(){
        vec3 d = normalize(vDir); float h = max(d.z, 0.);
        vec3 c = mix(baixo, meio, smoothstep(0., .2, h)); c = mix(c, topo, smoothstep(.12, .62, h));
        float s = max(dot(d, sol), 0.);
        c += corSol * claro * (pow(s, 900.) * 22. + pow(s, 40.) * .55 + pow(s, 6.) * .22);
        vec2 p = d.xy / (h + .16) * 1.5;
        float n = nuvem(p * 1.3) * .7 + nuvem(p * 4.1 + 5.) * .3;
        float k = smoothstep(.62 - .3 * nuvens, .85 - .12 * nuvens, n) * smoothstep(.02, .2, h) * nuvens;
        vec3 cn = mix(baixo * 1.15 + corSol * claro * .3, meio * .9, smoothstep(.5, .9, n));
        c = mix(c, cn, k * .8);
        if (estrelas > 0.) { vec2 q = d.xy / (1. + h) * 190.; float e = sorteia(floor(q)); vec2 f = fract(q) - .5;
          c += estrelas * step(.985, e) * smoothstep(.16, .0, length(f)) * (.3 + 1.4 * fract(e * 517.)) * smoothstep(.05, .3, h) * (1. - k); }
        c = mix(c, nevoa, densa * densa * mix(1., .55, smoothstep(0., .5, h)));
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), m);
  ceu.frustumCulled = false;
  ceu.renderOrder = -10;
  return ceu;
}

/** As quatro torres, com as lâmpadas acesas à noite. */
const TORRES = [
  [-72, 63],
  [72, 63],
  [72, -63],
  [-72, -63],
] as const;
const ALTO = 40;
function fazerTorres(
  acesas: boolean,
  densa: number,
): {
  grupo: THREE.Group;
  fachos: THREE.Group;
  tempo: { value: number };
} {
  const g = new THREE.Group();
  const ferro = new THREE.MeshStandardMaterial({
    color: "#59606c",
    roughness: 0.6,
    metalness: 0.4,
  });
  const lampada = new THREE.MeshBasicMaterial({
    color: acesas ? new THREE.Color(9, 9.6, 11) : new THREE.Color("#cfd3d6"),
    fog: false,
  });
  const tempo = { value: 0 };
  const fachos = new THREE.Group();
  const facho = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { tempo, densa: { value: densa } },
    vertexShader: `varying vec3 vN, vV, vP; varying float vK; void main(){ vK = uv.y; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vN, vV, vP; varying float vK; uniform float tempo, densa; ${RUIDO}
      void main(){ float b = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0., 1.), 2.2);
        float n = .55 + .9 * nuvem(vP.xz * .09 + vP.y * .05 + tempo * .12);
        float a = b * pow(clamp(vK, 0., 1.), 1.7) * n * densa; gl_FragColor = vec4(vec3(.72, .84, 1.) * a, 1.); }`,
  });
  for (const [x, y] of TORRES) {
    const t = new THREE.Group();
    t.position.set(x, y, 0);
    t.rotation.z = Math.atan2(-y, -x) - Math.PI / 2;
    const mastro = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.9, ALTO, 8).rotateX(Math.PI / 2),
      ferro,
    );
    mastro.position.z = ALTO / 2;
    const quadro = new THREE.Mesh(new THREE.BoxGeometry(11, 0.5, 7), ferro);
    quadro.position.z = ALTO + 2;
    quadro.rotation.x = -0.5;
    t.add(mastro, quadro);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 12), lampada);
        l.position.set(-4.5 + i * 1.8, 0.4, -2.5 + j * 1.65);
        quadro.add(l);
      }
    g.add(t);
    if (acesas) {
      const [ax, ay] = [x * 0.22, y * 0.2];
      const comp = Math.hypot(x - ax, y - ay, ALTO);
      for (const abre of [9, 17]) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(3, abre, comp, 40, 1, true), facho);
        c.position.set((x + ax) / 2, (y + ay) / 2, ALTO / 2 + 1);
        c.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(x - ax, y - ay, ALTO).normalize(),
        );
        c.renderOrder = 5;
        c.frustumCulled = false;
        fachos.add(c);
      }
    }
  }
  g.add(fachos);
  return { grupo: g, tempo, fachos };
}

const TELA = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** O que a imagem ganha depois de desenhada. */
class Acabamento {
  private cheia = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  private contato = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }));
  private junta = [0, 1].map(
    () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }),
  );
  private brilho: UnrealBloomPass;
  private readonly q = new FullScreenQuad();
  private readonly mContato: THREE.ShaderMaterial;
  private readonly mBorra: THREE.ShaderMaterial;
  private readonly mJunta: THREE.ShaderMaterial;
  private readonly mFoco: THREE.ShaderMaterial;
  private readonly mFinal: THREE.ShaderMaterial;
  /** O foco do replay: a distância nítida (0: tudo nítido). */
  foco = 0;

  constructor(r: Receita, noite: boolean) {
    this.cheia.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
    this.brilho = new UnrealBloomPass(
      new THREE.Vector2(2, 2),
      noite ? 0.34 : 0.1,
      0.55,
      noite ? 1.05 : 1.2,
    );
    const mat = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string) =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: TELA,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
      });
    const fundo = `uniform sampler2D prof; uniform vec2 perto; uniform vec4 proj;
      float dist(vec2 uv){ float z = texture2D(prof, uv).x * 2. - 1.; return 2. * perto.x * perto.y / (perto.y + perto.x - z * (perto.y - perto.x)); }
      vec3 lugar(vec2 uv){ float d = dist(uv); return vec3((uv * 2. - 1.) * proj.xy * d, -d); }`;
    const prof = { value: this.cheia.depthTexture };
    const perto = { value: new THREE.Vector2(1, 320) };
    const proj = { value: new THREE.Vector4() };
    this.mContato = mat(
      { prof, perto, proj, px: { value: new THREE.Vector2() } },
      `varying vec2 vUv; uniform vec2 px; ${fundo} ${RUIDO}
      void main(){
        vec3 p = lugar(vUv);
        if (-p.z > 290.) { gl_FragColor = vec4(1.); return; }
        vec3 dx1 = lugar(vUv + vec2(px.x, 0.)) - p, dx2 = p - lugar(vUv - vec2(px.x, 0.));
        vec3 dy1 = lugar(vUv + vec2(0., px.y)) - p, dy2 = p - lugar(vUv - vec2(0., px.y));
        vec3 n = normalize(cross(abs(dx1.z) < abs(dx2.z) ? dx1 : dx2, abs(dy1.z) < abs(dy2.z) ? dy1 : dy2));
        float R = .55, soma = 0.; float gira = sorteia(gl_FragCoord.xy) * 6.283;
        vec2 raio = vec2(R) / (proj.xy * -p.z) * .5; raio = max(raio, px * 3.);
        for (int i = 0; i < 18; i++) {
          float t = (float(i) + .5) / 18.; float a = gira + float(i) * 2.39996;
          vec3 v = lugar(vUv + vec2(cos(a), sin(a)) * raio * sqrt(t)) - p; float d = length(v);
          soma += max(dot(v / (d + 1e-4), n) - .12, 0.) * (1. - smoothstep(R * .6, R * 1.8, d));
        }
        gl_FragColor = vec4(vec3(clamp(1. - soma / 18. * 2.3, 0., 1.)), 1.);
      }`,
    );
    this.mBorra = mat(
      { t: { value: null }, prof, perto, proj, px: { value: new THREE.Vector2() } },
      `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; ${fundo}
      void main(){ float d0 = dist(vUv), s = 0., k = 0.;
        for(int i = -2; i <= 2; i++) for(int j = -2; j <= 2; j++){ vec2 u = vUv + vec2(float(i), float(j)) * px; float w = exp(-abs(dist(u) - d0) * 2.5); s += texture2D(t, u).x * w; k += w; }
        gl_FragColor = vec4(vec3(s / k), 1.); }`,
    );
    this.mJunta = mat(
      { t: { value: this.cheia.texture }, ao: { value: null } },
      `varying vec2 vUv; uniform sampler2D t, ao;
      void main(){ vec3 c = texture2D(t, vUv).rgb; float a = texture2D(ao, vUv).x; float lum = dot(c, vec3(.3, .6, .1));
        gl_FragColor = vec4(min(max(c, 0.) * mix(vec3(1.), mix(vec3(a) * vec3(.94,.97,1.06), vec3(1.), smoothstep(1., 3., lum)), .9), vec3(24.)), 1.); }`,
    );
    this.mFoco = mat(
      { t: { value: null }, prof, perto, proj, foco: { value: 0 }, aspecto: { value: 1 } },
      `varying vec2 vUv; uniform sampler2D t; uniform float foco, aspecto; ${fundo}
      float fora(float d){ return clamp(abs(d - foco) - foco * .13, 0., 1e3) / d; }
      void main(){ float d0 = dist(vUv), c0 = clamp(fora(d0) * 1.25, 0., 1.); vec3 s = texture2D(t, vUv).rgb; float k = 1.;
        for(int i = 0; i < 64; i++){ float q = sqrt((float(i) + .5) / 64.); float a = float(i) * 2.39996;
          vec2 u = vUv + vec2(cos(a), sin(a) * aspecto) * q * .013; float d = dist(u); float c = clamp(fora(d) * 1.25, 0., 1.);
          if (d > d0) c = min(c, c0); float w = smoothstep(q - .08, q + .08, c); s += texture2D(t, u).rgb * w; k += w; }
        gl_FragColor = vec4(s / k, 1.); }`,
    );
    this.mFinal = mat(
      {
        t: { value: null },
        exposicao: { value: r.exposicao },
        sombras: { value: new THREE.Vector3(...r.sombras) },
        luzes: { value: new THREE.Vector3(...r.luzes) },
        saturacao: { value: r.saturacao },
        contraste: { value: r.contraste },
        vinheta: { value: noite ? 0.34 : 0.2 },
      },
      `varying vec2 vUv; uniform sampler2D t; uniform float exposicao, saturacao, contraste, vinheta; uniform vec3 sombras, luzes; ${RUIDO}
      vec3 filme(vec3 x){ x *= .62; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main(){
        vec3 c = texture2D(t, vUv).rgb * exposicao;
        c = filme(c);
        float l = dot(c, vec3(.2126, .7152, .0722));
        c *= mix(sombras, luzes, smoothstep(.02, .5, l));
        c = mix(vec3(l), c, saturacao);
        c = pow(max(c, 0.), vec3(1. / 2.2));
        c = (c - .5) * contraste + .5;
        vec2 q = vUv - .5; c *= 1. - vinheta * smoothstep(.12, .62, dot(q, q) * 1.6);
        gl_FragColor = vec4(c + (sorteia(gl_FragCoord.xy) - .5) / 255., 1.);
      }`,
    );
  }

  tamanho(w: number, h: number) {
    this.cheia.setSize(w, h);
    const [mw, mh] = [Math.ceil(w / 2), Math.ceil(h / 2)];
    for (const c of this.contato) c.setSize(mw, mh);
    for (const j of this.junta) j.setSize(w, h);
    this.brilho.setSize(w, h);
    for (const m of [this.mContato, this.mBorra]) m.uniforms.px!.value.set(1 / mw, 1 / mh);
    this.mFoco.uniforms.aspecto!.value = w / h;
  }

  private passo(r: THREE.WebGLRenderer, m: THREE.Material, alvo: THREE.WebGLRenderTarget | null) {
    r.setRenderTarget(alvo);
    this.q.material = m;
    this.q.render(r);
  }

  pintar(r: THREE.WebGLRenderer, cena: THREE.Scene, c: THREE.PerspectiveCamera, dt: number) {
    r.setRenderTarget(this.cheia);
    r.clear();
    r.render(cena, c);
    const ty = Math.tan((c.fov * Math.PI) / 360);
    this.mContato.uniforms.proj!.value.set(ty * c.aspect, ty, 0, 0);
    this.mContato.uniforms.perto!.value.set(c.near, c.far);
    const auto = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    const [a0, a1] = this.contato as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
    const [j0, j1] = this.junta as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
    this.passo(r, this.mContato, a0);
    this.mBorra.uniforms.t!.value = a0.texture;
    this.passo(r, this.mBorra, a1);
    this.mJunta.uniforms.ao!.value = a1.texture;
    this.passo(r, this.mJunta, j0);
    let pronto = j0;
    if (this.foco > 0) {
      this.mFoco.uniforms.t!.value = j0.texture;
      this.mFoco.uniforms.foco!.value = this.foco;
      this.passo(r, this.mFoco, j1);
      pronto = j1;
    }
    this.brilho.render(r, j0, pronto, dt, false);
    this.mFinal.uniforms.t!.value = pronto.texture;
    this.passo(r, this.mFinal, null);
    r.shadowMap.autoUpdate = auto;
  }

  descartar() {
    for (const t of [this.cheia, ...this.contato, ...this.junta]) t.dispose();
    this.brilho.dispose();
    this.q.dispose();
  }
}

export class Luz3D {
  readonly acabamento: Acabamento;
  private readonly focos: THREE.DirectionalLight[] = [];
  private readonly rumos: THREE.Vector3[] = [];
  private readonly torres;
  private readonly ceu: THREE.Mesh;
  readonly noite: boolean;

  constructor(
    renderer: THREE.WebGLRenderer,
    private readonly cena: THREE.Scene,
    a: Ambiente,
  ) {
    const r = receita(a);
    this.noite = a.hora === "noite";
    this.acabamento = new Acabamento(r, this.noite);
    this.ceu = fazerCeu(r);
    // O céu também é luz: a cena inteira recebe a cor dele.
    const so = new THREE.Scene();
    so.add(this.ceu);
    const gera = new THREE.PMREMGenerator(renderer);
    cena.environment = gera.fromScene(so, 0, 1, 400).texture;
    cena.environmentIntensity = r.ceu;
    gera.dispose();
    cena.add(this.ceu);
    cena.background = null;
    cena.fog = new THREE.FogExp2(linear(r.nevoa[0]).getHex(), r.nevoa[1]);
    cena.add(new THREE.HemisphereLight(r.difusa[0], r.difusa[1], r.difusa[2]));
    const densa = { limpo: 0.1, chuva: 0.2, neve: 0.2, neblina: 0.42 }[a.tempo];
    this.torres = fazerTorres(this.noite || a.tempo !== "limpo", this.noite ? densa : densa * 0.25);
    cena.add(this.torres.grupo);
    const rumos: [number, number, number][] = this.noite
      ? [[-44, 38, 40], [44, 38, 40], [44, -38, 40], [-44, -38, 40]] // prettier-ignore
      : [r.sol];
    for (const p of rumos) {
      const l = new THREE.DirectionalLight(r.corDoSol, r.forca);
      l.castShadow = true;
      const s = l.shadow;
      Object.assign(s.camera, { left: -40, right: 40, top: 34, bottom: -34, near: 1, far: 170 });
      s.mapSize.setScalar(this.noite ? 3072 : 4096);
      s.normalBias = 0.03;
      s.bias = -0.0004;
      s.radius = a.tempo === "limpo" ? (this.noite ? 2.2 : 1.6) : this.noite ? 3 : 9;
      cena.add(l, l.target);
      this.focos.push(l);
      this.rumos.push(new THREE.Vector3(...p));
    }
  }

  /** A sombra acompanha o lance; de perto, ela fica mais nítida. */
  seguir(x: number, y: number, abre: number, t: number, baixa: boolean) {
    this.focos.forEach((l, i) => {
      l.target.position.set(x, y, 0);
      l.position.copy(this.rumos[i]!).add(l.target.position);
      const c = l.shadow.camera;
      if (Math.abs(c.right - abre) > 0.5) {
        c.left = -abre;
        c.right = abre;
        c.top = abre * 0.85;
        c.bottom = -abre * 0.85;
        c.updateProjectionMatrix();
      }
    });
    this.torres.tempo.value = t;
    // Da câmera da TV, alta, o facho passaria na frente do lance.
    this.torres.fachos.visible = baixa;
  }
  descartar() {
    this.cena.environment?.dispose();
    this.acabamento.descartar();
  }
}
