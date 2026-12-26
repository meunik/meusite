import { DADOS } from '@/dados'
import { simples } from '@/utilitarios/simples'

/** Quantos projetos de cada empresa o currículo mostra. Os primeiros dos dados são os principais. */
export const PRINCIPAIS = 5

const { trabalhos, curriculo } = DADOS

/** O emprego diz também quem contratou e a cidade ("SPDM - Complexo Regulador..."): vale quem estiver dentro do nome dele. */
const trabalhosDo = (empregador: string) => trabalhos.find(({ empresa }) => simples(empregador).includes(simples(empresa)))

export interface ProjetosDoEmprego {
  /** Como a tela de Projetos chama a empresa. */
  empresa: string
  quantos: number
  /** Quem contratou, quando dois empregos foram no mesmo lugar: os projetos não estão separados por contrato. */
  somados: string[]
}

export function projetosDoEmprego(empregador: string): ProjetosDoEmprego | undefined {
  const achado = trabalhosDo(empregador)
  if (!achado) return undefined
  const empregos = curriculo.experiencia.filter(({ empresa }) => trabalhosDo(empresa) === achado).map(({ empresa }) => empresa.split(' - ')[0] ?? empresa)
  return { empresa: achado.empresa, quantos: achado.projetos.length, somados: empregos.length > 1 ? empregos : [] }
}

/** Os projetos de trabalho no currículo: os principais de cada empresa e quantos ficaram de fora. */
export const empresas = trabalhos.map(({ empresa, projetos }) => ({
  empresa,
  quantos: projetos.length,
  principais: projetos.slice(0, PRINCIPAIS),
  restantes: Math.max(0, projetos.length - PRINCIPAIS)
}))

const deTrabalho = trabalhos.reduce((soma, { projetos }) => soma + projetos.length, 0)
export const contagem = { deTrabalho, pessoais: curriculo.projetos.length, total: deTrabalho + curriculo.projetos.length }

export const emProjetos = (quantos: number) => `${quantos} ${quantos === 1 ? 'projeto' : 'projetos'}`
