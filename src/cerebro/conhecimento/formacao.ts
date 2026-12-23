import { abrirSecao } from '../vocabulario/registro'
import { CV } from './dados'
import { emPalavras, unicos } from '../texto/listas'
import { normalizar } from '../texto/normalizar'

const grupo = abrirSecao('formacao')

export const NOMES_PROJETOS = grupo(CV.projetos.map((p) => normalizar(p.nome)).join('|'))

export const INSTITUICOES = (() => {
  const comuns = emPalavras('rio de janeiro universidade nova america sistema informacao')
  const lista: string[] = []
  CV.formacao.forEach((f) => {
    normalizar(`${f.curso} ${f.instituicao}`)
      .split(' ')
      .forEach((p) => {
        if (p.length > 3 && !comuns.includes(p)) lista.push(p)
      })
  })
  return grupo(unicos(lista).join('|'))
})()
