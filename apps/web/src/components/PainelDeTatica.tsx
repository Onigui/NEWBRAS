/**
 * Tática em camadas (17c): estilos prontos em cima e as instruções por fase embaixo, cada uma com
 * três botões e uma linha dizendo o que ganha e o que paga. Serve antes do jogo (escalação da
 * carreira) e na aba Instruções da partida.
 */
import {
  alternarEspecial,
  comBolaParada,
  comInstrucoes,
  ESPECIAIS_COM_BOLA,
  ESPECIAIS_SEM_BOLA,
  ESTILOS_PRONTOS,
  MAXIMO_DE_ESPECIAIS,
  NOMES_FORMACOES,
  temEspecial,
  taticaDoEstilo,
  type BolaParada,
  type EspecialComBola,
  type EspecialSemBola,
  type Estilo,
  type Instrucoes,
  type Tatica,
} from "@newbras/engine";
import { t } from "@newbras/textos";

export const NOME_DO_ESTILO: Record<Estilo, string> = {
  equilibrado: t("Equilibrado"),
  posse: t("Posse de bola"),
  "contra-ataque": t("Contra-ataque"),
  "pressao-alta": t("Pressão alta"),
  "pelas-pontas": t("Jogo pelas pontas"),
  "ligacao-direta": t("Ligação direta"),
  retranca: t("Retranca"),
  "ataque-total": t("Ataque total"),
  segurar: t("Segurar o resultado"),
  personalizado: t("Personalizado"),
};

export const IDEIA_DO_ESTILO: Record<Estilo, string> = {
  equilibrado: t("O padrão: nada exagerado."),
  posse: t("Saída curta, ritmo lento, passe curto e pressão logo depois de perder a bola."),
  "contra-ataque": t("Bloco baixo, recupera e sai rápido em profundidade."),
  "pressao-alta": t("Marca lá na frente com a linha adiantada; cansa mais."),
  "pelas-pontas": t("Campo aberto, cruzamentos e laterais apoiando."),
  "ligacao-direta": t("Bola longa no ataque e na segunda bola."),
  retranca: t("Bloco baixo, linha recuada, fecha o meio e sai em velocidade."),
  "ataque-total": t("Todo mundo no ataque, ritmo rápido e pressão; cansa e abre espaço atrás."),
  segurar: t("Toca a bola sem pressa, recompõe ao perder e se protege atrás."),
  personalizado: t("Instruções escolhidas uma a uma."),
};

type Grupo = "com" | "transicao" | "sem";

interface Opcao {
  valor: Instrucoes[keyof Instrucoes];
  nome: string;
  /** O que ganha e o que paga, numa frase. */
  efeito: string;
}

interface Instrucao {
  chave: keyof Instrucoes;
  grupo: Grupo;
  rotulo: string;
  opcoes: readonly Opcao[];
}

const NORMAL = t("O normal: sem ganho nem custo.");

