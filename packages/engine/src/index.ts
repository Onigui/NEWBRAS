export { Rng, seedFrom, type RngState } from "./rng";
export { fracaoDoPotencial, forcaEsperada, idadeEm } from "./evolucao";
export { gerarNome, gruposDeNomes } from "./gerador/nomes";
export { gerarJogador, salarioBase, type OpcoesJogador } from "./gerador/jogador";
export { gerarElenco, type OpcoesElenco } from "./gerador/elenco";
export * from "./partida";
export * from "./carreira";
export * from "./competicoes";
export {
  detalhesDoJogador,
  especialidadesDoJogador,
  niveisDeEspecialidade,
  notasDoJogador,
} from "./elenco/detalhes";
export { convocar, TAMANHO_DA_CONVOCACAO, VAGAS_DA_CONVOCACAO } from "./selecoes/convocacao";

/** Versão do motor. Muda quando o resultado de uma mesma semente pode mudar. */
export const ENGINE_VERSION = "1.8.0";
export {
  CHANCE_DE_AMISTOSO,
  diasDosAmistosos,
  janelaDaData,
  jogosDeSelecoes,
  marcarAmistosos,
  selecoesDoMundo,
  type AmistosoDeSelecao,
  type JogoDeSelecao,
} from "./selecoes/amistosos";
export {
  EvolucaoDoMundo,
  FORCA_DE_LENDA,
  forcaNaIdade,
  temporadasContadas,
  type EventoElenco,
} from "./elenco/evolucao";
export { evolucaoDe, forcasDaTemporadaAnterior, mundoDoBancoDe, mundoNaData } from "./elenco/mundo";
export {
  CHANCE_LESAO_TREINO,
  contratoDe,
  faixaDaMoral,
  lesionado,
  MORAL_NORMAL,
  moralDe,
  propostaDeRenovacao,
  renovarContrato,
  somarMeses,
  TIPOS_DE_LESAO,
  type Lesao,
  type PropostaDeRenovacao,
} from "./elenco/vida";
export {
  emFerias,
  fatorDeRecaida,
  fragilidade,
  LESOES_POR_JOGO_CPU,
  RISCO_DA_POSICAO,
  riscoDeLesao,
  type CausaDaLesao,
  type LesionadosDaCpu,
} from "./elenco/lesoes";
export {
  BASE_MAXIMA,
  baseDe,
  categoriaDaBase,
  chamadosDe,
  chamarDaBase,
  CHAMADOS_MAXIMO,
  custoDaObraNaBase,
  devolverABase,
  faltaNaPosicao,
  custoMensalDaBase,
  rotuloNaBase,
  faixaNaBase,
  FOCO_DA_BASE_MAXIMO,
  focoAutomatico,
  focoDaBase,
  IDADE_SUB_17,
  MESES_DE_OBRA_NA_BASE,
  mudarFocoDaBase,
  NIVEL_MAXIMO_DA_BASE,
  nivelDaBase,
  reduzirBase,
  vagasNaBase,
  contratarOlheiro,
  contextoDoOlheiro,
  contratarProspecto,
  convidarParaTeste,
  DIAS_DE_TESTE,
  emTeste,
  mediaDoTeste,
  TESTES_MAXIMO,
  demitirOlheiro,
  descartarRelatorio,
  dispensarDaBase,
  enviarOlheiro,
  faixaDoOlheiro,
  IDADE_DISPENSA,
  IDADE_MINIMA_PROMOCAO,
  jogadorDaBaseNaData,
  MESES_DE_MISSAO,
  OLHEIROS_MAXIMO,
  olheirosDisponiveis,
  podePromover,
  promover,
  type EstadoDaBase,
  type JogadorDaBase,
  type Olheiro,
  type Relatorio,
} from "./elenco/base";
export { aprovarProspecto, custoDeFormacao, impedimentoDaAprovacao } from "./elenco/formacao";
export {
  candidatosDaComissao,
  comissaoDe,
  fatorDoAuxiliar,
  fatorDoFisioterapeuta,
  fatorDoPreparador,
  folhaDaComissao,
  FUNCOES_DA_COMISSAO,
  NIVEL_NEUTRO,
  nivelNaComissao,
  rescisaoDaComissao,
  salarioDaComissao,
  SALARIOS_DE_RESCISAO,
  type Comissao,
  type FuncaoDaComissao,
  type MembroDaComissao,
} from "./elenco/comissao";
export {
  aceitaOClube,
  aceitarProposta,
  caixaDe,
  contratarLivre,
  custoDaDispensa,
  dispensarJogador,
  livresDe,
  pedidoDoClube,
  porAVenda,
  proporCompra,
  recusarProposta,
  emprestadoAoClube,
  emprestimoDe,
  presosEmNegocio,
  type Emprestimo,
  type Lance,
  type Leilao,
  type PreContrato,
  type PropostaRecebida,
  type Sondagem,
  type ResultadoProposta,
  type TipoTransferencia,
  type Transferencia,
} from "./mercado/mercado";
export {
  avaliarTroca,
  condicoesDoEmprestimo,
  darLance,
  DIAS_DO_LEILAO,
  DIAS_DO_PRE_CONTRATO,
  exercerOpcao,
  fimDaTemporada,
  fimParaPreContrato,
  lanceMinimo,
  leiloar,
  maiorLance,
  pegarEmprestado,
  porParaEmprestimo,
  proporPreContrato,
  proporTroca,
  salarioDoPreContrato,
  valorNaTroca,
  type CondicoesDeEmprestimo,
  type ResultadoLance,
  type ResultadoPreContrato,
  type ResultadoTroca,
} from "./mercado/negocios";
export { melhorarBase } from "./financas/estruturaDaBase";
export {
  recordesDe,
  type JogoMarcante,
  type NegocioMarcante,
  type Recordes,
  type RecordesDoTime,
  type Serie,
} from "./carreira/recordes";
export {
  nomeDaCompeticaoDaBase,
  tabelaDaBase,
  type CompeticaoDaBase,
  type FaseDaBase,
  type JogoDaBase,
  type TipoDeCompeticaoDaBase,
} from "./elenco/competicoesDaBase";
export {
  bateComOPerfil,
  faixaVista,
  familiaDoOlheiro,
  FEITOS_PARA_CONHECER,
  impressaoPelo,
  OBSERVACOES_MAXIMAS,
  perfilDoOlheiro,
  quemLembra,
  vistaDoRelatorio,
  type ConfiancaDoOlheiro,
  type ContextoDoOlheiro,
  type EspecialidadeDoOlheiro,
  type ImpressaoDoOlheiro,
  type JeitoDoOlheiro,
  type NotaVista,
  type PerfilDaMissao,
  type PerfilDoOlheiro,
  type VistaDoRelatorio,
} from "./elenco/olheiros";
export {
  destaquesDaPersonalidade,
  fatorDoProfissionalismo,
  personalidadeDe,
  type DestaqueDaPersonalidade,
  type Personalidade,
  type TracoDaPersonalidade,
} from "./elenco/personalidade";
export { partidaDaBase, proximoJogoDaBase, registrarJogoDaBase } from "./elenco/jogoDaBaseNoMotor";
export {
  cacheDoAmistoso,
  custoDeDesmarcar,
  desmarcarComCusto,
  DIAS_SEM_MULTA,
  responderConvite,
  type ConviteDeAmistoso,
  type CustoDeDesmarcar,
} from "./financas/amistosos";
export {
  aceitarConvite,
  esperarConvites,
  faixaDaReputacao,
  nivelAlcancado,
  perfilDe,
  recusarConvite,
  type ConviteDeEmprego,
  type FaixaDeReputacao,
  type PassagemDoTecnico,
  type PerfilDoTecnico,
} from "./carreira/tecnico";
export {
  aceitarNome,
  AMPLIACOES,
  CAPACIDADES_DA_ARENA,
  construirArena,
  emEstadioAlugado,
  limiteDoFinanciamento,
  orcamentoDaArena,
  PRAZOS_DO_FINANCIAMENTO,
  capacidadeAtual,
  capacidadeExigida,
  definirMensalidade,
  definirPrecos,
  estadioDe,
  iniciarObra,
  mensalidadeJusta,
  nomeDoEstadio,
  orcamentoDaObra,
  precosAtuais,
  precosJustos,
  publicoDoJogo,
  recusarNome,
  responderEvento,
  SETORES,
  sociosEsperados,
  tetoDosPrecos,
  type EstadoDoEstadio,
  type OfertaDeEvento,
  type Setor,
} from "./financas/estadio";
export {
  criseDe,
  dividaBancaria,
  ofertaDeCredito,
  parcelaDoEmprestimo,
  pegarEmprestimoBancario,
  PRAZOS_DO_EMPRESTIMO,
  proibidoDeContratar,
  quitarEmprestimo,
  type CriseDoClube,
  type EmprestimoBancario,
  type OfertaDeCredito,
} from "./financas/crise";
export {
  diretoriaDe,
  faixaDaConfianca,
  DA_IMPRENSA,
  OPCOES as OPCOES_DA_CONVERSA,
  posicaoAtualNaLiga,
  situacaoNaLiga,
  promessaDe,
  responderColetiva,
  responderConversa,
  type Conversa,
  type Diretoria,
  type Metas,
  type OpcaoConversa,
  type Promessa,
  type TipoConversa,
} from "./carreira/conversas";
export {
  caixaDaCpu,
  contratarParaAComissao,
  FATOR_DO_PAIS,
  folhaSalarial,
  manutencaoMensal,
  orcamentoMensal,
  precisaDeDinheiro,
  precoDoIngresso,
  receitaAnual,
  rendaDoJogo,
  type CategoriaFinanceira,
  type MesFinanceiro,
} from "./financas/financas";
export {
  DIAS_DA_SONDAGEM,
  liberarJogador,
  sondagemDe,
  sondagensPendentes,
} from "./mercado/sondagens";
export {
  arredondarValor,
  contratoVigente,
  janelaAberta,
  proximaJanela,
  salarioPedido,
  valorDeMercado,
} from "./mercado/valor";
export { compactarTransferencias, mercadoDaCpu } from "./mercado/cpu";
export {
  ehProdigio,
  importanciaNoElenco,
  respostaDeVenda,
  situacaoDoClube,
  type Importancia,
  type RespostaDeVenda,
  type SituacaoDoClube,
} from "./mercado/situacao";
/** Motor em tempo real (17p), em construção: ainda não é usado pelo jogo. */
export * as tempoReal from "./tempo-real/fisica";
export * as duelosTempoReal from "./tempo-real/duelos";
export * as formaTempoReal from "./tempo-real/forma";
export * as personalidadeTempoReal from "./tempo-real/personalidade";
export * as partidaTempoReal from "./tempo-real/partida";
export { bolaNoInstante, PartidaTR, simularPartidaTR } from "./tempo-real/oficial";
export type { GestoTR, TipoDeGesto } from "./tempo-real/partida";
