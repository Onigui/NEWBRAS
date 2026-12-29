/**
 * O gramado com relevo: faixas do cortador que mudam com o lado de onde se olha, desgaste onde mais se
 * pisa, lâminas de grama perto da câmera baixa, poças que refletem a cena na chuva e a neve com as
 * linhas varridas.
 */
import * as THREE from "three";
import { RUIDO, type Ambiente } from "./materia3d";

const MX = 63;
const MY = 41;

/** A cor do gramado num ponto do campo, igual no chão e nas lâminas. */
const COR = `
  ${RUIDO}
  uniform vec2 olhar;
  float traco(float v, float larg){ float w = max(fwidth(v), .001); return smoothstep(-w, w, v) * (1. - smoothstep(larg - w, larg + w, v)); }
  float ateRet(vec2 p, vec2 c, vec2 m){ vec2 d = abs(p - c) - m; return abs(length(max(d, 0.)) + min(max(d.x, d.y), 0.)); }
  // A distância até a linha mais perto (m).
  float ateLinha(vec2 p){
    vec2 q = vec2(abs(p.x), p.y);
    float d = ateRet(p, vec2(0.), vec2(52.5, 34.));
    d = min(d, max(abs(p.x), abs(p.y) - 34.));
    d = min(d, abs(length(p) - 9.15));
    d = min(d, ateRet(q, vec2(44.25, 0.), vec2(8.25, 20.16)));
    d = min(d, ateRet(q, vec2(49.75, 0.), vec2(2.75, 9.16)));
    if (q.x < 36.) d = min(d, abs(length(q - vec2(41.5, 0.)) - 9.15));
    return min(d, length(q - vec2(41.5, 0.)));
  }
  float onda1(float v){ float w = max(fwidth(v), .001); float f = abs(fract(v * .5) - .5) * 2.; return smoothstep(.5 - w, .5 + w, f); }
  // Onde mais se pisa: a boca do gol, a meia-lua e o meio.
  float gasto(vec2 p){
    vec2 q = vec2(abs(p.x), p.y);
    float g = exp(-dot((q - vec2(50.6, 0.)) / vec2(2.2, 4.), (q - vec2(50.6, 0.)) / vec2(2.2, 4.)));
    g += .45 * exp(-dot((q - vec2(41.5, 0.)) / 1.3, (q - vec2(41.5, 0.)) / 1.3)) + .35 * exp(-dot(p / 2.4, p / 2.4));
    return clamp(g * smoothstep(.3, .75, nuvem(p * 1.7)) * 1.25, 0., 1.);
  }
  vec3 corDaGrama(vec2 p){
    float faixa = onda1((p.x + 52.5) / 5.25 + .5) * 2. - 1.;
    float quadro = onda1((p.y + 34.) / 6.8 + .5) * 2. - 1.;
    // A grama deitada para longe brilha; deitada para cá, escurece.
    float k = 1. + faixa * (.115 + .05 * olhar.x) + quadro * (.03 + .035 * olhar.y);
    k *= .9 + .2 * nuvem(p * .35) ;
    vec3 c = vec3(.150, .350, .078) * k;
    c = mix(c, vec3(.235, .345, .075), .35 * smoothstep(.45, .8, nuvem(p * .11 + 7.)));
    return mix(c, vec3(.27, .235, .11), .62 * gasto(p));
  }
`;

export interface Gramado {
  grupo: THREE.Group;
  chao: THREE.Mesh;
  /** A cada quadro: onde a câmera está e para onde olha, e o tempo. */
  avancar(camera: THREE.PerspectiveCamera, alvo: THREE.Vector3, t: number): void;
  /** Quantas lâminas de perto (0 a 1). */
  laminas(quanto: number): void;
  reflexo: { value: THREE.Texture | null };
  /** 0: a água só pega a cor do céu. */
  reflete: { value: number };
  matriz: { value: THREE.Matrix4 };
}