const INSTRUCOES: readonly Instrucao[] = [
  {
    chave: "saida",
    grupo: "com",
    rotulo: t("Saída de bola"),
    opcoes: [
      {
        valor: -1,
        nome: t("Curta"),
        efeito: t("Mantém a posse; perde a bola perto do gol contra pressão alta."),
      },
      { valor: 0, nome: t("Mista"), efeito: NORMAL },
      {
        valor: 1,
        nome: t("Direta"),
        efeito: t("Foge da pressão com a bola longa; entrega mais a posse."),
      },
    ],
  },
  {
    chave: "ritmo",
    grupo: "com",
    rotulo: t("Ritmo"),
    opcoes: [
      { valor: -1, nome: t("Lento"), efeito: t("Erra menos passes; cria menos chances.") },
      { valor: 0, nome: t("Normal"), efeito: NORMAL },
      { valor: 1, nome: t("Rápido"), efeito: t("Mais chances; mais passes errados e cansaço.") },
    ],
  },
  {
    chave: "passe",
    grupo: "com",
    rotulo: t("Passe"),
    opcoes: [
      { valor: -1, nome: t("Curto"), efeito: t("Passe seguro; quase não lança nas costas.") },
      { valor: 0, nome: t("Misto"), efeito: NORMAL },
      { valor: 1, nome: t("Direto"), efeito: t("Chega rápido no ataque; erra mais.") },
    ],
  },
  {
    chave: "largura",
    grupo: "com",
    rotulo: t("Largura"),
    opcoes: [
      { valor: -1, nome: t("Fechado"), efeito: t("Time junto pelo meio; cruza menos.") },
      { valor: 0, nome: t("Normal"), efeito: NORMAL },
      {
        valor: 1,
        nome: t("Aberto"),
        efeito: t("Espaça a defesa e cruza mais; meio vazio para o contra-ataque."),
      },
    ],
  },
  {
    chave: "atacarPor",
    grupo: "com",
    rotulo: t("Por onde atacar"),
    opcoes: [
      {
        valor: "meio",
        nome: t("Meio"),
        efeito: t("Tabelas por dentro; esbarra num meio fechado."),
      },
      { valor: "equilibrado", nome: t("Equilibrado"), efeito: NORMAL },
      {
        valor: "laterais",
        nome: t("Laterais"),
        efeito: t("Jogo pelas pontas e cruzamentos; previsível contra zagueiros altos."),
      },
    ],
  },
  {
    chave: "ladoPreferido",
    grupo: "com",
    rotulo: t("Lado preferido"),
    opcoes: [
      {
        valor: "esquerdo",
        nome: t("Esquerdo"),
        efeito: t("Puxa o jogo para a esquerda; o outro lado fica parado."),
      },
      { valor: "os-dois", nome: t("Os dois"), efeito: NORMAL },
      {
        valor: "direito",
        nome: t("Direito"),
        efeito: t("Puxa o jogo para a direita; o outro lado fica parado."),
      },
    ],
  },
  {
    chave: "ultimoTerco",
    grupo: "com",
    rotulo: t("Último terço"),
    opcoes: [
      {
        valor: -1,
        nome: t("Trabalhar até a área"),
        efeito: t("Chances melhores; menos chutes."),
      },
      { valor: 0, nome: t("Equilibrado"), efeito: NORMAL },
      {
        valor: 1,
        nome: t("Chutar de fora"),
        efeito: t("Bom contra retranca; chances de pouca qualidade."),
      },
    ],
  },
  {
    chave: "aoRecuperar",
    grupo: "transicao",
    rotulo: t("Ao recuperar a bola"),
    opcoes: [
      { valor: -1, nome: t("Segurar a bola"), efeito: t("Esfria o jogo; o adversário se arruma.") },
      { valor: 0, nome: t("Normal"), efeito: NORMAL },
      {
        valor: 1,
        nome: t("Contra-ataque"),
        efeito: t("Pega a defesa aberta; perde a bola mais vezes."),
      },
    ],
  },
  {
    chave: "aoPerder",
    grupo: "transicao",
    rotulo: t("Ao perder a bola"),
    opcoes: [
      {
        valor: -1,
        nome: t("Recompor"),
        efeito: t("Volta para o lugar e marca encaixado; o adversário respira."),
      },
      { valor: 0, nome: t("Normal"), efeito: NORMAL },
      {
        valor: 1,
        nome: t("Pressionar na hora"),
        efeito: t("Recupera alto; cansa, e se furarem a defesa fica exposta."),
      },
    ],
  },
  {
    chave: "bloco",
    grupo: "sem",
    rotulo: t("Onde começa a marcar"),
    opcoes: [
      {
        valor: -1,
        nome: t("Bloco baixo"),
        efeito: t("Fecha as linhas de chute perto do gol; entrega o campo."),
      },
      { valor: 0, nome: t("Bloco médio"), efeito: NORMAL },
      {
        valor: 1,
        nome: t("Pressão alta"),
        efeito: t("Rouba perto do gol e atrapalha a saída de bola; espaço nas costas e cansaço."),
      },
    ],
  },
  {
    chave: "linha",
    grupo: "sem",
    rotulo: t("Linha defensiva"),
    opcoes: [
      {
        valor: -1,
        nome: t("Recuada"),
        efeito: t("Sem bola nas costas e zaga encaixada; o adversário chega mais perto."),
      },
      { valor: 0, nome: t("Normal"), efeito: NORMAL },
      {
        valor: 1,
        nome: t("Adiantada"),
        efeito: t("Time compacto e mais posse; bola nas costas contra atacante rápido."),
      },
    ],
  },
  {
    chave: "pressao",
    grupo: "sem",
    rotulo: t("Pressão na bola"),
    opcoes: [
      { valor: "leve", nome: t("Leve"), efeito: NORMAL },
      {
        valor: "pesada",
        nome: t("Pesada"),
        efeito: t("Dois na bola e marcação colada; mais faltas, cartões e cansaço."),
      },
      {
        valor: "muito-pesada",
        nome: t("Muito pesada"),
        efeito: t("Sufoca quem tem a bola; muitas faltas, cartões e cansaço."),
      },
    ],
  },
  {
    chave: "bote",
    grupo: "sem",
    rotulo: t("Bote"),
    opcoes: [
      {
        valor: -1,
        nome: t("Cuidadoso"),
        efeito: t("Menos faltas e cartões; ganha menos divididas."),
      },
      { valor: 0, nome: t("Normal"), efeito: NORMAL },
      { valor: 1, nome: t("Duro"), efeito: t("Ganha mais divididas; faltas, cartões e pênaltis.") },
    ],
  },
  {
    chave: "fechar",
    grupo: "sem",
    rotulo: t("Fechar"),
    opcoes: [
      {
        valor: "meio",
        nome: t("O meio"),
        efeito: t("Tira o jogo por dentro e trava chutes; abre as pontas para o cruzamento."),
      },
      { valor: "equilibrado", nome: t("Equilibrado"), efeito: NORMAL },
      { valor: "pontas", nome: t("As pontas"), efeito: t("Segura os abertos; abre o meio.") },
    ],
  },
];

