import type { Continuacao } from './continuacao'
import type { Lembrada, MemoriaInterna } from './memoria'
import { CV } from '../conhecimento/dados'
import { cronologia, nomeCurto } from '../conhecimento/empresas'
import { chamada } from '../leitura/chamadas'
import { em, perguntaSobreEmprego } from '../texto/porExtenso'
import { resolvida } from './continuacao'

/** A resposta sobre um lado de um ou mais empregos. Sem o lado, a ficha inteira do emprego. */
export function falarDeEmprego(empresas: string[], topico: string | null, pergunta?: string): Continuacao {
  const porExtenso = pergunta ?? perguntaSobreEmprego(topico ?? '', empresas)
  if (topico) return resolvida(porExtenso, chamada('consultar_curriculo', { topico, empresas }))
  return resolvida(porExtenso, ...empresas.slice(0, 3).map((empresa) => chamada('consultar_curriculo', { topico: 'experiencia', empresa })))
}

/** Os empregos de "nesses empregos": os da última lista ou, sem lista nenhuma, todos os do currículo. */
export function empregosDaLista(memoria: MemoriaInterna): string[] {
  const lembrada = memoria.porFamilia.emprego
  const lista = [lembrada?.entidades ?? [], lembrada?.mostrado ?? []].find((l) => l.length > 1)
  return lista ?? CV.experiencia.map(nomeCurto)
}

/** De onde se conta "antes disso": o emprego lembrado; de uma lista, a ponta do lado pedido. */
export function referenciaDe({ entidades }: Lembrada, antes: boolean): string | null {
  const nomes = (cronologia() ?? []).map(nomeCurto).filter((nome) => entidades.includes(nome))
  return (antes ? nomes[0] : nomes[nomes.length - 1]) ?? null
}

const LUGAR = [
  'l[aá]',
  'ali',
  '(?:ness[ae]|nest[ae]|dess[ae]|dest[ae]|ess[ae]) (?:mesm[ao] )?(?:empresa|emprego|trabalho|lugar|cargo|est[aá]gio|experi[eê]ncia)',
  'nel[ea]',
  'nisso'
].join('|')
const REFERENCIA = new RegExp(`(^|[^\\p{L}\\p{N}])(d[eo] )?(${LUGAR})(?![\\p{L}\\p{N}])`, 'iu')

/** "ele saiu de lá" vira "ele saiu da <empresa>"; sem a palavra, o nome vai no fim. */
export function comEmpresa(texto: string, empresa: string): string {
  const lugar = em(empresa)
  if (!REFERENCIA.test(texto)) return `${texto.replace(/[\s?.!]+$/, '')} ${lugar}?`
  return texto.replace(REFERENCIA, (_, antes: string, saida: string | undefined, dito: string) => {
    const deDentro = saida || /^d/i.test(dito)
    return antes + (deDentro ? lugar.replace(/^n/, 'd') : lugar)
  })
}
