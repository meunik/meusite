import type { ChamadaInterna, Clausula } from '../../tipos'
import { registrosDoItem } from '../../conhecimento/aparelhos'
import { pedirSetup, semInfo } from '../chamadas'
import { aparelhosCitados, atributosCitados, categoriasCitadas, citaPC, registrosCitados } from './citados'
import { donoEntrePecas, donoPeloNome, pedeDeAparelhoAlheio, sobraDoSetup } from './dono'
import { tem } from '../../texto/clausulas'
import { unicos } from '../../texto/listas'
import { contem } from '../../texto/normalizar'
import { SETUP_GERAL } from '../../vocabulario/setup'

/** Pergunta que nomeia um item ou pede um atributo dele. Devolve null quando a lista simples de peças responde. */
export function lerSetup(c: Clausula): ChamadaInterna[] | null {
  const aparelhos = aparelhosCitados(c)
  let categorias = categoriasCitadas(c)
  let atributos = atributosCitados(c)

  if (aparelhos.length) {
    // só periférico e monitor à parte entram junto; disco, memória e processador citados são do aparelho perguntado
    const especificos = registrosCitados(c, categorias).filter(
      (r) =>
        (r.periferico || (r.item === 'monitores' && contem(c.frase, 'monitor'))) &&
        !aparelhos.some((a) => a.chaves.some((k) => r.chaves.includes(k) && contem(c.frase, k)))
    )
    const doItem = especificos.map((r) => r.item)
    let pedidos = categorias.filter((i) => !doItem.includes(i)).concat(atributos)
    if (pedidos.includes('capacidade') || /(^| )\d+(gb|tb)( |$)/.test(c.frase)) {
      pedidos = pedidos.filter((p) => p !== 'capacidade')
      if (!pedidos.some((p) => p === 'memoria' || p === 'armazenamento')) pedidos.push('memoria', 'armazenamento')
    }
    if (especificos.length || sobraDoSetup(c, aparelhos, pedidos.length > 0).length) pedidos.push('outro')
    const chamadas = [pedirSetup(['outros'], aparelhos, pedidos)]
    if (especificos.length) chamadas.push(pedirSetup(unicos(doItem), especificos, []))
    if (citaPC(c)) chamadas.push(pedirSetup(categorias.length ? categorias : ['cpu', 'placa_mae', 'memoria', 'gpu'], [], []))
    return chamadas
  }

  if (pedeDeAparelhoAlheio(c)) return semInfo('outro')
  if (contem(c.frase, 'memoria de video') || contem(c.frase, 'vram')) return [pedirSetup(['gpu'], [], ['memoria'])]

  const dono = donoEntrePecas(c, categorias)
  if (dono) {
    atributos = atributos.concat(categorias.filter((i) => i !== dono)).filter((a) => a !== 'capacidade')
    categorias = [dono]
  }
  const nomeado = donoPeloNome(c, categorias)
  if (nomeado.length) {
    atributos = atributos.concat(categorias)
    categorias = unicos(nomeado.map((r) => r.item))
  }
  if (categorias.length === 1 && categorias[0] === 'gpu' && (atributos.includes('capacidade') || /(^| )\d+gb( |$)/.test(c.frase)))
    atributos = ['memoria']
  if (!categorias.length && atributos.some((a) => ['resolucao', 'taxa', 'painel'].includes(a)) && !registrosCitados(c, []).length)
    categorias = ['monitores']

  const citados = registrosCitados(c, categorias)
  if (!categorias.length && !citados.length) {
    if (!tem(c, SETUP_GERAL) || !atributos.length) return null
    if (atributos.includes('capacidade')) return [pedirSetup(['memoria', 'armazenamento'], [], [])]
    if (atributos.includes('velocidade')) return [pedirSetup(['cpu', 'memoria'], [], ['velocidade'])]
    return [pedirSetup(['tudo'], [], atributos)]
  }
  // "banana azul voadora": só a cor bateu, e o resto não é do setup
  const soCor = !categorias.length && atributos.join() === 'cor' && citados.every((r) => !r.chaves.some((k) => contem(c.frase, k) && !r.dados.cor?.includes(k)))
  if (soCor && sobraDoSetup(c, [], false).length) return null
  const itens = unicos(categorias.length ? categorias : citados.map((r) => r.item))
  const separados: ChamadaInterna[] = []
  const simples: string[] = []
  itens.forEach((item) => {
    const todos = registrosDoItem(item)
    const meus = citados.filter((r) => todos.includes(r))
    if (meus.length && meus.length < todos.length) separados.push(pedirSetup([item], meus, atributos))
    else simples.push(item)
  })
  // a lista simples já traz a capacidade da memória e dos discos
  const restantes = atributos.filter((a) => a !== 'capacidade' || !simples.every((i) => i === 'memoria' || i === 'armazenamento'))
  if (!separados.length && !restantes.length) return null
  if (simples.length) separados.push(pedirSetup(simples, [], restantes))
  return separados
}
