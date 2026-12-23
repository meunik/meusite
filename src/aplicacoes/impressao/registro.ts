import type { DefinicaoApp } from '@/tipos/aplicacoes'

export default {
  id: 'impressao',
  titulo: 'Imprimir currículo',
  icone: 'app:impressao',
  componente: () => import('./Impressao.vue'),
  largura: 1040,
  altura: 700,
  larguraMinima: 560,
  alturaMinima: 420,
  ordem: 40
} satisfies DefinicaoApp
