import type { Registro } from '../tipos'
import { abrirSecao } from '../vocabulario/registro'
import { PC } from './dados'
import { emPalavras, unicos } from '../texto/listas'
import { normalizar, tabela } from '../texto/normalizar'

const grupo = abrirSecao('aparelhos')

/** Cada item do setup é um registro próprio: a resposta sobre um item sai só do registro dele. */
export const REGISTROS = (() => {
  const comuns = emPalavras(
    'gaming gamer style wireless wifi bluetooth audio monitor mouse teclado cadeira headphone microfone sem fio de plus ram ssd hd hdd nvme m.2 led ips core terabyte digital apple cor'
  )
  const registros: Registro[] = []
  function registrar(item: string, tipo: string, nome: string, detalhes: string, dados: Registro['dados'] = {}, periferico = false): void {
    // cor só dos periféricos: nas peças, "cor" é a cor do ícone na tela de Setup
    const chaves = normalizar([nome, detalhes].join(' '))
      .split(' ')
      .filter((p) => p.length > 1 && !comuns.includes(p) && !/^\d+$/.test(p))
    registros.push({ item, tipo, nome, detalhes: detalhes || '', dados, periferico, chaves: unicos(chaves) })
  }
  registrar('cpu', 'Processador', PC.cpu.nome, '')
  registrar('placa_mae', 'Placa-mãe', PC.placaMae.nome, PC.placaMae.socket)
  registrar('memoria', 'Memória RAM', PC.memoriaRam.detalhes, PC.memoriaRam.quantidade, { capacidade: PC.memoriaRam.quantidade })
  registrar('gpu', 'Placa de vídeo', PC.video.gpu.nome, PC.video.gpu.fabricante)
  PC.video.monitores.forEach((m) => {
    const hz = (m.resolucao || '').split('@')[1]
    registrar('monitores', 'Monitor', m.nome, [m.tamanho, m.tipo, m.taxa, m.resolucao].filter(Boolean).join(', '), {
      tamanho: m.tamanho,
      painel: m.tipo,
      resolucao: m.resolucao,
      taxa: m.taxa || (hz ? `${hz} (na resolução ${m.resolucao})` : undefined)
    })
  })
  PC.armazenamento.forEach((a) => {
    registrar('armazenamento', a.tipo, a.modelo, a.capacidade, { capacidade: a.capacidade })
  })
  PC.perifericos.forEach((p) => {
    const cor = p.cor?.toLowerCase()
    registrar(p.categoria, 'Periférico', p.nome, [p.detalhes, cor && `cor: ${cor}`].filter(Boolean).join(', '), { cor }, true)
  })
  PC.outrosDispositivos.forEach((o) => {
    registrar('outros', o.tipo, o.nome, o.detalhes)
  })
  return registros
})()

export const APARELHOS = REGISTROS.filter((r) => r.item === 'outros')

export const PECAS_DO_PC = ['cpu', 'placa_mae', 'memoria', 'gpu', 'monitores', 'armazenamento']

export const SINONIMOS_TIPO = tabela({ notebook: grupo('notebook|notebooks|laptop|laptops|note'), tablet: grupo('tablet|tablets') })

export const OUTROS_APARELHOS = emPalavras(
  'ipad iphone celular smartphone chromebook imac mini playstation ps4 ps5 xbox nintendo kindle smartwatch relogio tv televisao raspberry servidor'
)

/** Dois itens da mesma categoria que o visitante separa pelo tipo: [como se diz, o que o nome do registro traz]. */
export const FAMILIAS: [string[], RegExp][] = [
  [['fone', 'fones', 'headphone', 'headset', 'fone de ouvido'], /headphone|headset|fone/],
  [['caixa de som', 'caixas de som', 'monitor de audio'], /monitor de audio|caixa/]
]

/** "mac" é sistema e também apelido do aparelho que tem Mac no nome. */
export const MACS = APARELHOS.filter((r) => normalizar(r.nome).startsWith('mac'))

export function registrosDoItem(item: string): Registro[] {
  return REGISTROS.filter((r) => r.item === item || (item === 'perifericos' && r.periferico))
}
