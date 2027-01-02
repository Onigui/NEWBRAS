/**
 * Sons do jogo, sintetizados no navegador com a Web Audio (sem arquivos de áudio).
 *
 * A torcida é feita de vozes, não de ruído: um coro de dezenas de vozes (ondas dente de serra com
 * vibrato, cada uma num tom) passa por filtros de formante que dão a vogal: "ô" no grito de gol e
 * no cântico, "u" no "uuuh" do quase e na vaia, "a" no lamento. Por baixo, o murmúrio das
 * arquibancadas (ruído nas faixas da voz, subindo e descendo devagar) e a batucada (surdo, caixa e
 * palmas), que vai e volta durante o jogo.
 *
 * O apito do juiz é um tom agudo com o trinado da bolinha. O volume e o liga-desliga vêm das
 * Opções. Sem Web Audio (navegador antigo, teste em Node), tudo vira silêncio.
 */
import { preferencias } from "../opcoes/preferencias";

type Ctx = AudioContext;

let ctx: Ctx | null = null;
let mestre: GainNode | null = null;
let ruido: AudioBuffer | null = null;
let semente = 987654;

/** Sorteio próprio (o som não precisa do Rng do motor nem de acaso de verdade). */
function aleatorio(): number {
  semente = (semente * 1103515245 + 12345) & 0x7fffffff;
  return semente / 0x7fffffff;
}
const entre = (a: number, b: number) => a + (b - a) * aleatorio();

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
      // Um compressor no fim segura os picos (gol com batucada) sem estourar.
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 4;
      mestre = ctx.createGain();
      mestre.connect(compressor).connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    mestre!.gain.value = (p.volume / 100) * 0.9;
    return { ctx, saida: mestre! };
  } catch {
    return null;
  }
}

/** Ruído branco de 2 segundos (o ar das vozes, a caixa e as palmas). */
function ruidoBranco(c: Ctx): AudioBuffer {
  if (ruido) return ruido;
  const n = c.sampleRate * 2;
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = aleatorio() * 2 - 1;
  ruido = buf;
  return buf;
}

// ------------------------------------------------------------------------------ Vozes

/** Formantes (Hz) das vogais cantadas. */
const VOGAIS = {
  o: [450, 800, 2830],
  u: [325, 700, 2530],
  a: [700, 1220, 2600],
} as const;

interface Coro {
  vozes: number;
  vogal: keyof typeof VOGAIS;
  /** Faixa de tom das vozes (Hz). */
  tom: [number, number];
  /** Contorno do tom: pares [segundos desde o início, multiplicador]. */
  contorno: readonly [number, number][];
  /** Envelope do volume: pares [segundos, volume]. */
  volume: readonly [number, number][];
  inicio?: number;
  /** Quanto as vozes demoram para entrar todas (gente reagindo em tempos diferentes). */
  espalhar?: number;
  /** Corta os graves (a outra torcida, longe). */
  longe?: boolean;
}

/** Um coro de vozes: cada uma no seu tom, com vibrato, passando pelos formantes da vogal. */
function coro(o: Coro): void {
  const a = audio();
  if (!a) return;
  const { ctx: c, saida } = a;
  const t0 = c.currentTime + (o.inicio ?? 0);
  const fim = t0 + o.volume[o.volume.length - 1]![0];
  const mistura = c.createGain();
  mistura.gain.value = 1 / Math.sqrt(o.vozes);
  // Formantes em paralelo.
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  for (const [t, v] of o.volume) env.gain.linearRampToValueAtTime(Math.max(0.0001, v), t0 + t);
  VOGAIS[o.vogal].forEach((f, i) => {
    const filtro = c.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = f;
    filtro.Q.value = i === 0 ? 5 : 8;
    const g = c.createGain();
    g.gain.value = [1, 0.7, 0.25][i]!;
    mistura.connect(filtro).connect(g).connect(env);
  });
  let destino: AudioNode = saida;
  if (o.longe) {
    const passaAlta = c.createBiquadFilter();
    passaAlta.type = "highpass";
    passaAlta.frequency.value = 900;
    passaAlta.connect(saida);
    destino = passaAlta;
  }
  env.connect(destino);
  for (let i = 0; i < o.vozes; i++) {
    const osc = c.createOscillator();
    osc.type = "sawtooth";
    const base = entre(o.tom[0], o.tom[1]);
    const entra = t0 + entre(0, o.espalhar ?? 0.12);
    osc.frequency.setValueAtTime(base * o.contorno[0]![1], entra);
    for (const [t, m] of o.contorno.slice(1))
      osc.frequency.linearRampToValueAtTime(base * m, Math.max(entra, t0 + t));
    // Vibrato de cada voz.
    const vib = c.createOscillator();
    vib.frequency.value = entre(4.5, 6.5);
    const prof = c.createGain();
    prof.gain.value = base * entre(0.01, 0.025);
    vib.connect(prof).connect(osc.frequency);
    const g = c.createGain();
    g.gain.value = entre(0.6, 1);
    osc.connect(g).connect(mistura);
    osc.start(entra);
    vib.start(entra);
    osc.stop(fim + 0.05);
    vib.stop(fim + 0.05);
  }
  // O ar das gargantas: ruído nas faixas da voz, baixo.
  const ar = c.createBufferSource();
  ar.buffer = ruidoBranco(c);
  ar.loop = true;
  const faixa = c.createBiquadFilter();
  faixa.type = "bandpass";
  faixa.frequency.value = VOGAIS[o.vogal][1];
  faixa.Q.value = 0.9;
  const gAr = c.createGain();
  gAr.gain.value = 0.18;
  ar.connect(faixa).connect(gAr).connect(env);
  ar.start(t0);
  ar.stop(fim + 0.05);
}

