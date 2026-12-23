import type { ChamadaInterna, Clausula, Parametros } from '../tipos'
import { DADOS } from '@/dados'
import { chamada } from './chamadas'
import { SINONIMOS_SECAO, lerImpressao } from './impressao'
import { semVazias, tirar } from '../texto/clausulas'
import { emPalavras, unicos } from '../texto/listas'
import { normalizar } from '../texto/normalizar'
import { APELIDOS } from '../vocabulario/aplicacoes'
import { PERSONALIZADO } from '../vocabulario/empregos'
import { PEDIR } from '../vocabulario/frases'
import { CORTESIA } from '../vocabulario/pedidos'

/** "moderno sem projetos", "só com experiência": a frase só diz como é a folha, sem pedir outra coisa. */
const LIGA_FOLHA = emPalavras(
  'modelo formato estilo layout template secao secoes parte partes sem so apenas somente tirando tira tire menos exceto com e ou mas profissional academica 2'
)

export function soDescreveFolha(c: Clausula): boolean {
  const p = lerImpressao(c)
  if (!Object.keys(p).length) return false
  const nomes = [...DADOS.layoutsImpressao, ...DADOS.secoesCurriculo]
    .map((x) => `${normalizar(x.nome)} ${normalizar(x.id)}`)
    .concat(
      Object.values(SINONIMOS_SECAO).map((nomes) => nomes.replace(/\|/g, ' ')),
      ['moderna', p.modelo_pedido || ''],
      p.secoes_pedidas || []
    )
    .map((nome) => normalizar(nome))
    .join(' ')
    .split(' ')
    .filter(Boolean)
  return !semVazias(tirar(c.palavras, LIGA_FOLHA.concat(nomes, PERSONALIZADO, PEDIR, APELIDOS.curriculo, CORTESIA))).length
}

/** Vários pedidos de impressão viram um: o último modelo dito, e as seções que todos deixam. A tela mostra uma folha só. */
export function juntarImpressoes(chamadas: ChamadaInterna[]): ChamadaInterna[] {
  const todas = chamadas.filter((ch) => ch.ferramenta === 'imprimir_curriculo')
  if (todas.length < 2) return chamadas
  const unica: Parametros = {}
  todas.forEach((ch) => {
    const p = ch.parametros
    if (p.layout) unica.layout = p.layout
    if (p.modelo_pedido) unica.modelo_pedido = p.modelo_pedido
    if (p.personalizado) unica.personalizado = true
    if (p.secoes_pedidas) unica.secoes_pedidas = unicos((unica.secoes_pedidas || []).concat(p.secoes_pedidas)).slice(0, 3)
  })
  if (unica.layout) delete unica.modelo_pedido
  const listas = todas.map((ch) => ch.parametros.ocultar || []).filter((l) => l.length)
  const ids = DADOS.secoesCurriculo.map((s) => s.id)
  let fora = ids.filter((id) => listas.some((l) => l.includes(id)))
  // "só com experiência" mais "só com formação" são as duas, e não folha vazia
  if (fora.length === ids.length) fora = ids.filter((id) => listas.every((l) => l.includes(id)))
  if (fora.length) unica.ocultar = fora
  const primeira = chamadas.indexOf(todas[0])
  return chamadas
    .filter((ch, i) => i === primeira || ch.ferramenta !== 'imprimir_curriculo')
    .map((ch) => (ch.ferramenta === 'imprimir_curriculo' ? chamada('imprimir_curriculo', unica) : ch))
}
