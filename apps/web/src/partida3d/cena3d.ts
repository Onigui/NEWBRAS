/**
 * A cena da partida em 3D: estádio, luz, os 22, a bola e a câmera. Recebe a cada quadro o que o
 * controle da partida ao vivo mostra e põe na tela; quem anima os corpos é o intérprete do motor.
 */
import "@fontsource-variable/big-shoulders-display";
import * as THREE from "three";
import type { GestoTR } from "@newbras/engine";
import { Interprete, RAIO, type Cartao, type LinhasDoImpedimento } from "@newbras/engine/futebol3d";
import { focoDaCamera, seguir, estadoInicial } from "../partida/camera25d";
import { golNoLance } from "../partida/gestos25d";
import type { Instantaneo } from "../partida/usePartidaAoVivo";
import { balancarRede, montarEstadio, vida, type RedeNaTela } from "./estadio3d";
import { carregarModelo, Jogador3D, type Aparencia, type Modelo, type Uniforme } from "./jogador3d";
import { enquadrarPontos, type Ponto3 } from "./escanteio3d";
import { LinhasNoCampo } from "./linhas3d";
import { agora as materia, fosco, LAMPADAS, type Ambiente } from "./materia3d";
import { Luz3D } from "./luz3d";
import { ajustesDe, VIDEO_PADRAO, type Video } from "./video3d";
import { Clima3D, PapelPicado } from "./clima3d";
import type { Gramado } from "./gramado3d";

export interface QuemJoga {
  id: string;
  numero: number;
  goleiro: boolean;
  altura: number;
  aparencia: Aparencia;
  uniforme: Uniforme;
  /** Usa a braçadeira. */
  capitao?: boolean;
}

/** O que a tela manda a cada quadro. */
export interface Quadro3D {
  anterior: Instantaneo;
  atual: Instantaneo;
  fracao: number;
  bola?: readonly [number, number] | undefined;
  altura: number;
  gestos: readonly GestoTR[];
  perigo: boolean;
  camera: "tv" | "alto";
  /** O gol que está na tela (a placa segura o jogo): quem fez, pela vaga em campo. */
  gol: { autor: number; time: readonly number[] } | null;
}

/** Um corpo pronto para pôr na tela. */
export interface CorpoNaTela {
  presente: boolean;
  x: number;
  y: number;
  rumo: number;
  pose: Float32Array;
}

/** Uma câmera posta num lugar (replay, cobrança), em vez da que segue a bola. */
export interface Tomada {
  /** Quando muda, a imagem corta. */
  chave: string;
  olho: readonly [number, number, number];
  alvo: readonly [number, number, number];
  /** O que tem de caber na tela: o olhar e a abertura saem daqui, e não do `alvo`. */
  pontos?: readonly Ponto3[];
  /** Anda macio de um quadro para o outro e, no fim, desliza até a câmera da TV, sem corte. */
  fluida?: boolean;
  /** De quem é a festa (0 é o time da casa). */
  time?: 0 | 1;
  /** Também chega deslizando, de onde a câmera da TV estava. */
  desliza?: boolean;
}

/** Tudo o que a cena desenha num quadro (o campo com a origem no centro). */
export interface CenaPronta {
  corpos: readonly CorpoNaTela[];
  /** O juiz e os dois assistentes, e o cartão que o juiz tem na mão. */
  trio?: readonly CorpoNaTela[];
  cartao?: Cartao | null;
  /** A mão em que cada um do trio leva o que tem (a bandeira troca de mão). */
  maos?: readonly ("direito" | "esquerdo")[];
  bola: { x: number; y: number; z: number };
  /** As linhas do impedimento, no replay: quanto cada uma já foi traçada (0 a 1). */
  linhas?: { l: LinhasDoImpedimento; defesa: number; ataque: number } | null;
  /** Quanto da bola aparece (some e aparece quando é reposta longe). */
  aparece: number;
  velocidade: readonly [number, number];
  /** O chute indo para o gol: o ponto do gol. */
  chute: readonly [number, number] | null;
  perigo: boolean;
  festa: boolean;
  /** Quem a câmera procura depois do gol. */
  autor: CorpoNaTela | null;
  camera: "tv" | "alto" | "campo";
  /** Quanto a câmera da TV chega perto de quem arma o superchute (0 a 1). */
  aproxima?: number;
  /** Os jogadores foram postos em outro lugar: corta a cena. */
  corta: boolean;
  tomada?: Tomada | null;
  /** Quantos segundos do lance passam em cada segundo da tela (menos de 1 no replay lento; negativo: voltou). */
  ritmo?: number;
  /** O anel no chão, embaixo de quem a pessoa controla. */
  marca?: { x: number; y: number } | null;
  /** A seta no chão, para onde a pessoa vai bater (o rumo em radianos, no campo). */
  mira?: { x: number; y: number; rumo: number } | null;
  /** A tela apagada (0 a 1), quando quem manda a cena cuida disso. */
  preto?: number;
}

