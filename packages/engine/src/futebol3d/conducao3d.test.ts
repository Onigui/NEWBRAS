import { describe, expect, it } from "vitest";
import { Corpo } from "./corpo";
import { timeDeExibicao } from "./elencos";
import { CABECA, PE_DIREITO, PE_ESQUERDO } from "./esqueleto";
import { Jogo3D } from "./jogo3d";
import { dist } from "./vetor";

const corpo = () =>
  Object.assign(new Corpo({ maxima: 8.6, agil: 0.7, altura: 1.83 }), { alerta: 0 });

describe("partida com corpo: o velocista", () => {
  it("no pique o joelho sobe na frente; devagar, não", () => {
    /** Quanto o pé, ainda no alto, passa à frente do quadril (m). */
    const sobe = (v: number) => {
      const c = corpo();
      c.colocar(0, 0, 0);
      c.embalar({ x: 0, y: -v });
      let maior = -9;
      for (let k = 0; k < 300; k++) {
        c.quer = { x: 0, y: -v };
        c.andar();
        if (k < 150) continue;
        for (const pe of [PE_ESQUERDO, PE_DIREITO]) {
          const p = c.junta(pe);
          if (p.z > 0.36) maior = Math.max(maior, c.y - p.y);
        }
      }
      return maior;
    };
    expect(sobe(8.4)).toBeGreaterThan(0.38);
    expect(sobe(4)).toBeLessThan(0.2);
  });

  it("na arrancada o tronco vai à frente, e em pé ele fica quando embala", () => {
    const c = corpo();
    c.colocar(0, 0, 0);
    const vai: number[] = [];
    for (let k = 0; k < 300; k++) {
      c.quer = { x: 0, y: -8.4 };
      c.andar();
      vai.push(c.y - c.junta(CABECA).y);
    }
    const arrancando = Math.max(...vai.slice(20, 80));
    const embalado = vai.slice(250).reduce((a, b) => a + b, 0) / 50;
    expect(arrancando).toBeGreaterThan(embalado + 0.12);
  });
});

describe("partida com corpo: quem leva a bola", () => {
  it("protege do marcador, finge antes de sair, e o cruzamento também é rasteiro", () => {
    let segundos = 0;
    let tomadas = 0;
    let protegeu = 0;
    let fingiu = 0;
    const cruz = { alto: 0, chao: 0 };
    for (let k = 0; k < 6; k++) {
      const g = new Jogo3D({
        semente: `leva-${k}`,
        diaNormal: true,
        neutro: true,
        casa: timeDeExibicao("Rubro", 92, "4-3-3"),
        fora: timeDeExibicao("Celeste", 92, "4-4-2"),
      });
      let vistos = 0;
      let antes = -1;
      while (!g.arbitro.acabou && g.t < 900) {
        const dono = g.jogadores[g.ultimo];
        const colado = !!dono && g.destinatario < 0 && dist(dono.corpo, g.bola.p) < 1.5;
        g.umPasso();
        if (g.arbitro.fase === "jogo") segundos += 0.01;
        for (; vistos < g.eventos.length; vistos++) {
          const e = g.eventos[vistos]!;
          if (e.tipo === "desarme" && colado) tomadas++;
          if (e.tipo === "cruzamento" && !g.arbitro.parada)
            cruz[g.bola.v.z > 2 ? "alto" : "chao"]++;
        }
        const i = g.jogadores[g.ultimo]?.intencao;
        if (i?.tipo === "conduzir" && i.guarda !== undefined && g.passo % 10 === 0) protegeu += 0.1;
        const f = dono?.corpo.gingando ? dono.i : -1;
        if (f >= 0 && f !== antes) fingiu++;
        antes = f;
      }
    }
    const jogos = segundos / 500;
    // Antes do estudo 4, bem mais bola era tirada do pé de quem a levava; ele não protegia nem fingia, e
    // todo cruzamento era pelo alto.
    // (Subiu de 9 para perto de 14 quando quem corre do lado passou a disputar no ombro: 14,5 e 13,6 em duas
    // medidas de 16 jogos. De um jogo para o outro varia de 6 a 22, daí a folga com só seis.)
    expect(tomadas / jogos).toBeLessThan(17.5);
    expect(protegeu / jogos).toBeGreaterThan(4);
    expect(fingiu / jogos).toBeGreaterThan(6);
    expect(cruz.chao).toBeGreaterThan(3);
    expect(cruz.alto).toBeGreaterThan(cruz.chao);
  }, 240_000);
});
