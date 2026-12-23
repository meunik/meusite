import { describe, expect, it } from 'vitest'
import { contraste, empilhar, lerCor, lerTokens, sobrepor } from '../estilos/cores'

/** Pares que só existem nas barras e no menu: [o que é, cor, fundos de baixo para cima, mínimo]. */
const PARES: [string, string, string[], number][] = [
  ['título do item de menu', '--texto-principal', ['--bg-menu'], 4.5],
  ['título com o ponteiro em cima', '--texto-principal', ['--bg-menu', '--bg-hover'], 4.5],
  ['título selecionado', '--texto-titulo', ['--bg-menu', '--bg-ativo'], 4.5],
  ['título selecionado com o ponteiro em cima', '--texto-titulo', ['--bg-menu', '--bg-ativo', '--bg-hover'], 4.5],
  ['cargo no pé do menu', '--texto-secundario', ['--bg-cartao'], 4.5],
  ['relógio e botões da barra', '--texto-principal', ['--bg-barra'], 4.5],
  ['"Atividades" com o ponteiro em cima', '--texto-titulo', ['--bg-barra', '--bg-hover'], 4.5],
  ['"Atividades" com o menu aberto', '--texto-titulo', ['--bg-barra', '--bg-ativo'], 4.5],
  ['ícone na peça do menu', '--icone-normal', ['--bg-campo'], 3],
  ['ícone na peça, com o ponteiro em cima', '--icone-ativo', ['--bg-campo'], 3],
  ['ícone da aplicação ativa na barra', '--icone-ativo', ['--bg-barra', '--bg-ativo'], 3]
]

describe.each(['seilaColor', 'light'])('contraste das barras e do menu no tema %s', (tema) => {
  const tokens = lerTokens(tema)

  it.each(PARES)('%s', (_nome, texto, fundos, minimo) => {
    const fundo = empilhar(tokens, fundos)
    const medida = contraste(sobrepor(lerCor(`var(${texto})`, tokens), fundo), fundo)
    expect(medida).toBeGreaterThanOrEqual(minimo)
  })

  it('menu em tela cheia: o véu garante o nome sobre qualquer coisa que esteja atrás', () => {
    const veu = { ...lerCor('var(--papel-1)', tokens), a: 0.85 }
    const medidas = [0, 255].flatMap((tom) => {
      const fundo = sobrepor(veu, { r: tom, g: tom, b: tom, a: 1 })
      return [fundo, sobrepor(lerCor('var(--bg-hover)', tokens), fundo)].map((cor) => contraste(lerCor('var(--texto-principal)', tokens), cor))
    })
    expect(Math.min(...medidas)).toBeGreaterThanOrEqual(4.5)
  })
})
