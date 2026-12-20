import { describe, expect, it } from "vitest";
import { simularRapido } from "../competicoes/rapida";
import { taticaDoEstilo } from "../partida/tatica";
import { timeDeTeste } from "../partida/teste-utils";
import { Rng } from "../rng";
import { simularPartidaTR } from "./oficial";
import { PartidaTempoReal } from "./partida";

/**
 * Os números de todo o jogo com o motor em tempo real (17p, etapa 5, parte 4): as estatísticas
 * proporcionais, as notas, os empates e a simulação rápida dos jogos do mundo.
 */
describe("motor em tempo real: os números do jogo", () => {
  it("estatísticas de 90 minutos, notas na média do futebol e empates na medida", () => {
    let passes = 0;
    let desarmes = 0;
    let distancia = 0;
    let corredores = 0;
    let empates = 0;
    let saiuAtras = 0;
    let empatou = 0;
    const notas: Record<string, number[]> = {};
    const melhores: number[] = [];
    const n = 48;
    for (let k = 0; k < n; k++) {
      const r = simularPartidaTR({
        semente: `numeros-${k}`,
        casa: timeDeTeste(`C${k % 7}`, 70),
        fora: timeDeTeste(`F${k % 5}`, 70),
      });
      passes += r.estatisticas.casa.passes + r.estatisticas.fora.passes;
      desarmes += r.estatisticas.casa.desarmes + r.estatisticas.fora.desarmes;
      for (const j of r.jogadores) {
        if (j.minutos < 60 || !j.papel) continue;
        (notas[j.papel.posicao] ??= []).push(j.nota);
        if (j.minutos >= 85 && j.papel.posicao !== "GOL") {
          distancia += j.distancia;
          corredores++;
        }
      }
      melhores.push(Math.max(...r.jogadores.map((j) => j.nota)));
      if (r.placar[0] === r.placar[1]) empates++;
      const gols = r.eventos.filter((e) => e.tipo === "gol" || e.tipo === "gol-contra");
      if (gols.length) {
        saiuAtras++;
        let saldo = 0;
        let igualou = false;
        for (const g of gols) {
          saldo += g.time === gols[0]!.time ? 1 : -1;
          if (saldo === 0) igualou = true;
        }
        if (igualou) empatou++;
      }
    }
    // Proporcionais: uns 950 passes, 30 desarmes e 10,5 km por jogador de linha.
    expect(passes / n).toBeGreaterThan(750);
    expect(passes / n).toBeLessThan(1200);
    expect(desarmes / n).toBeGreaterThan(20);
    expect(desarmes / n).toBeLessThan(45);
    expect(distancia / corredores).toBeGreaterThan(9000);
    expect(distancia / corredores).toBeLessThan(12000);
    // Notas: média de uns 6,4; nenhuma posição muito acima ou abaixo (antes zagueiros e
    // laterais ficavam com 5,4).
    const todas = Object.values(notas).flat();
    const media = todas.reduce((s, x) => s + x, 0) / todas.length;
    expect(media).toBeGreaterThan(6.1);
    expect(media).toBeLessThan(6.8);
    for (const [pos, lista] of Object.entries(notas)) {
      if (lista.length < 30) continue;
      const m = lista.reduce((s, x) => s + x, 0) / lista.length;
      expect(m, pos).toBeGreaterThan(5.6);
      // (Faixa larga de propósito: os números de referência ficam para o dono decidir depois que
      // tudo estiver funcionando, sem ajuste fino agora; regra de 20/12/2026.)
      expect(m, pos).toBeLessThan(7.25);
    }
    expect(melhores.reduce((s, x) => s + x, 0) / n).toBeGreaterThan(7.5);
    // Empates: antes 39% (o técnico da CPU recuava cedo e o adversário empatava em 55% dos jogos).
    expect(empates / n).toBeLessThan(0.36);
    // Quem saiu atrás e empatou: voltou para uns 55% com o bloco baixo esperando no campo (parte
    // 7). Fica a faixa larga até o dono decidir os números (regra de 20/12/2026).
    expect(empatou / saiuAtras).toBeLessThan(0.62);
  }, 300000);

  it("pressionar cansa: o time da pressão alta termina o jogo com menos fôlego", () => {
    let pressiona = 0;
    let outro = 0;
    for (let k = 0; k < 4; k++) {
      const p = new PartidaTempoReal({
        semente: `cansaco-${k}`,
        casa: timeDeTeste("E1", 70, { tatica: taticaDoEstilo("pressao-alta"), cpu: false }),
        fora: timeDeTeste("D1", 70, { cpu: false }),
      });
      while (!p.terminada) p.avancar(10);
      const energia = (l: "casa" | "fora") =>
        p.times[l].jogadores
          .filter((j) => !j.goleiro)
          .reduce((t, j) => t + (j.corpo.energia ?? 1), 0) / 10;
      pressiona += energia("casa");
      outro += energia("fora");
    }
    expect(pressiona).toBeLessThan(outro - 0.3);
  }, 120000);

  it("a simulação rápida dos jogos do mundo dá os números do motor", () => {
    const rng = new Rng("rapida-motor");
    const medir = (casa: number, fora: number) => {
      let gols = 0;
      let vitorias = 0;
      let empates = 0;
      const n = 20000;
      for (let i = 0; i < n; i++) {
        const r = simularRapido(rng, casa, fora);
        gols += r.placar[0] + r.placar[1];
        if (r.placar[0] > r.placar[1]) vitorias++;
        else if (r.placar[0] === r.placar[1]) empates++;
      }
      return { gols: gols / n, vitorias: vitorias / n, empates: empates / n };
    };
    // Motor (360 jogos): iguais 2,52 gols, 50% do mandante, 28% de empates; favorito em casa 84%
    // (12% de empates); favorito fora: o mandante vence 15% (19% de empates).
    const iguais = medir(70, 70);
    expect(iguais.gols).toBeGreaterThan(2.2);
    expect(iguais.gols).toBeLessThan(2.7);
    expect(iguais.vitorias).toBeGreaterThan(0.44);
    expect(iguais.vitorias).toBeLessThan(0.55);
    expect(iguais.empates).toBeGreaterThan(0.22);
    expect(iguais.empates).toBeLessThan(0.32);
    const favorito = medir(75, 65);
    expect(favorito.vitorias).toBeGreaterThan(0.78);
    expect(favorito.empates).toBeLessThan(0.17);
    const zebra = medir(65, 75);
    expect(zebra.vitorias).toBeLessThan(0.22);
  });
});