// ------------------------------------------------------------------------------- Apito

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
  g.gain.linearRampToValueAtTime(0.2 * forte, t0 + 0.02);
  g.gain.setValueAtTime(0.2 * forte, t0 + duracao - 0.05);
  g.gain.linearRampToValueAtTime(0, t0 + duracao);
  osc.connect(g).connect(saida);
  osc.start(t0);
  trinado.start(t0);
  osc.stop(t0 + duracao + 0.02);
  trinado.stop(t0 + duracao + 0.02);
}

// ---------------------------------------------------------------------------- Batucada

/** Surdo: batida grave com a pele afinando para baixo. */
function surdo(c: Ctx, saida: AudioNode, t: number, forte: number): void {
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(95, t);
  osc.frequency.exponentialRampToValueAtTime(48, t + 0.18);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5 * forte, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  osc.connect(g).connect(saida);
  osc.start(t);
  osc.stop(t + 0.5);
}

/** Caixa e palmas: estalos de ruído em faixas diferentes. */
function estalo(c: Ctx, saida: AudioNode, t: number, freq: number, dura: number, forte: number) {
  const fonte = c.createBufferSource();
  fonte.buffer = ruidoBranco(c);
  const filtro = c.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.frequency.value = freq;
  filtro.Q.value = 1.2;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(forte, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  fonte.connect(filtro).connect(g).connect(saida);
  fonte.start(t, entre(0, 1.5));
  fonte.stop(t + dura + 0.02);
}

// ------------------------------------------------------------------------ Arquibancada

interface Arquibancada {
  saida: GainNode;
  fontes: AudioScheduledSourceNode[];
  relogio: ReturnType<typeof setInterval>;
  proximoTempo: number;
  passo: number;
  /** Até quando a batucada toca (e quando volta). */
  batucadaAte: number;
  batucadaVolta: number;
  proximoCantico: number;
  intensa: number;
}

let arquibancada: Arquibancada | null = null;

/** Liga o barulho de fundo: murmúrio, batucada que vai e volta e cânticos de vez em quando. */
function ligarArquibancada(): void {
  if (arquibancada || !preferencias().torcida) return;
  const a = audio();
  if (!a) return;
  const { ctx: c, saida: mestreDaSaida } = a;
  const saida = c.createGain();
  saida.gain.value = 0;
  saida.gain.setTargetAtTime(1, c.currentTime, 1);
  saida.connect(mestreDaSaida);
  const fontes: AudioScheduledSourceNode[] = [];
  // Murmúrio: quatro faixas da voz, cada uma subindo e descendo no seu ritmo.
  for (const [freq, nivel] of [
    [320, 0.05],
    [620, 0.065],
    [1100, 0.045],
    [1900, 0.015],
  ] as const) {
    const fonte = c.createBufferSource();
    fonte.buffer = ruidoBranco(c);
    fonte.loop = true;
    fonte.loopStart = entre(0, 1);
    const filtro = c.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = freq;
    filtro.Q.value = 1.6;
    const g = c.createGain();
    g.gain.value = nivel;
    const lfo = c.createOscillator();
    lfo.frequency.value = entre(0.06, 0.25);
    const prof = c.createGain();
    prof.gain.value = nivel * 0.6;
    lfo.connect(prof).connect(g.gain);
    fonte.connect(filtro).connect(g).connect(saida);
    fonte.start();
    lfo.start();
    fontes.push(fonte, lfo);
  }
  const agora = c.currentTime;
  const arq: Arquibancada = {
    saida,
    fontes,
    proximoTempo: agora + 0.1,
    passo: 0,
    batucadaAte: agora + entre(8, 14),
    batucadaVolta: 0,
    proximoCantico: agora + entre(12, 25),
    intensa: 0,
    relogio: setInterval(() => agendar(c), 120),
  };
  arquibancada = arq;
}

/** Agenda a batucada e os cânticos do próximo meio segundo. */
function agendar(c: Ctx): void {
  const arq = arquibancada;
  if (!arq) return;
  const SEMICOLCHEIA = 60 / 104 / 4;
  while (arq.proximoTempo < c.currentTime + 0.5) {
    const t = arq.proximoTempo;
    const tocando = t < arq.batucadaAte || t < arq.intensa;
    if (!tocando && t > arq.batucadaAte && arq.batucadaVolta === 0)
      arq.batucadaVolta = t + entre(6, 14);
    if (arq.batucadaVolta && t > arq.batucadaVolta) {
      arq.batucadaAte = t + entre(10, 18);
      arq.batucadaVolta = 0;
    }
    if (tocando) {
      const forte = t < arq.intensa ? 1.6 : 1;
      const p = arq.passo % 16;
      // Surdo no 1 e no 3, com resposta; caixa nas semicolcheias, acentuada; palmas no 2 e no 4.
      if (p === 0 || p === 8) surdo(c, arq.saida, t, 0.35 * forte);
      if (p === 6 || p === 14) surdo(c, arq.saida, t, 0.2 * forte);
      estalo(c, arq.saida, t, 1900, 0.045, (p % 4 === 2 ? 0.045 : 0.018) * forte);
      if (p === 4 || p === 12) {
        estalo(c, arq.saida, t, 1300, 0.08, 0.09 * forte);
        estalo(c, arq.saida, t + 0.012, 1100, 0.08, 0.07 * forte);
      }
    }
    arq.passo++;
    arq.proximoTempo += SEMICOLCHEIA;
  }
  if (c.currentTime > arq.proximoCantico) {
    arq.proximoCantico = c.currentTime + entre(22, 40);
    cantico();
  }
}

/** Cântico: a torcida canta "ô, ô, ô" em três notas. */
function cantico(): void {
  const notas: [number, number][] = [
    [0, 1],
    [0.55, 1.12],
    [1.1, 1],
    [1.65, 0.89],
  ];
  coro({
    vozes: 22,
    vogal: "o",
    tom: [150, 260],
    contorno: notas.flatMap(([t, m]) => [
      [t, m],
      [t + 0.5, m],
    ]),
    volume: [
      [0.2, 0.09],
      [2.1, 0.09],
      [2.6, 0],
    ],
    espalhar: 0.2,
  });
}

function desligarArquibancada(): void {
  const arq = arquibancada;
  if (!arq) return;
  arquibancada = null;
  clearInterval(arq.relogio);
  try {
    const c = arq.saida.context;
    arq.saida.gain.setTargetAtTime(0, c.currentTime, 0.4);
    for (const f of arq.fontes) f.stop(c.currentTime + 2);
  } catch {
    // Já parado.
  }
}

/** A batucada esquenta por um tempo (depois do gol). */
function esquentarBatucada(segundos: number): void {
  if (!arquibancada || !ctx) return;
  arquibancada.intensa = ctx.currentTime + segundos;
}

// --------------------------------------------------------------------------- Vinhetas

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
    g.gain.linearRampToValueAtTime(0.08, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dura);
    osc.connect(g).connect(saida);
    osc.start(t0);
    osc.stop(t0 + dura + 0.02);
  }
}

