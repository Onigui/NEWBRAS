/**
 * Jogos do time: os marcados e os já disputados, e o formulário para marcar amistosos.
 * Os jogos oficiais vêm das competições; os amistosos o técnico marca aqui.
 */
import { useMemo, useState } from "react";
import {
  agendaCompleta,
  cacheDoAmistoso,
  dataCurta,
  responderConvite,
  nomeDoCompromisso,
  custoDeDesmarcar,
  desmarcarComCusto,
  DIAS_SEM_MULTA,
  marcarAmistoso,
  problemasDoAmistoso,
  somarDias,
  type Carreira,
  type Compromisso,
  clubeOuSelecao,
} from "@newbras/engine";
import { Escudo } from "../components/Escudo";
import { BLOCO, Painel, SubAbas } from "../components/Painel";
import { Janela } from "../opcoes/Janela";
import { procurar } from "../editor/indices";
import { Botao, Campo, estiloCampo } from "../editor/ui";
import type { MundoMontado } from "./useCarreira";
import { t } from "@newbras/textos";
import { dinheiro } from "../moeda";

type Filtro = "proximos" | "resultados" | "todos";

/** Colunas fixas da agenda: todas as linhas alinham, com ou sem cachê e botão. */
const COLUNAS =
  "grid grid-cols-[4.5rem_minmax(0,11rem)_minmax(0,1fr)_3.75rem_minmax(0,1fr)_6.5rem] items-center gap-2";

