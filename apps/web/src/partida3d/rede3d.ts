/**
 * A rede do gol como um pano: cada nó é uma massa presa aos vizinhos. A bola empurra os nós onde encosta, por
 * dentro ou por fora, e o resto sai da conta: o bolso que se forma, a onda que corre até as traves e volta, e
 * o balanço que vai morrendo. Só gasta conta enquanto se mexe.
 */
const LINHA = 52.5;
/** Meia largura, altura, fundo e altura da vara de trás (m), iguais aos da bola no motor. */
const Y = 3.66;
const ALTO = 2.44;
const FUNDO = 2.1;
const ATRAS = 1.7;
const RAIO = 0.11;
/** O passo da conta (s), a tensão do pano (1/s²), quanto cada nó volta para o lugar e quanto perde. */
const PASSO = 1 / 150;
const TENSAO = 1100;
const VOLTA = 8;
const PERDE = 1.6;
/** Até onde, em volta da bola, ela molda o pano (m). */
const MOLDA = 0.34;

type V3 = { x: number; y: number; z: number };

export class Rede {
  /** Onde está cada nó (x, y, z), e o lugar de descanso. */
  readonly pontos: Float32Array;
  private readonly base: Float32Array;
  /** O quanto saiu do lugar, e com que velocidade. */
  private readonly d: Float32Array;
  private readonly v: Float32Array;
  /** Para que lado é fora, em cada nó. */
  private readonly fora: Float32Array;
  /** Quanto cada nó está preso: 0 é pano solto, infinito é a trave. */
  private readonly preso: Float32Array;
  /** Os vizinhos de cada nó (até 4; -1 é nenhum). */
  private readonly viz: Int16Array;
  /** Os fios, aos pares de nós. */
  readonly fios: number[] = [];
  readonly quantos: number;
  private sobra = 0;
  private energia = 0;
  private antes: V3 | null = null;
  private ia: V3 = { x: 0, y: 0, z: 0 };
  /** A bola entrou pela boca do gol. */
  private dentro = false;