/** O grito de gol: o coro sobe no "GOOOL" e segura, com uma segunda leva de vozes mais agudas. */
function gritoDeGol(forca = 1): void {
  coro({
    vozes: 36,
    vogal: "o",
    tom: [190, 330],
    contorno: [
      [0, 0.92],
      [0.5, 1.12],
      [2.6, 1.1],
      [3.4, 0.95],
    ],
    volume: [
      [0.25, 0.75 * forca],
      [2.6, 0.7 * forca],
      [3.6, 0],
    ],
    espalhar: 0.25,
  });
  coro({
    vozes: 18,
    vogal: "a",
    tom: [300, 520],
    contorno: [
      [0, 0.95],
      [0.5, 1.15],
      [2.4, 1.1],
      [3.2, 0.95],
    ],
    volume: [
      [0.35, 0.35 * forca],
      [2.4, 0.3 * forca],
      [3.3, 0],
    ],
    inicio: 0.1,
    espalhar: 0.3,
  });
}

export const sons = {
  /** O volume (ou o silêncio) escolhido nas opções vale na hora, até para o que já está tocando. */
  ajustar() {
    const p = preferencias();
    if (mestre) mestre.gain.value = p.sons ? (p.volume / 100) * 0.9 : 0;
  },
  /** Início e reinício de cada tempo: um apito. */
  apito: () => apitar(0, 0.55),
  /** Fim do primeiro tempo (e do tempo normal): dois apitos. */
  apitoDuplo: () => {
    apitar(0, 0.35);
    apitar(0.5, 0.7);
  },
  /** Fim de jogo: três apitos, o último longo. */
  apitoFinal: () => {
    apitar(0, 0.3);
    apitar(0.42, 0.3);
    apitar(0.84, 1.2);
  },
  /** Falta e impedimento: um apito curto e mais baixo. */
  apitoFalta: () => apitar(0, 0.18, 0.55),
  /** A bola saiu (lateral, escanteio, tiro de meta): um toque curto. */
  apitoSaiu: () => apitar(0, 0.22, 0.6),
  /** O juiz marcou alguma coisa (falta, mão, impedimento): seco e forte. */
  apitoMarcou: () => apitar(0, 0.34, 1),
  /** Pênalti: longo, apontando a marca. */
  apitoPenalti: () => apitar(0, 0.95, 1.15),
  /** Autorizou a cobrança: um toque firme. */
  apitoAutoriza: () => apitar(0, 0.26, 0.8),
  /** Gol: o apito comprido, com o braço para o meio do campo. */
  apitoGol: () => apitar(0, 0.8, 1),
  /** Cartão: o apito da falta, forte; no vermelho, o "uuuh" de reprovação. */
  cartao: (vermelho = false) => {
    apitar(0, 0.28, 1.15);
    if (vermelho)
      coro({
        vozes: 24,
        vogal: "u",
        tom: [120, 210],
        contorno: [
          [0, 1],
          [1.6, 0.92],
        ],
        volume: [
          [0.4, 0.3],
          [1.4, 0.25],
          [2, 0],
        ],
        inicio: 0.25,
        espalhar: 0.35,
      });
  },
  /** Gol do time que a torcida apoia: o grito e a batucada esquentando. */
  gol: () => {
    gritoDeGol();
    esquentarBatucada(14);
  },
  /** Gol sofrido: o lamento da torcida da casa e, ao longe, a outra comemorando. */
  golSofrido: () => {
    coro({
      vozes: 26,
      vogal: "a",
      tom: [160, 260],
      contorno: [
        [0, 1.05],
        [1.2, 0.78],
      ],
      volume: [
        [0.15, 0.35],
        [0.9, 0.2],
        [1.6, 0],
      ],
      espalhar: 0.2,
    });
    coro({
      vozes: 10,
      vogal: "o",
      tom: [220, 360],
      contorno: [
        [0, 0.95],
        [0.5, 1.1],
        [2, 1.05],
      ],
      volume: [
        [0.3, 0.12],
        [1.8, 0.1],
        [2.4, 0],
      ],
      inicio: 0.2,
      longe: true,
    });
  },
  /** Quase gol (para fora, defesa difícil): o "uuuh" que sobe e desce, das duas torcidas. */
  quase: (forte = 1) =>
    coro({
      vozes: 32,
      vogal: "u",
      tom: [170, 300],
      contorno: [
        [0, 0.9],
        [0.45, 1.18],
        [1.3, 0.82],
      ],
      volume: [
        [0.3, 0.45 * forte],
        [0.75, 0.4 * forte],
        [1.5, 0],
      ],
      espalhar: 0.15,
    }),
  /** Barulho de fundo do estádio, enquanto a partida corre. */
  ambiente: (ligar: boolean) => (ligar ? ligarArquibancada() : desligarArquibancada()),
  /** Título: fanfarra, o grito e a batucada. */
  titulo: () => {
    notas([
      [523, 0, 0.25],
      [659, 0.22, 0.25],
      [784, 0.44, 0.25],
      [1047, 0.66, 0.9],
      [784, 0.66, 0.9],
    ]);
    gritoDeGol(0.9);
    const a = audio();
    if (!a) return;
    const { ctx: c, saida } = a;
    for (let i = 0; i < 32; i++) {
      const t = c.currentTime + 0.7 + i * (60 / 104 / 2);
      if (i % 4 === 0) surdo(c, saida, t, 0.3);
      estalo(c, saida, t, 1300, 0.08, 0.06);
    }
  },
  /** Acesso: vinheta alegre e a torcida comemorando. */
  acesso: () => {
    notas([
      [587, 0, 0.2],
      [740, 0.18, 0.2],
      [880, 0.36, 0.6],
    ]);
    gritoDeGol(0.6);
  },
  /** Rebaixamento: duas notas descendo e o lamento. */
  rebaixamento: () => {
    notas(
      [
        [392, 0, 0.6],
        [311, 0.55, 1.1],
      ],
      "triangle",
    );
    coro({
      vozes: 20,
      vogal: "a",
      tom: [140, 220],
      contorno: [
        [0, 1],
        [1.8, 0.75],
      ],
      volume: [
        [0.3, 0.2],
        [1.6, 0.15],
        [2.2, 0],
      ],
    });
  },
  /** Jogo grande: o estádio cantando antes da bola rolar. */
  jogoGrande: () => cantico(),
};
