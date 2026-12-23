/** Ícone de arquivo e de pasta por nome. Os nomes ficam inteiros aqui para o plugin de ícones os achar. */

const PADRAO = 'material-icon-theme:document'

const POR_NOME = new Map([
  ['package.json', 'material-icon-theme:nodejs'],
  ['readme.md', 'material-icon-theme:readme'],
  ['tsconfig.json', 'material-icon-theme:tsconfig'],
  ['vite.config.ts', 'material-icon-theme:vite'],
  ['vite.config.js', 'material-icon-theme:vite'],
  ['.gitignore', 'material-icon-theme:git'],
  ['dockerfile', 'material-icon-theme:docker']
])

const POR_EXTENSAO = new Map([
  ['js', 'material-icon-theme:javascript'],
  ['ts', 'material-icon-theme:typescript'],
  ['vue', 'material-icon-theme:vue'],
  ['jsx', 'material-icon-theme:react'],
  ['tsx', 'material-icon-theme:react'],
  ['py', 'material-icon-theme:python'],
  ['java', 'material-icon-theme:java'],
  ['cpp', 'material-icon-theme:cpp'],
  ['c', 'material-icon-theme:c'],
  ['cs', 'material-icon-theme:csharp'],
  ['php', 'material-icon-theme:php'],
  ['rb', 'material-icon-theme:ruby'],
  ['go', 'material-icon-theme:go'],
  ['rs', 'material-icon-theme:rust'],
  ['swift', 'material-icon-theme:swift'],
  ['kt', 'material-icon-theme:kotlin'],
  ['dart', 'material-icon-theme:dart'],
  ['html', 'material-icon-theme:html'],
  ['css', 'material-icon-theme:css'],
  ['scss', 'material-icon-theme:sass'],
  ['json', 'material-icon-theme:json'],
  ['md', 'material-icon-theme:markdown'],
  ['xml', 'material-icon-theme:xml'],
  ['yml', 'material-icon-theme:yaml'],
  ['yaml', 'material-icon-theme:yaml'],
  ['sh', 'material-icon-theme:console'],
  ['bat', 'material-icon-theme:console'],
  ['svg', 'material-icon-theme:svg'],
  ['png', 'material-icon-theme:image'],
  ['jpg', 'material-icon-theme:image'],
  ['ico', 'material-icon-theme:favicon']
])

const PASTAS = new Map<string, [fechada: string, aberta: string]>([
  ['src', ['material-icon-theme:folder-src', 'material-icon-theme:folder-src-open']],
  ['public', ['material-icon-theme:folder-public', 'material-icon-theme:folder-public-open']],
  ['components', ['material-icon-theme:folder-components', 'material-icon-theme:folder-components-open']],
  ['github', ['material-icon-theme:folder-github', 'material-icon-theme:folder-github-open']]
])
const PASTA_PADRAO: [string, string] = ['material-icon-theme:folder-base', 'material-icon-theme:folder-base-open']

export function iconeDoArquivo(nome: string): string {
  const minusculo = nome.toLowerCase()
  return POR_NOME.get(minusculo) ?? POR_EXTENSAO.get(minusculo.split('.').pop() ?? '') ?? PADRAO
}

export function iconeDaPasta(nome: string, aberta = false): string {
  return (PASTAS.get(nome.toLowerCase()) ?? PASTA_PADRAO)[aberta ? 1 : 0]
}