let modelo: Promise<Modelo> | null = null;
/** Começa a baixar o corpo dos jogadores antes de a partida abrir. */
export function aquecer3D(): Promise<Modelo> {
  modelo ??= carregarModelo(import.meta.env.BASE_URL).catch((e: unknown) => {
    modelo = null;
    throw e;
  });
  return modelo;
}

function fazerBola(): THREE.Mesh {
  const g = new THREE.IcosahedronGeometry(RAIO * 1.25, 2);
  const pos = g.getAttribute("position");
  const cor = new Float32Array(pos.count * 3).fill(0.96);
  const gomos = new THREE.IcosahedronGeometry(1, 0).getAttribute("position");
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    v.set(0, 0, 0);
    for (let k = 0; k < 3; k++) v.add(w.fromBufferAttribute(pos, i + k));
    v.normalize();
    let perto = 0;
    for (let k = 0; k < gomos.count; k++)
      perto = Math.max(perto, v.dot(w.fromBufferAttribute(gomos, k).normalize()));
    if (perto > 0.965) cor.fill(0.03, i * 3, i * 3 + 9);
  }
  g.setAttribute("color", new THREE.BufferAttribute(cor, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    new THREE.MeshLambertMaterial({ vertexColors: true, emissive: "#3a3a3a" }),
  );
  m.castShadow = true;
  return m;
}

/** Sem ambiente (a cena antiga), do mais bonito ao mais leve: resolução da tela, da sombra e quanto da torcida aparece. */
const QUALIDADES = [
  { pixels: 2, sombra: 4096 },
  { pixels: 1.25, sombra: 2048 },
  { pixels: 0.9, sombra: 1024 },
  { pixels: 0.7, sombra: 0 },
] as const;

const pessoa = (pele: string, cabelo: string, corte: Aparencia["corte"]): Aparencia => ({
  pele,
  cabelo,
  corte,
  chuteira: "#17181b",
});
const APARENCIA_DO_TRIO = [
  pessoa("#c98d63", "#20160f", "curto"),
  pessoa("#7a4a2c", "#15100c", "careca"),
  pessoa("#e2b08a", "#5a3a20", "curto"),
];

/** Um pouco maior que o de verdade, para se ver da arquibancada. */
function fazerCartao(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 0.21), new THREE.MeshBasicMaterial());
  m.position.set(0, 0, -0.4);
  m.visible = false;
  return m;
}

/** A bandeira do assistente, na ponta do braço. */
function fazerBandeira(xadrez: boolean): THREE.Group {
  const g = new THREE.Group();
  const cabo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.55),
    new THREE.MeshLambertMaterial({ color: "#efece2" }),
  );
  cabo.rotation.x = Math.PI / 2;
  cabo.position.z = -0.5;
  g.add(cabo);
  const metades = xadrez ? ["#ffd21f", "#e3472b"] : ["#e3472b", "#ffd21f"];
  // De quina para o corpo: de qualquer câmera dá para ver o pano.
  const pano = new THREE.Group();
  pano.rotation.z = Math.PI / 4;
  pano.name = "pano";
  metades.forEach((color, k) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.19, 0.34),
      new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }),
    );
    m.rotation.x = Math.PI / 2;
    m.position.set(0.1 + 0.19 * k, 0, -0.62);
    pano.add(m);
  });
  g.add(pano);
  // Gira em volta da mão, e não do cotovelo.
  g.position.z = 0.29;
  const naMao = new THREE.Group();
  naMao.position.z = -0.29;
  naMao.add(g);
  return naMao;
}

/**
 * De braço caído, a bandeira vai enrolada, apontando para o chão ao lado da perna; no sinal, ela abre e
 * segue o braço. Sem isso ela parece colada na mão.
 */