export function montarGramado(a: Ambiente): Gramado {
  const chuva = a.tempo === "chuva" ? 1 : 0;
  const neve = a.tempo === "neve" ? 1 : 0;
  const u = {
    olhar: { value: new THREE.Vector2(0, 1) },
    tempo: { value: 0 },
    reflexo: { value: null as THREE.Texture | null },
    reflete: { value: 1 },
    matriz: { value: new THREE.Matrix4() },
    centro: { value: new THREE.Vector2() },
  };
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, metalness: 0 });
  m.envMapIntensity = 0.7;
  m.defines = {
    ...m.defines,
    CHUVA: chuva,
    NEVE: neve,
    CEU: a.hora === "noite" ? "vec3(.05, .07, .13)" : "vec3(.32, .36, .42)",
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vChao; varying vec4 vEspelho; uniform mat4 matriz;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvChao = (modelMatrix * vec4(transformed, 1.)).xyz; vEspelho = matriz * vec4(vChao, 1.);",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vChao; varying vec4 vEspelho; uniform float tempo, reflete; uniform sampler2D reflexo;
        ${COR}
        float poca = 0.; float coberto = 0.;
        // Os anéis das gotas na água.
        vec2 aneis(vec2 p){
          vec2 n = vec2(0.);
          for(int k = 0; k < 2; k++){
            vec2 q = p * (2.6 + float(k) * 1.7) + float(k) * 9.3; vec2 i = floor(q);
            float t = tempo * 1.4 + sorteia(i) * 9.; float v = fract(t);
            vec2 c = i + .3 + .4 * vec2(sorteia(i + floor(t)), sorteia(i.yx + floor(t) + 3.));
            vec2 d = q - c; float r = length(d);
            n += normalize(d + 1e-4) * sin((r - v * .5) * 46.) * smoothstep(.09, 0., abs(r - v * .5)) * (1. - v);
          }
          return n;
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 pc = vChao.xy;
        float longe = length(vViewPosition);
        diffuseColor.rgb = corDaGrama(pc);
        float fino = 1. - smoothstep(12., 46., longe);
        float medio = 1. - smoothstep(50., 130., longe);
        diffuseColor.rgb *= 1. + (nuvem(pc * vec2(9., 23.)) - .5) * .34 * medio + (ruido(pc * vec2(70., 190.)) - .5) * .5 * fino;
        #if CHUVA
          float agua = nuvem(pc * .42 + 3.) * .72 + nuvem(pc * 1.9) * .28;
          poca = smoothstep(.67, .77, agua + .12 * gasto(pc)) * .85;
          diffuseColor.rgb *= mix(.66, .5, poca);
        #endif
        #if NEVE
          float n1 = nuvem(pc * .23 + 11.) * .62 + nuvem(pc * 1.7) * .38;
          float fora = max(abs(pc.x) - 53.2, abs(pc.y) - 34.7);
          coberto = smoothstep(.30, .56, n1 + .30 * smoothstep(-.2, 1.2, fora));
          coberto *= .82 + .18 * smoothstep(.35, .6, nuvem(pc * 5.));
          coberto *= max(smoothstep(.34, .62, ateLinha(pc) + (n1 - .5) * .35), smoothstep(-.1, .5, fora));
          diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.86,.92,.95), vec3(.80,.84,.90) * (.93 + .1 * nuvem(pc * 6.)), coberto);
        #endif`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `float roughnessFactor = .93;
        #if CHUVA
          roughnessFactor = mix(.66, .1, poca);
        #endif
        #if NEVE
          roughnessFactor = mix(.93, .7, coberto);
        #endif`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          // O relevo: tufos de perto, ondulação de longe.
          float e = .02; vec2 f1 = vec2(9., 23.);
          float h0 = nuvem(pc * f1), hx = nuvem((pc + vec2(e, 0.)) * f1), hy = nuvem((pc + vec2(0., e)) * f1);
          vec2 g = vec2(h0 - hx, h0 - hy) / e * .05 * medio;
          #if CHUVA
            g = mix(g * .45, aneis(pc) * .16 * medio, poca);
          #endif
          #if NEVE
            float s0 = nuvem(pc * 1.7), sx = nuvem((pc + vec2(.06, 0.)) * 1.7), sy = nuvem((pc + vec2(0., .06)) * 1.7);
            g = mix(g, vec2(s0 - sx, s0 - sy) / .06 * .22, coberto);
          #endif
          normal = normalize(mat3(viewMatrix) * normalize(vec3(g, 1.)));
        }`,
      )
      .replace(
        "#include <opaque_fragment>",
        `#if CHUVA
        {
          vec2 uvE = vEspelho.xy / vEspelho.w;
          float rasa = pow(1. - clamp(dot(normalize(vViewPosition), normalize(mat3(viewMatrix) * vec3(0., 0., 1.))), 0., 1.), 3.);
          vec2 treme = (vec2(nuvem(pc * vec2(5., 13.)), nuvem(pc * vec2(7., 11.) + 5.)) - .5);
          vec3 nitido = textureLod(reflexo, uvE + aneis(pc) * .006 * medio, 0.6).rgb;
          if (reflete < .5) nitido = CEU;
          vec3 borrado = reflete < .5 ? nitido * .8 : textureLod(reflexo, uvE + treme * vec2(.02, .1), 4.6).rgb;
          outgoingLight = mix(outgoingLight + min(borrado, vec3(.5)) * (.02 + .5 * rasa * smoothstep(.12, .5, rasa)), outgoingLight * .72 + min(nitido, vec3(.8)) * (.16 + .72 * rasa), poca);
        }
        #endif
        #include <opaque_fragment>`,
      );
  };
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(2 * MX, 2 * MY), m);
  chao.receiveShadow = true;
  const grupo = new THREE.Group();
  grupo.add(chao);

  // As lâminas: um tapete que anda com a câmera baixa.
  const LADO = 26;
  const N = 190000;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 0, 1], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  const onde = new Float32Array(N * 4);
  let s0 = 7;
  const r = () => (s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < N * 4; i++) onde[i] = r();
  g.setAttribute("onde", new THREE.InstancedBufferAttribute(onde, 4));
  g.instanceCount = N;
  const ml = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    roughness: chuva ? 0.5 : 0.8,
  });
  ml.envMapIntensity = 0.7;
  ml.defines = { ...ml.defines, CHUVA: chuva, NEVE: neve };
  ml.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nattribute vec4 onde; varying vec3 vBase; varying float vAlto; uniform vec2 centro; uniform float tempo;`,
      )
      .replace(
        "#include <begin_vertex>",
        `vec2 cel = onde.xy * ${LADO}.;
        vec2 b0 = centro + mod(cel - centro, ${LADO}.) - ${(LADO / 2).toFixed(1)};
        float some = 1. - smoothstep(${(LADO * 0.36).toFixed(2)}, ${(LADO * 0.5).toFixed(2)}, length(b0 - centro));
        float alt = (.026 + .026 * onde.z) * some;
        float giro = onde.w * 6.283;
        vec2 dir = vec2(cos(giro), sin(giro));
        vec2 cai = vec2(cos(giro * 7.), sin(giro * 7.)) * .5 + .18 * vec2(sin(tempo * 1.7 + b0.x), 0.);
        vec3 transformed = vec3(b0 + dir * position.x * .0052 * some + cai * alt * position.z, position.z * alt + .001);
        vBase = vec3(b0, 0.); vAlto = position.z;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vBase; varying float vAlto;\n${COR}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        if (ateLinha(vBase.xy) < .055) discard;
        diffuseColor.rgb = corDaGrama(vBase.xy) * mix(.72, 1.4, vAlto);
        #if CHUVA
          diffuseColor.rgb *= .62;
          if (nuvem(vBase.xy * .42 + 3.) * .72 + nuvem(vBase.xy * 1.9) * .28 + .12 * gasto(vBase.xy) > .7) discard;
        #endif
        #if NEVE
          float n1 = nuvem(vBase.xy * .23 + 11.) * .62 + nuvem(vBase.xy * 1.7) * .38;
          float cob = smoothstep(.30, .56, n1) * smoothstep(.34, .62, ateLinha(vBase.xy) + (n1 - .5) * .35);
          if (cob > .6) discard;
        #endif`,
      )
      .replace(
        "#include <normal_fragment_begin>",
        "vec3 normal = normalize(mat3(viewMatrix) * vec3(0., 0., 1.)); vec3 nonPerturbedNormal = normal;",
      );
  };
  const laminas = new THREE.Mesh(g, ml);
  laminas.frustumCulled = false;
  laminas.receiveShadow = true;
  laminas.visible = false;
  grupo.add(laminas);

  const v = new THREE.Vector3();
  return {
    grupo,
    chao,
    reflexo: u.reflexo,
    reflete: u.reflete,
    matriz: u.matriz,
    laminas(quanto) {
      g.instanceCount = Math.round(N * quanto);
    },
    avancar(camera, alvo, t) {
      camera.getWorldDirection(v);
      const h = Math.hypot(v.x, v.y) || 1;
      u.olhar.value.set(v.x / h, v.y / h);
      u.tempo.value = t;
      // As lâminas só valem a pena de perto: a câmera do replay, não a da TV.
      const longe = camera.position.distanceTo(alvo);
      laminas.visible = longe * Math.tan((camera.fov * Math.PI) / 360) < 4.2 && g.instanceCount > 0;
      const k = Math.min(1, 9 / Math.max(1, longe));
      u.centro.value.set(
        alvo.x + (camera.position.x - alvo.x) * k * 0.6,
        alvo.y + (camera.position.y - alvo.y) * k * 0.6,
      );
    },
  };
}
