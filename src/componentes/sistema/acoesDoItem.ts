import type { EstadoDaJanela } from '@/tipos/sistema'

export type AcaoDoItem = 'abrir' | 'restaurar' | 'maximizar' | 'minimizar' | 'fixar' | 'desafixar' | 'fechar'
export interface OpcaoDoItem { id: AcaoDoItem; titulo: string; icone: string }

const OPCOES: Record<AcaoDoItem, OpcaoDoItem> = {
  abrir: { id: 'abrir', titulo: 'Abrir', icone: 'lucide:app-window' },
  restaurar: { id: 'restaurar', titulo: 'Restaurar', icone: 'lucide:copy' },
  maximizar: { id: 'maximizar', titulo: 'Maximizar', icone: 'lucide:square' },
  minimizar: { id: 'minimizar', titulo: 'Minimizar', icone: 'lucide:minus' },
  fixar: { id: 'fixar', titulo: 'Fixar na barra', icone: 'lucide:pin' },
  desafixar: { id: 'desafixar', titulo: 'Desafixar da barra', icone: 'lucide:pin-off' },
  fechar: { id: 'fechar', titulo: 'Fechar', icone: 'lucide:x' }
}

const DA_JANELA: Record<EstadoDaJanela, AcaoDoItem[]> = {
  normal: ['maximizar', 'minimizar'],
  maximizada: ['restaurar', 'minimizar'],
  minimizada: ['restaurar', 'maximizar']
}

/** O que o menu de um item da barra oferece. No celular toda janela já ocupa a tela: não há o que maximizar. */
export function opcoesDoItem(estado: EstadoDaJanela | null, fixo: boolean, ehCelular = false): OpcaoDoItem[] {
  const daJanela = estado ? DA_JANELA[estado] : (['abrir'] as const)
  const ids: AcaoDoItem[] = [
    ...daJanela.filter((id) => !ehCelular || (id !== 'maximizar' && !(id === 'restaurar' && estado === 'maximizada'))),
    fixo ? 'desafixar' : 'fixar',
    ...(estado ? ['fechar' as const] : [])
  ]
  return ids.map((id) => OPCOES[id])
}
