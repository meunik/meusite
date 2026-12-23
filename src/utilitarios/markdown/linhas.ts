import { abrirCerca } from './cerca'

/** Perguntas sobre uma linha só. Todas em tempo proporcional ao tamanho dela. */

export function recuoDe(linha: string): number {
  let recuo = 0
  while (linha[recuo] === ' ') recuo++
  return recuo
}

/** `---`, `* * *`, `___`. */
export function ehRegua(linha: string): boolean {
  const sinais = linha.replace(/[ \t]/g, '')
  return sinais.length >= 3 && '-*_'.includes(sinais[0]) && sinais === sinais[0].repeat(sinais.length)
}

/** Nível do título `# ...`, ou 0. */
export function nivelDoTitulo(linha: string): number {
  return /^ *(#{1,6})(?:[ \t]|$)/.exec(linha)?.[1].length ?? 0
}

export const ehCitacao = (linha: string) => linha[recuoDe(linha)] === '>'

/** Começa um bloco que encerra o texto corrido de cima. Lista fica de fora: quem pergunta trata dela. */
export function comecaBloco(linha: string): boolean {
  return ehCitacao(linha) || nivelDoTitulo(linha) > 0 || ehRegua(linha) || abrirCerca(linha.trim()) !== null
}
