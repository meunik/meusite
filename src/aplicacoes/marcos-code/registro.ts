import type { DefinicaoApp } from '@/tipos/aplicacoes'

export default {
  id: 'marcos-code',
  titulo: 'Marcos Code',
  icone: 'app:marcos-code',
  componente: () => import('./MarcosCode.vue'),
  largura: 780,
  altura: 640,
  larguraMinima: 420,
  alturaMinima: 320,
  apelidos: ['chat'],
  ordem: 10,
  tituloPequeno: true,
  fixoNaBarra: true
} satisfies DefinicaoApp
