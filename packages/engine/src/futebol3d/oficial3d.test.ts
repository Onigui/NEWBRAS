import { describe, expect, it } from "vitest";
import type { OpcoesPartida, TimePartida } from "../partida/tipos";
import { timeDeExibicao } from "./elencos";
import type { Jogo3D } from "./jogo3d";
import { Partida3D } from "./oficial3d";

const humano = (t: TimePartida): TimePartida => ({ ...t, cpu: false });
const nova = (semente: string, extra: Partial<OpcoesPartida> = {}) =>
  new Partida3D({
    semente,
    casa: humano(timeDeExibicao("Rubro", 80, "4-3-3")),
    fora: timeDeExibicao("Celeste", 80, "4-4-2"),
    gravarMapas: true,
    ...extra,
  });
function ate(p: Partida3D, quando: (g: Jogo3D) => boolean, limite = 900): boolean {
  for (let k = 0; k < limite * 100 && !p.terminada; k++) {
    if (quando(p.jogo)) return true;
    p.jogo.umPasso();
  }
  return quando(p.jogo);
}
const parada = (g: Jogo3D) => g.arbitro.fase === "parada" && !!g.arbitro.parada?.arrumada;

describe("partida com corpo: o que a tela e a carreira usam", () => {
  it("os números fecham com o placar e com os lances", () => {
    for (const semente of ["numeros-1", "numeros-2"]) {
      const p = nova(semente);
      const r = p.simular();
      const gols = r.eventos.filter((e) => e.tipo === "gol" || e.tipo === "gol-contra");
      expect(gols.length).toBe(r.placar[0] + r.placar[1]);
      if (gols.length) expect(gols.at(-1)!.placar).toEqual(r.placar);
      for (const [lado, k] of [
        ["casa", 0],
        ["fora", 1],
      ] as const) {
        const e = r.estatisticas[lado];
        const dele = r.jogadores.filter((j) => j.time === lado);
        const contra = r.jogadores
          .filter((j) => j.time !== lado)
          .reduce((s, j) => s + j.golsContra, 0);
        expect(dele.reduce((s, j) => s + j.gols, 0) + contra).toBe(r.placar[k]);
        expect(e.chutesNoGol).toBeLessThanOrEqual(e.chutes);
        expect(e.chutesNoGol).toBeGreaterThanOrEqual(r.placar[k] - contra);
        expect(e.passesCertos).toBeLessThanOrEqual(e.passes);
        // Medido em 16 jogos: de 156 a 392 por time.
        expect(e.passes).toBeGreaterThan(120);
        expect(dele.reduce((s, j) => s + j.assistencias, 0)).toBeLessThanOrEqual(r.placar[k]);
        expect(r.eventos.filter((l) => l.tipo === "falta" && l.time === lado).length).toBe(
          e.faltas,
        );
      }
      expect(r.estatisticas.casa.posse + r.estatisticas.fora.posse).toBe(100);
      for (const j of r.jogadores) {
        expect(j.nota).toBeGreaterThanOrEqual(0.5);
        expect(j.nota).toBeLessThanOrEqual(10);
        expect(j.minutos).toBeLessThanOrEqual(90);
      }
      expect(r.eventos[0]!.tipo).toBe("inicio");
      expect(r.eventos.at(-1)!.tipo).toBe("fim");
      const minutos = r.eventos.map((e) => e.periodo * 1000 + e.minuto + (e.acrescimo ?? 0));
      expect(minutos).toEqual([...minutos].sort((a, b) => a - b));
      expect(Object.keys(r.mapas!.calor).length).toBeGreaterThanOrEqual(22);
      expect(r.mapas!.passes.length).toBeGreaterThan(60);
    }
  }, 120_000);

  it("a troca espera a bola parar, e quem entra fica com a vaga de quem saiu", () => {
    const p = nova("trocas-2");
    const g = p.jogo;
    expect(ate(p, (o) => o.arbitro.fase === "jogo")).toBe(true);
    const sai = p.emCampo("casa")[9]!;
    const entra = p.reservas("casa").find((id) => id !== "Rubro-0")!;
    const vaga = p.vagas("casa")[9];
    expect(p.substituir("casa", sai, entra)).toBe(true);
    expect(p.substituir("casa", sai, p.reservas("casa")[0]!)).toBe(false);
    expect(p.trocasRestantes("casa")).toBe(4);
    expect(p.trocasEsperando("casa")).toEqual([[sai, entra]]);
    expect(p.emCampo("casa")[9]).toBe(sai);
    // Uma em cada trezentas vezes a bola rola mais de dois minutos sem parar.
    expect(ate(p, parada, 300)).toBe(true);
    expect(p.emCampo("casa")[9]).toBe(entra);
    expect(p.vagas("casa")[9]).toEqual(vaga);
    expect(p.emCampo("casa").filter(Boolean)).toHaveLength(11);
    expect(g.doTime(0)).toHaveLength(11);
    const lance = p.eventos.findLast((e) => e.tipo === "substituicao")!;
    expect(lance).toMatchObject({ time: "casa", jogador: sai, outro: entra });
    // Quem saiu guarda o que fez, e quem entrou joga de verdade.
    expect(ate(p, (o) => o.eventos.some((e) => o.jogadores[e.jogador]?.id === entra), 500)).toBe(
      true,
    );
    expect(p.parcial().jogadores.filter((j) => j.time === "casa")).toHaveLength(12);
  }, 60_000);

  it("são cinco trocas em três paradas, e as do intervalo não gastam parada", () => {
    const p = nova("janelas");
    const { banco } = p.jogo.times[0];
    let feitas = 0;
    const trocar = () => {
      const sai = p
        .emCampo("casa")
        .slice(1)
        .find((id) => id && Number(id.split("-")[1]) < 15)!;
      return p.substituir("casa", sai, p.reservas("casa").at(-1)!);
    };
    for (; feitas < 3; feitas++) {
      expect(ate(p, (o) => o.arbitro.fase === "jogo")).toBe(true);
      expect(trocar()).toBe(true);
      expect(ate(p, parada)).toBe(true);
    }
    expect(banco.janelas).toBe(3);
    // A quarta fica esperando: já foram as três paradas. No intervalo, ela entra.
    expect(ate(p, (o) => o.arbitro.fase === "jogo")).toBe(true);
    expect(trocar()).toBe(true);
    expect(ate(p, (o) => o.arbitro.periodo === 2)).toBe(true);
    expect(banco.feitas).toBe(4);
    expect(banco.janelas).toBe(3);
  }, 60_000);

  it("machucado joga no sacrifício; o time do computador troca na primeira parada", () => {
    const p = nova("lesoes");
    const g = p.jogo;
    expect(ate(p, (o) => o.arbitro.fase === "jogo" && o.t > 6)).toBe(true);
    const [meu, deles] = [g.doTime(0)[7]!, g.doTime(1)[7]!];
    const inteiro = meu.corpo.fisico.maxima;
    g.lesionar(meu);
    g.lesionar(deles);
    // (Com o jogo correndo, o aviso só sairia na próxima parada.)
    g.avisarLesoes();
    const logo = g.t + 2;
    ate(p, (o) => o.t > logo, 5);
    expect(meu.corpo.fisico.maxima).toBeLessThan(inteiro * 0.7);
    p.decidirNaHora("casa", true);
    expect(ate(p, parada, 120)).toBe(true);
    expect(deles.ativo).toBe(false);
    expect(meu.ativo).toBe(true);
    expect(p.machucadosEmCampo("casa")).toEqual([meu.id]);
    // Lesão sem falta: o juiz para o jogo e devolve a bola.
    expect(ate(p, (o) => o.arbitro.fase === "jogo")).toBe(true);
    g.lesionar(g.doTime(1)[5]!, true);
    expect(g.arbitro.parada?.tipo).toBe("bola-ao-chao");
  }, 60_000);

  it("formação, tática, instruções individuais e plano B valem no meio do jogo", () => {
    const casa = humano(timeDeExibicao("Rubro", 80, "4-3-3"));
    const { tatica } = nova("x").jogo.times[0].plano;
    const p = nova("comandos", {
      casa: {
        ...casa,
        planos: {
          B: { tatica, formacao: "3-5-2" },
          C: null,
          gatilhos: [],
          aoDisparar: "perguntar",
        },
      },
    });
    p.jogo.avancar(20);
    expect(p.usarPlano("casa", "B")).toBe(true);
    expect(p.planoAtivo("casa")).toBe("B");
    expect(p.vagas("casa").filter((v) => v.posicao === "Z")).toHaveLength(3);
    expect(p.jogo.doTime(0).filter((j) => j.vaga.posicao === "Z")).toHaveLength(3);
    p.mudarInstrucoes("casa", { pressao: "pesada" });
    expect(p.jogo.times[0].inst.pressao).toBe("pesada");
    const id = p.emCampo("casa")[8]!;
    p.mudarIndividuais("casa", id, { bote: 1 });
    expect(p.individuais("casa")[id]).toEqual({ bote: 1 });
    expect(p.eventos.some((e) => e.tipo === "mudanca-tatica" && e.time === "casa")).toBe(true);
    expect(p.gritar("casa", "exigir")).not.toBeNull();
    expect(p.podeGritar("casa")).toBe(false);
    p.jogo.avancar(20);
    expect(p.jogo.arbitro.acabou).toBe(false);
  }, 60_000);

  it("mata-mata empatado vai para a prorrogação e para os pênaltis, um de cada vez", () => {
    // O agregado que empata qualquer placar: põe o jogo no fim e iguala.
    const p = nova("penaltis", { desempate: "prorrogacao" });
    const g = p.jogo;
    p.simularSozinha();
    while (!p.terminada && !g.arbitro.disputa) {
      g.placar[1] = g.placar[0];
      g.umPasso();
    }
    expect(g.arbitro.disputa).not.toBeNull();
    const placar = [...g.placar];
    while (!p.terminada) g.umPasso();
    expect(g.placar).toEqual(placar);
    const r = p.resultado();
    const batidas = r.eventos.filter((e) => e.tipo === "disputa-penaltis");
    expect(batidas.length).toBeGreaterThanOrEqual(6);
    batidas.forEach((e, k) => k && expect(e.time).not.toBe(batidas[k - 1]!.time));
    expect(new Set(batidas.slice(0, 10).map((e) => e.jogador)).size).toBe(
      Math.min(10, batidas.length),
    );
    expect(r.penaltis![0]).not.toBe(r.penaltis![1]);
    expect(r.vencedor).toBe(r.penaltis![0] > r.penaltis![1] ? "casa" : "fora");
    expect(r.eventos.some((e) => e.tipo === "inicio-prorrogacao")).toBe(true);
  }, 120_000);
});
