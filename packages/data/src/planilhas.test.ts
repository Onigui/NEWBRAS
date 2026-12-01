import { describe, expect, it } from "vitest";
import { detectarSeparador, escreverCsv, lerCsv } from "./csv";
import { forcaDosAtributos } from "./atributos";
import { bancoExemplo } from "./exemplo.test-utils";
import {
  exportarClubesCsv,
  exportarJogadoresCsv,
  importarClubesCsv,
  importarJogadoresCsv,
} from "./planilhas";
import { Banco } from "./schemas/banco";
import { notasDoCartao } from "./detalhes";

describe("CSV", () => {
  it("lê aspas, aspas duplas, quebras de linha e BOM", () => {
    const texto = '\uFEFFnome,obs\n"Silva, J.","disse ""oi""\nem duas linhas"\n';
    expect(lerCsv(texto)).toEqual([
      ["nome", "obs"],
      ["Silva, J.", 'disse "oi"\nem duas linhas'],
    ]);
  });

  it("detecta ponto e vírgula, separador do Excel em português", () => {
    expect(detectarSeparador("id;nome\n1;Zico")).toBe(";");
    expect(detectarSeparador("id,nome\n1,Zico")).toBe(",");
  });

  it("escreve e lê de volta sem perder nada", () => {
    const linhas = [
      ["a", 'b "c"', "d;e"],
      ["1", "", "x\ny"],
    ];
    expect(lerCsv(escreverCsv(linhas, ";"), ";")).toEqual(linhas.map((l) => l));
  });
});

