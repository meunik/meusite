import type { DefinicaoApp } from '@/tipos/aplicacoes'
import { publicadas } from './publicadas'

export default [
  {
    id: 'projetos',
    titulo: 'Projetos',
    icone: 'app:projetos',
    componente: () => import('./Projetos.vue'),
    largura: 620,
    altura: 420,
    larguraMinima: 360,
    alturaMinima: 300,
    /** O nome que ela tinha: os links antigos continuam abrindo. */
    apelidos: ['aplicacoes'],
    ordem: 70,
    dentroDe: 'configuracoes'
  },
  ...publicadas.map(({ app }) => app)
] satisfies DefinicaoApp[]
