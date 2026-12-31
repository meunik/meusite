import type { ChamadaInterna } from '../tipos'
import { abreviado } from '../conhecimento/habilidades'
import { unicos } from '../texto/listas'

/** A mesma tecnologia em duas frases vira uma resposta só, com a ressalva mais ampla. */
export function unirVerificacoes(chamadas: ChamadaInterna[]): ChamadaInterna[] {
  const saida: ChamadaInterna[] = []
  chamadas.forEach((ch) => {
    const igual =
      ch.ferramenta === 'verificar_habilidade' &&
      saida.find((s) => s.ferramenta === ch.ferramenta && abreviado(s.parametros.termo) === abreviado(ch.parametros.termo))
    if (!igual) {
      saida.push(ch)
      return
    }
    const a = igual.parametros.ressalva
    const b = ch.parametros.ressalva
    if (!b || a === b || a === 'outro') return
    igual.parametros.ressalva = !a || a === 'neutra' ? b : b === 'neutra' ? a : 'outro'
  })
  return saida
}

const juntas = (a: ChamadaInterna, b: ChamadaInterna, campo: 'itens' | 'atributos') => [
  ...(a.parametros[campo] ?? []),
  ...(b.parametros[campo] ?? [])
]

export function mesclar(lista: ChamadaInterna[]): ChamadaInterna[] {
  const saida: ChamadaInterna[] = []
  function simples(ch: ChamadaInterna): boolean {
    return !ch.parametros.aparelhos && !ch.parametros.atributos
  }
  lista.forEach((ch) => {
    // listas simples de peças viram uma; pedido com dono só se junta a outro do mesmo dono
    const setup =
      ch.ferramenta === 'consultar_setup' &&
      saida.find((s) => {
        if (s.ferramenta !== 'consultar_setup') return false
        if (simples(s) || simples(ch)) return simples(s) && simples(ch)
        return (
          JSON.stringify([s.parametros.itens, s.parametros.aparelhos]) === JSON.stringify([ch.parametros.itens, ch.parametros.aparelhos]) &&
          s.parametros.atributos &&
          ch.parametros.atributos
        )
      })
    if (setup && simples(ch)) {
      setup.parametros = { itens: unicos(juntas(setup, ch, 'itens')) }
      return
    }
    if (setup) {
      setup.parametros = { ...setup.parametros, atributos: unicos(juntas(setup, ch, 'atributos')) }
      return
    }
    // "é casado e tem filhos?": uma resposta e uma foto só
    const pessoal = ch.ferramenta === 'consultar_pessoal' && saida.find((s) => s.ferramenta === ch.ferramenta)
    if (pessoal) {
      const assuntos = unicos([...(pessoal.parametros.assuntos ?? []), ...(ch.parametros.assuntos ?? [])])
      pessoal.parametros = pessoal.parametros.detalhe || ch.parametros.detalhe ? { assuntos, detalhe: true } : { assuntos }
      return
    }
    const repetida = saida.some((s) => JSON.stringify(s) === JSON.stringify(ch))
    if (!repetida) saida.push(ch)
  })
  return saida
}
