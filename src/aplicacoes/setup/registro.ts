import type { DefinicaoApp } from '@/tipos/aplicacoes'

export default {
  id: 'setup',
  titulo: 'Meu Setup',
  icone: 'app:setup',
  componente: () => import('./Setup.vue'),
  largura: 920,
  altura: 640,
  larguraMinima: 420,
  alturaMinima: 360,
  ordem: 50,
  fixoNaBarra: true
} satisfies DefinicaoApp
