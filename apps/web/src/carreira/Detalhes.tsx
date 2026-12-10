/**
 * Atributos na ficha do jogador: as 6 notas do cartão em cima e, embaixo, os sub-atributos de cada
 * uma. Os sub-atributos das características do jogador aparecem em amarelo.
 */
import {
  alturaDoJogador,
  atributoDoDetalhe,
  detalhesDaNota,
  NOTAS_GOLEIRO,
  NOTAS_LINHA,
  notasDoCartao,
  type Detalhe,
  type Detalhes,
  type Jogador,
  type NotaDoCartao,
  type Posicao,
} from "@newbras/data";
import { detalhesDoJogador } from "@newbras/engine";
import { t } from "@newbras/textos";

/** Sigla e nome de cada nota do cartão. */
export const NOTA: Record<NotaDoCartao, { sigla: string; nome: string }> = {
  VEL: { sigla: t("VEL"), nome: t("Velocidade") },
  FIN: { sigla: t("FIN"), nome: t("Finalização") },
  PAS: { sigla: t("PAS"), nome: t("Passe") },
  DRI: { sigla: t("DRI"), nome: t("Drible") },
  DEF: { sigla: t("DEF"), nome: t("Defesa") },
  FIS: { sigla: t("FÍS"), nome: t("Físico") },
  ELA: { sigla: t("ELA"), nome: t("Elasticidade") },
  ENC: { sigla: t("ENC"), nome: t("Encaixe") },
  REP: { sigla: t("REP"), nome: t("Reposição") },
  REF: { sigla: t("REF"), nome: t("Reflexo") },
  SAI: { sigla: t("SAÍ"), nome: t("Saída do gol") },
  COL: { sigla: t("COL"), nome: t("Colocação") },
};

/** Nome e o que mede cada sub-atributo. */
export const DETALHE: Record<Detalhe, { nome: string; mede: string }> = {
  aceleracao: { nome: t("Aceleração"), mede: t("Arranque nos primeiros metros.") },
  pique: { nome: t("Pique"), mede: t("Velocidade máxima na corrida.") },
  folego: { nome: t("Fôlego"), mede: t("Quanto aguenta correr no jogo.") },
  recuperacao: { nome: t("Recuperação"), mede: t("Quanto recupera entre um jogo e outro.") },
  forca: { nome: t("Força"), mede: t("Disputa de corpo.") },
  impulsao: { nome: t("Impulsão"), mede: t("Altura do salto.") },
  agressividade: { nome: t("Agressividade"), mede: t("Vontade de ir na dividida.") },
  finalizacao: { nome: t("Finalização"), mede: t("Precisão do chute dentro da área.") },
  posicionamento: { nome: t("Posicionamento"), mede: t("Aparecer no lugar certo para finalizar.") },
  voleio: { nome: t("Voleio"), mede: t("Chute de primeira, com a bola no ar.") },
  chuteLonge: { nome: t("Chute de longe"), mede: t("Precisão do chute de fora da área.") },
  forcaDoChute: { nome: t("Força do chute"), mede: t("Velocidade da bola no chute.") },
  precisaoDeCabeca: { nome: t("Precisão de cabeça"), mede: t("Direção da cabeçada.") },
  tempoDeBola: { nome: t("Tempo de bola"), mede: t("Subir na hora certa na disputa pelo alto.") },
  drible: { nome: t("Drible"), mede: t("Passar pelo marcador.") },
  controle: { nome: t("Controle de bola"), mede: t("Dominar e proteger a bola.") },
  agilidade: { nome: t("Agilidade"), mede: t("Mudar de direção rápido.") },
  equilibrio: { nome: t("Equilíbrio"), mede: t("Ficar de pé no contato.") },
  passeCurto: { nome: t("Passe curto"), mede: t("Precisão do passe perto.") },
  passeLongo: { nome: t("Passe longo"), mede: t("Precisão do lançamento.") },
  cruzamento: { nome: t("Cruzamento"), mede: t("Bola na área a partir da ponta.") },
  efeito: { nome: t("Efeito"), mede: t("Curva na bola.") },
  visao: { nome: t("Visão"), mede: t("Enxergar o passe que ninguém vê.") },
  reacao: { nome: t("Reação"), mede: t("Rapidez para reagir a um lance.") },
  desarme: { nome: t("Desarme em pé"), mede: t("Tirar a bola sem cair.") },
  carrinho: { nome: t("Carrinho"), mede: t("Desarme de carrinho.") },
  marcacao: { nome: t("Marcação"), mede: t("Acompanhar o adversário e fechar o espaço.") },
  interceptacao: { nome: t("Interceptação"), mede: t("Cortar o passe antes de chegar.") },
  frieza: { nome: t("Frieza"), mede: t("Sangue-frio na hora decisiva (personalidade).") },
  cobrancaDeFalta: {
    nome: t("Cobrança de falta"),
    mede: t("Nota de cobrança de falta (a mesma da escolha do cobrador)."),
  },
  batidaDePenalti: {
    nome: t("Pênalti"),
    mede: t("Nota de cobrança de pênalti (a mesma da escolha do cobrador)."),
  },
  reflexo: { nome: t("Reflexo"), mede: t("Reagir ao chute de perto.") },
  elasticidade: { nome: t("Elasticidade"), mede: t("Alcance do mergulho.") },
  colocacao: { nome: t("Colocação"), mede: t("Estar no lugar certo no gol.") },
  encaixe: { nome: t("Encaixe"), mede: t("Segurar a bola sem dar rebote.") },
  saida: { nome: t("Saída do gol"), mede: t("Sair no cruzamento e no um contra um.") },
  penalti: { nome: t("Defesa de pênalti"), mede: t("Pegar pênalti.") },
  reposicao: { nome: t("Reposição"), mede: t("Repor a bola com as mãos e os pés.") },
};

