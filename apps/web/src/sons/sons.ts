/**
 * Sons do jogo, sintetizados no navegador com a Web Audio (sem arquivos de áudio): apitos do juiz,
 * cartão, a torcida gritando o gol, o "uuh" do lance perigoso, o lamento do gol sofrido, o barulho
 * de fundo do estádio e as vinhetas de título, acesso e rebaixamento.
 *
 * O volume e o liga-desliga vêm das Opções. Sem Web Audio (navegador antigo, teste em Node), tudo
 * vira silêncio.
 */
import { preferencias } from "../opcoes/preferencias";

type Ctx = AudioContext;

let ctx: Ctx | null = null;
let mestre: GainNode | null = null;
let ruido: AudioBuffer | null = null;
let ambiente: { fonte: AudioBufferSourceNode; ganho: GainNode } | null = null;

/** O contexto de áudio, criado na primeira vez (o navegador só deixa depois de um clique). */
function audio(): { ctx: Ctx; saida: GainNode } | null {
  const p = preferencias();
  if (!p.sons) return null;
  const Construtor =
    globalThis.AudioContext ??
    (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Construtor) return null;
  try {
    if (!ctx) {
      ctx = new Construtor();
      mestre = ctx.createGain();
      mestre.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    mestre!.gain.value = (p.volume / 100) * 0.9;
    return { ctx, saida: mestre! };
  } catch {
    return null;
  }
}

/** Ruído rosa de 2 segundos, a matéria-prima da torcida. */
function ruidoRosa(c: Ctx): AudioBuffer {
  if (ruido) return ruido;
  const n = c.sampleRate * 2;
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0,
    b1 = 0,
    b2 = 0;
  let semente = 12345;
  for (let i = 0; i < n; i++) {
    // Sorteio determinístico (o som não precisa de acaso de verdade).
    semente = (semente * 1103515245 + 12345) & 0x7fffffff;
    const branco = (semente / 0x7fffffff) * 2 - 1;
    b0 = 0.99765 * b0 + branco * 0.099046;
    b1 = 0.963 * b1 + branco * 0.2965164;
    b2 = 0.57 * b2 + branco * 1.0526913;
    d[i] = (b0 + b1 + b2 + branco * 0.1848) * 0.2;
  }
  ruido = buf;
  return buf;
}

/** Um apito de juiz: tom agudo com o trinado da bolinha. */
function apitar(inicio: number, duracao: number, forte = 1): void {
  const a = audio();
  if (!a) return;
  const { ctx: c, saida } = a;
  const t0 = c.currentTime + inicio;
  const osc = c.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = 2650;
  const trinado = c.createOscillator();
  trinado.frequency.value = 38;
  const prof = c.createGain();
  prof.gain.value = 140;
  trinado.connect(prof).connect(osc.frequency);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(0.22 * forte, t0 + 0.02);
  g.gain.setValueAtTime(0.22 * forte, t0 + duracao - 0.05);
  g.gain.linearRampToValueAtTime(0, t0 + duracao);
  osc.connect(g).connect(saida);
  osc.start(t0);
  trinado.start(t0);
  osc.stop(t0 + duracao + 0.02);
  trinado.stop(t0 + duracao + 0.02);
}

/** A torcida: ruído filtrado com um envelope (subida, sustentação, queda). */
function torcida(opcoes: {
  pico: number;
  subida: number;
  dura: number;
  queda: number;
  grave?: boolean;
}): void {
  const a = audio();
  if (!a) return;
  const { ctx: c, saida } = a;
  const t0 = c.currentTime;
  const fonte = c.createBufferSource();
  fonte.buffer = ruidoRosa(c);
  fonte.loop = true;
  const filtro = c.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.frequency.value = opcoes.grave ? 420 : 900;
  filtro.Q.value = 0.7;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(opcoes.pico, t0 + opcoes.subida);
  g.gain.setValueAtTime(opcoes.pico, t0 + opcoes.subida + opcoes.dura);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + opcoes.subida + opcoes.dura + opcoes.queda);
  fonte.connect(filtro).connect(g).connect(saida);
  fonte.start(t0);
  fonte.stop(t0 + opcoes.subida + opcoes.dura + opcoes.queda + 0.05);
}

