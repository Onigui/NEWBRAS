/**
 * Do que as coisas são feitas. Sem ambiente, o material simples de sempre (aparelho fraco). Com ele, cada
 * superfície tem a sua rugosidade, a pele deixa a luz passar na beirada e a neve pousa no que olha para cima.
 */
import * as THREE from "three";

export interface Ambiente {
  hora: "dia" | "tarde" | "noite";
  tempo: "limpo" | "chuva" | "neve" | "neblina";
}

/** O que a partida de agora tem (a cena escolhe antes de montar o estádio). */
export const agora: { ambiente: Ambiente | null } = { ambiente: null };
/** As lâmpadas ficam nesta camada: a câmera vê, o reflexo do campo molhado não (viravam manchas de luz). */
export const LAMPADAS = 1;
const molhado = () => agora.ambiente?.tempo === "chuva";
const nevando = () => agora.ambiente?.tempo === "neve";

type Extra = THREE.MeshLambertMaterialParameters & { rugoso?: number; neve?: boolean };

/** Uma superfície lisa ou áspera (`rugoso`: 0 é espelho, 1 é pano). */
export function fosco(cor: THREE.ColorRepresentation, extra: Extra = {}): THREE.Material {
  const { rugoso = 0.92, neve = false, ...resto } = extra;
  if (!agora.ambiente) return new THREE.MeshLambertMaterial({ color: cor, ...resto });
  const m = new THREE.MeshStandardMaterial({
    color: cor,
    ...resto,
    roughness: molhado() ? rugoso * 0.45 : rugoso,
    metalness: 0,
  });
  if (neve && nevando()) pousarNeve(m);
  return m;
}

/** Soma um pedaço ao que já mexe no material antes de compilar. */
export function emendar(
  m: THREE.Material,
  chave: string,
  f: (s: THREE.WebGLProgramParametersWithUniforms) => void,
) {
  const antes = m.onBeforeCompile;
  const chaveAntes = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    antes.call(m, s, r);
    f(s);
  };
  m.customProgramCacheKey = () => `${chaveAntes}|${chave}`;
}

export const RUIDO = `
  float sorteia(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(sorteia(i), sorteia(i+vec2(1,0)), f.x), mix(sorteia(i+vec2(0,1)), sorteia(i+vec2(1,1)), f.x), f.y); }
  float nuvem(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 4; i++){ s += a * ruido(p); p = p * 2.03 + 17.1; a *= .5; } return s / .9375; }
`;

function pousarNeve(m: THREE.Material) {
  emendar(m, "neve", (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vChao; varying float vCima;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvChao = (modelMatrix * vec4(transformed, 1.)).xyz; vCima = normalize(mat3(modelMatrix) * normal).z;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vChao; varying float vCima;\n${RUIDO}`,
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86,.89,.94), smoothstep(.5,.8,vCima) * smoothstep(.25,.5,nuvem(vChao.xy*.7)));",
      );
  });
}

/** O material do corpo: brilho e pele vêm de cada ponto (`toque`: rugosidade e quanto é pele). */
export function materialDoCorpo(extra: THREE.MeshLambertMaterialParameters = {}): THREE.Material {
  const base = { vertexColors: true, side: THREE.DoubleSide, ...extra } as const;
  if (!agora.ambiente) return new THREE.MeshLambertMaterial(base);
  const m = new THREE.MeshStandardMaterial({ ...base, roughness: 1, metalness: 0 });
  const agua = molhado() ? "0.72" : "1.0";
  emendar(m, `corpo${agua}`, (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 toque; varying vec2 vToque;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvToque = toque;");
    // A luz atravessa um pouco a pele: na passagem para a sombra, ela fica avermelhada.
    const luz = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      "vec3 irradiance = dotNL * directLight.color;",
      `float cru = dot( geometryNormal, directLight.direction );
       vec3 passa = clamp( ( cru + vec3(.42,.16,.09) ) / ( 1. + vec3(.42,.16,.09) ), 0., 1. );
       vec3 irradiance = mix( vec3(dotNL), passa, vToque.y ) * directLight.color;`,
    );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vToque;")
      .replace("#include <lights_physical_pars_fragment>", luz)
      .replace(
        "#include <roughnessmap_fragment>",
        `float roughnessFactor = roughness * clamp(vToque.x, .25, 1.) * ${agua};`,
      )
      .replace(
        "#include <opaque_fragment>",
        "outgoingLight = min(outgoingLight, vec3(1.25));\n#include <opaque_fragment>",
      );
  });
  return m;
}
/** Rugosidade e pele, na ordem das cores do corpo: camisa, pele, calção, meias, chuteira, mangas, punhos, cabelo, faixa. */
export const TOQUE: readonly (readonly [number, number])[] = [
  [0.82, 0],
  [0.52, 1],
  [0.8, 0],
  [0.92, 0],
  [0.3, 0],
  [0.82, 0],
  [0.82, 0],
  [0.6, 0],
  [0.8, 0],
  // A lente dos óculos.
  [0.2, 0],
];
