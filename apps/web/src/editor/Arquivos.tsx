import { useRef, useState } from "react";
import {
  exportarClubesCsv,
  exportarJogadoresCsv,
  importarClubesCsv,
  importarJogadoresCsv,
  comoPacote,
  lerPatch,
  resumoDoPatch,
  totalDeEdicoes,
  type Banco,
  type Clube,
  type Jogador,
  type Patch,
  type Problema,
} from "@newbras/data";
import { baixarArquivo, lerArquivo } from "./arquivos";
import type { Indices } from "./indices";
import { Botao, Dialogo, ListaProblemas, estiloCampo } from "./ui";
import { t, locale } from "@newbras/textos";

interface Props {
  banco: Banco;
  indices: Indices;
  patch: Patch;
  pais: string;
  clube: Clube | undefined;
  onImportar: (itens: { clubes?: Clube[]; jogadores?: Jogador[] }) => void;
  onPatch: (p: Patch) => void;
  onDescartar: () => void;
  onFechar: () => void;
}

const NOME_TIPO = {
  clubes: t("Times"),
  jogadores: t("Jogadores"),
  competicoes: t("Competições"),
  paises: t("Países"),
  selecoes: t("Seleções"),
  tecnicos: t("Técnicos"),
} as const;

/** Pacotes (17g) e planilhas (CSV): levar e trazer o banco inteiro ou times e jogadores. */
export function Arquivos({
  banco,
  indices,
  patch,
  pais,
  clube,
  onImportar,
  onPatch,
  onDescartar,
  onFechar,
}: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const [aviso, setAviso] = useState<string>();
  const [problemas, setProblemas] = useState<Problema[]>([]);
  const [confirmar, setConfirmar] = useState(false);
  const [previa, setPrevia] = useState<{
    patch: Patch;
    resumo: ReturnType<typeof resumoDoPatch>;
  }>();
  const [pacote, setPacote] = useState({
    nome: patch.meta.nome === "Minhas edições" ? "" : patch.meta.nome,
    autor: patch.meta.id.split("/")[0] === "usuario" ? "" : (patch.meta.id.split("/")[0] ?? ""),
    descricao: patch.meta.descricao ?? "",
  });
  const nomePais = indices.paises.find((p) => p.codigo === pais)?.nome ?? pais;
  const clubesPais = indices.clubesDoPais.get(pais) ?? [];
  const edicoes = totalDeEdicoes(patch);

  const importar = async (arquivo: File) => {
    setAviso(undefined);
    setProblemas([]);
    const texto = await lerArquivo(arquivo);
    if (arquivo.name.toLowerCase().endsWith(".json")) {
      let dados: unknown;
      try {
        dados = JSON.parse(texto);
      } catch {
        setAviso(t("O arquivo não é um JSON válido."));
        return;
      }
      const r = lerPatch(dados);
      if (!r.ok) {
        setProblemas(r.problemas);
        setAviso(t("O patch tem erros e não foi aplicado."));
        return;
      }
      // Antes de aplicar, mostra o que vai mudar.
      setPrevia({ patch: r.valor, resumo: resumoDoPatch(banco, r.valor) });
      return;
    }
    const cabecalho = texto.split(/\r?\n/, 1)[0]?.toLowerCase() ?? "";
    if (cabecalho.includes("abreviacao")) {
      const r = importarClubesCsv(texto);
      // Escudo e camisas não vão na planilha: quem já existe mantém os seus.
      const clubes = r.itens.map((c) => {
        const atual = indices.clubePorId.get(c.id);
        return atual
          ? {
              ...c,
              ...(atual.escudo ? { escudo: atual.escudo } : {}),
              ...(atual.camisas ? { camisas: atual.camisas } : {}),
            }
          : c;
      });
      onImportar({ clubes });
      setProblemas(r.problemas);
      setAviso(
        t("{clubes} times importados{problemas}.", {
          clubes: clubes.length,
          problemas: r.problemas.length
            ? t("; {problemas} problemas nas outras linhas", { problemas: r.problemas.length })
            : "",
        }),
      );
    } else if (cabecalho.includes("posicao") || /(^|[,;])"?id"?([,;]|$)/.test(cabecalho)) {
      // Linha com id que já existe muda só as colunas preenchidas (planilha de atualização).
      const r = importarJogadoresCsv(texto, new Map(banco.jogadores.map((j) => [j.id, j])));
      onImportar({ jogadores: r.itens });
      setProblemas(r.problemas);
      setAviso(
        t("{itens} jogadores importados{problemas}.", {
          itens: r.itens.length,
          problemas: r.problemas.length
            ? t("; {problemas} problemas nas outras linhas", { problemas: r.problemas.length })
            : "",
        }),
      );
    } else {
      setAviso(
        t(
          "Não reconheci a planilha: a primeira linha precisa ter as colunas de times (com abreviacao) ou de jogadores (com posicao, ou id para atualizar quem já existe).",
        ),
      );
    }
  };

  const nomeArquivo = (texto: string) =>
    texto
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");

  return (
    <Dialogo titulo={t("Pacotes e planilhas")} onFechar={onFechar} largura="max-w-2xl">
      <section>
        <h3 className="font-placar text-xl font-bold text-canarinho">{t("Pacote completo")}</h3>
        <p className="mt-1 text-sm text-suave">
          {t(
            "Um arquivo só com tudo o que você mudou ({edicoes} {edicoes2}): times, jogadores, competições, países, seleções, técnicos e os escudos e camisas com imagem própria. Quem receber importa com um clique.",
            { edicoes, edicoes2: edicoes === 1 ? t("mudança") : t("mudanças") },
          )}
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input
            className={estiloCampo}
            placeholder={t("Nome do pacote (ex.: Brasil 2027)")}
            aria-label={t("Nome do pacote")}
            value={pacote.nome}
            onChange={(e) => setPacote({ ...pacote, nome: e.target.value })}
          />
          <input
            className={estiloCampo}
            placeholder={t("Seu nome ou apelido")}
            aria-label={t("Autor do pacote")}
            value={pacote.autor}
            onChange={(e) => setPacote({ ...pacote, autor: e.target.value })}
          />
          <input
            className={`${estiloCampo} sm:col-span-2`}
            placeholder={t("Descrição (opcional)")}
            aria-label={t("Descrição do pacote")}
            maxLength={500}
            value={pacote.descricao}
            onChange={(e) => setPacote({ ...pacote, descricao: e.target.value })}
          />
        </div>
        <Botao
          variante="primario"
          className="mt-3"
          disabled={!edicoes}
          onClick={() => {
            const p = comoPacote(patch, { ...pacote, hoje: new Date().toISOString().slice(0, 10) });
            baixarArquivo(
              `${p.meta.id.replace("/", "-")}.newbras.json`,
              JSON.stringify(p),
              "application/json",
            );
          }}
        >
          {t("Exportar pacote")}
        </Botao>
      </section>

      <section className="mt-6">
        <h3 className="font-placar text-xl font-bold text-canarinho">{t("Exportar planilha")}</h3>
        <p className="mt-1 text-sm text-suave">
          {t(
            "CSV que abre no Excel, no LibreOffice e no Google Planilhas. Edite e importe de volta.",
          )}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {clube && (
            <Botao
              onClick={() =>
                baixarArquivo(
                  `jogadores-${clube.id}.csv`,
                  exportarJogadoresCsv(indices.jogadoresDoClube.get(clube.id) ?? [], ";"),
                  "text/csv",
                )
              }
            >
              {t("Jogadores do {nomeCurto}", { nomeCurto: clube.nomeCurto })}
            </Botao>
          )}
          <Botao
            onClick={() =>
              baixarArquivo(
                `times-${nomeArquivo(nomePais)}.csv`,
                exportarClubesCsv(clubesPais, ";"),
                "text/csv",
              )
            }
          >
            {t("Times de {nomePais}", { nomePais })}
          </Botao>
          <Botao
            onClick={() =>
              baixarArquivo(
                `jogadores-${nomeArquivo(nomePais)}.csv`,
                exportarJogadoresCsv(
                  clubesPais.flatMap((c) => indices.jogadoresDoClube.get(c.id) ?? []),
                  ";",
                ),
                "text/csv",
              )
            }
          >
            {t("Jogadores de {nomePais}", { nomePais })}
          </Botao>
        </div>
      </section>

      <section className="mt-6">
        <h3 className="font-placar text-xl font-bold text-canarinho">{t("Recomeçar")}</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {!confirmar ? (
            <Botao variante="perigo" disabled={!edicoes} onClick={() => setConfirmar(true)}>
              {t("Descartar todas as edições")}
            </Botao>
          ) : (
            <span className="flex items-center gap-2 text-sm">
              {t("Volta ao banco oficial e não dá para desfazer.")}
              <Botao
                variante="perigo"
                onClick={() => {
                  onDescartar();
                  setConfirmar(false);
                  setAviso(t("Edições descartadas. O banco voltou ao oficial."));
                }}
              >
                {t("Confirmar")}
              </Botao>
              <Botao onClick={() => setConfirmar(false)}>{t("Cancelar")}</Botao>
            </span>
          )}
        </div>
      </section>

      <section className="mt-6">
        <h3 className="font-placar text-xl font-bold text-canarinho">{t("Importar")}</h3>
        <p className="mt-1 text-sm text-suave">
          {t(
            "Pacote (.json), ou planilha de times ou de jogadores (.csv). O pacote mostra o que vai mudar antes de aplicar, por cima das suas edições. Na planilha, jogador com id que já existe muda só nas colunas preenchidas; time com id que já existe é substituído; ids novos entram no banco.",
          )}
        </p>
        <input
          ref={entrada}
          type="file"
          accept=".csv,.json,text/csv,application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importar(f);
            e.target.value = "";
          }}
        />
        <Botao
          variante="primario"
          className="mt-3"
          onClick={() => entrada.current?.click()}
          data-foco
        >
          {t("Escolher arquivo")}
        </Botao>
        {aviso && (
          <p role="status" className="mt-3 text-sm text-cal">
            {aviso}
          </p>
        )}
        <ListaProblemas problemas={problemas} />
        {previa && (
          <div className="mt-4 rounded-sm border border-canarinho/60 bg-[#15212d] p-3 text-sm">
            <p className="font-bold">
              {t("Pacote “{nome}”", { nome: previa.patch.meta.nome })}
              <span className="ml-2 font-normal text-suave">
                {t("versão {versao}, de {autor}", {
                  versao: previa.patch.meta.versao,
                  autor: previa.patch.meta.id.split("/")[0] ?? "",
                })}
              </span>
            </p>
            {previa.patch.meta.descricao && (
              <p className="mt-1 text-suave">{previa.patch.meta.descricao}</p>
            )}
            <p className="mt-2 text-xs font-bold text-suave">{t("O que vai mudar")}</p>
            <ul className="mt-1 flex flex-col gap-1">
              {previa.resumo.tipos.map((r) => (
                <li key={r.tipo}>
                  <b>{NOME_TIPO[r.tipo]}:</b>{" "}
                  {[
                    r.novos ? t("{n} novos", { n: r.novos }) : "",
                    r.alterados ? t("{n} alterados", { n: r.alterados }) : "",
                    r.removidos ? t("{n} removidos", { n: r.removidos }) : "",
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  {r.exemplos.length > 0 && (
                    <span className="text-suave"> ({r.exemplos.join(", ")}…)</span>
                  )}
                </li>
              ))}
              {previa.resumo.momento && (
                <li>{t("Técnicos de verdade e ranking da Fifa atualizados")}</li>
              )}
              {previa.resumo.imagens > 0 && (
                <li>
                  {t("Imagens próprias de escudo e camisa: {n}", { n: previa.resumo.imagens })}
                </li>
              )}
              {!previa.resumo.tipos.length && !previa.resumo.momento && (
                <li className="text-suave">{t("Nada muda: o pacote é igual ao seu banco.")}</li>
              )}
            </ul>
            <div className="mt-3 flex gap-2">
              <Botao
                variante="primario"
                onClick={() => {
                  onPatch(previa.patch);
                  setAviso(
                    t('Pacote "{nome}" aplicado: {totalDeEdicoes} mudanças.', {
                      nome: previa.patch.meta.nome,
                      totalDeEdicoes: totalDeEdicoes(previa.patch),
                    }),
                  );
                  setPrevia(undefined);
                }}
              >
                {t("Aplicar pacote")}
              </Botao>
              <Botao onClick={() => setPrevia(undefined)}>{t("Cancelar")}</Botao>
            </div>
          </div>
        )}
        <p className="mt-3 text-xs text-suave">
          {t("{clubes} times e {jogadores} jogadores no banco atual.", {
            clubes: banco.clubes.length.toLocaleString(locale()),
            jogadores: banco.jogadores.length.toLocaleString(locale()),
          })}
        </p>
      </section>
    </Dialogo>
  );
}