interface OpcaoDaBolaParada {
  chave: keyof BolaParada;
  rotulo: string;
  opcoes: ReadonlyArray<{ valor: BolaParada[keyof BolaParada]; nome: string; efeito: string }>;
}

const BOLA_PARADA: readonly OpcaoDaBolaParada[] = [
  {
    chave: "batida",
    rotulo: t("Escanteio a favor: batida"),
    opcoes: [
      {
        valor: "fechada",
        nome: t("Fechada"),
        efeito: t("A bola vem em direção ao gol: mais cabeçadas perigosas; o goleiro sai mais."),
      },
      {
        valor: "aberta",
        nome: t("Aberta"),
        efeito: t("Foge do goleiro; a cabeçada sai mais longe do gol."),
      },
      {
        valor: "primeiro-pau",
        nome: t("Primeiro pau"),
        efeito: t("Procura quem está no primeiro pau, para desviar."),
      },
      {
        valor: "segundo-pau",
        nome: t("Segundo pau"),
        efeito: t("Longe do goleiro, no segundo pau; cabeçada mais difícil."),
      },
      {
        valor: "curta",
        nome: t("Curta"),
        efeito: t("Toca para o lado e o jogo segue; sem cruzamento direto."),
      },
    ],
  },
  {
    chave: "naArea",
    rotulo: t("Escanteio a favor: quantos vão para a área"),
    opcoes: [
      { valor: 3, nome: "3", efeito: t("Menos chance no alto; o time fica protegido atrás.") },
      { valor: 4, nome: "4", efeito: t("O normal.") },
      {
        valor: 5,
        nome: "5",
        efeito: t("Mais gente no alto; menos gente atrás para o contra-ataque."),
      },
      { valor: 6, nome: "6", efeito: t("Área lotada; o contra-ataque do adversário fica livre.") },
    ],
  },
  {
    chave: "marcacao",
    rotulo: t("Escanteio contra: marcação"),
    opcoes: [
      {
        valor: "zona",
        nome: t("Zona"),
        efeito: t("Cada um cuida de um espaço: bom contra área lotada, fraco contra poucos."),
      },
      {
        valor: "mista",
        nome: t("Mista"),
        efeito: t("Metade em cima dos melhores no alto, metade na zona."),
      },
      {
        valor: "individual",
        nome: t("Individual"),
        efeito: t("Cada um com o seu: bom contra poucos, sofre com a área lotada."),
      },
    ],
  },
  {
    chave: "naFrente",
    rotulo: t("Escanteio contra: quantos ficam na frente"),
    opcoes: [
      { valor: 0, nome: "0", efeito: t("Todos defendem; sem contra-ataque depois.") },
      { valor: 1, nome: "1", efeito: t("Um esperando o contra-ataque no meio-campo.") },
      {
        valor: 2,
        nome: "2",
        efeito: t("Dois na frente: contra-ataque perigoso; um a menos na área."),
      },
    ],
  },
  {
    chave: "faltaLateral",
    rotulo: t("Falta pelo lado, perto da área"),
    opcoes: [
      {
        valor: "cruzar",
        nome: t("Cruzar na área"),
        efeito: t("Área cheia e cruzamento, como no escanteio."),
      },
      { valor: "rolar", nome: t("Rolar curto"), efeito: t("Toca curto e mantém a posse.") },
    ],
  },
];

