import { describe, expect, it } from "vitest";
import { timeDeTeste } from "../partida/teste-utils";
import { PartidaTempoReal } from "./partida";

/**
 * O goleiro com a bola nas mãos (bug visto pelo dono em 18/12: a bola parava nas mãos do goleiro
 * e logo depois saía gol, porque o atacante ficava colado nele e roubava a reposição).
 */
describe("motor em tempo real: o goleiro com a bola nas mãos", () => {
  it("o adversário se afasta e a reposição não vai direto para ele", () => {
    let segurou = 0;
    let colado = 0;
    let reposicoes = 0;
    let roubadas = 0;
    let golLogoDepois = 0;
    for (let i = 0; i < 6; i++) {
      const p = new PartidaTempoReal({
        semente: `goleiro-maos-${i}`,
        casa: timeDeTeste("A", 70),
        fora: timeDeTeste("B", 70),
      });
      let maosDesde: number | null = null;
      let goleiro: number | null = null;
      let soltouEm: number | null = null;
      let ultimaReposicao: { t: number; lado: "casa" | "fora"; roubada: boolean } | null = null;
      let placarAntes: [number, number] = [0, 0];
      while (!p.terminada) {
        p.avancar(0.1);
        const q = p.quadro();
        const comAMao = q.maos && q.dono !== null && p.todos[q.dono]!.goleiro;
        if (comAMao) {
          if (maosDesde === null) maosDesde = p.t;
          goleiro = q.dono;
          const g = p.todos[q.dono!]!;
          // Depois de 2 s com a bola, ninguém do outro time a menos de 4 m (dá tempo de se afastar).
          if (p.t - maosDesde > 2 && !p.cobranca) {
            segurou++;
            const perto = p.todos.some(
              (o) =>
                o.lado !== g.lado &&
                !o.expulso &&
                Math.hypot(o.corpo.pos.x - g.corpo.pos.x, o.corpo.pos.y - g.corpo.pos.y) < 4,
            );
            if (perto) colado++;
          }
        } else {
          if (maosDesde !== null && goleiro !== null) {
            reposicoes++;
            soltouEm = p.t;
            ultimaReposicao = { t: p.t, lado: p.todos[goleiro]!.lado, roubada: false };
          }
          maosDesde = null;
        }
        // Quem pega a bola logo depois da reposição: adversário a menos de 3 m do goleiro é roubo.
        if (soltouEm !== null && goleiro !== null && q.dono !== null && q.dono !== goleiro) {
          const g = p.todos[goleiro]!;
          const o = p.todos[q.dono]!;
          if (
            o.lado !== g.lado &&
            p.t - soltouEm < 1 &&
            Math.hypot(o.corpo.pos.x - g.corpo.pos.x, o.corpo.pos.y - g.corpo.pos.y) < 3
          )
            roubadas++;
          soltouEm = null;
        }
        // Um adversário dominou a bola longe do goleiro (cortou a reposição): o gol que vier é jogada
        // de verdade, não o bug.
        if (
          ultimaReposicao &&
          q.dono !== null &&
          p.todos[q.dono]!.lado !== ultimaReposicao.lado &&
          !p.todos[q.dono]!.goleiro
        )
          ultimaReposicao.roubada = true;
        // Gol do adversário até 3 s depois da reposição do goleiro, sem ninguém dele dominar a bola
        // antes: a bola saiu das mãos para o gol.
        for (const [k, lado] of [
          [0, "casa"],
          [1, "fora"],
        ] as const)
          if (
            q.placar[k] > placarAntes[k] &&
            ultimaReposicao &&
            ultimaReposicao.lado !== lado &&
            !ultimaReposicao.roubada &&
            p.t - ultimaReposicao.t < 3
          )
            golLogoDepois++;
        placarAntes = [q.placar[0], q.placar[1]];
      }
    }
    expect(reposicoes).toBeGreaterThan(20);
    expect(segurou).toBeGreaterThan(50);
    expect(colado / segurou).toBeLessThan(0.06);
    expect(roubadas).toBe(0);
    expect(golLogoDepois).toBe(0);
  }, 300000);
});
