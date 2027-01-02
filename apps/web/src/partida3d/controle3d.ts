/**
 * O controle na tela: lê o DualShock (ou qualquer controle que o navegador conheça) e o teclado, e entrega o
 * que a pessoa quer no formato do motor. Os botões são os do PES 2013, tipo 1.
 */
import type { BotaoDoControle, ComandoDoControle } from "@newbras/engine/futebol3d";

/** O que não vai para o jogador: marcar um lance, pausar, pular o que está passando. */
export type AcaoDaTela = "marcar" | "pausar" | "pular";

export interface Leitura extends ComandoDoControle {
  botoes: BotaoDoControle[];
  /** Os que acabaram de ser apertados. */
  acoes: AcaoDaTela[];
}

/** O que cada botão faz, pelo lugar dele no controle. */
interface Mapa {
  jogo: Record<BotaoDoControle, number>;
  tela: Record<AcaoDaTela, readonly number[]>;
}
/** O jeito padrão dos navegadores: 0 é o de baixo (xis), 1 o da direita (bola), 2 o da esquerda (quadrado). */
const PADRAO: Mapa = {
  jogo: { passe: 0, longo: 1, chute: 2, fundo: 3, troca: 4, correr: 5, manual: 6, especial: 7 },
  tela: { marcar: [8, 17], pausar: [9], pular: [0] },
};
/** O controle da Sony sem tradução do navegador: o quadrado vem primeiro. */
const SONY_CRU: Mapa = {
  jogo: { passe: 1, longo: 2, chute: 0, fundo: 3, troca: 4, correr: 5, manual: 6, especial: 7 },
  tela: { marcar: [8, 13], pausar: [9], pular: [1] },
};

export const TECLAS: Record<BotaoDoControle, string> = {
  passe: "s",
  longo: "a",
  chute: "d",
  fundo: "w",
  correr: "e",
  troca: "q",
  especial: "c",
  manual: "z",
};
const SETAS: Record<string, readonly [number, number]> = {
  arrowleft: [-1, 0],
  arrowright: [1, 0],
  arrowup: [0, 1],
  arrowdown: [0, -1],
};
/** A alavanca da direita no teclado. */
const LETRAS: Record<string, readonly [number, number]> = {
  j: [-1, 0],
  l: [1, 0],
  i: [0, 1],
  k: [0, -1],
};
const TECLA_DE_MARCAR = "enter";

/** Folga no meio da alavanca: nenhuma volta exatamente para o zero. */
const FOLGA = 0.18;

/** O que o navegador conta de um controle (só o que se usa aqui). */
export type Aparelho = Pick<Gamepad, "id" | "mapping" | "axes" | "connected"> & {
  buttons: readonly { pressed: boolean; value: number }[];
};

export function lerAparelho(p: Aparelho): {
  x: number;
  y: number;
  /** A alavanca da direita. */
  dx: number;
  dy: number;
  botoes: BotaoDoControle[];
  tela: AcaoDaTela[];
} {
  const mapa = p.mapping !== "standard" && /054c|sony|playstation/i.test(p.id) ? SONY_CRU : PADRAO;
  const sim = (i: number) => {
    const b = p.buttons[i];
    return !!b && (b.pressed || b.value > 0.4);
  };
  let x = p.axes[0] ?? 0;
  let y = -(p.axes[1] ?? 0);
  const n = Math.hypot(x, y);
  // A direção da alavanca é a dela; a força começa do zero depois da folga.
  const k = n > FOLGA ? Math.min(1, (n - FOLGA) / (0.95 - FOLGA)) / n : 0;
  x *= k;
  y *= k;
  if (!k && mapa === PADRAO) {
    x = Number(sim(15)) - Number(sim(14));
    y = Number(sim(12)) - Number(sim(13));
  }
  // (Sem a tradução do navegador, a vertical da direita vem noutro eixo.)
  const dx = p.axes[2] ?? 0;
  const dy = -(p.axes[mapa === SONY_CRU ? 5 : 3] ?? 0);
  const firme = Math.hypot(dx, dy) > 0.5;
  return {
    x,
    y,
    dx: firme ? dx : 0,
    dy: firme ? dy : 0,
    botoes: (Object.keys(mapa.jogo) as BotaoDoControle[]).filter((b) => sim(mapa.jogo[b])),
    tela: (Object.keys(mapa.tela) as AcaoDaTela[]).filter((a) => mapa.tela[a].some(sim)),
  };
}

export class LeitorDoControle {
  private readonly teclas = new Set<string>();
  private antes: readonly AcaoDaTela[] = [];

  constructor() {
    addEventListener("keydown", this.desce);
    addEventListener("keyup", this.sobe);
    addEventListener("blur", this.largar);
  }
  descartar() {
    removeEventListener("keydown", this.desce);
    removeEventListener("keyup", this.sobe);
    removeEventListener("blur", this.largar);
  }

  /** Esta tecla é do controle (a tela não a usa para outra coisa)? */
  static usa(tecla: string): boolean {
    const k = tecla.toLowerCase();
    return k in SETAS || k in LETRAS || k === TECLA_DE_MARCAR || Object.values(TECLAS).includes(k);
  }

  private readonly desce = (e: KeyboardEvent) => {
    const alvo = e.target as HTMLElement;
    if (e.ctrlKey || e.altKey || e.metaKey || /INPUT|SELECT|TEXTAREA|BUTTON/.test(alvo.tagName))
      return;
    if (!LeitorDoControle.usa(e.key)) return;
    e.preventDefault();
    this.teclas.add(e.key.toLowerCase());
  };
  private readonly sobe = (e: KeyboardEvent) => void this.teclas.delete(e.key.toLowerCase());
  private readonly largar = () => this.teclas.clear();

  /** O controle ligado agora (o navegador só o mostra depois do primeiro botão apertado). */
  static aparelho(): Aparelho | null {
    return [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected) ?? null;
  }

  ler(): Leitura {
    const p = LeitorDoControle.aparelho();
    const c = p ? lerAparelho(p) : { x: 0, y: 0, dx: 0, dy: 0, botoes: [], tela: [] };
    let { x, y, dx, dy } = c;
    const botoes = new Set<BotaoDoControle>(c.botoes);
    const tela = new Set<AcaoDaTela>(c.tela);
    let [tx, ty] = [0, 0];
    for (const k of this.teclas) {
      const s = SETAS[k];
      if (s) {
        tx += s[0];
        ty += s[1];
      }
      if (k === TECLA_DE_MARCAR) tela.add("marcar");
    }
    if (tx || ty) {
      const n = Math.hypot(tx, ty);
      [x, y] = [tx / n, ty / n];
    }
    for (const k of this.teclas) {
      const l = LETRAS[k];
      if (l) [dx, dy] = l;
    }
    for (const b of Object.keys(TECLAS) as BotaoDoControle[])
      if (this.teclas.has(TECLAS[b])) botoes.add(b);
    const agora = [...tela];
    const acoes = agora.filter((a) => !this.antes.includes(a));
    this.antes = agora;
    return { x, y, dx, dy, botoes: [...botoes], acoes };
  }
}
