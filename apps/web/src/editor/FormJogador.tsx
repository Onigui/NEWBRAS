import { lazy, Suspense, useState, type FormEvent } from "react";
import {
  FAMILIA_POSICAO,
  NOME_POSICAO_CAMPO,
  POSICOES_CAMPO,
  caracteristicasDosAtributos,
  escalarAtributos,
  forcaDosAtributos,
  gerarAtributos,
  Jogador,
  PESOS,
  LADOS,
  NOME_CARACTERISTICA,
  NOME_POSICAO,
  POSICOES,
  problemasDoZod,
  DETALHES_GOLEIRO,
  DETALHES_LINHA,
  type Atributo,
  type Detalhe,
  type Detalhes,
  type Atributos,
  type Clube,
  type Jogador as JogadorT,
  type Posicao,
  type Problema,
} from "@newbras/data";
import { detalhesDoJogador } from "@newbras/engine";
import { DETALHE } from "../carreira/Detalhes";
import { idade, nascimentoParaIdade } from "./datas";
import { Botao, Campo, Dialogo, ListaProblemas, estiloCampo } from "./ui";
import { t } from "@newbras/textos";
import { CampoNumerico } from "../components/CampoNumerico";

/** O 3D pesa: só baixa quando alguém abre. */
const EditorAparencia = lazy(() => import("./EditorAparencia"));

const estiloAtributo = `${estiloCampo.replace("w-full", "w-[4.5rem]")} shrink-0 py-1 text-right`;

const NOME_LADO = { D: t("Direito"), E: t("Esquerdo"), C: t("Centro") } as const;

/** Os grupos de sub-atributos de cada atributo da posição. */
const gruposDe = (posicao: Posicao): Readonly<Partial<Record<Atributo, readonly Detalhe[]>>> =>
  posicao === "G" ? DETALHES_GOLEIRO : DETALHES_LINHA;

interface Props {
  jogador: JogadorT;
  novo: boolean;
  /** O clube dele, para vestir a camisa certa no editor de aparência. */
  clube?: Clube | undefined;
  paises: { codigo: string; nome: string }[];
  dataReferencia: string;
  onSalvar: (j: JogadorT) => void;
  onFechar: () => void;
}

