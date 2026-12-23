import { DADOS } from '@/dados'
import type { Componente, MemoriaRam, Monitor } from '@/tipos/dominio'
import { medirTelas } from './telas'
import type { Tela } from './telas'

/** O que um cartão mostra. Os valores saem de `DADOS.setup` como estão: sem soma, sem nota, sem correção. */
export interface Peca {
  /** Nome usado em `args.destaque`, o mesmo dos itens de `consultar_setup`. */
  item?: string
  icone?: string
  /** Classe de cor do ícone. */
  cor?: string
  rotulo?: string
  nome: string
  detalhe?: string
  pares: [rotulo: string, valor: string][]
  tela?: Tela
}

export interface GrupoDePecas {
  item: string
  titulo: string
  colunas: 2 | 3
  pecas: Peca[]
}

/** Os dados usam os nomes de cor do site atual; aqui viram token, para seguir o tema. */
const CORES = new Map([['blue', 'text-info'], ['yellow', 'text-aviso'], ['green', 'text-sucesso'], ['red', 'text-erro']])

const { cpu, placaMae, memoriaRam, video, armazenamento = [], perifericos = [], outrosDispositivos = [] } = DADOS.setup
const monitores = video?.monitores ?? []

/** O que não está nos dados não aparece. */
function pares(...itens: [rotulo: string, valor: string | undefined][]): Peca['pares'] {
  return itens.flatMap(([rotulo, valor]) => (valor ? [[rotulo, valor]] : []))
}

function principal(
  item: string, rotulo: string, dados: Componente | MemoriaRam | undefined, nome: string | undefined, resto: Partial<Peca> = {}
): Peca[] {
  if (!dados || !nome) return []
  return [{ item, rotulo, nome, icone: dados.icone, cor: CORES.get(dados.cor ?? ''), pares: [], ...resto }]
}

function deMonitores(lista: Monitor[]): Peca[] {
  const telas = medirTelas(lista)
  return lista.map(({ nome, icone, tamanho, tipo, taxa, resolucao }, indice) => ({
    nome, icone, tela: telas[indice],
    pares: pares(['Tamanho', tamanho], ['Tipo', tipo], ['Taxa', taxa], ['Resolução', resolucao])
  }))
}

const todos: GrupoDePecas[] = [
  {
    item: 'pecas', titulo: 'Peças principais', colunas: 2,
    pecas: [
      ...principal('cpu', 'Processador', cpu, cpu?.nome),
      ...principal('placa_mae', 'Placa-mãe', placaMae, placaMae?.nome, { pares: pares(['Soquete', placaMae?.socket]) }),
      ...principal('memoria', 'Memória RAM', memoriaRam, memoriaRam?.quantidade, { detalhe: memoriaRam?.detalhes }),
      ...principal('gpu', 'Placa de vídeo', video?.gpu, video?.gpu?.nome, { pares: pares(['Fabricante', video?.gpu?.fabricante]) })
    ]
  },
  { item: 'monitores', titulo: 'Monitores', colunas: 2, pecas: deMonitores(monitores) },
  {
    item: 'armazenamento', titulo: 'Armazenamento', colunas: 3,
    pecas: armazenamento.map(({ tipo, capacidade, modelo, icone }) => ({ rotulo: tipo, nome: capacidade, detalhe: modelo, icone, pares: [] }))
  },
  {
    item: 'perifericos', titulo: 'Periféricos', colunas: 3,
    pecas: perifericos.map(({ nome, categoria, cor, detalhes, icone }) => ({ item: categoria, nome, detalhe: detalhes, icone, pares: pares(['Cor', cor]) }))
  },
  {
    item: 'outros', titulo: 'Outros dispositivos', colunas: 2,
    pecas: outrosDispositivos.map(({ nome, tipo, detalhes, icone }) => ({ rotulo: tipo, nome, detalhe: detalhes, icone, pares: [] }))
  }
]

export const grupos: readonly GrupoDePecas[] = todos.filter((grupo) => grupo.pecas.length)
