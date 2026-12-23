import type { DefinicaoApp } from '@/tipos/aplicacoes'

export default {
  id: 'vscode',
  titulo: 'VSCode',
  icone: 'app:vscode',
  componente: () => import('./VSCode.vue'),
  largura: 1000,
  altura: 640,
  larguraMinima: 420,
  alturaMinima: 360,
  apelidos: ['code'],
  ordem: 20,
  fixoNaBarra: true
} satisfies DefinicaoApp
