import type { DefinicaoApp } from '@/tipos/aplicacoes'

export default {
  id: 'configuracoes',
  titulo: 'Configurações',
  icone: 'app:configuracoes',
  componente: () => import('./Configuracoes.vue'),
  largura: 1560,
  altura: 980,
  ampla: true,
  larga: true,
  larguraMinima: 380,
  alturaMinima: 320,
  apelidos: ['config'],
  ordem: 90,
  cabecalho: 'sobreposto',
  fixoNaBarra: true
} satisfies DefinicaoApp
