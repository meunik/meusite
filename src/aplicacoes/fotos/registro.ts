import { DADOS } from '@/dados'
import { paginaExterna } from '../aplicacoes/paginaExterna'

/**
 * O servidor de fotos hoje recusa ser embutido: o `QuadroExterno` explica e oferece abrir em outra aba.
 * No dia em que o servidor liberar, a galeria aparece aqui sem mudar este arquivo; o que falta está no `useQuadro.ts`.
 */
export default paginaExterna({
  id: 'fotos',
  titulo: DADOS.fotos.titulo,
  endereco: DADOS.fotos.url,
  icone: 'app:fotos',
  apelidos: ['ft', 'foto'],
  ordem: 60,
  fixoNaBarra: true
})
