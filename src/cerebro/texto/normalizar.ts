import type { Palavra } from '../tipos'

/** Tabela consultada com palavra do visitante: sem protótipo, "constructor" não acha nada herdado de Object. */
export function tabela<T>(itens: Record<string, T>): Record<string, T> {
  return Object.assign(Object.create(null), itens)
}

export function semAcento(texto: string): string {
  return texto.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
}

/** Palavras que se escrevem juntas ou separadas: valem uma só, no texto do visitante e nos dados. */
const JUNTAR = [
  ['visual studio code', 'vscode'],
  ['vs code', 'vscode'],
  ['java script', 'javascript'],
  ['type script', 'typescript'],
  ['qr code', 'qrcode'],
  ['git hub', 'github'],
  ['linked in', 'linkedin'],
  ['e mail', 'email'],
  ['node js', 'nodejs'],
  ['vue js', 'vuejs'],
  ['react js', 'reactjs'],
  ['front end', 'frontend'],
  ['back end', 'backend'],
  ['full stack', 'fullstack'],
  ['mac os', 'macos'],
  ['mac book', 'macbook'],
  ['file share', 'fileshare'],
  ['mp tools', 'mptools'],
  ['whats app', 'whatsapp'],
  ['lap top', 'laptop'],
  ['placa mae', 'placamae'],
  ['open source', 'opensource']
].map((par) => ({ partes: par[0].split(' '), junto: par[1] }))

/** Quebra em palavras { n: normalizada, bruta: com acento }. */
export function palavras(texto: unknown): Palavra[] {
  const limpo = String(texto)
    .toLowerCase()
    .normalize('NFKC')
    .replace(/\.js(?![\p{L}\p{N}])/gu, 'js')
    .replace(/\.(pdf|md|json)(?![\p{L}\p{N}])/gu, ' $1')
    .replace(/[^\p{L}\p{N}+#.\s]/gu, ' ')
    .replace(/(^|[^\p{L}+#])[+#]+/gu, '$1 ')
    .replace(/\.(?![\p{L}\p{N}])/gu, ' ')
  const lista = limpo
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => ({ n: semAcento(p), bruta: p }))
  const saida: Palavra[] = []
  for (let i = 0; i < lista.length; i++) {
    const junta = JUNTAR.find((j) => j.partes.every((parte, k) => lista[i + k]?.n === parte))
    if (junta) {
      saida.push({ n: junta.junto, bruta: junta.junto })
      i += junta.partes.length - 1
    } else {
      saida.push(lista[i])
    }
  }
  return saida
}

export function normalizar(texto: unknown): string {
  return palavras(texto)
    .map((p) => p.n)
    .join(' ')
}

/** Busca por palavra inteira: "java" não está em "javascript". */
export function contem(frase: string, trecho: string): boolean {
  return !!trecho && ` ${frase} `.includes(` ${trecho} `)
}
