import type { DefinicaoApp } from '@/tipos/aplicacoes'

export default {
  id: 'configuracoes',
  titulo: 'Configurações',
  icone: 'app:configuracoes',
  componente: () => import('./Configuracoes.vue'),
  largura: 720,
  altura: 580,
  larguraMinima: 380,
  alturaMinima: 320,
  apelidos: ['config'],
  ordem: 90
} satisfies DefinicaoApp
