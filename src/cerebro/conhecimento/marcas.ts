import { abrirSecao } from '../vocabulario/registro'
import { PC } from './dados'
import { normalizar, tabela } from '../texto/normalizar'
import { emPalavras } from '../texto/listas'

const grupo = abrirSecao('marcas')

/** Marcas e modelos do setup viram pista do item: "tem algo da <marca>?" */
export const MARCAS = (() => {
  const comuns = emPalavras(
    'gaming gamer style wireless wifi bluetooth audio monitor mouse teclado cadeira headphone microfone sem plus dual channel core tipo digital black nvme'
  )
  const mapa = tabela<string[]>({})
  function anotar(item: string, texto: string): void {
    normalizar(texto)
      .split(' ')
      .forEach((p) => {
        if (p.length < 3 || /^\d+$/.test(p) || comuns.includes(p)) return
        mapa[p] = mapa[p] || []
        if (!mapa[p].includes(item)) mapa[p].push(item)
      })
  }
  anotar('cpu', PC.cpu.nome)
  anotar('placa_mae', `${PC.placaMae.nome} ${PC.placaMae.socket}`)
  anotar('memoria', PC.memoriaRam.detalhes)
  anotar('gpu', `${PC.video.gpu.nome} ${PC.video.gpu.fabricante}`)
  PC.video.monitores.forEach((m) => {
    anotar('monitores', m.nome)
  })
  PC.armazenamento.forEach((a) => {
    anotar('armazenamento', a.modelo)
  })
  PC.perifericos.forEach((p) => {
    anotar(p.categoria, p.nome)
  })
  PC.outrosDispositivos.forEach((o) => {
    anotar('outros', `${o.nome} ${o.tipo}`)
  })
  grupo(Object.keys(mapa).join('|'))
  return mapa
})()
