import type { ChamadaInterna, Leitura, Parametros } from '../tipos'
import { ATRIBUTOS } from '../conhecimento/atributos'
import { LIMITE_CHAMADAS, chamada, semInfo } from '../leitura/chamadas'
import { mesclar } from '../leitura/juntar'
import { unicos } from '../texto/listas'

/** As chamadas de setup, com o dono que a pergunta nomeia. "aparelhos" escolhe entre os citados, não acrescenta outro. */
export function corrigirSetup(chamadas: ChamadaInterna[], leitura: Leitura | null): ChamadaInterna[] {
  if (!leitura || !chamadas.some((ch) => ch.ferramenta === 'consultar_setup')) return chamadas
  const lidas = leitura.setup.map((ch) => JSON.stringify(ch))
  const recebidas = chamadas.map((ch) => JSON.stringify(ch))
  if (lidas.length && lidas.every((l) => recebidas.includes(l))) return chamadas
  const comDono = leitura.setup.some((ch) => ch.parametros.aparelhos || ch.parametros.atributos)
  return mesclar(
    chamadas.flatMap((ch) => {
      if (ch.ferramenta !== 'consultar_setup') return [ch]
      const pedidos = ch.parametros.aparelhos || []
      if (comDono) {
        const escolhidas = leitura.setup.filter((l) => (l.parametros.aparelhos || []).some((a) => pedidos.includes(a)))
        return (escolhidas.length ? escolhidas : leitura.setup).map((l) => {
          const parametros = { ...l.parametros }
          if (escolhidas.length) parametros.aparelhos = (l.parametros.aparelhos || []).filter((a) => pedidos.includes(a))
          return chamada(l.ferramenta, parametros)
        })
      }
      if (leitura.setup.length) return [ch]
      if (leitura.aparelhos.length) {
        const citados = pedidos.filter((a) => leitura.aparelhos.includes(a))
        const atributos = (ch.parametros.atributos || []).concat((ch.parametros.itens || []).filter((i) => !!ATRIBUTOS[i]))
        const parametros: Parametros = { itens: ['outros'], aparelhos: citados.length ? citados : leitura.aparelhos }
        if (atributos.length) parametros.atributos = unicos(atributos)
        return [chamada('consultar_setup', parametros)]
      }
      return leitura.aparelhoAlheio ? semInfo('outro') : [ch]
    })
  ).slice(0, LIMITE_CHAMADAS)
}
