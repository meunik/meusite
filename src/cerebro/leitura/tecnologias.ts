import type { Clausula, Palavra } from '../tipos'
import { TECNOLOGIAS } from '../conhecimento/habilidades'
import { LIMITE_CHAMADAS } from './chamadas'
import { VAZIAS, partirEm, posicao } from '../texto/clausulas'
import { emPalavras, unicos } from '../texto/listas'
import { contem, normalizar } from '../texto/normalizar'
import { PERGUNTA } from '../vocabulario/pedidos'
import { noVocabulario } from '../vocabulario'
import { ABREVIACOES } from '../vocabulario/tecnologias'

export function tecnologiasCitadas(c: Clausula): string[] {
  let frase = ` ${c.frase} `
  const achadas: { termo: string; em: number }[] = []
  TECNOLOGIAS.forEach((t) => {
    const em = frase.indexOf(` ${t} `)
    if (em < 0) return
    achadas.push({ termo: ABREVIACOES[t] || t, em })
    frase = frase.replace(` ${t} `, ` ${'_'.repeat(t.length)} `)
  })
  return unicos(achadas.sort((a, b) => a.em - b.em).map((a) => a.termo))
}

/** O que vem depois de "sabe", "trabalha com"...: o termo perguntado, sem as palavras de ligação. */
const FIM_DO_TERMO = emPalavras(
  'tambem hoje ainda bem direito certo atualmente profissionalmente ate durante entre ou e mas porque quando agora antes desde ha faz usando como fazendo programando mexendo'
)

const MES = 'janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro'

/** "no <lugar> em 2017", "de 03/2016 a 2019", "por 3 anos": a data não faz parte do nome. */
function inicioDaData(lista: Palavra[]): number {
  return lista.findIndex((p, i) => {
    if (!i) return false
    if (/^(19|20)\d\d$/.test(p.n)) return true
    const seguinte = lista[i + 1]?.n ?? ''
    if (/^\d+$/.test(p.n)) return /^(anos?|mes|meses|dias?|\d{4})$/.test(seguinte)
    return p.n === 'ano' || (new RegExp(`^(${MES})$`).test(p.n) && ['em', 'de', 'desde'].includes(lista[i - 1].n))
  })
}

export function termosDepois(c: Clausula, padrao: RegExp): string[] {
  const casou = `${c.frase} `.match(padrao)
  if (!casou) return []
  const antes = c.frase.slice(0, (casou.index ?? 0) + casou[0].length).trim()
  const inicio = antes ? antes.split(' ').length : 0
  const lista = c.palavras.slice(inicio)
  return partirEm(lista, ['e', 'ou']).map(limparTermo).filter(Boolean).slice(0, LIMITE_CHAMADAS)
}

function limparTermo(lista: Palavra[]): string {
  lista = lista.slice()
  while (lista.length && VAZIAS.includes(lista[0].n)) lista.shift()
  const fim = lista.findIndex((p) => FIM_DO_TERMO.includes(p.n))
  if (fim >= 0) lista = lista.slice(0, fim)
  const data = inicioDaData(lista)
  if (data > 0) lista = lista.slice(0, data)
  while (lista.length && VAZIAS.includes(lista[lista.length - 1].n)) lista.pop()
  if (!lista.length || lista.length > 5) return ''
  if (
    lista.some(
      (p) =>
        PERGUNTA.includes(p.n) ||
        emPalavras(
          'outro outros outra outras lugar lugares empresa empresas isso nada tudo tecnologia tecnologias fim casa area programar codar'
        ).includes(p.n)
    )
  )
    return ''
  return lista
    .map((p) => p.bruta)
    .join(' ')
    .slice(0, 40)
}

/** "php e haskell": item da lista que o vocabulário não conhece também é respondido, em vez de sumir. */
const FIM_DE_LISTA = emPalavras('tal coisas coisa afins cia etc resto demais verdade confirma beleza amigo mano')

export function comDesconhecidas(c: Clausula, tecnologias: string[]): string[] {
  const novas = termosDepois(
    c,
    /(^| )(sabe|manja|conhece|entende|usa|usou|utiliza|programa|mexe|trabalha|trabalhou) ((de|do|da|com|em|o|a|usar|programar em|mexer com|mexer em) )?/
  ).filter((termo) => {
    const partes = normalizar(termo).split(' ')
    return (
      partes.length <= 2 &&
      partes.every((p) => !noVocabulario(p) && !/\d/.test(p) && !FIM_DE_LISTA.includes(p) && !VAZIAS.includes(p)) &&
      !/(ou|eu|iu)$/.test(partes[0]) &&
      !depoisDeSer(partes[0])
    ) // "e inventou", "e é o criador" não são item de lista
  })
  if (!novas.length) return tecnologias
  function depoisDeSer(palavra: string): boolean {
    const em = c.palavras.findIndex((p) => p.n === palavra)
    return c.palavras.slice(Math.max(0, em - 2), em).some((p) => p.bruta === 'é')
  }
  function onde(termo: string): number {
    const abreviada = Object.keys(ABREVIACOES).find((a) => ABREVIACOES[a] === termo && contem(c.frase, a))
    return posicao(c.frase, [normalizar(termo), abreviada || normalizar(termo)])
  }
  return unicos(tecnologias.concat(novas)).sort((a, b) => onde(a) - onde(b))
}