export function FormJogador({
  jogador,
  novo,
  clube,
  paises,
  dataReferencia,
  onSalvar,
  onFechar,
}: Props) {
  const [j, setJ] = useState<JogadorT>(jogador);
  const [naAparencia, setNaAparencia] = useState(false);
  const [problemas, setProblemas] = useState<Problema[]>([]);
  // A força digitada só vale ao sair do campo: escalar a cada tecla (4, depois 40) achataria o perfil.
  const [forcaDigitada, setForcaDigitada] = useState<string>();

  const mudar = (parcial: Partial<JogadorT>) => setJ((atual) => ({ ...atual, ...parcial }));

  /** Atributos mandam: força e características são recalculadas a cada mudança. */
  const comAtributos = (atual: JogadorT, posicao: Posicao, atributos: Atributos): JogadorT => {
    const forca = forcaDosAtributos(posicao, atributos);
    return {
      ...atual,
      posicao,
      atributos,
      forca,
      potencial: Math.max(atual.potencial, forca),
      caracteristicas: caracteristicasDosAtributos(posicao, atributos),
    };
  };

  const mudarPosicao = (posicao: Posicao) =>
    setJ((atual) => {
      const lado = posicao !== "L" && atual.lado !== "C" ? ("C" as const) : atual.lado;
      // Goleiro e linha têm atributos diferentes: ao trocar entre eles, o perfil é gerado de novo.
      const trocouGrupo = (posicao === "G") !== (atual.posicao === "G");
      const atributos = trocouGrupo
        ? gerarAtributos({ semente: atual.id, posicao, forca: atual.forca })
        : atual.atributos;
      // As posições de campo da família antiga deixam de valer; os sub-atributos cravados de
      // goleiro e de linha não servem um para o outro.
      const { posicoesCampo, detalhes, ...semCampo } = atual;
      const resto = !trocouGrupo && detalhes ? { ...semCampo, detalhes } : semCampo;
      const campo = posicoesCampo?.filter((p) => FAMILIA_POSICAO[p] === posicao);
      return comAtributos(
        { ...resto, lado, ...(campo?.length ? { posicoesCampo: campo } : {}) },
        posicao,
        atributos,
      );
    });

  const alternarPosicaoCampo = (p: (typeof POSICOES_CAMPO)[number]) =>
    setJ((atual) => {
      const { posicoesCampo, ...resto } = atual;
      const lista = posicoesCampo?.includes(p)
        ? posicoesCampo.filter((x) => x !== p)
        : [...(posicoesCampo ?? []), p].slice(0, 5);
      return lista.length ? { ...resto, posicoesCampo: lista } : resto;
    });

  const mudarAtributo = (a: Atributo, texto: string) => {
    const valor = Math.max(1, Math.min(100, Math.round(Number(texto) || 1)));
    setJ((atual) => comAtributos(atual, atual.posicao, { ...atual.atributos, [a]: valor }));
  };

  const mudarForca = (texto: string) => {
    const forca = Math.max(1, Math.min(100, Math.round(Number(texto) || 1)));
    setJ((atual) => {
      const atributos = escalarAtributos(atual.posicao, atual.atributos, forca);
      // Sub-atributos cravados andam junto com o atributo do grupo.
      const detalhes: Detalhes = { ...atual.detalhes };
      for (const [a, filhos] of Object.entries(gruposDe(atual.posicao)) as [
        Atributo,
        readonly Detalhe[],
      ][]) {
        const delta = (atributos[a] ?? 0) - (atual.atributos[a] ?? 0);
        for (const d of filhos)
          if (detalhes[d] !== undefined)
            detalhes[d] = Math.max(1, Math.min(100, detalhes[d] + delta));
      }
      return comAtributos(
        Object.keys(detalhes).length ? { ...atual, detalhes } : atual,
        atual.posicao,
        atributos,
      );
    });
  };

  /**
   * Mudar um sub-atributo crava o grupo inteiro como está na tela (os irmãos não mudam) e o
   * atributo do grupo vira a média deles.
   */
  const mudarDetalhe = (a: Atributo, d: Detalhe, texto: string) => {
    const valor = Math.max(1, Math.min(100, Math.round(Number(texto) || 1)));
    setJ((atual) => {
      const agora = detalhesDoJogador(atual, dataReferencia);
      const filhos = gruposDe(atual.posicao)[a] ?? [];
      const detalhes: Detalhes = { ...atual.detalhes };
      for (const f of filhos) detalhes[f] = f === d ? valor : (agora[f] ?? valor);
      const media = Math.round(filhos.reduce((s, f) => s + (detalhes[f] ?? 0), 0) / filhos.length);
      return comAtributos({ ...atual, detalhes }, atual.posicao, {
        ...atual.atributos,
        [a]: media,
      });
    });
  };

  /** Frieza e notas de bola parada: vazio volta ao valor calculado pelo jogo. */
  const mudarExtra = (d: Detalhe, texto: string) =>
    setJ((atual) => {
      const detalhes: Detalhes = { ...atual.detalhes };
      if (texto === "") delete detalhes[d];
      else detalhes[d] = Math.max(1, Math.min(100, Math.round(Number(texto) || 1)));
      const { detalhes: _, ...resto } = atual;
      return Object.keys(detalhes).length ? { ...resto, detalhes } : resto;
    });

  const numero = (texto: string) => (texto === "" ? undefined : Number(texto));

  // Sub-atributos como o jogo os vê agora (cravados e calculados), para mostrar no formulário.
  const detalhes = detalhesDoJogador(j, dataReferencia);

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    const r = Jogador.safeParse(j);
    if (!r.success) {
      setProblemas(problemasDoZod(r.error, j));
      return;
    }
    // Campo corrigido à mão deixa de estar "a conferir".
    onSalvar({ ...r.data, aConferir: [] });
  };

  const anos = idade(j.nascimento, dataReferencia);

  if (naAparencia)
    return (
      <Suspense fallback={null}>
        <EditorAparencia
          jogador={j}
          clube={clube}
          onFechar={() => setNaAparencia(false)}
          onUsar={(aparencia) => {
            setJ(({ aparencia: _, ...resto }) => (aparencia ? { ...resto, aparencia } : resto));
            setNaAparencia(false);
          }}
        />
      </Suspense>
    );

  return (
    <Dialogo
      titulo={novo ? t("Novo jogador") : t("Editar {nome}", { nome: jogador.nome })}
      onFechar={onFechar}
      largura="max-w-2xl"
    >
      <form
        noValidate
        onSubmit={salvar}
        className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4"
      >
        <Campo rotulo={t("Nome de camisa")} className="col-span-2">
          <input
            className={estiloCampo}
            value={j.nome}
            maxLength={80}
            required
            onChange={(e) => mudar({ nome: e.target.value })}
          />
        </Campo>
        <Campo rotulo={t("Nome completo")} className="col-span-2">
          <input
            className={estiloCampo}
            value={j.nomeCompleto ?? ""}
            maxLength={80}
            onChange={(e) => {
              const { nomeCompleto: _n, ...resto } = j;
              setJ(e.target.value ? { ...resto, nomeCompleto: e.target.value } : resto);
            }}
          />
        </Campo>

        <Campo rotulo={t("Posição")}>
          <select
            className={estiloCampo}
            value={j.posicao}
            onChange={(e) => mudarPosicao(e.target.value as Posicao)}
          >
            {POSICOES.map((p) => (
              <option key={p} value={p}>
                {NOME_POSICAO[p]}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo={t("Lado")}>
          <select
            className={estiloCampo}
            value={j.lado}
            onChange={(e) => mudar({ lado: e.target.value as JogadorT["lado"] })}
          >
            {LADOS.map((l) => (
              <option key={l} value={l}>
                {NOME_LADO[l]}
              </option>
            ))}
          </select>
        </Campo>
        <fieldset className="col-span-full flex flex-col gap-1 text-sm">
          <legend className="mb-1">
            {t("Posições em campo")}
            <span className="text-xs text-suave">
              {t("(onde ele joga de verdade; a primeira é a principal, até 5)")}
            </span>
          </legend>
          <div className="flex flex-wrap gap-1">
            {POSICOES_CAMPO.map((p) => {
              const ordem = j.posicoesCampo?.indexOf(p) ?? -1;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={ordem >= 0}
                  title={NOME_POSICAO_CAMPO[p]}
                  onClick={() => alternarPosicaoCampo(p)}
                  className={`rounded-sm px-2 py-0.5 text-xs font-bold ${ordem >= 0 ? "bg-canarinho text-placar" : "bg-white/10 hover:bg-white/20"}`}
                >
                  {p}
                  {ordem >= 0 ? ` ${ordem + 1}` : ""}
                </button>
              );
            })}
          </div>
        </fieldset>
        <Campo rotulo={t("Idade")}>
          <input
            className={estiloCampo}
            type="number"
            min={14}
            max={50}
            value={anos}
            onChange={(e) =>
              e.target.value &&
              mudar({
                nascimento: nascimentoParaIdade(
                  j.nascimento,
                  Number(e.target.value),
                  dataReferencia,
                ),
              })
            }
          />
        </Campo>
        <Campo rotulo={t("Nascimento")}>
          <input
            className={estiloCampo}
            type="date"
            value={j.nascimento}
            required
            onChange={(e) => e.target.value && mudar({ nascimento: e.target.value })}
          />
        </Campo>

        <Campo rotulo={t("Força (média dos atributos)")}>
          <input
            className={estiloCampo}
            type="number"
            min={1}
            max={100}
            value={forcaDigitada ?? j.forca}
            title={t("Mudar a força sobe ou desce todos os atributos na mesma proporção")}
            onChange={(e) => setForcaDigitada(e.target.value)}
            onBlur={() => {
              if (forcaDigitada !== undefined && forcaDigitada !== "") mudarForca(forcaDigitada);
              setForcaDigitada(undefined);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
          />
        </Campo>
        <Campo rotulo={t("Potencial")}>
          <input
            className={estiloCampo}
            type="number"
            min={1}
            max={100}
            value={j.potencial}
            onChange={(e) => mudar({ potencial: Number(e.target.value) })}
          />
        </Campo>
        <Campo rotulo={t("Características")} className="col-span-2">
          <p className="py-2 text-sm text-cal">
            {j.caracteristicas.map((c) => NOME_CARACTERISTICA[c]).join(" e ")}
            <span className="text-suave/70"> {t("(os atributos mais altos)")}</span>
          </p>
        </Campo>

        <Campo rotulo={t("Altura (cm)")}>
          <input
            className={estiloCampo}
            type="number"
            min={150}
            max={215}
            value={j.altura ?? ""}
            placeholder={t("estimada")}
            onChange={(e) => {
              const { altura: _, ...resto } = j;
              setJ(e.target.value ? { ...resto, altura: Number(e.target.value) } : resto);
            }}
          />
        </Campo>
        <Campo rotulo={t("Pé")}>
          <select
            className={estiloCampo}
            value={j.pe ?? ""}
            onChange={(e) => {
              const { pe: _, ...resto } = j;
              const v = e.target.value as "D" | "E" | "A" | "";
              setJ(v ? { ...resto, pe: v } : resto);
            }}
          >
            <option value="">{t("não informado")}</option>
            <option value="D">{t("destro")}</option>
            <option value="E">{t("canhoto")}</option>
            <option value="A">{t("ambidestro")}</option>
          </select>
        </Campo>
        <Campo rotulo={t("Perna ruim (1 a 5)")}>
          <select
            className={estiloCampo}
            value={j.pernaRuim ?? ""}
            onChange={(e) => {
              const { pernaRuim: _, ...resto } = j;
              setJ(e.target.value ? { ...resto, pernaRuim: Number(e.target.value) } : resto);
            }}
          >
            <option value="">{t("não informada")}</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Campo>

        <div className="col-span-full flex flex-wrap items-center gap-3 rounded-lg border border-placar-borda p-3 text-sm">
          <Botao onClick={() => setNaAparencia(true)}>{t("Editar aparência em 3D")}</Botao>
          <span className="min-w-0 flex-1 text-suave">
            {j.aparencia
              ? t("Aparência escolhida por você.")
              : t("Aparência sugerida pelo jogo: cabelo, corpo, acessórios e comemoração.")}
          </span>
        </div>

        <fieldset className="col-span-full rounded-lg border border-placar-borda p-3">
          <legend className="px-1 text-sm text-suave">
            {t(
              "Atributos (1 a 100). Cada atributo é a média dos sub-atributos dele; os marcados com ● pesam na força desta posição. Número apagado: calculado pelo jogo (mudar um crava o grupo).",
            )}
          </legend>
          <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.entries(gruposDe(j.posicao)) as [Atributo, readonly Detalhe[]][]).map(
              ([a, filhos]) => {
                const valor = j.atributos[a] ?? 1;
                const pesa = (PESOS[j.posicao][a] ?? 0) > 0;
                return (
                  <div key={a} className="text-sm">
                    <p className="flex items-center justify-between border-b border-white/15 font-bold">
                      <span>
                        {pesa ? "● " : ""}
                        {NOME_CARACTERISTICA[a]}
                      </span>
                      {filhos.length === 1 ? (
                        <CampoNumerico
                          className={estiloAtributo}
                          min={1}
                          max={100}
                          valor={valor}
                          rotulo={NOME_CARACTERISTICA[a]}
                          onMudar={(n) => mudarAtributo(a, String(n))}
                        />
                      ) : (
                        <span className="tabular-nums">{valor}</span>
                      )}
                    </p>
                    {filhos.length > 1 &&
                      filhos.map((d) => (
                        <label
                          key={d}
                          className="mt-1 flex items-center gap-2"
                          title={DETALHE[d].mede}
                        >
                          <span className="min-w-0 flex-1 truncate">{DETALHE[d].nome}</span>
                          <CampoNumerico
                            className={`${estiloAtributo} ${j.detalhes?.[d] === undefined ? "text-suave" : ""}`}
                            min={1}
                            max={100}
                            valor={detalhes[d] ?? valor}
                            rotulo={DETALHE[d].nome}
                            onMudar={(n) => mudarDetalhe(a, d, String(n))}
                          />
                        </label>
                      ))}
                  </div>
                );
              },
            )}
          </div>
          <p className="mt-3 border-t border-white/15 pt-2 text-sm text-suave">
            {t(
              "Personalidade e bola parada: vazio usa o valor calculado pelo jogo (aparece apagado).",
            )}
          </p>
          <div className="mt-1 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
            {(j.posicao === "G"
              ? (["frieza"] as const)
              : (["frieza", "cobrancaDeFalta", "batidaDePenalti"] as const)
            ).map((d) => (
              <label key={d} className="flex items-center gap-2" title={DETALHE[d].mede}>
                <span className="min-w-0 flex-1 truncate">{DETALHE[d].nome}</span>
                <input
                  className={estiloAtributo}
                  type="number"
                  min={1}
                  max={100}
                  value={j.detalhes?.[d] ?? ""}
                  placeholder={String(detalhes[d] ?? "")}
                  aria-label={DETALHE[d].nome}
                  onChange={(e) => mudarExtra(d, e.target.value)}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <Campo rotulo={t("Nacionalidade")} className="col-span-2">
          <select
            className={estiloCampo}
            value={j.nacionalidade}
            onChange={(e) => mudar({ nacionalidade: e.target.value })}
          >
            {paises.map((p) => (
              <option key={p.codigo} value={p.codigo}>
                {p.nome}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo={t("Número")}>
          <input
            className={estiloCampo}
            type="number"
            min={1}
            max={99}
            value={j.numero ?? ""}
            onChange={(e) => {
              const { numero: _n, ...resto } = j;
              const n = numero(e.target.value);
              setJ(n === undefined ? resto : { ...resto, numero: n });
            }}
          />
        </Campo>
        <div className="flex flex-col justify-end gap-1.5 pb-1 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={j.estrela}
              onChange={(e) => mudar({ estrela: e.target.checked })}
              className="accent-canarinho"
            />
            {t("Talento de estrela (evolui um pouco mais e cai mais tarde)")}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={j.base}
              onChange={(e) => mudar({ base: e.target.checked })}
              className="accent-canarinho"
            />
            {t("Categoria de base")}
          </label>
        </div>

        {j.clube && (
          <>
            <Campo rotulo={t("Contrato até")} className="col-span-2">
              <input
                className={estiloCampo}
                type="date"
                value={j.contrato?.fim ?? ""}
                onChange={(e) =>
                  e.target.value &&
                  mudar({
                    contrato: {
                      salario: j.contrato?.salario ?? 0,
                      ...j.contrato,
                      fim: e.target.value,
                    },
                  })
                }
              />
            </Campo>
            <Campo rotulo={t("Salário mensal (em euros)")} className="col-span-2">
              <input
                className={estiloCampo}
                type="number"
                min={0}
                value={j.contrato?.salario ?? ""}
                onChange={(e) =>
                  mudar({
                    contrato: {
                      fim: j.contrato?.fim ?? `${Number(dataReferencia.slice(0, 4)) + 2}-06-30`,
                      ...j.contrato,
                      salario: Number(e.target.value || 0),
                    },
                  })
                }
              />
            </Campo>
          </>
        )}

        <div className="col-span-full">
          <ListaProblemas problemas={problemas} />
          {jogador.aConferir.length > 0 && (
            <p className="mt-3 text-sm text-canarinho">
              {t("A fonte não trouxe com precisão: {aConferir}. Salvar marca como conferido.", {
                aConferir: jogador.aConferir.join(", "),
              })}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Botao onClick={onFechar}>{t("Cancelar")}</Botao>
            <Botao type="submit" variante="primario">
              {t("Salvar jogador")}
            </Botao>
          </div>
        </div>
      </form>
    </Dialogo>
  );
}
