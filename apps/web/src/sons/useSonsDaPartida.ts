/**
 * Sons da partida ao vivo: apitos no começo e no fim de cada tempo, nas faltas e nos cartões; a
 * torcida no gol (grito para o time dela, lamento para o outro), o "uuuh" nos chutes para fora, nas
 * defesas e na trave, e o barulho de fundo enquanto a bola rola. A torcida é a do técnico (ou a do
 * mandante, num jogo só assistido).
 */
import { useEffect, useRef } from "react";
import type { Evento, LadoCampo } from "@newbras/engine";
import { usePreferencias } from "../opcoes/preferencias";
import { sons } from "./sons";

/** O "GOL!" aparece depois que a bola voa (a mesma espera da tela). */
const ATRASO_DO_GOL = 550;
/** Muitos lances de uma vez: o técnico pulou para o fim, só o apito final toca. */
const PULO = 25;

export function useSonsDaPartida(
  eventos: readonly Evento[],
  placar: readonly [number, number],
  rodando: boolean,
  terminada: boolean,
  humano: LadoCampo | null,
  /** Milissegundos entre o lance do gol e a torcida (na partida com corpo, a bola já entrou). */
  atrasoDoGol = ATRASO_DO_GOL,
  /** Na partida com corpo quem apita é o juiz do campo (`apitoDoJuiz`), na hora do gesto dele. */
  juizApita = false,
): void {
  // Começa do zero: o apito inicial ("inicio") já está nos lances quando a tela abre.
  const vistos = useRef(0);
  const placarAntes = useRef<[number, number]>([placar[0], placar[1]]);
  const torcedor: LadoCampo = humano ?? "casa";

  useEffect(() => {
    const novos = eventos.slice(vistos.current);
    vistos.current = eventos.length;
    const antes = placarAntes.current;
    placarAntes.current = [placar[0], placar[1]];
    if (!novos.length) return;
    if (novos.length > PULO) {
      if (terminada) sons.apitoFinal();
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const comIntervalo = novos.some((e) => e.tipo === "intervalo" || e.tipo === "fim-tempo-normal");
    for (const ev of novos) {
      switch (ev.tipo) {
        case "inicio":
        case "penalti":
          if (!juizApita) sons.apito();
          break;
        case "reinicio":
        case "inicio-prorrogacao":
          if (juizApita) break;
          // Chegou junto com o fim do tempo anterior: o apito do recomeço vem depois.
          if (comIntervalo) timers.push(setTimeout(sons.apito, 2200));
          else sons.apito();
          break;
        case "falta":
          // Com a vantagem o juiz não apita: abre os braços e o jogo segue.
          if (!ev.vantagem && !juizApita) sons.apitoFalta();
          break;
        case "impedimento":
          if (!juizApita) sons.apitoFalta();
          break;
        case "chute-fora":
          sons.quase(0.8);
          break;
        case "defesa":
          sons.quase(0.9);
          break;
        case "intervalo":
        case "fim-tempo-normal":
          sons.apitoDuplo();
          break;
        case "fim":
          sons.apitoFinal();
          break;
        case "cartao-amarelo":
          sons.cartao();
          break;
        case "cartao-vermelho":
          sons.cartao(true);
          break;
        case "chute-trave":
          sons.quase(1.25);
          break;
        case "gol":
        case "gol-contra": {
          // Quem marcou sai do placar (no gol contra, o time do evento não diz o lado).
          const lado: LadoCampo =
            placar[0] > antes[0] ? "casa" : placar[1] > antes[1] ? "fora" : (ev.time ?? "casa");
          timers.push(
            setTimeout(() => (lado === torcedor ? sons.gol() : sons.golSofrido()), atrasoDoGol),
          );
          break;
        }
      }
    }
    return () => timers.forEach(clearTimeout);
  }, [eventos, placar, terminada, torcedor, atrasoDoGol, juizApita]);

  // Barulho de fundo: liga com a bola rolando, desliga na pausa, no fim e ao sair da tela.
  const { sons: ligado, torcida, volume } = usePreferencias();
  useEffect(() => sons.ajustar(), [ligado, volume]);
  useEffect(() => {
    sons.ambiente(rodando && !terminada && ligado && torcida);
    return () => sons.ambiente(false);
  }, [rodando, terminada, ligado, torcida]);
}
