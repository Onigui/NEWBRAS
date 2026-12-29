/**
 * As linhas do impedimento no replay, como no VAR: a azul passa por quem dá condição, a vermelha pela
 * parte do corpo mais adiantada do atacante, e o lado impedido escurece. Cada linha desce do ponto do
 * corpo até o chão.
 */
import * as THREE from "three";
import { LATERAL, LINHA, type LinhasDoImpedimento } from "@newbras/engine/futebol3d";

const AZUL = "#3fa9ff";
const VERMELHO = "#ff4238";
/** A largura de cada linha no chão (m). */
const GROSSA = 0.075;
const CHAO = 0.035;

const material = (cor: string, opacity: number) =>
  new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity, depthWrite: false });

/** Uma linha: o risco no chão, de lado a lado, e o fio que desce do corpo. */
class Linha {
  readonly grupo = new THREE.Group();
  private readonly risco: THREE.Mesh;
  private readonly fio: THREE.Mesh;
  constructor(cor: string) {
    this.risco = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material(cor, 0.95));
    this.fio = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 1), material(cor, 0.9));
    this.grupo.add(this.risco, this.fio);
  }
  /** `k` (0 a 1): quanto já foi traçada, a partir do jogador. */
  por(p: { x: number; y: number; z: number }, k: number) {
    this.grupo.visible = k > 0;
    if (k <= 0) return;
    const a = p.y + (-LATERAL - p.y) * k;
    const b = p.y + (LATERAL - p.y) * k;
    this.risco.scale.set(GROSSA, b - a, 1);
    this.risco.position.set(p.x, (a + b) / 2, CHAO);
    const alto = Math.max(0.01, p.z);
    this.fio.scale.z = alto;
    this.fio.position.set(p.x, p.y, alto / 2);
  }
}

export class LinhasNoCampo {
  readonly grupo = new THREE.Group();
  private readonly defesa = new Linha(AZUL);
  private readonly ataque = new Linha(VERMELHO);
  private readonly sombra = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    material("#06101c", 0.34),
  );

  constructor() {
    this.grupo.add(this.sombra, this.defesa.grupo, this.ataque.grupo);
    // Por cima do gramado e das marcas, sem brigar com elas.
    this.sombra.renderOrder = 1;
    for (const l of [this.defesa, this.ataque]) l.grupo.traverse((o) => (o.renderOrder = 2));
    this.grupo.visible = false;
  }

  mostrar(q: { l: LinhasDoImpedimento; defesa: number; ataque: number } | null) {
    this.grupo.visible = !!q && q.defesa > 0;
    if (!q) return;
    const { l, defesa, ataque } = q;
    this.defesa.por(l.defensor.p, defesa);
    this.ataque.por(l.atacante.p, ataque);
    // O lado impedido escurece, da linha da defesa até a linha de fundo.
    const fundo = l.s * LINHA;
    const largo = (fundo - l.defensor.p.x) * defesa;
    this.sombra.scale.set(Math.max(0.01, Math.abs(largo)), LATERAL * 2, 1);
    this.sombra.position.set(l.defensor.p.x + largo / 2, 0, CHAO - 0.012);
  }
}