describe("planilha de jogadores", () => {
  it("exporta e importa de volta os mesmos jogadores", () => {
    const banco = Banco.parse(bancoExemplo());
    banco.jogadores[0]!.contrato!.multaRescisoria = 5_000_000;
    const csv = exportarJogadoresCsv(banco.jogadores, ";");
    const r = importarJogadoresCsv(csv);
    expect(r.problemas).toEqual([]);
    expect(r.itens).toEqual(banco.jogadores);
  });

  it("entende nomes em português, datas dd/mm/aaaa e acentos", () => {
    const csv = [
      "id;nome;nascimento;nacionalidade;posicao;lado;forca;potencial;caracteristica_1;caracteristica_2;estrela;clube",
      "bra-zico;Zico;03/03/1953;bra;Meia;;95;;Armação;Finalização;sim;",
      "bra-taffarel;Taffarel;08/05/1966;BRA;Goleiro;;88;90;Defesa de pênalti;reflexo;não;",
    ].join("\n");
    const r = importarJogadoresCsv(csv);
    expect(r.problemas).toEqual([]);
    expect(r.itens[0]).toMatchObject({
      nascimento: "1953-03-03",
      nacionalidade: "BRA",
      posicao: "M",
      lado: "C",
      potencial: 95,
      caracteristicas: ["armacao", "finalizacao"],
      estrela: true,
    });
    expect(r.itens[1]!.caracteristicas).toEqual(["penalti", "reflexo"]);
  });

  it("lê os atributos: completos valem como estão, parciais completam o perfil", () => {
    const cab =
      "id,nome,nascimento,nacionalidade,posicao,lado,forca,potencial,caracteristica_1,velocidade,resistencia,forca_fisica,finalizacao,chute_longe,cabeceio,drible,passe,cruzamento,armacao,desarme,marcacao";
    const completo = "bra-a,Ana,2000-01-01,BRA,A,C,50,90,,95,60,60,80,70,60,88,60,50,55,30,30";
    const parcial = "bra-b,Bia,2000-01-01,BRA,A,C,70,90,drible,99,,,,,,,,,,,";
    const r = importarJogadoresCsv([cab, completo, parcial].join("\n"));
    expect(r.problemas).toEqual([]);
    const [a, b] = r.itens;
    expect(a?.atributos.velocidade).toBe(95);
    expect(a?.caracteristicas).toEqual(["velocidade", "drible"]);
    expect(a?.forca).toBe(forcaDosAtributos("A", a?.atributos ?? {}));
    expect(b?.atributos.velocidade).toBe(99);
    expect(b?.caracteristicas[0]).toBe("velocidade");
    const volta = importarJogadoresCsv(exportarJogadoresCsv(r.itens)).itens;
    expect(volta).toEqual(r.itens);
  });

  it("lê sub-atributos, altura, pé e perna ruim; o atributo vira a média dos sub-atributos", () => {
    const cab =
      "id,nome,nascimento,nacionalidade,posicao,lado,forca,potencial,altura,pe,perna_ruim,sub_aceleracao,sub_pique,sub_forca_do_chute,sub_frieza";
    const linha = "bra-c,Caio,2000-01-01,BRA,A,C,70,90,186,canhoto,4,90,80,88,77";
    const r = importarJogadoresCsv([cab, linha].join("\n"));
    expect(r.problemas).toEqual([]);
    const c = r.itens[0]!;
    expect(c).toMatchObject({ altura: 186, pe: "E", pernaRuim: 4 });
    expect(c.detalhes).toEqual({ aceleracao: 90, pique: 80, forcaDoChute: 88, frieza: 77 });
    expect(c.atributos.velocidade).toBe(85);
    expect(c.atributos.chuteLonge).toBe(88);
    const volta = importarJogadoresCsv(exportarJogadoresCsv(r.itens)).itens;
    expect(volta).toEqual(r.itens);
  });

  it("com o jogador já no banco, a linha muda só as colunas preenchidas", () => {
    const banco = Banco.parse(bancoExemplo());
    const j = banco.jogadores.find((x) => x.posicao !== "G")!;
    const existentes = new Map(banco.jogadores.map((x) => [x.id, x]));
    const csv = ["id;sub_aceleracao;sub_pique;altura", `${j.id};40;50;171`].join("\n");
    const r = importarJogadoresCsv(csv, existentes);
    expect(r.problemas).toEqual([]);
    const novo = r.itens[0]!;
    expect(novo.nome).toBe(j.nome);
    expect(novo.clube).toBe(j.clube);
    expect(novo.nascimento).toBe(j.nascimento);
    expect(novo.altura).toBe(171);
    expect(novo.atributos.velocidade).toBe(45);
    expect(novo.atributos.passe).toBe(j.atributos.passe);
    // Potencial abaixo da força de hoje não barra a atualização (a força é recalculada).
    const baixo = importarJogadoresCsv(
      ["id;potencial;sub_aceleracao", `${j.id};${j.forca - 5};40`].join("\n"),
      existentes,
    );
    expect(baixo.problemas).toEqual([]);
    expect(baixo.itens[0]!.potencial).toBeGreaterThanOrEqual(baixo.itens[0]!.forca);
  });

  it("monta os sub-atributos a partir das 6 notas do cartão", () => {
    const cab =
      "id,nome,nascimento,nacionalidade,posicao,lado,forca,potencial,altura,posicoes_campo,nota_vel,nota_fin,nota_pas,nota_dri,nota_def,nota_fis";
    const linha = "bra-d,Davi,1998-05-05,BRA,M,C,70,80,180,VOL,48,74,87,73,78,82";
    const r = importarJogadoresCsv([cab, linha].join("\n"));
    expect(r.problemas).toEqual([]);
    const d = r.itens[0]!;
    const notas = notasDoCartao("M", {
      ...d.detalhes,
      frieza: 60,
      cobrancaDeFalta: 70,
      batidaDePenalti: 65,
    });
    // As notas batem (perto: frieza e bola parada entram com o valor do jogo).
    expect(Math.abs(notas.VEL - 48)).toBeLessThanOrEqual(1);
    expect(Math.abs(notas.PAS - 87)).toBeLessThanOrEqual(3);
    expect(Math.abs(notas.DEF - 78)).toBeLessThanOrEqual(1);
    expect(Math.abs(notas.FIS - 82)).toBeLessThanOrEqual(1);
    // Os sub-atributos variam dentro da nota (não são todos iguais).
    expect(
      new Set([d.detalhes?.passeCurto, d.detalhes?.visao, d.detalhes?.cruzamento]).size,
    ).toBeGreaterThan(1);
  });

  it("aponta a linha da planilha com problema e importa as outras", () => {
    const csv = [
      "id,nome,nascimento,nacionalidade,posicao,lado,forca,potencial,caracteristica_1",
      "ok-1,Bom,2001-01-01,BRA,A,C,60,70,finalizacao",
      "ruim-1,Ruim,2001-01-01,BRA,A,C,90,70,finalizacao",
    ].join("\n");
    const r = importarJogadoresCsv(csv);
    expect(r.itens).toHaveLength(1);
    expect(r.problemas[0]!.onde).toMatch(/^linha 3/);
  });
});

describe("planilha de clubes", () => {
  it("exporta e importa de volta os mesmos clubes, com rivais separados por |", () => {
    const banco = Banco.parse(bancoExemplo());
    const csv = exportarClubesCsv(banco.clubes);
    expect(csv).toContain("bra-flamengo");
    const r = importarClubesCsv(csv);
    expect(r.problemas).toEqual([]);
    expect(r.itens).toEqual(banco.clubes);
  });

  it("leva a coluna filial_de das equipes B", () => {
    const dados = bancoExemplo();
    dados.clubes![1]!.filialDe = "bra-santos";
    const banco = Banco.parse(dados);
    const r = importarClubesCsv(exportarClubesCsv(banco.clubes));
    expect(r.itens[1]?.filialDe).toBe("bra-santos");
  });
});
