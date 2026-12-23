import type { DefinicaoApp } from '@/tipos/aplicacoes'

export default {
  id: 'curriculo',
  titulo: 'Currículo',
  icone: 'app:curriculo',
  componente: () => import('./Curriculo.vue'),
  largura: 1200,
  altura: 980,
  ampla: true,
  larguraMinima: 380,
  alturaMinima: 360,
  apelidos: ['c'],
  ordem: 30,
  fixoNaBarra: true
} satisfies DefinicaoApp