/** Uma sequência de notas (vinhetas). */
function notas(lista: readonly [number, number, number][], tipo: OscillatorType = "square"): void {
  const a = audio();
  if (!a) return;
  const { ctx: c, saida } = a;
  for (const [freq, inicio, dura] of lista) {
    const t0 = c.currentTime + inicio;
    const osc = c.createOscillator();
    osc.type = tipo;
    osc.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.09, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dura);
    osc.connect(g).connect(saida);
    osc.start(t0);
    osc.stop(t0 + dura + 0.02);
  }
}

export const sons = {
  /** Início e reinício: um apito. */
  apito: () => apitar(0, 0.45),
  /** Intervalo: dois apitos. */
  apitoDuplo: () => {
    apitar(0, 0.35);
    apitar(0.5, 0.6);
  },
  /** Fim de jogo: três apitos, o último longo. */
  apitoFinal: () => {
    apitar(0, 0.3);
    apitar(0.42, 0.3);
    apitar(0.84, 1.1);
  },
  /** Cartão: apito seco e forte. */
  cartao: (vermelho = false) => {
    apitar(0, 0.22, 1.2);
    if (vermelho) apitar(0.3, 0.22, 1.2);
  },
  /** Gol do time que a torcida apoia: o grito. */
  gol: () => torcida({ pico: 0.9, subida: 0.15, dura: 2.2, queda: 1.6 }),
  /** Gol sofrido: o lamento, grave e curto (os poucos do outro time comemoram ao fundo). */
  golSofrido: () => torcida({ pico: 0.25, subida: 0.1, dura: 0.5, queda: 0.9, grave: true }),
  /** Lance perigoso (trave, defesa difícil): o "uuh". */
  uuh: () => torcida({ pico: 0.35, subida: 0.25, dura: 0.2, queda: 0.7, grave: true }),
  /** Barulho de fundo do estádio, enquanto a partida corre. */
  ambiente: (ligar: boolean) => {
    if (!ligar || !preferencias().torcida) {
      if (ambiente) {
        try {
          ambiente.ganho.gain.setTargetAtTime(0, ambiente.ganho.context.currentTime, 0.3);
          ambiente.fonte.stop(ambiente.ganho.context.currentTime + 1.2);
        } catch {
          // Já parado.
        }
        ambiente = null;
      }
      return;
    }
    if (ambiente) return;
    const a = audio();
    if (!a) return;
    const { ctx: c, saida } = a;
    const fonte = c.createBufferSource();
    fonte.buffer = ruidoRosa(c);
    fonte.loop = true;
    const filtro = c.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 700;
    const ganho = c.createGain();
    ganho.gain.value = 0;
    ganho.gain.setTargetAtTime(0.12, c.currentTime, 0.8);
    fonte.connect(filtro).connect(ganho).connect(saida);
    fonte.start();
    ambiente = { fonte, ganho };
  },
  /** Título: fanfarra subindo e a torcida explodindo. */
  titulo: () => {
    notas([
      [523, 0, 0.25],
      [659, 0.22, 0.25],
      [784, 0.44, 0.25],
      [1047, 0.66, 0.9],
      [784, 0.66, 0.9],
    ]);
    torcida({ pico: 0.8, subida: 0.6, dura: 2.5, queda: 2 });
  },
  /** Acesso: vinheta alegre e curta. */
  acesso: () => {
    notas([
      [587, 0, 0.2],
      [740, 0.18, 0.2],
      [880, 0.36, 0.6],
    ]);
    torcida({ pico: 0.5, subida: 0.4, dura: 1.2, queda: 1.2 });
  },
  /** Rebaixamento: duas notas descendo, sem torcida. */
  rebaixamento: () =>
    notas(
      [
        [392, 0, 0.6],
        [311, 0.55, 1.1],
      ],
      "triangle",
    ),
  /** Jogo grande: o estádio enchendo antes da bola rolar. */
  jogoGrande: () => torcida({ pico: 0.45, subida: 1.2, dura: 1, queda: 1 }),
};
