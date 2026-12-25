import { DADOS } from '@/dados'
import { contem, normalizar } from '../texto/normalizar'
import { abrirSecao } from '../vocabulario/registro'

/** Os sistemas em que ele atuou no trabalho, cada um com a empresa. */
export const TRABALHOS = DADOS.trabalhos.flatMap(({ empresa, projetos }) => projetos.map((projeto) => ({ ...projeto, empresa })))
export type TrabalhoNaEmpresa = (typeof TRABALHOS)[number]

/** "ambulancias" e "ambulancia" valem o mesmo. */
const semPlural = (texto: string) => texto.replace(/s(?= |$)/g, '')

const NOMES = TRABALHOS.map(({ nome }) => ({ nome, dito: normalizar(nome) }))
if (NOMES.length) abrirSecao('projetos')(NOMES.map(({ dito }) => dito).join('|'))

/** Os que a frase cita pelo nome inteiro. */
export const trabalhosCitados = (frase: string): string[] =>
  NOMES.filter(({ dito }) => contem(semPlural(frase), semPlural(dito))).map(({ nome }) => nome)

/** Os que tratam do termo no nome, na descrição ou na atuação. */
export const trabalhosSobre = (termo: string): TrabalhoNaEmpresa[] =>
  TRABALHOS.filter((t) => contem(semPlural(normalizar(`${t.nome} ${t.descricao} ${t.atuacao}`)), semPlural(normalizar(termo))))
