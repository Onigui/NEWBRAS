/**
 * O banco de reservas: quem espera, as trocas pedidas (que só entram com o jogo parado) e as que o time
 * faz sozinho quando não há técnico decidindo na hora.
 */
import { valorNaVaga } from "../partida/escalacao";
import type { JogadorPartida } from "../partida/tipos";
import type { Jogador3, Jogo3D, Lado } from "./jogo3d";

/** Cinco trocas, em até três paradas; no intervalo, à vontade. */
export const JANELAS = 3;

/** Do minuto 58 em diante, quem está com menos gás do que isto pede para sair. */
const CANSADO = 0.66;

export class Banco {
  pedidas: { sai: string; entra: string }[] = [];
  feitas = 0;
  janelas = 0;

  constructor(
    private readonly jogo: Jogo3D,
    private readonly lado: Lado,
    public reservas: JogadorPartida[],
    readonly maximo: number,
    /** O time troca machucados e cansados sozinho. */
    public sozinho: boolean,
  ) {}

  /** Quantas paradas ainda servem para trocar. */
  get paradas(): number {
    return Math.max(0, JANELAS - this.janelas);
  }
  get restantes(): number {
    const { arbitro } = this.jogo;
    // Gastou as três paradas: só o intervalo ainda serve.
    if (!this.paradas && arbitro.periodo % 2 === 0 && arbitro.fase !== "intervalo") return 0;
    return Math.max(0, this.maximo - this.feitas - this.pedidas.length);
  }

  /** Pede uma troca para a próxima parada. Devolve false se a regra não deixa. */
  pedir(sai: string, entra: string): boolean {
    if (this.restantes <= 0) return false;
    if (!this.jogo.doTime(this.lado).some((j) => j.id === sai)) return false;
    if (!this.reservas.some((r) => r.id === entra)) return false;
    if (this.pedidas.some((p) => p.sai === sai || p.entra === entra)) return false;
    this.pedidas.push({ sai, entra });
    return true;
  }
  desistir(sai: string) {
    this.pedidas = this.pedidas.filter((p) => p.sai !== sai);
  }

  /** O jogo parou: entram as trocas pedidas. No intervalo elas não gastam parada. */
  fazer(noIntervalo: boolean) {
    if (!noIntervalo && this.janelas >= JANELAS) return;
    if (this.sozinho) this.pedirSozinho(noIntervalo);
    let entrou = false;
    for (const { sai, entra } of this.pedidas.splice(0)) {
      const j = this.jogo.doTime(this.lado).find((o) => o.id === sai);
      const r = this.reservas.find((o) => o.id === entra);
      if (!j || !r || this.feitas >= this.maximo) continue;
      this.reservas = this.reservas.filter((o) => o !== r);
      this.jogo.trocar(j, r);
      this.feitas++;
      entrou = true;
    }
    if (entrou && !noIntervalo) this.janelas++;
  }

  private pedirSozinho(noIntervalo: boolean) {
    const { minuto } = this.jogo.arbitro;
    const time = this.jogo.doTime(this.lado);
    const machucados = time.filter((j) => j.lesionado);
    // Guarda trocas para o fim do jogo: a última parada leva todas as que sobraram.
    const cabem =
      minuto < 58 ? 0 : noIntervalo || this.janelas === JANELAS - 1 ? 9 : minuto < 70 ? 2 : 3;
    // Uma parada só com um cansado, cedo, não vale a pena.
    const cansados = time
      .filter((j) => !j.goleiro && !j.lesionado && j.gas < CANSADO)
      .sort((a, b) => a.gas - b.gas)
      .slice(0, cabem);
    for (const j of [...machucados, ...(cansados.length > 1 || minuto > 75 ? cansados : [])]) {
      const r = this.quemEntra(j);
      if (r) this.pedir(j.id, r.id);
    }
  }

  /** O reserva que rende mais na vaga de quem sai (goleiro só entra por goleiro). */
  private quemEntra(sai: Jogador3): JogadorPartida | null {
    const livres = this.reservas.filter(
      (r) =>
        (r.posicao === "G") === (sai.vaga.posicao === "G") &&
        !this.pedidas.some((p) => p.entra === r.id),
    );
    if (!livres.length) return null;
    const vale = (r: JogadorPartida) => valorNaVaga(r, sai.vaga);
    return livres.reduce((a, b) => (vale(b) > vale(a) ? b : a));
  }
}
