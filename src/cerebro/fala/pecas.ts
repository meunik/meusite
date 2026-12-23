import type { Bloco } from '@/tipos/cerebro'
import type { Periferico } from '@/tipos/dominio'
import { PECAS_DO_PC } from '../conhecimento/aparelhos'
import { PC } from '../conhecimento/dados'
import { pares, texto } from './blocos'
import { unicos } from '../texto/listas'
import { tabela } from '../texto/normalizar'

function detalhesPeriferico(p: Periferico): string {
  return [p.nome, p.detalhes, p.cor ? `cor: ${p.cor.toLowerCase()}` : ''].filter(Boolean).join(', ')
}

export const ROTULOS_CATEGORIA = tabela({ mouse: 'Mouse', teclado: 'Teclado', cadeira: 'Cadeira', audio: 'Áudio', microfone: 'Microfone' })

function paresPerifericos(categoria?: string): [string, string][] {
  return PC.perifericos
    .filter((p) => !categoria || p.categoria === categoria)
    .map((p) => [ROTULOS_CATEGORIA[p.categoria] || 'Periférico', detalhesPeriferico(p)])
}

const PECAS = tabela<() => [string, string][]>({
  cpu: () => [['Processador', PC.cpu.nome]],
  placa_mae: () => [['Placa-mãe', `${PC.placaMae.nome} (${PC.placaMae.socket})`]],
  memoria: () => [['Memória RAM', `${PC.memoriaRam.quantidade}: ${PC.memoriaRam.detalhes}`]],
  gpu: () => [['Placa de vídeo', `${PC.video.gpu.nome} (${PC.video.gpu.fabricante})`]],
  monitores: () => PC.video.monitores.map((m) => ['Monitor', [m.nome, m.tamanho, m.tipo, m.taxa, m.resolucao].filter(Boolean).join(', ')]),
  armazenamento: () => PC.armazenamento.map((a) => [a.tipo, `${a.modelo}, ${a.capacidade}`]),
  perifericos: () => paresPerifericos(),
  teclado: () => paresPerifericos('teclado'),
  mouse: () => paresPerifericos('mouse'),
  audio: () => paresPerifericos('audio'),
  microfone: () => paresPerifericos('microfone'),
  cadeira: () => paresPerifericos('cadeira'),
  outros: () => PC.outrosDispositivos.map((o) => [o.tipo, `${o.nome}, ${o.detalhes}`])
})

const PECAS_TUDO = ['cpu', 'placa_mae', 'memoria', 'gpu', 'monitores', 'armazenamento', 'perifericos', 'outros']

export function paresDoSetup(itens: string[]): [string, string][] {
  const pedidos = itens.includes('tudo') ? PECAS_TUDO : unicos(itens)
  return pedidos.flatMap((item) => PECAS[item]())
}

/** Lista simples de peças: as do PC saem com o dono dito, porque há outros aparelhos com os mesmos atributos. */
export function falaPecas(itens: string[]): Bloco[] {
  const pedidos = itens.includes('tudo') ? PECAS_TUDO : unicos(itens)
  const doPC = pedidos.filter((i) => PECAS_DO_PC.includes(i))
  const demais = pedidos.filter((i) => !PECAS_DO_PC.includes(i) && i !== 'outros')
  const fala: Bloco[] = []
  if (doPC.length) fala.push(texto('No PC dele:'), pares(paresDoSetup(doPC)))
  if (demais.length) fala.push(pares(paresDoSetup(demais)))
  if (pedidos.includes('outros')) {
    if (fala.length) fala.push(texto('Outros aparelhos:'))
    fala.push(pares(paresDoSetup(['outros'])))
  }
  return fala
}