const ESPECIAL: Record<EspecialComBola | EspecialSemBola, { nome: string; efeito: string }> = {
  "toque-curto": {
    nome: t("Toque curto"),
    efeito: t("Aproximação e tabelas no meio. Sofre contra pressão alta bem feita."),
  },
  "bola-nas-costas": {
    nome: t("Bola nas costas"),
    efeito: t("Lançamento atrás da linha quando ela sobe. Pouco adianta contra linha recuada."),
  },
  pivo: {
    nome: t("Pivô"),
    efeito: t("Bola no centroavante, que segura e distribui. Sofre contra zagueiro forte."),
  },
  "laterais-por-dentro": {
    nome: t("Laterais por dentro"),
    efeito: t("Laterais viram meio-campistas com a bola. Abre as pontas para o contra-ataque."),
  },
  ultrapassagem: {
    nome: t("Ultrapassagem"),
    efeito: t("Lateral passa por fora do ponta. Deixa espaço atrás dele."),
  },
  inversao: {
    nome: t("Inversão de jogo"),
    efeito: t(
      "Muda o lado rápido para achar o lado fraco. Contra bloco que desliza bem, rende menos.",
    ),
  },
  "cruzar-cedo": {
    nome: t("Cruzar cedo"),
    efeito: t("Cruza antes da linha de fundo. Contra zagueiros altos, rende pouco."),
  },
  impedimento: {
    nome: t("Linha de impedimento"),
    efeito: t(
      "A linha sobe junto e pega mais impedimentos. Quem infiltra na hora certa fica sozinho.",
    ),
  },
  "marcar-o-craque": {
    nome: t("Marcar o craque"),
    efeito: t(
      "Seu melhor marcador cola no jogador mais forte do adversário. Abre espaço para outro.",
    ),
  },
  "pressionar-goleiro": {
    nome: t("Pressionar o goleiro"),
    efeito: t("Atrapalha a saída curta do goleiro. Ele responde com a bola longa."),
  },
  "tres-na-frente": {
    nome: t("Três na frente"),
    efeito: t("Os atacantes não voltam, esperando o contra-ataque. O meio fica sobrecarregado."),
  },
  "falta-tatica": {
    nome: t("Falta tática"),
    efeito: t("Para o contra-ataque com uma falta. Mais cartões."),
  },
  "dobra-nas-pontas": {
    nome: t("Dobra nas pontas"),
    efeito: t("Dois em cima de quem tem a bola aberta. O meio e o outro lado ficam abertos."),
  },
};

