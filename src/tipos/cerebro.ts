import type { ArgsApp, RetratoDeJanela } from './sistema'
import type { ListaDeRepositorios } from './github'

export interface Chamada { ferramenta: string; parametros: Record<string, unknown> }

/** Todo texto de bloco é markdown em linha; nunca HTML. */
export type Bloco =
  | { tipo: 'texto' | 'titulo'; texto: string }
  | { tipo: 'lista'; itens: string[] }
  | { tipo: 'pares'; itens: [string, string][] }

export type Acao =
  | { tipo: 'abrir'; app: string; args?: ArgsApp; rotulo: string }
  | { tipo: 'fechar' | 'minimizar' | 'maximizar' | 'restaurar'; alvo: string; exceto?: string; rotulo: string }
  | { tipo: 'tema' | 'fundo' | 'papel'; id: string; rotulo: string }
  | { tipo: 'limpar'; rotulo: string }

export interface Resposta {
  fala: Bloco[]
  acoes: Acao[]
  sugestoes: string[]
  /** A lista já validada pelo `executar`, não a que ele recebeu. */
  chamadas: Chamada[]
  memoria: Memoria
}

export interface ContextoDoChat {
  janelas?: RetratoDeJanela[]
  tema?: string
  temas?: { id: string; nome: string; tipo: string }[]
  fundo?: string
  fundos?: { id: string; nome: string; vidro: boolean }[]
  apps?: string[]
  repositorios?: ListaDeRepositorios
  /** Espera a lista por até 6 s. */
  carregarRepositorios?: () => Promise<ListaDeRepositorios>
  historico?: { de: 'visitante' | 'assistente'; texto: string }[]
  memoria?: Memoria
  agora?: number
  pergunta?: string
}

export type Familia =
  | 'emprego' | 'tecnologia' | 'setup' | 'projeto' | 'aplicacao'
  | 'janela' | 'impressao' | 'tema' | 'formacao' | 'idioma'

/** O que foi respondido sobre uma família: só ids tirados das chamadas validadas. */
export interface Lembranca { entidades: string[]; mostrado: string[]; chamada: Chamada; turno: number }

export interface Memoria {
  turno: number
  em: number
  foco: Familia | null
  porFamilia: Partial<Record<Familia, Lembranca>>
  opcoes: Familia | null
}

/** Item do autocompletar de comandos de barra. */
export interface Comando { comando: string; descricao: string; exemplo: string }
