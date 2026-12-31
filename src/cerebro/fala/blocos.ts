import type { Bloco, Imagem } from '@/tipos/cerebro'

export const SUGESTOES = ['Quem é o Marcos?', 'Quais tecnologias ele usa?', 'Mostra o currículo', 'Como falo com ele?']

export function texto(t: string): Bloco {
  return { tipo: 'texto', texto: t }
}

export function titulo(t: string): Bloco {
  return { tipo: 'titulo', texto: t }
}

export function lista(itens: string[]): Bloco {
  return { tipo: 'lista', itens }
}

export function pares(itens: [string, string][]): Bloco {
  return { tipo: 'pares', itens }
}

/** Mostrado como está: serve para texto de fora. */
export function codigo(t: string, linguagem: string): Bloco {
  return { tipo: 'codigo', texto: t, linguagem }
}

export function imagem(foto: Omit<Imagem, 'tipo'>): Bloco {
  return { tipo: 'imagem', ...foto }
}

export function link(rotulo: string, url: string): string {
  return `[${rotulo}](${url})`
}

export function semProtocolo(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
}

export function primeiraFrase(t: string): string {
  return t.split(/(?<=\.)\s+/)[0]
}

export function maiuscula(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1)
}

function textoPuro(t: string): string {
  return String(t)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, rotulo, url) => (url === `mailto:${rotulo}` ? rotulo : `${rotulo} (${url})`))
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
}

export function falaEmTexto(fala: Bloco[]): string {
  return (Array.isArray(fala) ? fala : [])
    .map((bloco) => {
      if (bloco.tipo === 'lista') return bloco.itens.map((i) => `- ${textoPuro(i)}`).join('\n')
      if (bloco.tipo === 'pares') return bloco.itens.map((i) => `${textoPuro(i[0])}: ${textoPuro(i[1])}`).join('\n')
      if (bloco.tipo === 'codigo') return bloco.texto
      if (bloco.tipo === 'imagem') return `Foto: ${bloco.descricao}`
      return textoPuro(bloco.texto)
    })
    .join('\n')
}
