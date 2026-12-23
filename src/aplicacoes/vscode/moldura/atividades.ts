import type { IdPainel } from '../tipos'

export const ID_DO_PAINEL = 'vscode-painel'

export const ATIVIDADES: { id: IdPainel; nome: string; icone: string }[] = [
  { id: 'explorador', nome: 'Explorador', icone: 'lucide:files' },
  { id: 'pesquisa', nome: 'Pesquisa', icone: 'lucide:search' },
  { id: 'git', nome: 'Controle de código-fonte', icone: 'lucide:git-branch' },
  { id: 'extensoes', nome: 'Extensões', icone: 'lucide:blocks' }
]
