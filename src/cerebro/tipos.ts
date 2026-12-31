import type { Acao, ArquivosDoChat, Bloco, Memoria } from '@/tipos/cerebro'
import type { Experiencia } from '@/tipos/dominio'
import type { ListaDeRepositorios } from '@/tipos/github'
import type { RetratoDeJanela } from '@/tipos/sistema'
import type { ParametrosDeConversa } from './catalogo/conversa'
import type { ParametrosPessoais } from './catalogo/pessoal'
import type { ParametrosDeSituacao } from './catalogo/situacoes'

/** Tipos internos do cérebro. O que sai daqui para fora está em `@/tipos/cerebro`. */

/* ---------- Texto do visitante ---------- */

export interface Palavra {
  /** Normalizada: minúscula, sem acento, já corrigida. */
  n: string
  /** Como foi escrita: é por ela que se separa "é" de "e". */
  bruta: string
  /** Veio logo depois de uma vírgula. */
  virgula?: boolean
}

/** Um pedaço da mensagem que se lê sozinho. No código, a variável é sempre `c`. */
export interface Clausula {
  palavras: Palavra[]
  /** As palavras normalizadas, separadas por espaço. */
  frase: string
}
export type Frase = Pick<Clausula, 'frase'>

/* ---------- Chamadas ---------- */

export type Ordem = 'anterior' | 'posterior' | 'primeira' | 'mais_recente' | 'completa'
export type Ressalva = 'tempo' | 'nivel' | 'sistema' | 'onde' | 'neutra' | 'outro'
export type Operacao = 'fechar' | 'minimizar' | 'maximizar' | 'restaurar'

/** Todos os parâmetros do catálogo. Quem diz quais valem em cada ferramenta é o esquema dela. */
export type Parametros = ParametrosDeConversa &
  ParametrosDeSituacao &
  ParametrosPessoais & {
    topico?: string
    empresa?: string
    ordem?: Ordem
    premissa?: string
    termo?: string
    ressalva?: Ressalva
    itens?: string[]
    aparelhos?: string[]
    atributos?: string[]
    pediu_envio?: boolean
    app?: string
    arquivo?: string
    pasta?: string
    aplicacao?: string
    layout?: string
    modelo_pedido?: string
    ocultar?: string[]
    secoes_pedidas?: string[]
    personalizado?: boolean
    tema?: string
    fundo?: string
    operacao?: Operacao
    alvo?: string
    assunto?: string
    comando?: string
  }

export interface ChamadaInterna {
  ferramenta: string
  parametros: Parametros
}

/** Verbo sem alvo, à espera do app do pedido vizinho: "abre e maximiza o vscode". */
export type Pendente = { pendente: Operacao } | { abrirVazio: true }
/** O que a leitura de uma cláusula devolve. */
export type Resultado = ChamadaInterna[] | Pendente | null

/* ---------- Índices tirados de DADOS ---------- */

export interface Empresa {
  exp: Experiencia
  /** Os jeitos de citar a empresa, normalizados. */
  chaves: string[]
  /** O nome curto sem espaço, para quem escreve tudo junto. */
  compacto: string
}

export interface Habilidade {
  nome: string
  categoria: string
  apelidos: string[]
}

/** Um item do setup: a resposta sobre ele sai só daqui. */
export interface Registro {
  item: string
  tipo: string
  nome: string
  detalhes: string
  /** Atributos com campo próprio nos dados. */
  dados: Record<string, string | undefined>
  periferico: boolean
  chaves: string[]
}

/* ---------- Contexto e execução ---------- */

export interface TemaDoChat {
  id: string
  nome: string
  tipo: string
}
export interface FundoDoChat {
  id: string
  nome: string
  /** Deixa ver o que está atrás. */
  vidro: boolean
}
export type JanelaLida = Omit<RetratoDeJanela, 'id'>

/** O contexto do chat já conferido, sem campo faltando. */
export interface ContextoCompleto {
  /** De trás para a frente. */
  janelas: JanelaLida[]
  tema: string
  temas: TemaDoChat[]
  fundo: string
  fundos: FundoDoChat[]
  apps: string[]
  repositorios: ListaDeRepositorios
  arquivos: ArquivosDoChat
  /** O texto original. Sem ele, nada é confirmado nem negado. */
  pergunta: string
  memoria: Memoria
}

/** A pergunta original relida pelo `executar`, seja quem for que escolheu as chamadas. */
export interface Leitura {
  /** O que passou do limite não foi lido: não dá para confirmar. */
  inteira: boolean
  clausulas: Clausula[]
  palavras: Palavra[]
  termos: Parametros[]
  /** null sem empresa na pergunta; [] quando a citada não está no currículo. */
  empresas: Empresa[] | null
  ordem: ChamadaInterna[]
  lugares: ChamadaInterna[]
  setup: ChamadaInterna[]
  aparelhos: string[]
  aparelhoAlheio: boolean
  /** Quantas chamadas a pergunta pede: pode passar do que uma resposta atende. */
  pedidas: number
}

/** Acompanha as chamadas de uma resposta, uma depois da outra. */
export interface EstadoDaExecucao {
  janelas: JanelaLida[]
  leitura: Leitura | null
  empresas: Empresa[] | null
  dito: Bloco[]
}

export interface RespostaDaFerramenta {
  fala: Bloco[]
  acoes?: (Acao | null)[]
  sugestoes?: string[]
}
export type Executor = (p: Parametros, contexto: ContextoCompleto, estado: EstadoDaExecucao) => RespostaDaFerramenta
