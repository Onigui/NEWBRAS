/**
 * O provador: um jogador só, no gramado, para o editor de aparência. Usa o mesmo corpo, a mesma luz de
 * fim de tarde e os mesmos movimentos da partida, então o que se vê aqui é o que aparece no jogo.
 */
import * as THREE from "three";
import {
  bracosNaPose,
  comemoracaoDe,
  Corpo,
  PASSO,
  POR_QUADRO,
  type Pose,
} from "@newbras/engine/futebol3d";
import type { IdDaComemoracao } from "@newbras/data";
import { aquecer3D } from "./cena3d";
import { Jogador3D, type Aparencia, type Modelo, type Uniforme } from "./jogador3d";

export type Movimento = "parado" | "correndo" | "comemorando";
export type Olhar = "corpo" | "cabeca" | "bracos" | "pernas";

/** A altura do que se olha e a distância da câmera (m). */
const OLHAR: Record<Olhar, readonly [number, number]> = {
  corpo: [0.97, 4.35],
  cabeca: [1.57, 1.42],
  bracos: [1.2, 2.3],
  pernas: [0.48, 2.5],
};

export interface QuemProva {
  id: string;
  aparencia: Aparencia;
  uniforme: Uniforme;
  numero: number;
  goleiro: boolean;
  /** Em metros. */
  altura: number;
  comemoracao: IdDaComemoracao | undefined;
}

export class Provador {
  movimento: Movimento = "parado";
  olhar: Olhar = "corpo";
  /** Quanto a pessoa girou o jogador (rad). */
  giro = 0.35;
  private readonly r: THREE.WebGLRenderer;
  private readonly cena = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  private modelo: Modelo | null = null;
  private boneco: Jogador3D | null = null;
  private quem: QuemProva | null = null;
  private corpo = new Corpo({ maxima: 7.6, agil: 0.6, altura: 1.8 });
  private readonly pose: Pose = new Float32Array(POR_QUADRO);
  private bracos = 0;
  private sobra = 0;
  private alto: number = OLHAR.corpo[0];
  private longe: number = OLHAR.corpo[1];

  constructor(tela: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.r.toneMappingExposure = 1.12;
    this.camera.up.set(0, 0, 1);
    this.cena.add(new THREE.HemisphereLight("#e6eefb", "#8a9a72", 2.5));
    const sol = new THREE.DirectionalLight("#ffe2b0", 2.5);
    sol.position.set(-3, -4.2, 4.4);
    sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024);
    Object.assign(sol.shadow.camera, { left: -1.6, right: 1.6, top: 2.4, bottom: -1.6 });
    sol.shadow.normalBias = 0.012;
    const frio = new THREE.DirectionalLight("#b4ccff", 1.2);
    frio.position.set(3.6, -2.4, 2.2);
    this.cena.add(sol, frio);
    const grama = new THREE.Mesh(
      new THREE.CircleGeometry(1.7, 48),
      new THREE.MeshStandardMaterial({ color: "#4f8a3a", roughness: 1 }),
    );
    grama.receiveShadow = true;
    this.cena.add(grama);
    this.corpo.alerta = 0;
  }

  /** Baixa o corpo (o mesmo da partida). */
  async preparar(): Promise<void> {
    this.modelo = await aquecer3D();
    if (this.quem) this.vestir(this.quem);
  }

  vestir(quem: QuemProva) {
    const mudou = this.quem?.comemoracao !== quem.comemoracao;
    this.quem = quem;
    if (mudou) this.bracos = 0;
    if (!this.modelo) return;
    this.boneco?.descartar();
    this.boneco = new Jogador3D(this.modelo, quem.uniforme, quem.aparencia, quem);
    this.cena.add(this.boneco.grupo);
  }

  tamanho(largura: number, altura: number) {
    this.r.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.r.setSize(largura, altura, false);
    this.camera.aspect = largura / Math.max(1, altura);
    this.camera.updateProjectionMatrix();
  }

  quadro(dt: number) {
    const { corpo: c, quem, boneco } = this;
    if (!quem || !boneco) return;
    this.sobra += Math.min(dt, 0.1);
    const festa = comemoracaoDe({
      id: quem.id,
      dados: quem.comemoracao ? { aparencia: { comemoracao: quem.comemoracao } } : {},
    });
    while (this.sobra >= PASSO) {
      this.sobra -= PASSO;
      // Corre sem sair do lugar: o corpo anda e volta para o meio.
      c.quer = { x: 0, y: this.movimento === "correndo" ? -5.4 : 0 };
      c.olhar = 0;
      c.andar();
      c.x = c.y = 0;
      const sobe = this.movimento === "comemorando" ? 1 : 0;
      this.bracos += (sobe - this.bracos) * 0.05;
    }
    this.pose.set(c.pose);
    const k = this.bracos;
    if (k > 0.01)
      bracosNaPose(
        this.pose,
        c.rumo,
        c.frente,
        festa.bracos.parado ?? festa.bracos.correndo!,
        k * k * (3 - 2 * k),
      );
    boneco.posar(this.pose, 0, 0, c.rumo + this.giro);
    const [alto, longe] = OLHAR[this.olhar];
    const escala = quem.altura / 1.8;
    const v = 1 - Math.exp(-dt * 7);
    this.alto += (alto * escala - this.alto) * v;
    this.longe += (longe - this.longe) * v;
    // Num quadro estreito, a câmera recua para caber de braços abertos.
    const recuo = this.olhar === "corpo" ? Math.max(1, 0.82 / this.camera.aspect) : 1;
    this.camera.position.set(0, -this.longe * recuo, this.alto + this.longe * 0.1);
    this.camera.lookAt(0, 0, this.alto);
    this.r.render(this.cena, this.camera);
  }

  descartar() {
    this.boneco?.descartar();
    this.r.dispose();
  }
}
