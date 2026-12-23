import type { ChamadaInterna, Clausula } from '../tipos'
import { pedidoNegado } from './acao'
import { appsCitados } from './apps'
import { chamada } from './chamadas'
import { lerImpressao } from './impressao'
import { clausula, tem } from '../texto/clausulas'
import { APELIDOS } from '../vocabulario/aplicacoes'
import { FOCADO, PERSONALIZADO } from '../vocabulario/empregos'
import { PEDIR } from '../vocabulario/frases'
import { PEDIDO } from '../vocabulario/pedidos'

export function lerPersonalizacao(c: Clausula): ChamadaInterna | null {
  if (pedidoNegado(c)) return null
  if (/(^| )(por|pro|no|ao) (o )?(meu )?email( |$)|(^| )(no|pelo|com o) vscode( |$)/.test(c.frase)) return null
  const antesDoSo = clausula(
    c.palavras.slice(0, (c.palavras.findIndex((p) => ['so', 'apenas', 'somente'].includes(p.n)) + 1 || c.palavras.length + 1) - 1)
  )
  if (appsCitados(antesDoSo).some((id) => id !== 'curriculo' && id !== 'impressao')) return null
  const personalizado = tem(c, PERSONALIZADO)
  const alvo =
    tem(c, APELIDOS.curriculo) ||
    tem(c, PEDIDO.imprimir) ||
    (personalizado && tem(c, ['formato', 'modelo', 'layout']) && !tem(c, ['tema', 'setup', 'pc']))
  if (!alvo) return null
  const pede = tem(c, PEDIR) || /^((o|um|meu|seu) )?(curriculo|cv|so|apenas|somente) /.test(c.frase)
  const parametros = lerImpressao(c)
  if (pede && tem(c, FOCADO)) parametros.personalizado = true // o texto não se adapta a uma vaga: a fala diz o que dá para escolher
  if (parametros.personalizado && (pede || !tem(c, ['ele', 'dele', 'marcos']))) return chamada('imprimir_curriculo', parametros)
  if (!pede || /(^| )(curriculo|cv) (dele |do marcos )?(tem|e|esta|so tem|vem)( |$)/.test(c.frase)) return null
  return parametros.ocultar || parametros.secoes_pedidas ? chamada('imprimir_curriculo', parametros) : null
}