function segurarBandeira(bandeira: THREE.Object3D) {
  const osso = bandeira.parent;
  if (!osso) return;
  osso.updateWorldMatrix(true, false);
  // O braço aponta para -z do osso: 1 é para cima, -1 é para o chão.
  const sobe = -osso.matrixWorld.elements[10]!;
  const aberta = Math.min(1, Math.max(0, (sobe + 0.55) / 0.5));
  bandeira.rotation.x = -0.5 * (1 - aberta);
  const pano = bandeira.getObjectByName("pano");
  if (pano) pano.scale.set(0.16 + 0.84 * aberta, 0.16 + 0.84 * aberta, 1);
}

export class Cena3D {
  private readonly r: THREE.WebGLRenderer;
  private readonly cena = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(24, 16 / 9, 1, 320);
  private readonly sol = new THREE.DirectionalLight("#ffe3bb", 3.1);
  private readonly bola = fazerBola();
  private readonly redes: RedeNaTela[];
  /** A arquibancada do lado da câmera da TV: some quando a câmera está atrás dela. */
  private readonly perto: THREE.Group;
  private readonly gramado: Gramado | null;
  private readonly luz: Luz3D | null = null;
  private readonly clima: Clima3D | null = null;
  private readonly papel: PapelPicado | null = null;
  private altura = 720;
  /** Só para as imagens de teste: uma câmera posta à mão. */
  livre: {
    olho: [number, number, number];
    alvo: [number, number, number];
    fov: number;
    foco?: boolean;
  } | null = null;
  private bonecos: (Jogador3D | null)[] = [];
  private quem: (string | null)[] = [];
  private interprete: Interprete | null = null;
  private corpos: Modelo | null = null;
  private trio: Jogador3D[] = [];
  private naMaoDoTrio: { coisa: THREE.Object3D; mao: "direito" | "esquerdo" }[] = [];
  private readonly cartao = fazerCartao();
  private readonly linhas = new LinhasNoCampo();
  private readonly seta = new THREE.Mesh(
    new THREE.ShapeGeometry(
      new THREE.Shape(
        [
          [1, -0.1],
          [4.4, -0.16],
          [4.4, -0.5],
          [5.6, 0],
          [4.4, 0.5],
          [4.4, 0.16],
          [1, 0.1],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
      ),
    ),
    new THREE.MeshBasicMaterial({
      color: "#ffd21f",
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  /** O anel de quem está na mão da pessoa. */
  private readonly anel = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.66, 40),
    new THREE.MeshBasicMaterial({
      color: "#ffd21f",
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  private estado = estadoInicial();
  private antes = 0;
  private tr = -1;
  private qualidade: number;
  private lentos = 0;
  private medidos = 0;
  private descartada = false;
  private readonly semInterprete: boolean;
  private readonly antesDaBola = new THREE.Vector3();
  private noGol = 0;
  private cortes = 0;
  private mostrou = false;
  private antesDaCamera = true;
  /** O escuro do corte de cena, de 1 a 0 (a tela põe por cima). */
  corte = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly cores: { casa: readonly [string, string]; fora: readonly [string, string] },
    {
      leve = false,
      filme = false,
      semInterprete = false,
      ambiente = null,
    }: {
      leve?: boolean;
      filme?: boolean;
      semInterprete?: boolean;
      ambiente?: Ambiente | null;
    } = {},
  ) {
    this.semInterprete = semInterprete;
    materia.ambiente = ambiente;
    this.r = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: filme,
    });
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.qualidade = leve ? (ambiente ? 2 : 1) : 0;
    if (ambiente) this.luz = new Luz3D(this.r, this.cena, ambiente);
    else {
      this.cena.background = this.ceu();
      // Sol dourado de um lado e sombra azulada do outro.
      this.cena.add(new THREE.HemisphereLight("#d3e0ff", "#a39e86", 2));
    }
    const { sol } = this;
    sol.castShadow = !ambiente;
    Object.assign(sol.shadow.camera, {
      left: -40,
      right: 40,
      top: 34,
      bottom: -34,
      near: 1,
      far: 150,
    });
    sol.shadow.normalBias = 0.03;
    sol.shadow.bias = -0.0004;
    if (!ambiente) this.cena.add(sol, sol.target);
    this.cena.add(this.bola, this.linhas.grupo, this.anel, this.seta);
    this.seta.visible = false;
    this.seta.renderOrder = 2;
    this.anel.visible = false;
    this.anel.renderOrder = 2;
    // Na neve, a bola laranja.
    if (ambiente?.tempo === "neve")
      this.bola.material = fosco("#ff7a1c", { vertexColors: true, rugoso: 0.4 });
    else if (ambiente) this.bola.material = fosco("#ffffff", { vertexColors: true, rugoso: 0.35 });
    const estadio = montarEstadio(this.cena, {
      mandante: cores.casa,
      visitante: cores.fora,
      densidade: leve && !ambiente ? 0.55 : 1,
    });
    this.redes = estadio.redes;
    this.perto = estadio.perto;
    this.gramado = estadio.gramado;
    this.encher = estadio.encher;
    if (ambiente && this.gramado) this.clima = new Clima3D(this.cena, ambiente, this.gramado);
    if (ambiente) {
      this.papel = new PapelPicado(ambiente.hora === "noite");
      this.cena.add(this.papel.malha);
    }
    this.camera.up.set(0, 0, 1);
    this.camera.layers.enable(LAMPADAS);
    this.aplicarQualidade();
    void aquecer3D().then((m) => (this.corpos = m));
  }

  get pronta(): boolean {
    return this.corpos !== null;
  }

  private ceu(): THREE.Texture {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    const x = c.getContext("2d")!;
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#7fa4c8");
    g.addColorStop(0.6, "#f0d3a4");
    g.addColorStop(1, "#f3b87c");
    x.fillStyle = g;
    x.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /** As opções de vídeo da pessoa. */
  porVideo(v: Video) {
    this.video = v;
    this.aplicarQualidade();
    const { x, y } = this.r.getSize(new THREE.Vector2());
    this.tamanho(x, y);
  }
  private video: Video = VIDEO_PADRAO;
  private encher: ((quanto: number) => void) | null = null;

  private aplicarQualidade() {
    if (this.luz) {
      const a = ajustesDe(this.video, this.qualidade);
      // Tela de celular tem pontos demais: o dobro já basta.
      this.r.setPixelRatio((Math.min(2, window.devicePixelRatio || 1) * a.resolucao) / 100);
      this.luz.sombrear(a.sombras);
      this.luz.acabamento.efeitos = a.efeitos;
      this.luz.acabamento.alisar(a.efeitos > 0 ? 4 : 2);
      this.clima?.refletirEm(a.reflexos);
      this.gramado?.laminas([0, 0.45, 1][a.grama]!);
      this.encher?.([0.45, 0.75, 1][a.torcida]!);
      return;
    }
    const q = QUALIDADES[this.qualidade]!;
    this.r.setPixelRatio(
      Math.min(q.pixels, window.devicePixelRatio || 1) * (q.pixels < 1 ? q.pixels : 1),
    );
    const { sol } = this;
    sol.castShadow = q.sombra > 0;
    if (q.sombra) sol.shadow.mapSize.set(q.sombra, q.sombra);
    sol.shadow.map?.dispose();
    sol.shadow.map = null;
  }

  tamanho(w: number, h: number) {
    if (!w || !h) return;
    this.r.setSize(w, h, false);
    const p = this.r.getDrawingBufferSize(new THREE.Vector2());
    this.altura = p.y;
    this.luz?.acabamento.tamanho(p.x, p.y);
    this.camera.aspect = w / h;
    // Na tela em pé o campo precisa caber na largura.
    this.aberturaDaTv = w / h < 1.2 ? 34 : 24;
    this.abrir(this.aberturaDaTv);
    this.camera.updateProjectionMatrix();
  }
  private aberturaDaTv = 24;

  private abrir(graus: number) {
    if (Math.abs(this.camera.fov - graus) < 0.01) return;
    this.camera.fov = graus;
    this.camera.updateProjectionMatrix();
  }

  /** O juiz (com o cartão no bolso) e os assistentes (com a bandeira), na cor que não confunde. */
  escalarTrio(uniforme: Uniforme) {
    if (!this.corpos || this.trio.length) return;
    this.trio = [0, 1, 2].map((k) => {
      const b = new Jogador3D(this.corpos!, uniforme, APARENCIA_DO_TRIO[k]!, {
        numero: 0,
        goleiro: false,
        altura: 1.8,
      });
      const coisa = k ? fazerBandeira(k === 2) : this.cartao;
      this.naMaoDoTrio[k] = { coisa, mao: "direito" };
      b.segurar(coisa);
      this.cena.add(b.grupo);
      return b;
    });
  }

  /** Quem está em campo, na ordem das vagas (troca e expulsão mudam só quem mudou). */
  escalar(lista: readonly (QuemJoga | null)[]) {
    if (!this.corpos) return;
    if (
      !this.semInterprete &&
      (!this.interprete || this.interprete.atores.length !== lista.length)
    ) {
      this.interprete = new Interprete(lista.length, {
        altura: (i) => lista[i]?.altura ?? 1.8,
        goleiro: (i) => lista[i]?.goleiro ?? false,
      });
      this.tr = -1;
    }
    lista.forEach((j, i) => {
      const chave = j ? `${j.id}|${j.uniforme.camisa}|${j.capitao ? "c" : ""}` : null;
      if (this.quem[i] === chave && this.bonecos.length > i) return;
      this.bonecos[i]?.descartar();
      this.quem[i] = chave;
      this.bonecos[i] = null;
      if (!j) return;
      const b = new Jogador3D(this.corpos!, j.uniforme, j.aparencia, {
        numero: j.numero,
        goleiro: j.goleiro,
        altura: j.altura,
        ...(j.capitao && { capitao: true }),
      });
      const ator = this.interprete?.atores[i];
      if (ator) ator.corpo.fisico.altura = j.altura;
      this.cena.add(b.grupo);
      this.bonecos[i] = b;
    });
  }

  /** Onde um ponto do campo aparece na tela (0 a 1), ou null fora dela. */
  naTela(x: number, y: number, z: number): [number, number] | null {
    const v = new THREE.Vector3(x - 52.5, y - 34, z).project(this.camera);
    return v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1
      ? null
      : [(v.x + 1) / 2, (1 - v.y) / 2];
  }

  desenhar(q: Quadro3D, agora: number) {
    if (this.descartada || !this.interprete) return;
    const dt = this.antes ? Math.min(0.1, (agora - this.antes) / 1000) : 0.016;
    this.antes = agora;
    const { anterior: a, atual: b, fracao: f } = q;
    const ta = a.tr ?? 0;
    const tr = ta + ((b.tr ?? ta) - ta) * f;
    const entre = (p: number, r: number, salto: number) =>
      Number.isNaN(p) || Math.abs(r - p) > salto ? r : p + (r - p) * f;
    const it = this.interprete;
    const bx = q.bola?.[0] ?? entre(a.bola[0], b.bola[0], 10);
    const by = q.bola?.[1] ?? entre(a.bola[1], b.bola[1], 10);
    if (tr !== this.tr) {
      it.avancar(
        tr,
        {
          posicoes: b.posicoes.map((p, i) => entre(a.posicoes[i] ?? NaN, p, 2.5)),
          dono: b.dono,
          ...(b.maos ? { maos: true } : {}),
        },
        { x: bx, y: by, z: q.altura },
        q.gestos,
      );
      this.tr = tr;
      this.noGol = 0;
    } else {
      it.respirar(dt, q.gol);
      if (q.gol) this.noGol += dt;
    }
    // Alguém foi posto em outro lugar (a saída depois do gol, o cobrador que vem de longe): corta a cena.
    const corta = it.cortes !== this.cortes;
    this.cortes = it.cortes;
    const passo = Math.max(0.03, (b.tr ?? 0) - (a.tr ?? 0));
    const [dx, dy] = [b.bola[0] - a.bola[0], b.bola[1] - a.bola[1]];
    const ponto = golNoLance(q.gestos, tr);
    const naTela = it.atores.map((at): CorpoNaTela => {
      const { x, y, rumo, pose } = at.corpo;
      return { presente: at.presente, x, y, rumo, pose };
    });
    // Depois do gol, a câmera chega em quem marcou.
    const autor = q.gol && this.noGol > 0.7 ? naTela[q.gol.autor] : null;
    this.some = Number.isNaN(bx);
    this.pintar(
      {
        corpos: naTela,
        bola: it.bola,
        aparece: it.aparece,
        velocidade: Math.hypot(dx, dy) > 7 ? [0, 0] : [dx / passo, dy / passo],
        chute: ponto && [ponto[0] - 52.5, ponto[1] - 34],
        perigo: q.perigo,
        festa: !!q.gol,
        autor: autor?.presente ? autor : null,
        camera: q.camera,
        corta,
      },
      dt,
      this.some ? null : [bx, by],
    );
  }
  private some = false;
  private tomadaAtual = "";
  private readonly alvo = new THREE.Vector3();
  private readonly rascunho = new THREE.Vector3();
  /** A câmera de agora anda macio (a do escanteio), e a passagem dela para a da TV (1 a 0). */
  private fluida = false;
  private volta = 0;
  private abria = 24;
  private readonly deOnde = new THREE.Vector3();
  private readonly olhava = new THREE.Vector3();

  /** Põe um quadro pronto na tela. `noMotor`: onde a câmera procura a bola (0 a 105 por 0 a 68). */
  pintar(q: CenaPronta, dt: number, noMotor?: [number, number] | null) {
    if (this.descartada || !this.corpos) return;
    q.corpos.forEach((c, i) => {
      const boneco = this.bonecos[i];
      if (!boneco) return;
      // Quem passa colado na lente do replay não tapa o lance.
      const olho = q.tomada?.chave.startsWith("replay") ? q.tomada.olho : null;
      const naLente = !!olho && Math.hypot(c.x - olho[0], c.y - olho[1]) < 3.6;
      boneco.grupo.visible = c.presente && !naLente;
      if (c.presente) boneco.posar(c.pose, c.x, c.y, c.rumo);
    });
    this.trio.forEach((b, k) => {
      const c = q.trio?.[k];
      b.grupo.visible = !!c?.presente;
      if (c?.presente) b.posar(c.pose, c.x, c.y, c.rumo);
      const tem = this.naMaoDoTrio[k];
      const mao = q.maos?.[k] ?? "direito";
      if (tem && tem.mao !== mao) b.segurar(tem.coisa, (tem.mao = mao));
      if (k && tem && c?.presente) segurarBandeira(tem.coisa);
    });
    this.cartao.visible = !!q.cartao;
    if (q.cartao)
      (this.cartao.material as THREE.MeshBasicMaterial).color.set(
        q.cartao === "amarelo" ? "#ffd21f" : "#e3202b",
      );
    this.linhas.mostrar(q.linhas ?? null);
    this.seta.visible = !!q.mira;
    if (q.mira) {
      this.seta.position.set(q.mira.x, q.mira.y, 0.05);
      this.seta.scale.setScalar(1.8);
      this.seta.rotation.z = Math.atan2(-Math.cos(q.mira.rumo), Math.sin(q.mira.rumo));
    }
    this.anel.visible = !!q.marca;
    if (q.marca) this.anel.position.set(q.marca.x, q.marca.y, 0.04);
    if (q.corta && this.mostrou) {
      this.corte = 1;
      this.estado = estadoInicial();
      this.antesDaCamera = false;
    }
    this.mostrou = true;
    this.corte = q.preto ?? Math.max(0, this.corte - dt / 0.4);
    this.bola.scale.setScalar(Math.max(0.001, q.aparece));
    this.porBola(q.bola, noMotor === null);
    // No replay o pano anda no tempo do lance, devagar junto com a bola; voltou a fita, ele se solta.
    const ritmo = q.ritmo ?? 1;
    const rebobinou = ritmo < 0 || ritmo > 3;
    for (const r of this.redes)
      balancarRede(r, q.bola, rebobinou ? 0 : dt * ritmo, q.corta || rebobinou);
    vida.t.value += dt;
    const festa = q.festa ? 1 : q.perigo ? 0.4 : 0.16;
    vida.festa.value += (festa - vida.festa.value) * (1 - Math.exp(-dt * 3));
    this.enquadrar(q, noMotor ?? [q.bola.x + 52.5, q.bola.y + 34], dt);
    this.perto.visible = this.camera.position.y > -36.5;
    this.focar(q, dt);
    this.desenharTudo(dt);
    this.medir(dt);
  }

  /** Onde está o que a câmera mostra: a sombra, a grama e o foco vão com ele. */
  private readonly lance = new THREE.Vector3();

  /** De perto (o replay e a festa), o fundo sai de foco; no replay, quem corre deixa um rastro leve. */
  private focar(q: CenaPronta, dt: number) {
    const a = this.luz?.acabamento;
    // Numa câmera posta, o que interessa é o último ponto dela (quem comemora, a bola da cobrança).
    const ponto = q.tomada?.pontos?.at(-1);
    if (ponto) this.lance.set(...ponto);
    else this.lance.copy(this.alvo);
    this.soltarPapel(q, dt);
    if (!a) return;
    const replay = !!q.tomada?.chave.startsWith("replay") && !q.linhas;
    const festa = q.tomada?.chave.startsWith("festa") ?? false;
    const p = replay ? this.bola.position : this.lance;
    const longe = this.camera.position.distanceTo(p);
    a.foco = (replay || festa) && longe < 48 ? longe : 0;
    a.rastro = replay ? 0.35 : 0;
  }

  /** No gol, o papel picado cai na comemoração; some quando a câmera vai embora. */
  private soltarPapel(q: CenaPronta, dt: number) {
    const { papel } = this;
    if (!papel) return;
    const festa = q.tomada?.chave.startsWith("festa") ?? false;
    if (festa && !papel.malha.visible) {
      const dono = q.tomada!.time === 1 ? this.cores.fora : this.cores.casa;
      papel.soltar(dono);
    }
    if (!festa) papel.malha.visible = false;
    papel.avancar(dt, this.lance);
  }

  private desenharTudo(dt: number) {
    const { luz, r, cena, camera: c, livre } = this;
    if (livre) {
      c.position.set(...livre.olho);
      this.alvo.set(...livre.alvo);
      this.abrir(livre.fov);
      c.lookAt(this.alvo);
      this.lance.copy(this.alvo);
      this.perto.visible = c.position.y > -36.5;
      this.sol.target.position.set(this.alvo.x, this.alvo.y, 0);
      this.sol.position.set(this.alvo.x - 46, this.alvo.y - 34, 36);
    }
    if (!luz) {
      r.render(cena, c);
      return;
    }
    c.updateMatrixWorld();
    const t = vida.t.value;
    const { x, y } = this.lance;
    const longe = c.position.distanceTo(this.lance);
    const abre = Math.min(40, Math.max(11, longe * Math.tan((c.fov * Math.PI) / 360) * 2.6));
    luz.seguir(x, y, abre);
    this.gramado?.avancar(c, this.lance, t);
    this.clima?.avancar(c, this.lance, t, this.altura);
    this.clima?.refletir(r, cena, c);
    if (livre) luz.acabamento.foco = livre.foco ? longe : 0;
    luz.acabamento.pintar(r, cena, c, dt);
  }

  private porBola(p: { x: number; y: number; z: number }, some: boolean) {
    this.bola.visible = !some;
    if (some) return;
    this.bola.position.set(p.x, p.y, Math.max(p.z, RAIO * 1.25));
    const dx = p.x - this.antesDaBola.x;
    const dy = p.y - this.antesDaBola.y;
    const h = Math.hypot(dx, dy);
    if (h > 0.001 && h < 3)
      this.bola.quaternion.premultiply(
        new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(-dy / h, dx / h, 0),
          Math.min(0.9, h / RAIO),
        ),
      );
    this.antesDaBola.set(p.x, p.y, p.z);
  }

  private enquadrar(q: CenaPronta, bola: [number, number], dt: number) {
    const chave = q.tomada?.chave ?? "";
    if (chave !== this.tomadaAtual) {
      // Saiu de uma câmera que anda para a da TV: desliza até ela. O resto corta.
      this.volta = !chave && this.fluida && q.camera === "tv" ? 1 : 0;
      this.deOnde.copy(this.camera.position);
      this.olhava.copy(this.alvo);
      this.abria = this.camera.fov;
      this.tomadaAtual = chave;
      this.antesDaCamera = false;
      this.fluida = !!q.tomada?.desliza;
      if (q.tomada && !q.tomada.desliza) this.alvo.set(...q.tomada.alvo);
    }
    if (q.tomada?.pontos) {
      const { olho, pontos } = q.tomada;
      const { alvo, abertura } = enquadrarPontos(olho, pontos, this.camera.aspect);
      const k = this.fluida ? 1 - Math.exp(-dt * 6) : 1;
      this.fluida = !!q.tomada.fluida;
      this.camera.position.lerp(this.rascunho.set(...olho), k);
      this.alvo.lerp(this.rascunho.set(...alvo), k);
      this.abrir(this.camera.fov + (abertura - this.camera.fov) * k);
      this.camera.lookAt(this.alvo);
      const [x, y] = pontos.at(-1)!;
      this.sol.target.position.set(x, y, 0);
      this.sol.position.set(x - 46, y - 34, 36);
      return;
    }
    if (!this.volta) this.abrir(this.aberturaDaTv * (1 - 0.24 * (q.aproxima ?? 0)));
    if (q.tomada) {
      const { olho, alvo } = q.tomada;
      const k = 1 - Math.exp(-dt * 9);
      this.alvo.lerp(this.rascunho.set(...alvo), k);
      this.camera.position.set(...olho);
      this.camera.lookAt(this.alvo);
      this.sol.target.position.set(this.alvo.x, this.alvo.y, 0);
      this.sol.position.set(this.alvo.x - 46, this.alvo.y - 34, 36);
      return;
    }
    const gol: [number, number] | null = q.chute && [q.chute[0] + 52.5, q.chute[1] + 34];
    let foco = focoDaCamera(bola, q.velocidade, gol);
    let zoom: number | undefined;
    if (q.autor) {
      foco = [q.autor.x + 52.5, q.autor.y + 34];
      zoom = 3;
    }
    if (!this.antesDaCamera) {
      // Depois do corte, a câmera já está no lance.
      this.antesDaCamera = true;
      for (let k = 0; k < 60; k++)
        this.estado = seguir(this.estado, foco, q.perigo, 60, zoom, gol !== null);
    }
    this.estado = seguir(this.estado, foco, q.perigo, dt * 1000, zoom, gol !== null);
    const e = this.estado;
    const cx = Math.min(43, Math.max(-43, e.cx - 52.5));
    const cy = Math.min(23, Math.max(-24, (e.cy - 34) * 0.8));
    const alto = q.camera === "alto";
    const d = (alto ? 92 : 64) / e.zoom;
    const inclina = alto ? 1.02 : 0.4 - 0.05 * Math.max(0, e.zoom - 1.65);
    const c = this.camera;
    if (q.camera === "campo") {
      // O campo inteiro, parado, para ver o desenho dos times.
      const abre = Math.tan((c.fov * Math.PI) / 360);
      const longe = Math.max(56 / (abre * c.aspect), 38 / abre);
      c.position.set(0, -Math.cos(1.2) * longe - 1, Math.sin(1.2) * longe);
      c.lookAt(0, -1, 0);
      this.sol.target.position.set(0, 0, 0);
      this.sol.position.set(-46, -34, 36);
      return;
    }
    c.position.set(cx, cy - Math.cos(inclina) * d, Math.sin(inclina) * d);
    this.rascunho.set(cx, cy, 0.5);
    if (this.volta > 0) {
      this.volta = Math.max(0, this.volta - dt / 1.1);
      const k = this.volta * this.volta * (3 - 2 * this.volta);
      c.position.lerp(this.deOnde, k);
      this.rascunho.lerp(this.olhava, k);
      this.abrir(this.aberturaDaTv + (this.abria - this.aberturaDaTv) * k);
    }
    c.lookAt(this.rascunho);
    this.alvo.copy(this.rascunho);
    this.sol.target.position.set(cx, cy + 3, 0);
    this.sol.position.set(cx - 46, cy - 34, 36);
  }

  /** Aparelho que não dá conta: no automático, baixa a qualidade um degrau por vez. */
  private medir(dt: number) {
    if (dt >= 0.099 || (this.luz && this.video.nivel !== "auto")) return;
    this.medidos++;
    // Com o limite em 30 quadros, 33 ms é o normal.
    if (dt > (this.video.limite === 30 ? 0.045 : 0.029)) this.lentos++;
    if (this.medidos < 90) return;
    if (this.lentos > 45 && this.qualidade < QUALIDADES.length - 1) {
      this.qualidade++;
      const { x, y } = this.r.getSize(new THREE.Vector2());
      this.aplicarQualidade();
      this.tamanho(x, y);
    }
    this.medidos = this.lentos = 0;
  }

  descartar() {
    this.descartada = true;
    for (const b of this.bonecos) b?.descartar();
    this.cena.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments)) return;
      (o.geometry as THREE.BufferGeometry).dispose();
      for (const m of [o.material].flat() as THREE.Material[]) {
        (m as THREE.MeshLambertMaterial).map?.dispose();
        m.dispose();
      }
    });
    this.luz?.descartar();
    this.clima?.descartar();
    this.r.dispose();
  }
}
