import { describe, expect, it } from "vitest";
import { FORMACOES } from "../partida/formacoes";
import { COMPORTAMENTO } from "../partida/funcoes";
import {
  comInstrucoes,
  INSTRUCOES_PADRAO,
  TATICA_PADRAO,
  type Instrucoes,
} from "../partida/tatica";
import { timeDeTeste } from "../partida/teste-utils";
import { alvoSemBola } from "./forma";
import { PartidaTempoReal } from "./partida";

/**
 * As instruções de equipe no motor em tempo real (17p, etapa 5, parte 5). Antes, só linha, bloco,
 * pressão, largura e bote mudavam alguma coisa; saída de bola, ritmo, passe, atacar por, lado,
 * último terço, ao recuperar, ao perder e fechar eram ignorados.
 */
function jogos(mudar: Partial<Instrucoes>, semente: string, n = 5) {
  const est = {
    cruzamentos: 0,
    chutes: 0,
    botes: 0,
    passes: 0,
    longos: 0,
    metros: 0,
  };
  for (let k = 0; k < n; k++) {
    const p = new PartidaTempoReal({
      semente: `${semente}-${k}`,
      casa: timeDeTeste("E1", 70, { tatica: comInstrucoes(TATICA_PADRAO, mudar), cpu: false }),
      fora: timeDeTeste("D1", 70, { cpu: false }),
      gravarMapas: true,
    });
    while (!p.terminada) p.avancar(10);
    const e = p.times.casa.est;
    est.cruzamentos += e.cruzamentos;
    est.chutes += e.chutes;
    est.botes += e.desarmes + e.faltas;
    for (const passe of p.passesGravados ?? []) {
      if (passe.time !== "casa") continue;
      const m = Math.hypot(passe.x2 - passe.x1, passe.y2 - passe.y1);
      est.passes++;
      est.metros += m;
      if (m > 30) est.longos++;
    }
  }
  return est;
}

