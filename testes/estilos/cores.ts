import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { materiais } from '@/sistema/fundos'
import { temas } from '@/sistema/temas'
import type { IdMaterial, IdTema, TipoDeTema } from '@/tipos/sistema'

/** Leitura dos `.css` de `src/estilos/` e contas de contraste (WCAG 2.1). */
export interface Cor { r: number; g: number; b: number; a: number }
export type Tokens = Map<string, string>

export function lerEstilo(nome: string): string {
  const caminho = fileURLToPath(new URL(`../../src/estilos/${nome}`, import.meta.url))
  return readFileSync(caminho, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
}

function declaracoes(css: string): [string, string][] {
  return [...css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, nome, valor]) => [nome, valor.trim()])
}

/** O seletor vale para o material? Os ids dentro do `:not()` são os que ficam de fora. */
function valePara(seletor: string, material: IdMaterial, tipo: TipoDeTema): boolean {
  if (tipo === 'escuro' && seletor.includes('claro')) return false
  return seletor.includes(`[data-material="${material}"]`) !== seletor.includes(':not(')
}

/** As variáveis que um material põe por cima das do tema, na ordem de `principal.css`: o comum dos vidros e depois o dele. */
export function lerMaterial(material: IdMaterial, tipo: TipoDeTema): Tokens {
  const blocos = ['vidro', material].flatMap((nome) => [...lerEstilo(`materiais/${nome}.css`).matchAll(/([^{}]+)\{([^{}]*)\}/g)])
  return new Map(blocos.filter(([, seletor]) => valePara(seletor, material, tipo)).flatMap(([, , corpo]) => declaracoes(corpo)))
}

/** O tema com o material aplicado, como a página vê. */
export function lerTokens(tema: IdTema, material: IdMaterial = 'solido'): Tokens {
  const tipo = temas.find(({ id }) => id === tema)?.tipo ?? 'escuro'
  return new Map([...declaracoes(lerEstilo(`temas/${tema}.css`)), ...lerMaterial(material, tipo)])
}

/** Todo tema com todo material: um fundo só junta materiais, e cada parte da tela usa um. */
export const combinacoes = temas.flatMap((tema) => materiais.map((material) => ({ tema: tema.id, tipo: tema.tipo, material, nome: `${tema.nome} + ${material}` })))

function valorDe(tokens: Tokens, nome: string): string {
  const valor = tokens.get(nome)
  if (!valor) throw new Error(`Token sem valor: ${nome}`)
  return valor
}

/** Entende o que os temas e os papéis usam: hex, rgb(), rgba(), var(), transparent e color-mix(). */
export function lerCor(texto: string, tokens: Tokens): Cor {
  const valor = texto.trim()
  if (valor === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }

  const token = /^var\((--[\w-]+)\)$/.exec(valor)
  if (token) return lerCor(valorDe(tokens, token[1]), tokens)

  const mistura = /^color-mix\(in srgb, (.+?) ([\d.]+)%, (transparent|var\(--[\w-]+\))\)$/.exec(valor)
  if (mistura) {
    const cor = lerCor(mistura[1], tokens)
    const parte = Number(mistura[2]) / 100
    if (mistura[3] === 'transparent') return { ...cor, a: cor.a * parte }
    return sobrepor({ ...cor, a: cor.a * parte }, lerCor(mistura[3], tokens))
  }

  const hex = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(valor)
  if (hex) {
    const [r, g, b] = [0, 2, 4].map((inicio) => Number.parseInt(hex[1].slice(inicio, inicio + 2), 16))
    return { r, g, b, a: hex[2] ? Number.parseInt(hex[2], 16) / 255 : 1 }
  }

  const rgb = /^rgba?\(([\d.\s,/]+)\)$/.exec(valor)
  if (rgb) {
    const [r, g, b, a = 1] = rgb[1].split(/[\s,/]+/).filter(Boolean).map(Number)
    return { r, g, b, a }
  }
  throw new Error(`Cor que o teste não entende: ${valor}`)
}

export function sobrepor(cima: Cor, baixo: Cor): Cor {
  const canal = (nome: 'r' | 'g' | 'b') => cima[nome] * cima.a + baixo[nome] * (1 - cima.a)
  return { r: canal('r'), g: canal('g'), b: canal('b'), a: 1 }
}

const VIDROS = ['--janela-bg', '--bg-menu']

/** O tom que sai do `--vidro` quando atrás dele há um cinza: faz as contas do filtro na ordem, com o corte em 0 e 1. */
function passarPeloVidro(tokens: Tokens, tom: number): number {
  const passos = [...valorDe(tokens, '--vidro').matchAll(/(brightness|invert)\(([\d.]+)\)/g)]
  return 255 * passos.reduce((luz, [, nome, valor]) => (nome === 'invert' ? 1 - luz : Math.min(1, luz * Number(valor))), tom / 255)
}

/** O que pode estar atrás do vidro: na barra, só o papel; na janela e no menu, do preto ao branco, já filtrados. */
function atrasDoVidro(tokens: Tokens, naBarra: boolean): Cor[] {
  const [papel1, papel2, cor] = ['--papel-1', '--papel-2', '--papel-cor'].map((nome) => lerCor(`var(${nome})`, tokens))
  if (naBarra) return [papel1, papel2, sobrepor({ ...cor, a: 0.5 }, papel2)]
  return [0, 255].map((tom) => passarPeloVidro(tokens, tom)).map((tom) => ({ r: tom, g: tom, b: tom, a: 1 }))
}

/**
 * Pilha de fundos, do de baixo para o de cima. Opaca, dá uma cor só; translúcida (vidro), dá uma por extremo do que
 * pode estar atrás, e o que não é vidro por si está dentro de uma janela.
 */
export function empilhar(tokens: Tokens, nomes: string[]): Cor[] {
  const pilha = nomes.map((nome) => lerCor(`var(${nome})`, tokens))
  if (pilha[0].a === 1) return [pilha.reduce((baixo, cima) => sobrepor(cima, baixo))]
  const naBarra = nomes[0] === '--bg-barra'
  const janela = naBarra || VIDROS.includes(nomes[0]) ? [] : [lerCor('var(--janela-bg)', tokens)]
  return atrasDoVidro(tokens, naBarra).map((fundo) => [...janela, ...pilha].reduce((baixo, cima) => sobrepor(cima, baixo), fundo))
}

/** O menor contraste do texto entre os fundos possíveis. */
export function piorContraste(texto: Cor, fundos: Cor[]): number {
  return Math.min(...fundos.map((fundo) => contraste(texto, fundo)))
}

function luminancia({ r, g, b }: Cor): number {
  const [x, y, z] = [r, g, b].map((canal) => {
    const v = canal / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * x + 0.7152 * y + 0.0722 * z
}

/** O texto pode ser translúcido: primeiro se resolve sobre o fundo. */
export function contraste(texto: Cor, fundo: Cor): number {
  const [a, b] = [luminancia(sobrepor(texto, fundo)), luminancia(fundo)]
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
