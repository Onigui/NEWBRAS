import { describe, expect, it } from "vitest";
import { timeDeTeste } from "../partida/teste-utils";
import { PartidaTempoReal } from "./partida";

/**
 * Ninguém se teletransporta no campo (bugs visuais vistos pelo dono em 18/12): de um passo do
 * motor para o outro (0,1 s), um jogador anda no máximo o que uma corrida permite. Os saltos que
 * ficam são os de quando a tela não mostra o jogo correndo (saída depois do gol, intervalo,
 * substituição, expulsão) e o do cobrador que estava a mais de 20 m da bola (a tela mostra ele
 * surgindo no lugar, sem deslizar).
 */
describe("motor em tempo real: ninguém se teletransporta", () => {
  it("de um passo para o outro, só os saltos permitidos", () => {
    const permitidos = /gol|intervalo|reinicio|inicio|substituicao|cartao-vermelho|fim/;
    const proibidos: string[] = [];
    let cobradorLonge = 0;
    for (let i = 0; i < 3; i++) {
      const p = new PartidaTempoReal({
        semente: `saltos-${i}`,
        casa: timeDeTeste("A", 70),
        fora: timeDeTeste("B", 70),
      });
      let antes = p.quadro().posicoes.slice();
      let lidos = 0;
      let cobrancaAntes = p.cobranca;
      while (!p.terminada) {
        p.avancar(0.1);
        const q = p.quadro();
        // A saída depois da comemoração do gol: todos vão para o seu campo de uma vez (a tela os
        // mostra surgindo no lugar).
        const saidaDepoisDoGol = p.cobranca?.tipo === "saida" && cobrancaAntes === null;
        cobrancaAntes = p.cobranca;
        const novos = p.eventos.slice(lidos).map((e) => e.tipo);
        lidos = p.eventos.length;
        for (let k = 0; k < q.posicoes.length / 2; k++) {
          const d = Math.hypot(
            q.posicoes[2 * k]! - antes[2 * k]!,
            q.posicoes[2 * k + 1]! - antes[2 * k + 1]!,
          );
          if (d <= 1.5) continue;
          if (novos.some((t) => permitidos.test(t)) || saidaDepoisDoGol) continue;
          // O cobrador posto na bola: ele estava a mais de 20 m dela.
          if (p.cobranca?.cobrador === k && d > 19) {
            cobradorLonge++;
            continue;
          }
          proibidos.push(
            `partida ${i}, ${p.t.toFixed(1)} s, jogador ${k}: ${d.toFixed(1)} m (${novos.join(",")})`,
          );
        }
        antes = q.posicoes.slice();
      }
    }
    expect(proibidos).toEqual([]);
    // Cobrador muito longe é raro (o batedor costuma estar perto).
    expect(cobradorLonge).toBeLessThan(40);
  }, 300000);
});
