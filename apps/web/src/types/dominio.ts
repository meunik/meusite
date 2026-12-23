/**
 * Tipos de domínio compartilhados com a API (`apps/api`).
 * Fonte de verdade: os schemas do backend em `apps/api/src` (pasta `schemas`
 * de cada módulo). Manter em sincronia.
 */

/* ------------------- Árvore de arquivos (só front) ------------------- */

export interface ItemArvore {
  id: number
  nome: string
  tipo: string
  caminho: string
  aberta?: boolean
  filhos?: ItemArvore[]
  tipoEditor?: string
  componente?: string
  conteudo?: string
  icone?: unknown
  isGithubRepo?: boolean
  repoData?: unknown
  [chave: string]: unknown
}

/** Campos que o MongoDB/Mongoose adiciona a todo documento. */
export interface CamposMongo {
  _id?: string
  createdAt?: string
  updatedAt?: string
  __v?: number
}

/* ----------------------------- Currículo ----------------------------- */

export interface Link {
  tipo: string
  titulo: string
  url: string
  icone: string
}

export interface HabilidadeItem {
  nome: string
  nivel?: number
  icone?: string
}

export interface CategoriaHabilidade {
  categoria: string
  itens: HabilidadeItem[]
}

export interface Experiencia {
  cargo: string
  empresa: string
  periodo: string
  descricao: string
  realizacoes: string[]
  stacks: string[]
}

export interface Formacao {
  curso: string
  instituicao: string
  periodo: string
  status: string
}

export interface Projeto {
  nome: string
  descricao: string
  tecnologias: string[]
  url: string
}

export interface Idioma {
  idioma: string
  nivel: string
}

export interface InformacoesPessoais {
  nome: string
  sobreNome?: string
  arroba?: string
  cargo: string
  email: string
  telefone?: string
  localizacao?: string
  foto?: string
  resumo: string
}

export interface ConfiguracoesCurriculo {
  atualizacao?: string
  mostrarFoto?: boolean
  mostrarNivelHabilidades?: boolean
}

export interface Curriculo extends CamposMongo {
  /** Texto livre em Markdown exibido no bloco "README". */
  readme?: string
  informacoesPessoais: InformacoesPessoais
  links: Link[]
  habilidades: CategoriaHabilidade[]
  experiencia: Experiencia[]
  formacao: Formacao[]
  projetos: Projeto[]
  idiomas: Idioma[]
  configuracoes?: ConfiguracoesCurriculo
}

/* ------------------------------- Setup ------------------------------- */

export interface Componente {
  nome: string
  icone?: string
  cor?: string
}

export interface Monitor {
  nome: string
  tamanho?: string
  tipo?: string
  taxa?: string
  resolucao?: string
  icone?: string
}

export interface Video {
  gpu?: Componente
  monitores?: Monitor[]
}

export interface Armazenamento {
  tipo: string
  capacidade: string
  modelo?: string
  icone?: string
}

export interface Periferico {
  nome: string
  categoria?: string
  cor?: string
  detalhes?: string
  icone?: string
}

export interface OutroDispositivo {
  nome: string
  tipo?: string
  detalhes?: string
  icone?: string
}

export interface MemoriaRam {
  quantidade?: string
  detalhes?: string
  icone?: string
  cor?: string
}

export interface Setup extends CamposMongo {
  cpu?: Componente
  placaMae?: Componente & { socket?: string }
  memoriaRam?: MemoriaRam
  video?: Video
  armazenamento?: Armazenamento[]
  perifericos?: Periferico[]
  outrosDispositivos?: OutroDispositivo[]
}

/* ------------------------------ Servers ------------------------------ */
/** Recurso "server" da API — exibido na UI como "Extensão". */
export interface Server extends CamposMongo {
  id: string
  hostname: string
  nome: string
  url: string
  icone?: string
  corFundo?: string
  posicao: number
  novo: boolean
  personalizado: boolean
}

/* ------------------------------- Auth -------------------------------- */

export interface Usuario extends CamposMongo {
  id?: string
  email: string
  nome: string
  admin: boolean
  ativo?: boolean
}

export interface RespostaLogin {
  accessToken: string
  usuario: Usuario
}