export function Jogos({
  c,
  montado,
  mudar,
}: {
  c: Carreira;
  montado: MundoMontado;
  mudar: (f: (x: Carreira) => Carreira) => void;
}) {
  const { mundo } = montado;
  const nomes = (id: string) => mundo.jogador(id)?.nome ?? id;
  const agenda = agendaCompleta(c);
  const [filtro, setFiltro] = useState<Filtro>("proximos");
  const [desmarcando, setDesmarcando] = useState<Compromisso | null>(null);
  const proximos = agenda.filter((x) => !x.resultado);
  const resultados = agenda.filter((x) => x.resultado).reverse();
  const lista = filtro === "proximos" ? proximos : filtro === "resultados" ? resultados : agenda;
  const convites = (c.convitesAmistosos ?? []).filter((x) => x.ate >= c.data);
  const nosso = mundo.clube(c.clube);
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <Painel
        titulo={t("Agenda")}
        acao={
          <SubAbas
            rotulo={t("Filtro da agenda")}
            atual={filtro}
            onMudar={setFiltro}
            abas={[
              { id: "proximos", nome: t("Próximos"), marca: proximos.length },
              { id: "resultados", nome: t("Resultados") },
              { id: "todos", nome: t("Todos") },
            ]}
          />
        }
      >
        {lista.length === 0 ? (
          <p className="text-sm text-suave">
            {filtro === "resultados"
              ? t("Nenhum jogo disputado ainda.")
              : t("Nenhum jogo marcado.")}
          </p>
        ) : (
          <ul className="flex flex-col">
            {lista.map((x) => {
              const adv = clubeOuSelecao(mundo, x.adversario);
              const r = x.resultado;
              const [casa, fora] = x.mando === "casa" ? [nosso, adv] : [adv, nosso];
              const nossos = r ? (x.mando === "casa" ? r.placar[0] : r.placar[1]) : 0;
              const deles = r ? (x.mando === "casa" ? r.placar[1] : r.placar[0]) : 0;
              const cor = !r
                ? "bg-white/5 text-cal"
                : nossos > deles
                  ? "bg-[#1f4a2a] text-[#9be59a]"
                  : nossos < deles
                    ? "bg-[#4a1f1f] text-[#ffaaa0]"
                    : "bg-white/10 text-cal";
              const cache = x.tipo === "amistoso" ? cacheDoAmistoso(c, mundo, x) : 0;
              const podeDesmarcar = !r && x.tipo === "amistoso" && x.data > c.data;
              return (
                <li key={x.id} className="border-t border-white/5 py-2 text-sm first:border-t-0">
                  <div className={COLUNAS}>
                    <span className="text-xs text-suave tabular-nums">{dataCurta(x.data)}</span>
                    <span
                      className="truncate text-xs text-suave"
                      title={nomeDoCompromisso(c, mundo, x)}
                    >
                      {nomeDoCompromisso(c, mundo, x)}
                    </span>
                    <span className="flex min-w-0 items-center justify-end gap-1.5 text-right">
                      <span className="line-clamp-2 leading-tight">{casa?.nomeCurto}</span>
                      {casa && <Escudo clube={casa} tamanho={20} />}
                    </span>
                    <span
                      className={`rounded-md py-0.5 text-center font-placar text-base font-bold tabular-nums ${cor}`}
                    >
                      {r ? `${r.placar[0]} x ${r.placar[1]}` : "x"}
                      {r?.penaltis ? (
                        <span className="block text-[10px] font-normal">
                          {t("pên. {penaltis}x{penaltis2}", {
                            penaltis: r.penaltis[0],
                            penaltis2: r.penaltis[1],
                          })}
                        </span>
                      ) : null}
                    </span>
                    <span className="flex min-w-0 items-center gap-1.5">
                      {fora && <Escudo clube={fora} tamanho={20} />}
                      <span className="line-clamp-2 leading-tight">{fora?.nomeCurto}</span>
                      {x.neutro && x.tipo === "amistoso" && (
                        <span className="text-xs text-suave">{t("(neutro)")}</span>
                      )}
                    </span>
                    <span className="flex items-center justify-end gap-1">
                      {cache !== 0 && (
                        <span
                          className={`text-xs tabular-nums ${cache > 0 ? "text-[#7ed37a]" : "text-[#ff8a7a]"}`}
                          title={t("Cachê do amistoso")}
                        >
                          {cache > 0 ? "+" : "−"}
                          {dinheiro(Math.abs(cache))}
                        </span>
                      )}
                      {podeDesmarcar && (
                        <button
                          type="button"
                          className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-white/15 text-cal/80 hover:border-[#b4473d] hover:bg-[#5a1f1b] hover:text-[#ffd9d4]"
                          title={t("Desmarcar o amistoso")}
                          aria-label={t("Desmarcar o amistoso contra {adversario}", {
                            adversario: adv?.nomeCurto ?? x.adversario,
                          })}
                          onClick={() => setDesmarcando(x)}
                        >
                          ×
                        </button>
                      )}
                    </span>
                  </div>
                  {r && r.gols.length > 0 && (
                    <p className="mt-1 pl-[5rem] text-xs text-suave">
                      {r.gols
                        .map(
                          (g) => `${nomes(g.jogador)} ${g.minuto}${g.contra ? t(" (contra)") : ""}`,
                        )
                        .join(", ")}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Painel>
      <div className="flex flex-col gap-4">
        {convites.length > 0 && (
          <Painel titulo={t("Convites de excursão")}>
            {convites.map((x) => (
              <div key={x.id} className={`flex flex-col gap-2 p-3 text-sm ${BLOCO}`}>
                <p>
                  {t("{clube} em {data}, campo neutro, cachê de {cache} (responda até {ate}).", {
                    clube: clubeOuSelecao(mundo, x.adversario)?.nomeCurto ?? x.adversario,
                    data: dataCurta(x.data),
                    cache: dinheiro(x.cache),
                    ate: dataCurta(x.ate),
                  })}
                </p>
                <p className="text-xs text-suave">
                  {t("Aceitou, é contrato: desmarcar depois custa metade do cachê.")}
                </p>
                <div className="flex gap-1.5">
                  <Botao
                    variante="primario"
                    onClick={() => mudar((y) => responderConvite(y, mundo, x.id, true))}
                  >
                    {t("Aceitar")}
                  </Botao>
                  <Botao onClick={() => mudar((y) => responderConvite(y, mundo, x.id, false))}>
                    {t("Recusar")}
                  </Botao>
                </div>
              </div>
            ))}
          </Painel>
        )}
        <Painel
          titulo={t("Marcar amistoso")}
          descricao={t(
            "Desmarcar depois é de graça até {dias} dias antes do jogo; mais perto, o clube paga multa.",
            { dias: DIAS_SEM_MULTA },
          )}
        >
          <MarcarAmistoso
            c={c}
            montado={montado}
            mudar={mudar}
            dataInicial={somarDias(c.data, 7)}
          />
        </Painel>
      </div>
      {desmarcando && (
        <ConfirmarDesmarcar
          c={c}
          montado={montado}
          jogo={desmarcando}
          onFechar={() => setDesmarcando(null)}
          onConfirmar={() => {
            mudar((y) => desmarcarComCusto(y, mundo, desmarcando.id));
            setDesmarcando(null);
          }}
        />
      )}
    </div>
  );
}

/** Antes de desmarcar: o que se perde e a multa, se houver. */
function ConfirmarDesmarcar({
  c,
  montado,
  jogo,
  onFechar,
  onConfirmar,
}: {
  c: Carreira;
  montado: MundoMontado;
  jogo: Compromisso;
  onFechar: () => void;
  onConfirmar: () => void;
}) {
  const { mundo } = montado;
  const { cachePerdido, multa } = custoDeDesmarcar(c, mundo, jogo);
  const adv = clubeOuSelecao(mundo, jogo.adversario)?.nomeCurto ?? jogo.adversario;
  return (
    <Janela titulo={t("Desmarcar o amistoso?")} onFechar={onFechar}>
      <div className="flex flex-col gap-3 text-sm">
        <p>
          {t("Amistoso contra {adversario} em {data}.", {
            adversario: adv,
            data: dataCurta(jogo.data),
          })}
        </p>
        <ul className="flex flex-col gap-1">
          {multa > 0 && (
            <li className="text-[#ff8a7a]">
              {t("Multa: o clube paga {valor} ao outro lado.", { valor: dinheiro(multa) })}
            </li>
          )}
          {cachePerdido > 0 && (
            <li className="text-[#ffc38a]">
              {t("O cachê de {valor} deixa de entrar.", { valor: dinheiro(cachePerdido) })}
            </li>
          )}
          {multa === 0 && cachePerdido === 0 && (
            <li className="text-suave">
              {t("Ainda faltam mais de {dias} dias: desmarcar não custa nada.", {
                dias: DIAS_SEM_MULTA,
              })}
            </li>
          )}
        </ul>
        <div className="flex justify-end gap-2">
          <Botao onClick={onFechar}>{t("Manter o jogo")}</Botao>
          <Botao variante="perigo" onClick={onConfirmar}>
            {multa > 0 ? t("Desmarcar e pagar a multa") : t("Desmarcar")}
          </Botao>
        </div>
      </div>
    </Janela>
  );
}

export function MarcarAmistoso({
  c,
  montado,
  mudar,
  dataInicial,
}: {
  c: Carreira;
  montado: MundoMontado;
  mudar: (f: (x: Carreira) => Carreira) => void;
  dataInicial: string;
}) {
  const { mundo, banco } = montado;
  const [data, setData] = useState(dataInicial);
  const [busca, setBusca] = useState("");
  const [adversario, setAdversario] = useState<string | null>(null);
  const [mando, setMando] = useState<"casa" | "fora">("casa");
  const achados = useMemo(
    () => (busca.trim() ? procurar(banco, busca, 8).clubes.filter((x) => x.id !== c.clube) : []),
    [banco, busca, c.clube],
  );
  const adv = adversario ? mundo.clube(adversario) : undefined;
  const problemas = adversario ? problemasDoAmistoso(c, mundo, { data, adversario }) : [];

  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className="grid grid-cols-2 gap-2">
        <Campo rotulo={t("Data")}>
          <input
            type="date"
            className={estiloCampo}
            value={data}
            min={somarDias(c.data, 1)}
            onChange={(e) => setData(e.target.value)}
          />
        </Campo>
        <Campo rotulo={t("Onde")}>
          <select
            className={estiloCampo}
            value={mando}
            onChange={(e) => setMando(e.target.value as "casa" | "fora")}
          >
            <option value="casa">{t("Em casa")}</option>
            <option value="fora">{t("Fora")}</option>
          </select>
        </Campo>
      </div>
      <Campo rotulo={t("Adversário")}>
        <input
          className={estiloCampo}
          value={busca}
          placeholder={t("Procure qualquer clube do mundo")}
          onChange={(e) => setBusca(e.target.value)}
        />
      </Campo>
      {achados.length > 0 && (
        <ul className="flex flex-col overflow-hidden rounded-xl border border-placar-borda bg-fundo/60">
          {achados.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-2 py-1 text-left hover:bg-white/5"
                onClick={() => {
                  setAdversario(x.id);
                  setBusca("");
                }}
              >
                <Escudo clube={x} tamanho={18} />
                <span className="flex-1 truncate">{x.nome}</span>
                <span className="text-xs text-suave">
                  {t("nível")} {x.nivel}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {adv && (
        <p className="flex items-center gap-2">
          <Escudo clube={adv} tamanho={20} /> {adv.nome}{" "}
          <span className="text-xs text-suave">
            {t("nível")} {adv.nivel}
          </span>
        </p>
      )}
      {adversario &&
        (() => {
          const v = cacheDoAmistoso(c, mundo, { adversario, mando });
          return v ? (
            <p className={v > 0 ? "text-[#7ed37a]" : "text-[#ffc38a]"}>
              {v > 0
                ? t("Cachê: o clube recebe {valor} para jogar.", {
                    valor: dinheiro(v),
                  })
                : t("Cachê: o adversário é bem maior e cobra {valor} para vir.", {
                    valor: dinheiro(-v),
                  })}
            </p>
          ) : null;
        })()}
      {problemas.length > 0 && (
        <p className="text-[#ff8a7e]">{problemas.map((p) => t(p)).join("; ")}.</p>
      )}
      <Botao
        variante="primario"
        disabled={!adversario || problemas.length > 0}
        onClick={() => {
          if (!adversario) return;
          mudar((x) => marcarAmistoso(x, mundo, { data, adversario, mando }));
          setAdversario(null);
        }}
      >
        {t("Marcar")}
      </Botao>
    </div>
  );
}
