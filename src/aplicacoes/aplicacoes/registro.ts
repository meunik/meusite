import type { DefinicaoApp } from '@/tipos/aplicacoes'
import { publicadas } from './publicadas'

export default [
  {
    id: 'aplicacoes',
    titulo: 'Aplicações',
    icone: 'app:aplicacoes',
    componente: () => import('./Lancador.vue'),
    largura: 620,
    altura: 420,
    larguraMinima: 360,
    alturaMinima: 300,
    ordem: 70,
    fixoNaBarra: true
  },
  ...publicadas.map(({ app }) => app)
] satisfies DefinicaoApp[]
