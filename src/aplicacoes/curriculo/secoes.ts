import { DADOS } from '@/dados'
import { projetosDoEmprego, type ProjetosDoEmprego } from './trabalhos'

/** Experiência, formação e projeto têm a mesma forma na tela: um cartão só (`CartaoDoCurriculo`). */
export interface ItemDoCurriculo {
  titulo: string
  endereco?: string
  local?: string
  periodo?: string
  descricao?: string
  realizacoes?: string[]
  tecnologias?: string[]
  /** Só num emprego: quantos projetos ele fez lá. */
  projetos?: ProjetosDoEmprego
}

export interface SecaoNaTela {
  id: string
  nome: string
  icone: string
}

const { informacoesPessoais, habilidades, experiencia, formacao, projetos, idiomas } = DADOS.curriculo

/** Junta sem repetir nem deixar vazio: "Incompleto" nos dois campos aparece uma vez só. */
function juntar(...partes: string[]): string {
  return [...new Set(partes.filter(Boolean))].join(' · ')
}

const itens = new Map<string, ItemDoCurriculo[]>([
  ['experiencia', experiencia.map((emprego) => ({
    titulo: emprego.cargo,
    local: emprego.empresa,
    periodo: emprego.periodo,
    descricao: emprego.descricao,
    realizacoes: emprego.realizacoes,
    tecnologias: emprego.stacks,
    projetos: projetosDoEmprego(emprego.empresa)
  }))],
  ['formacao', formacao.map((curso) => ({
    titulo: curso.curso,
    local: curso.instituicao,
    periodo: juntar(curso.periodo, curso.status)
  }))],
  ['projetos', projetos.map((projeto) => ({
    titulo: projeto.nome,
    endereco: projeto.url,
    descricao: projeto.descricao
  }))]
])

export function itensDa(secao: string): ItemDoCurriculo[] {
  return itens.get(secao) ?? []
}

const preenchidas = new Set([
  ...(informacoesPessoais.resumo ? ['resumo'] : []),
  ...(habilidades.length ? ['habilidades'] : []),
  ...(idiomas.length ? ['idiomas'] : []),
  ...[...itens].filter(([, lista]) => lista.length).map(([id]) => id)
])

/** Nome e ordem vêm dos dados; seção sem conteúdo não aparece. */
function montarColuna(icones: Record<string, string>): SecaoNaTela[] {
  return DADOS.secoesCurriculo
    .filter(({ id }) => Object.hasOwn(icones, id) && preenchidas.has(id))
    .map(({ id, nome }) => ({ id, nome, icone: icones[id] ?? '' }))
}

/** Na janela estreita as colunas viram uma só, nesta ordem: o que ele fez vem antes das listas curtas. */
export const colunas = [
  montarColuna({ resumo: 'lucide:user-round', experiencia: 'lucide:briefcase' }),
  // Os projetos são a lista mais longa: no fim, não escondem as curtas.
  [
    ...montarColuna({ habilidades: 'lucide:layers', formacao: 'lucide:graduation-cap', idiomas: 'lucide:languages' }),
    ...montarColuna({ projetos: 'lucide:folder-git-2' })
  ]
]
