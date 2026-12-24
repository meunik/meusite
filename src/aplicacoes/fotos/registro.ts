import { DADOS } from '@/dados'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

/** Galeria própria: a página do servidor de fotos recusa ser aberta dentro de outra (`servidor/fotos.ts`). */
export default {
  id: 'fotos',
  titulo: DADOS.fotos.titulo,
  icone: 'app:fotos',
  componente: () => import('@/componentes/fotos/Galeria.vue'),
  largura: 1200,
  altura: 980,
  ampla: true,
  larguraMinima: 380,
  alturaMinima: 360,
  apelidos: ['ft', 'foto'],
  ordem: 60,
  fixoNaBarra: true
} satisfies DefinicaoApp
