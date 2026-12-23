import type { Clausula } from '../../tipos'
import { MACS, OUTROS_APARELHOS, PECAS_DO_PC } from '../../conhecimento/aparelhos'
import { PALAVRAS_ATRIBUTO } from '../../conhecimento/atributos'
import { empresasCitadas } from '../empresas'
import { aparelhosCitados, atributosCitados, categoriasCitadas, citaPC, registrosCitados } from './citados'
import { tecnologiasCitadas } from '../tecnologias'
import { clausula, tem } from '../../texto/clausulas'
import { contem, normalizar } from '../../texto/normalizar'
import { SETUP_GERAL, SETUP_ITENS } from '../../vocabulario/setup'

/** De quem é o dado: `nomes` é o texto que se junta ao trecho sem dono. */
interface Dono {
  nomes: string
  aparelho?: boolean
}

/** "ele tem macbook? quanta ram?" e "o processador e a ram do macbook": o trecho que pede um dado sem dizer de quem
 * herda o dono do trecho vizinho. Peça de computador só se herda de aparelho; atributo solto, de qualquer item. */
export function herdarDono(clausulas: Clausula[]): Clausula[] {
  function donoDe(c: Clausula): Dono | null {
    const aparelho = aparelhosCitados(c)[0] || (contem(c.frase, 'mac') && !citaPC(c) && MACS[0])
    if (aparelho) return { aparelho: true, nomes: normalizar(aparelho.nome) }
    const categorias = categoriasCitadas(c)
    const citados = registrosCitados(c, categorias)
    if (citados.length) return { nomes: (categorias.length ? `${SETUP_ITENS[categorias[0]][0]} ` : '') + normalizar(citados[0].nome) }
    return categorias.length ? { nomes: SETUP_ITENS[categorias[0]][0] } : null
  }
  function soPede(c: Clausula, dono: Dono): boolean {
    if (
      tem(c, SETUP_GERAL) ||
      aparelhosCitados(c).length ||
      empresasCitadas(c).length ||
      tecnologiasCitadas(c).length ||
      tem(c, OUTROS_APARELHOS)
    )
      return false
    const categorias = categoriasCitadas(c)
    if (contem(c.frase, 'monitor') || contem(c.frase, 'monitores') || registrosCitados(c, []).length) return false
    if (!categorias.length) return atributosCitados(c).length > 0
    return !!dono.aparelho && categorias.every((i) => PECAS_DO_PC.includes(i))
  }
  function somar(c: Clausula, termos: string): Clausula {
    return clausula(c.palavras.concat(termos.split(' ').map((n) => ({ n, bruta: n }))))
  }
  function com(c: Clausula, dono: Dono): Clausula {
    return somar(c, `do ${dono.nomes}`)
  }
  let dono: Dono | null = null
  let pedido: string[] = []
  return clausulas.map((c, i) => {
    // "a cor do teclado e do mouse": o segundo item herda o atributo
    const meus = atributosCitados(c).filter((a) => PALAVRAS_ATRIBUTO[a].length)
    if (
      pedido.length &&
      !meus.length &&
      c.palavras.length <= 5 &&
      donoDe(c) &&
      /^(e |de |do |da |no |na |o |a )/.test(c.frase) &&
      !tem(c, ['tem', 'e o que'])
    ) {
      return somar(c, pedido.map((a) => PALAVRAS_ATRIBUTO[a][0]).join(' '))
    }
    pedido = donoDe(c) ? meus : []
    if (dono && soPede(c, dono)) return com(c, dono)
    const proximo = clausulas[i + 1] && donoDe(clausulas[i + 1])
    if (proximo && !tem(c, ['ele', 'dele', 'marcos']) && soPede(c, proximo)) return com(c, proximo)
    dono = donoDe(c) || dono
    return c
  })
}
