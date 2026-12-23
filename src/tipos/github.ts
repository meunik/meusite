export type EstadoGithub = 'nao-carregado' | 'carregando' | 'ok' | 'erro'

export interface Repo {
  nome: string
  descricao: string
  linguagem: string | null
  extensao: string
  /** `nome` + '.' + `extensao`. */
  nomeArquivo: string
  url: string
  estrelas: number
  forks: number
  atualizadoEm: string | null
  arquivado: boolean
  fork: boolean
}

export interface ListaDeRepositorios {
  estado: EstadoGithub
  itens: Repo[]
  erro: string | null
}

export interface LeituraDeReadme {
  ok: boolean
  markdown: string
  /** O repositório não tem README: tentar de novo não muda nada. */
  ausente?: true
}
