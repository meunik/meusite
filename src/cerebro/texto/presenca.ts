import { emPalavras } from './listas'
import { contem, normalizar } from './normalizar'
import { quaseIgual } from './quaseIgual'

/** Um nome dos dados e os outros jeitos conhecidos de dizê-lo. */
export interface Nome {
  nome: string
  apelidos?: string[]
}

export interface Presenca {
  /** consta: é o nome, ou um apelido dele. parecido: casa em parte, ou está no texto. ausente: nada parecido. */
  situacao: 'consta' | 'parecido' | 'ausente'
  /** Os nomes dos dados que casaram, inteiros ou em parte. */
  nomes: string[]
}

const LIGACAO = emPalavras('de do da dos das e em no na nos nas o a os as um uma com por para pra que onde quando quem')

/** "22º", "22o" e "22" são o mesmo número. */
const semOrdinal = (n: string) => n.replace(/(^| )(\d+)[oa](?= |$)/g, '$1$2')
const chave = (texto: string) => semOrdinal(normalizar(texto))
const junto = (texto: string) => chave(texto).replace(/ /g, '')

/** As palavras que dizem algo no nome: "de" casaria com quase tudo. */
export const palavrasDe = (texto: string) =>
  chave(texto)
    .split(' ')
    .filter((p) => p.length > 1 && !LIGACAO.includes(p))

const letras = (p: string) => [...p].sort().join('')

/** Pedaço da palavra do nome, nome com um rabo a mais ("reactjs") ou erro de uma letra. Número curto só vale inteiro. */
function emParte(dita: string, doNome: string): boolean {
  if (/^\d{1,3}$/.test(dita) || /^\d+$/.test(doNome)) return false
  if (dita.length > 2 && doNome.includes(dita)) return true
  // até três letras a mais: "reactjs" é React, "machine" não é Mac e "microsserviços" não é serviços
  if (dita.length - doNome.length <= 3 && ((doNome.length > 2 && dita.startsWith(doNome)) || (doNome.length > 4 && dita.includes(doNome)))) return true
  // com número, uma diferença é outro modelo, e não erro de digitação
  if (dita.length < 4 || doNome.length < 4 || /\d/.test(dita + doNome) || !quaseIgual(dita, doNome)) return false
  // em sigla de quatro letras, trocar uma dá outro nome: só vale a ordem trocada
  return dita.length > 4 || doNome.length > 4 || letras(dita) === letras(doNome)
}

/** Palavra igual vale em qualquer lugar do termo; pedaço, só na primeira: o "boot" de "spring boot" não é "bootstrap". */
export function casaEmParte(termo: string, { nome, apelidos = [] }: Nome): boolean {
  const doNome = [nome, ...apelidos].flatMap(palavrasDe)
  return palavrasDe(termo).some((dita, i) => doNome.includes(dita) || (!i && doNome.some((p) => emParte(dita, p))))
}

/** Todas as palavras ditas estão no nome, cada uma por si. */
export const casaTudo = (termo: string, nome: Nome) => palavrasDe(termo).every((p) => casaEmParte(p, nome))

/** A única que decide se algo está nos dados. Só `ausente` pode virar "não consta": `parecido` pede fala neutra, que
 * mostra o que consta sem dizer "Sim" nem "Não". */
export function presenca(termo: string, nomes: Nome[], textos: string[] = []): Presenca {
  const dito = junto(termo)
  if (!dito) return { situacao: 'ausente', nomes: [] }
  const iguais = nomes.filter(({ nome, apelidos = [] }) => [nome, ...apelidos].some((n) => junto(n) === dito))
  if (iguais.length) return { situacao: 'consta', nomes: iguais.map((n) => n.nome) }
  const parecidos = nomes.filter((n) => casaEmParte(termo, n)).map((n) => n.nome)
  const n = chave(termo)
  const noTexto = textos.some((t) => [n, `${n}s`].some((forma) => contem(chave(t), forma)))
  return { situacao: parecidos.length || noTexto ? 'parecido' : 'ausente', nomes: parecidos }
}

export const ausente = (termo: string, nomes: Nome[], textos?: string[]) => presenca(termo, nomes, textos).situacao === 'ausente'