/** "1,85 m"; estimada (sem altura conhecida) leva "cerca de". */
export function textoDaAltura(j: Jogador): string {
  const { cm, estimada } = alturaDoJogador(j);
  const metros = (cm / 100).toFixed(2).replace(".", ",");
  return estimada ? t("cerca de {metros} m", { metros }) : t("{metros} m", { metros });
}

/** ", destro (perna ruim 4)"; vazio quando não se sabe o pé. */
export function textoDoPe(j: Jogador): string {
  if (!j.pe) return "";
  const pe = { D: t("destro"), E: t("canhoto"), A: t("ambidestro") }[j.pe];
  return j.pernaRuim !== undefined
    ? t(", {pe} (perna ruim {nota})", { pe, nota: j.pernaRuim })
    : t(", {pe}", { pe });
}

/** Altura curta para a carta: "1,85 m" ou "~1,85 m" (estimada). */
export function alturaCurta(j: Jogador): string {
  const { cm, estimada } = alturaDoJogador(j);
  return `${estimada ? "~" : ""}${(cm / 100).toFixed(2).replace(".", ",")} m`;
}

/** Pé curto para a carta: "Destro (4/5)", com a nota da perna ruim; "?" sem o pé. */
export function peCurto(j: Jogador): string {
  if (!j.pe) return "?";
  const pe = { D: t("Destro"), E: t("Canhoto"), A: t("Ambidestro") }[j.pe];
  return j.pernaRuim !== undefined ? t("{pe} ({nota}/5)", { pe, nota: j.pernaRuim }) : pe;
}

/** Cor pela escala do NewBras (mediana do banco perto de 45; 76 já é dos 2% melhores). */
export function corDoAtributo(v: number): string {
  if (v >= 76) return "#4ade80";
  if (v >= 64) return "#a3d977";
  if (v >= 50) return "#f4e04d";
  if (v >= 35) return "#ffa64d";
  return "#ff6b5c";
}

export function AtributosDaFicha({ j, data }: { j: Jogador; data: string }) {
  return (
    <PainelDeAtributos
      posicao={j.posicao}
      detalhes={detalhesDoJogador(j, data)}
      caracteristicas={j.caracteristicas}
    />
  );
}

/**
 * As 6 notas do cartão e os sub-atributos de cada uma (na ficha e no popup do jogador). Os
 * sub-atributos das características do jogador aparecem em amarelo.
 */
export function PainelDeAtributos({
  posicao,
  detalhes,
  caracteristicas = [],
  compacto = false,
}: {
  posicao: Posicao;
  detalhes: Detalhes;
  caracteristicas?: readonly string[];
  /** Uma coluna só (no popup). */
  compacto?: boolean;
}) {
  const notas = notasDoCartao(posicao, detalhes);
  const lista = posicao === "G" ? NOTAS_GOLEIRO : NOTAS_LINHA;
  const daCaracteristica = (d: Detalhe) => {
    const a = atributoDoDetalhe(posicao, d);
    return a !== undefined && caracteristicas.includes(a);
  };
  const linha = (d: Detalhe) => (
    <li key={d} className="flex justify-between py-px" title={DETALHE[d].mede}>
      <span className={daCaracteristica(d) ? "text-canarinho" : ""}>{DETALHE[d].nome}</span>
      <span className="font-bold" style={{ color: corDoAtributo(detalhes[d] ?? 1) }}>
        {detalhes[d] ?? "?"}
      </span>
    </li>
  );
  return (
    <div>
      <p className="mb-1 text-xs font-bold text-suave">{t("Atributos")}</p>
      <ul className="mb-2 grid grid-cols-6 gap-1 text-center">
        {lista.map((n) => (
          <li key={n} className="rounded bg-white/5 py-1" title={NOTA[n].nome}>
            <span
              className="block font-placar text-2xl font-bold leading-none"
              style={{ color: corDoAtributo(notas[n]) }}
            >
              {notas[n]}
            </span>
            <span className="text-[0.65rem] font-bold text-suave">{NOTA[n].sigla}</span>
          </li>
        ))}
      </ul>
      {posicao === "G" ? (
        // No goleiro cada nota é quase um sub-atributo só: uma lista basta.
        <ul className={`grid grid-cols-1 gap-x-4 text-sm ${compacto ? "" : "sm:grid-cols-2"}`}>
          {lista.flatMap((n) => detalhesDaNota(n)).map((d) => linha(d))}
          {linha("frieza")}
        </ul>
      ) : (
        <div
          className={`grid grid-cols-1 gap-x-4 gap-y-2 text-sm ${compacto ? "" : "sm:grid-cols-2"}`}
        >
          {lista.map((n) => (
            <div key={n}>
              <p className="flex justify-between border-b border-white/15 text-xs font-bold">
                <span>{NOTA[n].nome}</span>
                <span style={{ color: corDoAtributo(notas[n]) }}>{notas[n]}</span>
              </p>
              <ul>{detalhesDaNota(n).map((d) => linha(d))}</ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