describe("motor em tempo real: as instruções de equipe mudam o jogo", () => {
  // (Mesmas sementes e dez jogos para os dois lados: comparar jogos diferentes dava muito ruído.)
  it("passe longo lança mais e mais longe que o passe curto", () => {
    const longo = jogos({ passe: 1 }, "passe", 10);
    const curto = jogos({ passe: -1 }, "passe", 10);
    expect(longo.longos / longo.passes).toBeGreaterThan((curto.longos / curto.passes) * 1.3);
    expect(longo.metros / longo.passes).toBeGreaterThan(curto.metros / curto.passes);
  }, 120000);

  it("atacar pelas laterais cruza mais que atacar pelo meio", () => {
    const pontas = jogos({ atacarPor: "laterais", largura: 1 }, "lados", 40);
    const meio = jogos({ atacarPor: "meio", largura: -1 }, "lados", 40);
    expect(pontas.cruzamentos).toBeGreaterThan(meio.cruzamentos * 1.08);
  }, 120000);

  it("no último terço, chutar mais chuta mais que trabalhar até a área", () => {
    // Mesmas sementes nos dois (menos ruído do que comparar jogos diferentes).
    const chuta = jogos({ ultimoTerco: 1 }, "terco", 10);
    const trabalha = jogos({ ultimoTerco: -1 }, "terco", 10);
    // (Comando é preferência: com espaço, quem trabalha a bola também chuta; a diferença é menor.)
    expect(chuta.chutes).toBeGreaterThan(trabalha.chutes * 1.03);
  }, 120000);

  it("a contrapressão põe mais gente em cima de quem recuperou a bola", () => {
    // Nos 3 s depois de a casa perder a bola no meio de gente (dois ou mais da casa a 10 m dela,
    // fora das mãos do goleiro): quantos da casa estão a até 5 m de quem está com ela. (Antes media
    // desarmes e faltas, mas com um bote por vez em quem tem a bola, o número de botes quase não
    // muda; o que muda é o cerco.)
    const cerco = (mudar: Partial<Instrucoes>) => {
      let soma = 0;
      let amostras = 0;
      for (let k = 0; k < 12; k++) {
        const p = new PartidaTempoReal({
          semente: `contrapressao-${k}`,
          casa: timeDeTeste("E1", 70, { tatica: comInstrucoes(TATICA_PADRAO, mudar), cpu: false }),
          fora: timeDeTeste("D1", 70, { cpu: false }),
        });
        let antes = p.posse;
        let perdeuEm: number | null = null;
        while (!p.terminada) {
          p.avancar(0.2);
          if (p.cobranca) {
            perdeuEm = null;
            antes = p.posse;
            continue;
          }
          if (antes === "casa" && p.posse === "fora") {
            const b = p.bola;
            const vizinhos = p.times.casa.jogadores.filter(
              (o) => Math.hypot(o.corpo.pos.x - b.x, o.corpo.pos.y - b.y) < 10,
            ).length;
            perdeuEm = vizinhos >= 2 && p.maosDesde === null ? p.t : null;
          }
          if (p.posse === "casa") perdeuEm = null;
          if (perdeuEm !== null && p.t - perdeuEm < 3 && p.dono !== null) {
            const d = p.todos[p.dono]!;
            soma += p.times.casa.jogadores.filter(
              (o) => Math.hypot(o.corpo.pos.x - d.corpo.pos.x, o.corpo.pos.y - d.corpo.pos.y) < 5,
            ).length;
            amostras++;
          }
          antes = p.posse;
        }
      }
      return soma / Math.max(1, amostras);
    };
    // (Efeito ainda pequeno: quem recupera sai jogando rápido; fica anotado na auditoria.)
    expect(cerco({ aoPerder: 1 })).toBeGreaterThan(cerco({ aoPerder: -1 }) * 1.02);
  }, 300000);

  it("sem a bola: fechar o meio aperta, o contra-ataque dispara e a bola descoberta recua a zaga", () => {
    const [, lateral, zagueiro, , , , volante, , , atacante] = FORMACOES["4-4-2"];
    const inst = (m: Partial<Instrucoes> = {}): Instrucoes => ({ ...INSTRUCOES_PADRAO, ...m });
    const defesa = { fase: "defesa" as const, bola: { x: 50, y: 34 }, linhaDoAdversario: 80 };
    const ataque = { fase: "ataque" as const, bola: { x: 50, y: 34 }, linhaDoAdversario: 80 };
    const largura = (m: Partial<Instrucoes>) =>
      Math.abs(alvoSemBola(lateral!, COMPORTAMENTO["lateral-defensivo"], inst(m), defesa).y - 34);
    expect(largura({ fechar: "meio" })).toBeLessThan(largura({}));
    expect(largura({ fechar: "pontas" })).toBeGreaterThan(largura({}));
    // (O meia; o centroavante já joga colado na linha do impedimento.)
    const meia = COMPORTAMENTO["meio-campista"];
    const contra = alvoSemBola(volante!, meia, inst(), { ...ataque, contraAtaque: true });
    const normal = alvoSemBola(volante!, meia, inst(), ataque);
    expect(contra.x).toBeGreaterThan(normal.x + 5);
    const coberta = alvoSemBola(zagueiro!, COMPORTAMENTO.zagueiro, inst({ linha: 1 }), defesa);
    const descoberta = alvoSemBola(zagueiro!, COMPORTAMENTO.zagueiro, inst({ linha: 1 }), {
      ...defesa,
      bolaDescoberta: true,
    });
    expect(coberta.x - descoberta.x).toBeGreaterThan(5);
    // No bloco baixo, o atacante fica na frente como saída para o contra-ataque.
    const vol = alvoSemBola(volante!, COMPORTAMENTO.volante, inst({ bloco: -1 }), defesa);
    const ata = alvoSemBola(atacante!, COMPORTAMENTO.centroavante, inst({ bloco: -1 }), defesa);
    const volNormal = alvoSemBola(volante!, COMPORTAMENTO.volante, inst(), defesa);
    const ataNormal = alvoSemBola(atacante!, COMPORTAMENTO.centroavante, inst(), defesa);
    expect(volNormal.x - vol.x).toBeGreaterThan(ataNormal.x - ata.x + 2);
  });
});
