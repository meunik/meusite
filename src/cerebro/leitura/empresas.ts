import type { Empresa, Frase, Palavra } from '../tipos'
import { EMPRESAS, nomeCurto } from '../conhecimento/empresas'
import { clausula } from '../texto/clausulas'
import { contem } from '../texto/normalizar'
import { emPalavras } from '../texto/listas'

/** "o do <emprego> não conta": quem fica de fora da pergunta não é o assunto dela. */
const DE_FORA = /(^| )[oa] d[oa] (\S+ ){1,4}?nao (conta|vale)( |$)/

/** "no 22", "do 22 até 2019": o número sozinho no lugar do nome é o ordinal dele. "22 anos" e "22 de março" não são. */
const NUMERO_COMO_NOME = /(^| )((?:n|d|pel)[oa]) (\d{1,3})(?= (?:ne|certo|correto|mesmo|em|ate|entre|desde|quando|hoje|ele)(?: |$)|$)/g

export function empresasCitadas({ frase }: Frase): Empresa[] {
  const c = { frase: frase.replace(DE_FORA, ' ').replace(NUMERO_COMO_NOME, '$1$2 $3o') }
  const compacta = c.frase.replace(/ /g, '')
  return EMPRESAS.filter(
    (e) => e.chaves.some((chave) => contem(c.frase, chave)) || (e.compacto.length > 4 && compacta.includes(e.compacto))
  )
}

/** Nome que volta a achar exatamente as mesmas empresas: o curto, ou o trecho que elas dividem. */
export function nomeDasEmpresas(empresas: Empresa[]): string {
  if (empresas.length === 1) return nomeCurto(empresas[0].exp)
  return empresas[0].chaves.find((chave) => empresas.every((e) => e.chaves.includes(chave))) || nomeCurto(empresas[0].exp)
}

/** Empresa logo depois de "antes": só palavra de ligação pode ficar no meio. "antes da <desconhecida> ele foi da
 * <conhecida>" não pode tomar a conhecida por referência. */
export const ATE_A_EMPRESA = emPalavras(
  'de da do das dos a o as os ao aos na no pra pro para pela pelo em que ir entrar trabalhar comecar chegar ser contratado contratada ele marcos empresa emprego trabalho sair passar passagem estar atuar'
)

export function empresaDaReferencia(lista: Palavra[]): Empresa[] {
  const inicio = lista.findIndex((p) => !ATE_A_EMPRESA.includes(p.n))
  if (inicio < 0) return []
  for (let n = 1; n <= 4 && inicio + n <= lista.length; n++) {
    const achadas = empresasCitadas(clausula(lista.slice(inicio, inicio + n)))
    if (achadas.length) return achadas
  }
  return []
}
