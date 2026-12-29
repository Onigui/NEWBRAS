/**
 * Preferências do jogador (tela Opções, F3): ficam neste navegador, fora do salvamento da carreira.
 * Leitura e escrita protegidas, porque o armazenamento do navegador pode faltar.
 */
import { useSyncExternalStore } from "react";
import { VIDEO_PADRAO, type Video } from "../partida3d/video3d";

export type VelocidadeDaPartida = "lenta" | "normal" | "rapida";
export type VelocidadeDoAvanco = "lenta" | "normal" | "rapida";
export type ExibicaoDaPartida = "principais" | "estendidos" | "inteiro";
export type VisaoDaPartida = "mini" | "25d" | "3d" | "classico";
export type CameraDa25D = "tv" | "alto";
export type MotorDaPartida = "tempo-real" | "lances";

export interface Preferencias {
  /** Velocidade com que a partida ao vivo começa. */
  velocidadePartida: VelocidadeDaPartida;
  /** Como a partida é mostrada: só os lances principais, os estendidos ou o jogo inteiro. */
  exibicaoPartida: ExibicaoDaPartida;
  /** Velocidade com que o calendário vira as folhas ao avançar os dias. */
  velocidadeAvanco: VelocidadeDoAvanco;
  /** Menos movimento: corta as animações (além da preferência do sistema). */
  menosMovimento: boolean;
  /** Sons do jogo (apitos, torcida, vinhetas). */
  sons: boolean;
  /** Volume dos sons, de 0 a 100. */
  volume: number;
  /** Barulho de fundo da torcida durante a partida. */
  torcida: boolean;
  /** Telas de comemoração (título, acesso, jogo grande, troca entre clube e seleção). */
  comemoracoes: boolean;
  /** Destaque da especialidade antes do lance que ela decide. */
  especialidadesNaPartida: boolean;
  /** Moeda dos valores (o jogo guarda em euros); "auto" segue o idioma. */
  moeda: "auto" | "BRL" | "EUR" | "USD" | "GBP";
  /** Como ver a partida: mini-campo, 2.5D, 3D (novo) ou o modo clássico (só texto). */
  visaoPartida: VisaoDaPartida;
  /** Na 2.5D: câmera de TV ou do alto. */
  camera25d: CameraDa25D;
  /** Na 2.5D: a entrada dos times, a saída e a volta do intervalo e o fim de jogo. */
  cenas25d: boolean;
  /** Na tela cheia em 3D: o nome em cima de quem está com a bola. */
  nomeNaBola: boolean;
  /** Na tela cheia em 3D: a qualidade da imagem e o limite de quadros. */
  video: Video;
  /** Motor da partida ao vivo: o novo, em tempo real (padrão), ou o antigo, por lances. */
  motorPartida: MotorDaPartida;
}

export const PADRAO: Preferencias = {
  velocidadePartida: "normal",
  exibicaoPartida: "principais",
  velocidadeAvanco: "normal",
  menosMovimento: false,
  sons: true,
  volume: 70,
  torcida: true,
  comemoracoes: true,
  especialidadesNaPartida: true,
  moeda: "auto",
  visaoPartida: "25d",
  camera25d: "tv",
  cenas25d: true,
  nomeNaBola: true,
  video: VIDEO_PADRAO,
  motorPartida: "tempo-real",
};

const CHAVE = "newbras:preferencias";
const ouvintes = new Set<() => void>();
let atual: Preferencias = ler();

function ler(): Preferencias {
  try {
    const bruto = globalThis.localStorage?.getItem(CHAVE);
    if (!bruto) return PADRAO;
    const lido = JSON.parse(bruto) as Partial<Preferencias>;
    return { ...PADRAO, ...lido, video: { ...VIDEO_PADRAO, ...lido.video } };
  } catch {
    return PADRAO;
  }
}

export function preferencias(): Preferencias {
  return atual;
}

export function mudarPreferencias(mudanca: Partial<Preferencias>): void {
  atual = { ...atual, ...mudanca };
  try {
    globalThis.localStorage?.setItem(CHAVE, JSON.stringify(atual));
  } catch {
    // Sem armazenamento: vale só até fechar a página.
  }
  aplicarNoDocumento(atual);
  for (const f of ouvintes) f();
}

/** Menos movimento vira uma classe no <html> que o CSS usa para cortar as animações. */
export function aplicarNoDocumento(p: Preferencias = atual): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("menos-movimento", p.menosMovimento);
}

export function usePreferencias(): Preferencias {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => atual,
    () => atual,
  );
}