  constructor(readonly lado: 1 | -1) {
    const nos: number[] = [];
    const fora: number[] = [];
    const preso: number[] = [];
    const indice = new Map<string, number>();
    const liga = new Set<number>();
    const no = (x: number, y: number, z: number, n: V3): number => {
      const chave = [x, y, z].map((q) => Math.round(q * 200)).join();
      let i = indice.get(chave);
      if (i === undefined) {
        i = nos.length / 3;
        indice.set(chave, i);
        nos.push(x, y, z);
        fora.push(0, 0, 0);
        const frente = x < 0.01;
        const noChao = z < 0.01;
        const corda = x > FUNDO - 0.01 && (Math.abs(y) > Y - 0.01 || z > ATRAS - 0.01);
        // As traves e as estacas seguram; as cordas de trás cedem um pouco.
        preso.push(frente || noChao ? Infinity : corda ? 260 : 0);
      }
      fora[i * 3] = fora[i * 3]! + n.x;
      fora[i * 3 + 1] = fora[i * 3 + 1]! + n.y;
      fora[i * 3 + 2] = fora[i * 3 + 2]! + n.z;
      return i;
    };
    const pano = (c: [number, number, number][], nx: number, ny: number, n: V3, cai: number) => {
      const [a, b, e, f] = c as [number, number, number][] & { length: 4 };
      const malha: number[][] = [];
      for (let j = 0; j <= ny; j++) {
        const fila: number[] = [];
        for (let i = 0; i <= nx; i++) {
          const [u, w] = [i / nx, j / ny];
          const p = [0, 1, 2].map(
            (k) => (a![k]! * (1 - u) + b![k]! * u) * (1 - w) + (f![k]! * (1 - u) + e![k]! * u) * w,
          );
          // O pano tem peso: no meio de cada lado ele cede um pouco.
          const barriga = cai * Math.sin(Math.PI * u) * Math.sin(Math.PI * w);
          fila.push(no(p[0]!, p[1]!, p[2]! - barriga, n));
        }
        malha.push(fila);
      }
      const fio = (p: number, q: number) => {
        const k = Math.min(p, q) * 5000 + Math.max(p, q);
        if (p === q || liga.has(k)) return;
        liga.add(k);
        this.fios.push(p, q);
      };
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          if (i < nx) fio(malha[j]![i]!, malha[j]![i + 1]!);
          if (j < ny) fio(malha[j]![i]!, malha[j + 1]![i]!);
        }
    };
    pano([[FUNDO, -Y, 0], [FUNDO, Y, 0], [FUNDO, Y, ATRAS], [FUNDO, -Y, ATRAS]], 40, 12, { x: 1, y: 0, z: 0 }, 0); // prettier-ignore
    pano([[0, -Y, ALTO], [0, Y, ALTO], [FUNDO, Y, ATRAS], [FUNDO, -Y, ATRAS]], 40, 12, { x: 0.33, y: 0, z: 0.94 }, 0.09); // prettier-ignore
    for (const s of [-1, 1])
      pano([[0, s * Y, 0], [FUNDO, s * Y, 0], [FUNDO, s * Y, ATRAS], [0, s * Y, ALTO]], 12, 12, { x: 0, y: s, z: 0 }, 0); // prettier-ignore
    this.quantos = nos.length / 3;
    this.base = Float32Array.from(nos);
    this.fora = Float32Array.from(fora);
    for (let i = 0; i < this.quantos; i++) {
      const n = Math.hypot(fora[i * 3]!, fora[i * 3 + 1]!, fora[i * 3 + 2]!) || 1;
      for (let k = 0; k < 3; k++) this.fora[i * 3 + k] = this.fora[i * 3 + k]! / n;
    }
    this.preso = Float32Array.from(preso);
    this.d = new Float32Array(nos.length);
    this.v = new Float32Array(nos.length);
    this.viz = new Int16Array(this.quantos * 6).fill(-1);
    const por = (a: number, b: number) => {
      for (let k = 0; k < 6; k++)
        if (this.viz[a * 6 + k]! < 0) {
          this.viz[a * 6 + k] = b;
          return;
        }
    };
    for (let i = 0; i < this.fios.length; i += 2) {
      por(this.fios[i]!, this.fios[i + 1]!);
      por(this.fios[i + 1]!, this.fios[i]!);
    }
    this.pontos = new Float32Array(nos.length);
    this.escrever();
  }

  get parada(): boolean {
    return this.energia < 1e-4;
  }

  /** O quanto o pano está longe do descanso no nó que mais saiu do lugar (m). */
  get maior(): number {
    let m = 0;
    for (let i = 0; i < this.d.length; i += 3)
      m = Math.max(m, Math.hypot(this.d[i]!, this.d[i + 1]!, this.d[i + 2]!));
    return m;
  }

  /** A cena cortou: o pano está parado, e a bola veio de outro lugar. */
  soltar() {
    this.d.fill(0);
    this.v.fill(0);
    this.antes = null;
    this.dentro = false;
    this.energia = 0;
    this.escrever();
  }

  /** Passa `dt` segundos de jogo com a bola em `bola` (no campo). Devolve se o pano mudou. */
  passar(bola: V3, dt: number): boolean {
    const b = { x: bola.x * this.lado - LINHA, y: bola.y, z: bola.z };
    const perto = b.x > -1.5 && b.x < 5 && Math.abs(b.y) < 6 && b.z < 4;
    const de = this.antes;
    this.antes = b;
    if (!perto) this.dentro = false;
    if (dt <= 0) return false;
    const pulou = !de || Math.hypot(b.x - de.x, b.y - de.y, b.z - de.z) > 2.5;
    const vai = pulou
      ? { x: 0, y: 0, z: 0 }
      : { x: (b.x - de.x) / dt, y: (b.y - de.y) / dt, z: (b.z - de.z) / dt };
    if (perto) {
      const naBoca = Math.abs(b.y) < Y && b.z < ALTO;
      if (b.x < 0) this.dentro = false;
      // Passou pela boca (ou a cena já começou com ela lá dentro).
      else if (!this.dentro && naBoca && (pulou ? b.x < FUNDO : de.x <= 0.05)) this.dentro = true;
      if (!pulou) this.tranco(b, vai);
    }
    this.ia = vai;
    if (!this.dentro && this.parada) return false;
    this.sobra = Math.min(this.sobra + dt, 0.1);
    const n = Math.floor(this.sobra / PASSO);
    this.sobra -= n * PASSO;
    for (let k = 0; k < n; k++) {
      const u = n > 1 && de && !pulou ? (k + 1) / n : 1;
      const p = u < 1 ? { x: de!.x + (b.x - de!.x) * u, y: de!.y + (b.y - de!.y) * u, z: de!.z + (b.z - de!.z) * u } : b; // prettier-ignore
      this.andar();
      if (this.dentro) this.empurrar(p);
    }
    if (n) this.escrever();
    return n > 0;
  }

  /** A bola perdeu velocidade encostada no pano: foi ele que a segurou, e leva o tranco. */
  private tranco(b: V3, vai: V3) {
    const q = { x: this.ia.x - vai.x, y: this.ia.y - vai.y, z: this.ia.z - vai.z };
    const forca = Math.hypot(q.x, q.y, q.z);
    if (forca < 1.5) return;
    for (let i = 0; i < this.quantos; i++) {
      if (this.preso[i] === Infinity) continue;
      const o = i * 3;
      const r2 =
        (this.pontos[o]! * this.lado - LINHA - b.x) ** 2 +
        (this.pontos[o + 1]! - b.y) ** 2 +
        (this.pontos[o + 2]! - b.z) ** 2;
      if (r2 > 1) continue;
      // Só o que empurra o pano de través conta; ao longo dele, a bola escorrega.
      const f = this.fora;
      const n = q.x * f[o]! + q.y * f[o + 1]! + q.z * f[o + 2]!;
      const k = 1.3 * Math.exp(-r2 / 0.1) * Math.max(-14, Math.min(14, n));
      for (let c = 0; c < 3; c++) this.v[o + c] = this.v[o + c]! + f[o + c]! * k;
      this.energia = 1;
    }
  }

  private andar() {
    const { d, v, viz, preso } = this;
    const h = PASSO;
    const some = Math.exp(-PERDE * h);
    let e = 0;
    for (let i = 0; i < this.quantos; i++) {
      const p = preso[i]!;
      if (p === Infinity) continue;
      const o = i * 3;
      let n = 0;
      let [x, y, z] = [0, 0, 0];
      for (let k = i * 6; k < i * 6 + 6; k++) {
        const j = viz[k]! * 3;
        if (j < 0) break;
        x += d[j]!;
        y += d[j + 1]!;
        z += d[j + 2]!;
        n++;
      }
      const volta = VOLTA + p;
      v[o] = (v[o]! + (TENSAO * (x - n * d[o]!) - volta * d[o]!) * h) * some;
      v[o + 1] = (v[o + 1]! + (TENSAO * (y - n * d[o + 1]!) - volta * d[o + 1]!) * h) * some;
      v[o + 2] = (v[o + 2]! + (TENSAO * (z - n * d[o + 2]!) - volta * d[o + 2]!) * h) * some;
      e = Math.max(e, Math.abs(v[o]!) + Math.abs(v[o + 1]!) + Math.abs(v[o + 2]!));
    }
    for (let i = 0; i < d.length; i++) d[i] = d[i]! + v[i]! * h;
    this.energia = e < 0.02 && this.maior < 0.004 ? 0 : 1;
  }

  /** O pano não atravessa a bola: por dentro, ela forma um bolso arredondado. */
  private empurrar(b: V3) {
    const { d, v, base, fora } = this;
    for (let i = 0; i < this.quantos; i++) {
      if (this.preso[i] === Infinity) continue;
      const o = i * 3;
      const [nx, ny, nz] = [fora[o]!, fora[o + 1]!, fora[o + 2]!];
      const rx = b.x - base[o]!;
      const ry = b.y - base[o + 1]!;
      const rz = b.z - base[o + 2]!;
      // O quanto a bola passou do plano do pano, e a distância dela ao nó ao longo dele.
      const passou = rx * nx + ry * ny + rz * nz;
      const r2 = rx * rx + ry * ry + rz * rz - passou * passou;
      if (r2 > MOLDA * MOLDA) continue;
      const quer = passou + RAIO * (1 - 2.2 * (r2 / (MOLDA * MOLDA)));
      if (quer < 0.01) continue;
      const tem = d[o]! * nx + d[o + 1]! * ny + d[o + 2]! * nz;
      if (tem >= quer) continue;
      const k = quer - tem;
      d[o] = d[o]! + k * nx;
      d[o + 1] = d[o + 1]! + k * ny;
      d[o + 2] = d[o + 2]! + k * nz;
      // Quem é empurrado anda com a bola, e não volta contra ela.
      const vn = v[o]! * nx + v[o + 1]! * ny + v[o + 2]! * nz;
      if (vn < 0) {
        v[o] = v[o]! - vn * nx;
        v[o + 1] = v[o + 1]! - vn * ny;
        v[o + 2] = v[o + 2]! - vn * nz;
      }
      this.energia = 1;
    }
  }

  private escrever() {
    const { pontos, base, d } = this;
    for (let i = 0; i < pontos.length; i += 3) {
      pontos[i] = (LINHA + base[i]! + d[i]!) * this.lado;
      pontos[i + 1] = base[i + 1]! + d[i + 1]!;
      // O pano não entra no chão.
      pontos[i + 2] = Math.max(0, base[i + 2]! + d[i + 2]!);
    }
  }
}
