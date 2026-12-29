/** As opções de vídeo da partida: o que cada nível liga e o que a pessoa muda à parte. */

export type Nivel = "auto" | "baixa" | "media" | "alta" | "ultra" | "minha";
export type NivelPronto = Exclude<Nivel, "auto" | "minha">;

/** O que a cena de fato usa. */
export interface Ajustes {
  /** Tamanho da imagem desenhada, em % da tela (acima de 100, mais nítida e mais pesada). */
  resolucao: 50 | 75 | 100 | 150 | 200;
  /** 0 desliga; 3 é o mais nítido. */
  sombras: 0 | 1 | 2 | 3;
  /** O campo molhado: 0 sem reflexo, 1 simples, 2 completo. */
  reflexos: 0 | 1 | 2;
  /** As lâminas de grama de perto: nenhuma, poucas, todas. */
  grama: 0 | 1 | 2;
  /** Quanta gente na arquibancada. */
  torcida: 0 | 1 | 2;
  /** 1: brilho das lâmpadas; 2: também o contato com o chão, o foco e o rastro do replay. */
  efeitos: 0 | 1 | 2;
}
export interface Video extends Ajustes {
  nivel: Nivel;
  /** Limite de quadros por segundo (0: o do monitor). */
  limite: 0 | 30 | 60 | 120 | 144;
  mostrarFps: boolean;
}

export const NIVEIS: Record<NivelPronto, Ajustes> = {
  baixa: { resolucao: 75, sombras: 1, reflexos: 0, grama: 0, torcida: 0, efeitos: 0 },
  media: { resolucao: 100, sombras: 2, reflexos: 1, grama: 1, torcida: 1, efeitos: 1 },
  alta: { resolucao: 100, sombras: 3, reflexos: 2, grama: 2, torcida: 2, efeitos: 2 },
  ultra: { resolucao: 150, sombras: 3, reflexos: 2, grama: 2, torcida: 2, efeitos: 2 },
};
export const VIDEO_PADRAO: Video = {
  nivel: "auto",
  ...NIVEIS.alta,
  limite: 0,
  mostrarFps: false,
};

/** Do mais bonito ao mais leve: por onde o automático desce quando o aparelho não dá conta. */
export const DESCIDA: readonly Ajustes[] = [
  NIVEIS.alta,
  NIVEIS.media,
  NIVEIS.baixa,
  { ...NIVEIS.baixa, resolucao: 50, sombras: 0 },
];

/** O que vale agora: o nível escolhido, os ajustes à mão ou o degrau em que o automático está. */
export function ajustesDe(v: Video, degrau: number): Ajustes {
  if (v.nivel === "auto") return DESCIDA[Math.min(degrau, DESCIDA.length - 1)]!;
  return v.nivel === "minha" ? v : NIVEIS[v.nivel];
}

/** Mudou um ajuste: vira "minha", a partir do que estava valendo. */
export function comAjuste(v: Video, muda: Partial<Ajustes>, degrau = 0): Video {
  return { ...v, ...ajustesDe(v, degrau), ...muda, nivel: "minha" };
}

/** Decide se este quadro é desenhado, para respeitar o limite sem perder o ritmo. */
export class Compasso {
  private proximo = 0;
  bate(agora: number, limite: number): boolean {
    if (!limite) return true;
    const passo = 1000 / limite;
    if (agora < this.proximo - 1.5) return false;
    // Atrasou mais de um quadro: recomeça daqui, sem correr para compensar.
    this.proximo = agora - this.proximo > passo ? agora + passo : this.proximo + passo;
    return true;
  }
}
