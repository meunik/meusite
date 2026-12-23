import type { Clausula, Registro } from '../../tipos'
import { APARELHOS, FAMILIAS, MACS, REGISTROS, SINONIMOS_TIPO } from '../../conhecimento/aparelhos'
import { PALAVRAS_ATRIBUTO, valorDe } from '../../conhecimento/atributos'
import { MARCAS } from '../../conhecimento/marcas'
import { posicao, tem } from '../../texto/clausulas'
import { unicos } from '../../texto/listas'
import { contem, normalizar } from '../../texto/normalizar'
import { TEMPO } from '../../vocabulario/empregos'
import { SETUP_ITENS } from '../../vocabulario/setup'

export function itensDoSetup(c: Clausula): string[] {
  let achados: { item: string; em: number }[] = []
  Object.keys(SETUP_ITENS).forEach((item) => {
    const em = posicao(c.frase, SETUP_ITENS[item])
    if (em >= 0) achados.push({ item, em })
  })
  // "monitor de áudio" é caixa de som, não tela
  if (contem(c.frase, 'monitor de audio')) achados = achados.filter((a) => a.item !== 'monitores')
  if (!achados.length) {
    c.palavras.forEach((p, i) => {
      ;(MARCAS[p.n] || []).forEach((item) => {
        achados.push({ item, em: i })
      })
    })
  }
  return unicos(achados.sort((a, b) => a.em - b.em).map((a) => a.item))
}

/** Onde a categoria aparece na frase, ou -1. "full hd" é resolução, não disco; "monitor de áudio" não é tela. */
export function posicaoDaCategoria(c: Clausula, item: string): number {
  let frase = c.frase.replace(/\b(full|quad) hd\b/g, (t) => '_'.repeat(t.length))
  if (item === 'monitores') frase = frase.replace(/\bmonitor de audio\b/g, (t) => '_'.repeat(t.length))
  return posicao(frase, SETUP_ITENS[item])
}

export function categoriasCitadas(c: Clausula): string[] {
  return Object.keys(SETUP_ITENS)
    .map((item) => ({ item, em: posicaoDaCategoria(c, item) }))
    .filter((x) => x.item !== 'outros' && x.em >= 0)
    .sort((a, b) => a.em - b.em)
    .map((x) => x.item)
}

export function atributosCitados(c: Clausula): string[] {
  const achados = Object.keys(PALAVRAS_ATRIBUTO).filter((id) => tem(c, PALAVRAS_ATRIBUTO[id]))
  if (tem(c, TEMPO.concat(['desde'])) && !tem(c, ['programa', 'trabalha', 'trabalhou', 'atua', 'experiencia', 'carreira']))
    achados.push('tempo')
  return achados
}

export function citaPC(c: Clausula): boolean {
  return tem(c, ['pc', 'computador', 'desktop'])
}

/** Notebook, tablet: pelo tipo, pelo nome ou pela marca. "ssd samsung" é marca de disco, não o tablet. */
export function aparelhosCitados(c: Clausula): Registro[] {
  const pedeDado = categoriasCitadas(c).length || atributosCitados(c).length
  const porTipo = APARELHOS.filter((r) => tem(c, SINONIMOS_TIPO[normalizar(r.tipo)] || [normalizar(r.tipo)]))
  const porNome = APARELHOS.filter((r) => {
    const nomes = normalizar(r.nome)
      .split(' ')
      .filter((p) => p.length > 2)
    if (tem(c, nomes)) return true
    if (contem(c.frase, 'mac') && MACS.includes(r) && pedeDado && !citaPC(c)) return true
    return r.detalhes.split(', ').some((parte) => {
      const marca = normalizar(parte).split(' ')[0]
      const em = c.palavras.findIndex((p) => p.n === marca)
      if (em < 0 || /\d/.test(marca) || porTipo.length) return false
      const peca = categoriasCitadas(c)[0]
      if (!peca || normalizar(valorDe(r, peca)).includes(marca)) return true
      return posicaoDaCategoria(c, peca) > posicao(c.frase, [marca]) || ['do', 'no', 'o'].includes(c.palavras[em - 1]?.n)
    })
  })
  return unicos(porTipo.concat(porNome))
}

/** Os registros que a frase identifica melhor, dentro das categorias citadas (ou em todas). */
export function registrosCitados(c: Clausula, categorias: string[]): Registro[] {
  const alvo = c.frase.replace(/(^| )wd( |$)/, '$1wdc$2')
  const notas = REGISTROS.filter(
    (r) =>
      r.item !== 'outros' && (!categorias.length || categorias.includes(r.item) || (r.periferico && categorias.includes('perifericos')))
  ).map((r) => {
    let nota = r.chaves.filter((k) => contem(alvo, k)).length
    const tamanho = parseFloat(r.dados.tamanho ?? '')
    if (tamanho && categorias.length && [String(tamanho), String(Math.round(tamanho))].some((t) => contem(alvo, t))) nota++
    if (r.item === 'audio') {
      FAMILIAS.forEach((f) => {
        if (tem(c, f[0]) && f[1].test(normalizar(r.nome))) nota++
      })
    }
    return { r, nota }
  })
  const maior = Math.max(0, ...notas.map((x) => x.nota))
  return maior ? notas.filter((x) => x.nota === maior).map((x) => x.r) : []
}