const GRUPOS: ReadonlyArray<{ id: Grupo; nome: string }> = [
  { id: "com", nome: t("Com a bola") },
  { id: "transicao", nome: t("Transição") },
  { id: "sem", nome: t("Sem a bola") },
];

export function PainelDeTatica({
  tatica,
  onMudar,
}: {
  tatica: Tatica;
  onMudar: (nova: Tatica) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2 rounded-md bg-white/5 p-3">
        <legend className="px-1 text-sm font-bold text-canarinho">{t("Estilo pronto")}</legend>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t("Estilo pronto")}>
          {ESTILOS_PRONTOS.map((e) => (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={tatica.estilo === e}
              onClick={() => onMudar(taticaDoEstilo(e, tatica))}
              className={`rounded px-2.5 py-1 text-sm font-bold ${
                tatica.estilo === e
                  ? "bg-canarinho text-placar"
                  : "bg-white/10 hover:bg-white/20 focus-visible:bg-white/20"
              }`}
            >
              {NOME_DO_ESTILO[e]}
            </button>
          ))}
          {tatica.estilo === "personalizado" && (
            <span className="rounded bg-canarinho px-2.5 py-1 text-sm font-bold text-placar">
              {NOME_DO_ESTILO.personalizado}
            </span>
          )}
        </div>
        <p className="text-xs text-suave">{IDEIA_DO_ESTILO[tatica.estilo]}</p>
      </fieldset>
      <div className="grid gap-3 lg:grid-cols-3">
        {GRUPOS.map((g) => (
          <fieldset key={g.id} className="flex flex-col gap-2.5 rounded-md bg-white/5 p-3">
            <legend className="px-1 text-sm font-bold text-canarinho">{g.nome}</legend>
            {INSTRUCOES.filter((i) => i.grupo === g.id).map((i) => {
              const atual = tatica.instrucoes[i.chave];
              const escolhida = i.opcoes.find((o) => o.valor === atual);
              return (
                <div key={i.chave} className="flex flex-col gap-1">
                  <span className="text-xs font-bold" id={`instrucao-${i.chave}`}>
                    {i.rotulo}
                  </span>
                  <div
                    className="grid grid-cols-3 gap-1"
                    role="radiogroup"
                    aria-labelledby={`instrucao-${i.chave}`}
                  >
                    {i.opcoes.map((o) => (
                      <button
                        key={String(o.valor)}
                        type="button"
                        role="radio"
                        aria-checked={o.valor === atual}
                        title={o.efeito}
                        onClick={() =>
                          onMudar(
                            comInstrucoes(tatica, { [i.chave]: o.valor } as Partial<Instrucoes>),
                          )
                        }
                        className={`rounded px-1.5 py-1 text-xs font-bold leading-tight ${
                          o.valor === atual
                            ? "bg-canarinho text-placar"
                            : "bg-white/10 hover:bg-white/20 focus-visible:bg-white/20"
                        }`}
                      >
                        {o.nome}
                      </button>
                    ))}
                  </div>
                  <p className="text-[0.7rem] leading-snug text-suave">{escolhida?.efeito}</p>
                </div>
              );
            })}
          </fieldset>
        ))}
      </div>
      <fieldset className="grid gap-3 rounded-md bg-white/5 p-3 md:grid-cols-2">
        <legend className="px-1 text-sm font-bold text-canarinho">
          {t("Instruções especiais")}
        </legend>
        {(
          [
            { nome: t("Com a bola"), lista: ESPECIAIS_COM_BOLA, ligadas: tatica.especiais.comBola },
            { nome: t("Sem a bola"), lista: ESPECIAIS_SEM_BOLA, ligadas: tatica.especiais.semBola },
          ] as const
        ).map((g) => (
          <div key={g.nome} className="flex flex-col gap-1.5">
            <span className="text-xs font-bold">
              {t("{grupo}: escolha até {n}", { grupo: g.nome, n: MAXIMO_DE_ESPECIAIS })}
              <span className="ml-1 text-suave">
                ({g.ligadas.length}/{MAXIMO_DE_ESPECIAIS})
              </span>
            </span>
            <div className="flex flex-wrap gap-1">
              {g.lista.map((e) => {
                const ligada = temEspecial(tatica, e);
                const cheio = !ligada && g.ligadas.length >= MAXIMO_DE_ESPECIAIS;
                return (
                  <button
                    key={e}
                    type="button"
                    aria-pressed={ligada}
                    disabled={cheio}
                    title={ESPECIAL[e].efeito}
                    onClick={() => onMudar(alternarEspecial(tatica, e))}
                    className={`rounded px-2 py-1 text-xs font-bold ${
                      ligada
                        ? "bg-canarinho text-placar"
                        : cheio
                          ? "cursor-not-allowed bg-white/5 text-suave"
                          : "bg-white/10 hover:bg-white/20 focus-visible:bg-white/20"
                    }`}
                  >
                    {ESPECIAL[e].nome}
                  </button>
                );
              })}
            </div>
            {g.ligadas.map((e) => (
              <p key={e} className="text-[0.7rem] leading-snug text-suave">
                <strong className="text-cal">{ESPECIAL[e].nome}:</strong> {ESPECIAL[e].efeito}
              </p>
            ))}
          </div>
        ))}
        <label className="flex flex-col gap-1 md:col-span-2">
          <span className="text-xs font-bold">{t("Forma sem a bola")}</span>
          <select
            className="w-full max-w-xs rounded border border-placar-borda bg-placar px-2 py-1 text-sm"
            value={tatica.formacaoSemBola ?? ""}
            onChange={(ev) => onMudar({ ...tatica, formacaoSemBola: ev.target.value || null })}
          >
            <option value="">{t("A mesma formação")}</option>
            {NOMES_FORMACOES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <span className="text-[0.7rem] leading-snug text-suave">
            {tatica.formacaoSemBola
              ? t(
                  "Sem a bola, o time se arruma no {f}. A troca de forma leva uns segundos e cansa mais.",
                  { f: tatica.formacaoSemBola },
                )
              : t("O time defende na própria formação, com os ajustes das funções.")}
          </span>
        </label>
      </fieldset>
      <fieldset className="grid gap-x-4 gap-y-2.5 rounded-md bg-white/5 p-3 md:grid-cols-2 xl:grid-cols-3">
        <legend className="px-1 text-sm font-bold text-canarinho">{t("Bola parada")}</legend>
        {BOLA_PARADA.map((b) => {
          const atual = tatica.bolaParada[b.chave];
          const escolhida = b.opcoes.find((o) => o.valor === atual);
          return (
            <div key={b.chave} className="flex flex-col gap-1">
              <span className="text-xs font-bold" id={`bola-parada-${b.chave}`}>
                {b.rotulo}
              </span>
              <div
                className="flex flex-wrap gap-1"
                role="radiogroup"
                aria-labelledby={`bola-parada-${b.chave}`}
              >
                {b.opcoes.map((o) => (
                  <button
                    key={String(o.valor)}
                    type="button"
                    role="radio"
                    aria-checked={o.valor === atual}
                    title={o.efeito}
                    onClick={() =>
                      onMudar(comBolaParada(tatica, { [b.chave]: o.valor } as Partial<BolaParada>))
                    }
                    className={`min-w-fit flex-1 rounded px-1.5 py-1 text-xs font-bold leading-tight ${
                      o.valor === atual
                        ? "bg-canarinho text-placar"
                        : "bg-white/10 hover:bg-white/20 focus-visible:bg-white/20"
                    }`}
                  >
                    {o.nome}
                  </button>
                ))}
              </div>
              <p className="text-[0.7rem] leading-snug text-suave">{escolhida?.efeito}</p>
            </div>
          );
        })}
      </fieldset>
    </div>
  );
}
