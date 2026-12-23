import { juntarLista } from './listas'
import { tabela } from './normalizar'

/** "na <empresa>": nome que começa com número ordinal pede o masculino. */
export function em(nome: string): string {
  return `${/^\d+º/.test(nome) ? 'no' : 'na'} ${nome}`
}

const EMPREGO = tabela<(onde: string) => string>({
  atividades: (onde) => `O que ele fazia ${onde}?`,
  resultados: (onde) => `Quais resultados ele teve ${onde}?`,
  tecnologias_do_emprego: (onde) => `Quais tecnologias ele usou ${onde}?`,
  periodo: (onde) => `Quando ele trabalhou ${onde}?`,
  cargo: (onde) => `Qual era o cargo dele ${onde}?`,
  chefia: (onde) => `Qual era o cargo dele ${onde}?`
})

/** A pergunta completa sobre um lado do emprego; sem o lado, a do emprego inteiro. */
export function perguntaSobreEmprego(topico: string, empresas: string[]): string {
  const onde = juntarLista(empresas.map(em))
  return (EMPREGO[topico] ?? ((lugar) => `O que ele fez ${lugar}?`))(onde)
}
