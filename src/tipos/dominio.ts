/**
 * Tipos dos dados de `src/dados/json/`, em modo estrito.
 */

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
  url: string | null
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
  /** Quando não há aplicação de mesmo nome, que já traz a imagem dela. */
  icone?: string
  /** Só quando ainda não está pronto: vira a etiqueta do cartão. */
  situacao?: string
  /** A loja em que está publicado, se `url` for outra página. */
  publicacao?: { onde: string; url: string }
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
  gpu?: Componente & { fabricante?: string }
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

/* ----------------------------- Aplicações ---------------------------- */

/** Item de `aplicacoes.json`. O id da aplicação é a primeira parte do `hostname`. */
export interface AplicacaoPublicada extends CamposMongo {
  id: string
  hostname: string
  nome: string
  url: string
  icone?: string | null
  corFundo?: string | null
  posicao: number
  novo: boolean
  personalizado: boolean
}

/* ------------------------- Projetos de trabalho ---------------------- */

/** Sistema de cliente ou empregador: sem link nem imagem, só o que é e onde o Marcos atuou. */
export interface Trabalho {
  nome: string
  icone: string
  /** O tamanho da participação, em poucas palavras: "Criação", "Manutenção". */
  papel: string
  periodo: string
  /** Só quando ainda não está em uso. */
  situacao?: string
  descricao: string
  atuacao: string
  tecnologias: string[]
}

export interface TrabalhosDaEmpresa {
  empresa: string
  projetos: Trabalho[]
}

/* --------------------------- Vida pessoal ---------------------------- */

/** Só o chat usa. Os nomes servem para reconhecer a pergunta; os textos vão para a tela como estão. */
export interface VidaPessoal {
  esposa: string
  gato: string
  casamento: string
  pets: string
  filhos: string
  /** Casamento e filhos na mesma pergunta. */
  familia: string
  foto: { endereco: string; descricao: string; largura: number; altura: number }
}

/* ------------------------------- DADOS ------------------------------- */

export interface LayoutDeImpressao {
  id: string
  nome: string
  descricao: string
}

export interface SecaoDoCurriculo {
  id: string
  nome: string
}

/** Formato de `DADOS`: a única fonte de fatos sobre o Marcos. */
export interface Dados {
  readonly curriculo: Curriculo
  readonly setup: Setup
  readonly aplicacoes: AplicacaoPublicada[]
  readonly trabalhos: TrabalhosDaEmpresa[]
  readonly pessoal: VidaPessoal
  readonly layoutsImpressao: LayoutDeImpressao[]
  readonly layoutPadrao: string
  readonly secoesCurriculo: SecaoDoCurriculo[]
  readonly github: { usuario: string; perfil: string }
  readonly fotos: { titulo: string; url: string }
  readonly notas: { comoTrabalha: string }
}
