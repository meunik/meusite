/** Regras dos arquivos salvos. O navegador usa para avisar cedo; o `servidor/` usa para valer. */

export const DURACAO_DO_ARQUIVO = 24 * 60 * 60 * 1000
export const MAXIMO_DO_NOME = 60
/** Em bytes, com o texto em UTF-8. */
export const MAXIMO_DO_CONTEUDO = 100_000

/**
 * O nome vira endereço (`/teste.txt/`) e item da raiz do VSCode: não pode ser o de um caminho do site
 * (primeira linha) nem o de um item que já mora lá (segunda).
 */
const RESERVADOS = new Set([
  'api', 'assets', 'cdn-cgi', 'favicon.ico', 'favicon.svg', 'index.html', 'node_modules', 'robots.txt', 'sitemap.xml', 'src', 'public',
  'readme.md', 'setup.json', 'package.json', 'profissional', 'boas-vindas', 'arquivos'
])

/** Onde fica o arquivo de quem não escolheu outra pasta. */
export const PASTA_DOS_ARQUIVOS = 'Arquivos'
const MAXIMO_DE_NIVEIS = 6
/** As que já vêm com a página guardam só o que é dela; uma pasta nova dentro delas pode guardar arquivo. O teste cobra a lista. */
const PASTAS_DO_SITE = new Set([
  'profissional', 'profissional/github', 'public', 'src', 'src/components', 'src/components/layout', 'src/composables', 'src/estilos'
])

/** Letra maiúscula não separa dois arquivos. */
export const chaveDoNome = (nome: string): string => nome.normalize('NFC').toLowerCase()
export const arrumarNome = (nome: string): string => nome.normalize('NFC').trim()

/** O que vale para arquivo e para pasta. */
export function recusaDaEscrita(nome: string): string | null {
  if (!nome) return 'Escreva um nome.'
  if (nome.length > MAXIMO_DO_NOME) return `O nome pode ter até ${MAXIMO_DO_NOME} letras.`
  if (!/^[\p{L}\p{N}\p{M} ._-]+$/u.test(nome)) return 'Use só letras, números, espaço, ponto, hífen e sublinhado.'
  if (/^[.\s]|\.$|\.\./.test(nome)) return 'O nome não pode começar nem terminar com ponto.'
  return null
}

/** Por que este nome não serve, ou `null` se serve. */
export function recusaDoNomeSalvo(bruto: string): string | null {
  const nome = arrumarNome(bruto)
  return recusaDaEscrita(nome) ?? (RESERVADOS.has(chaveDoNome(nome)) ? 'Este nome é do próprio site. Escolha outro.' : null)
}

/** Por que um arquivo não pode ir para esta pasta (`Trabalho/Notas`), ou `null` se pode. */
export function recusaDaPasta(pasta: string): string | null {
  const partes = pasta.split('/')
  if (partes.length > MAXIMO_DE_NIVEIS) return `Use até ${MAXIMO_DE_NIVEIS} pastas, uma dentro da outra.`
  if (PASTAS_DO_SITE.has(chaveDoNome(pasta))) return 'Esta pasta é do próprio site. Escolha outra.'
  return partes.map((parte) => (parte === arrumarNome(parte) ? recusaDaEscrita(parte) : 'O nome da pasta não pode começar nem terminar com espaço.'))
    .find((recusa) => recusa !== null) ?? null
}

export const tamanhoEmBytes = (texto: string): number => new TextEncoder().encode(texto).length

/** `['teste.txt', 'teste']` dá `/teste.txt/teste/`; sem nenhum, `/`. */
export const enderecoDosNomes = (nomes: readonly string[]): string => `/${nomes.map((nome) => `${encodeURIComponent(nome)}/`).join('')}`

/** Os nomes escritos no endereço, sem repetir. O que não pode ser nome de arquivo fica de fora. */
export function nomesDoEndereco(caminho: string, maximo = 10): string[] {
  const nomes = new Map<string, string>()
  for (const parte of caminho.split('/').filter(Boolean)) {
    let nome: string
    try { nome = arrumarNome(decodeURIComponent(parte)) } catch { continue }
    if (!recusaDoNomeSalvo(nome) && !nomes.has(chaveDoNome(nome))) nomes.set(chaveDoNome(nome), nome)
  }
  return [...nomes.values()].slice(0, maximo)
}
