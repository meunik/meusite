import type { Aba } from '../tipos'

/** Nome que a barra de estado mostra. */
const POR_EXTENSAO = new Map([
  ['md', 'Markdown'], ['json', 'JSON'], ['ts', 'TypeScript'], ['tsx', 'TypeScript'], ['js', 'JavaScript'], ['jsx', 'JavaScript'],
  ['vue', 'Vue'], ['html', 'HTML'], ['css', 'CSS'], ['scss', 'SCSS'], ['svg', 'SVG'], ['xml', 'XML'], ['php', 'PHP'],
  ['py', 'Python'], ['sql', 'SQL'], ['sh', 'Shell'], ['yml', 'YAML'], ['yaml', 'YAML']
])

export const extensaoDe = (nome: string) => (nome.includes('.') ? nome.split('.').pop()!.toLowerCase() : '')

export function nomeDaLinguagem({ editor, titulo }: Aba): string {
  if (editor === 'boas-vindas') return ''
  if (editor === 'galeria') return 'Álbum'
  if (editor === 'quadro') return 'Site'
  // Um repositório aparece com a extensão da linguagem dele, mas o que se lê é o README.
  if (editor === 'markdown') return 'Markdown'
  return POR_EXTENSAO.get(extensaoDe(titulo)) ?? 'Texto'
}
