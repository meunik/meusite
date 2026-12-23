import { describe, expect, it } from 'vitest'
import Markdown from '@/componentes/conteudo/Markdown.vue'
import { analisarMarkdown } from '@/utilitarios/markdown/analisar'
import type { NoDeBloco, NoEmLinha } from '@/utilitarios/markdown/tipos'
import { desenhar, elementos } from './apoio'

const BASE = 'https://github.com/meunik/alfa/blob/HEAD'

/** Árvore em texto curto: `h2(Título) ul(li(a) li(b))`. */
function emLinha(nos: NoEmLinha[]): string {
  return nos.map((no) => {
    if (no.tipo === 'texto') return no.texto.replace(/\s+/g, ' ')
    if (no.tipo === 'quebra') return '⏎'
    if (no.tipo === 'codigo') return `\`${no.texto}\``
    if (no.tipo === 'link') return `[${emLinha(no.filhos)}](${no.endereco})`
    return `${no.tipo}<${emLinha(no.filhos)}>`
  }).join('')
}
function resumo(blocos: NoDeBloco[]): string {
  return blocos.map((bloco) => {
    if (bloco.tipo === 'titulo') return `h${bloco.nivel}(${emLinha(bloco.filhos)})`
    if (bloco.tipo === 'paragrafo') return `p(${emLinha(bloco.filhos)})`
    if (bloco.tipo === 'citacao') return `cit(${resumo(bloco.filhos)})`
    if (bloco.tipo === 'codigo') return `cod:${bloco.linguagem}(${bloco.texto})`
    if (bloco.tipo === 'regua') return 'regua'
    if (bloco.tipo === 'tabela') return `tab(${[bloco.cabecalho, ...bloco.linhas].map((linha) => linha.map(emLinha).join('|')).join(' / ')})`
    const itens = bloco.itens.map((item) => `${item.feito === null ? '' : item.feito ? '[x]' : '[ ]'}${resumo(item.filhos)}`)
    return `${bloco.ordenada ? `ol${bloco.inicio}` : 'ul'}(${itens.join(' ; ')})`
  }).join(' ')
}
const ler = (markdown: string) => resumo(analisarMarkdown(markdown, { base: BASE }))

describe('blocos', () => {
  it.each([
    ['título, parágrafo e sublinhado', '# A #\ntexto\nsegue\n\nB\n===\nC\n---\n####### x', 'h1(A) p(texto segue) h1(B) h2(C) p(####### x)'],
    ['quebra obrigatória', 'a  \nb\\\nc<br>d', 'p(a⏎b⏎c⏎d)'],
    ['lista aninhada', '- a\n  - b\n    - c\n- d', 'ul(p(a) ul(p(b) ul(p(c))) ; p(d))'],
    ['aninhada com dois espaços sob número', '1. a\n  - b\n2. c', 'ol1(p(a) ul(p(b)) ; p(c))'],
    ['lista que começa em 3, com parágrafo dentro', '3) a\n\n   b\n4) c', 'ol3(p(a) p(b) ; p(c))'],
    ['tarefas', '- [x] a\n- [ ] b', 'ul([x]p(a) ; [ ]p(b))'],
    ['código dentro de item', '- a\n  ```js\n  x\n\n  y\n  ```\n- b', 'ul(p(a) cod:js(x\n\ny) ; p(b))'],
    ['número no meio do parágrafo não é lista', 'em\n2026. Depois', 'p(em 2026. Depois)'],
    ['citação com aviso do GitHub e linha solta', '> [!NOTE]\n> a\nb\n\n> > c', 'cit(p(a b)) cit(cit(p(c)))'],
    ['tabela', '| A | B |\n|:-:|--:|\n| 1 \\| 2 | `x` |\n| só |\n\nC | D\n--- | ---\n3 | 4 | 5', 'tab(A|B / 1 | 2|`x` / só) tab(C|D / 3|4)'],
    ['barra sem linha de traços não é tabela', 'a | b\nc | d', 'p(a | b c | d)'],
    ['régua', 'a\n\n***\n- - -\nb', 'p(a) regua regua p(b)'],
    ['código sem fechar vai até o fim', '~~~py\n# a\n```', 'cod:py(# a\n```)'],
    ['vazio', '\n\n', '']
  ])('%s', (_nome, markdown, esperado) => {
    expect(ler(markdown)).toBe(esperado)
  })

  it('alinha as colunas e corta no limite', () => {
    const [tabela] = analisarMarkdown('a|b|c\n:-|:-:|-:\n')
    expect(tabela).toMatchObject({ alinhamentos: ['esquerda', 'centro', 'direita'] })
    expect(resumo(analisarMarkdown('abcdef', { limite: 3 }))).toBe('p(abc)')
  })
})

describe('em linha, no documento', () => {
  it.each([
    ['ênfase com traço baixo, riscado e escapes', '__a__ _b_ nome_com_x ~~c~~ \\*d\\* &lt;b&gt; &copy;', 'p(forte<a> enfase<b> nome_com_x riscado<c> *d* <b> ©)'],
    ['negrito com asterisco solto', '**a*b**', 'p(forte<a*b>)'],
    ['imagem em link', '[![CI](https://b/x_(1).svg "t")](https://ci.com/a_(b))', 'p([CI](https://ci.com/a_(b)))'],
    ['imagem solta vira o texto alternativo', 'a ![logo](x.png) b', 'p(a logo b)'],
    ['referências', '[![CI][img]][ci] [Guia][] [ci] a[0]\n\n[img]: https://b/x.svg\n[ci]: https://ci.com "t"\n[guia]: docs/g.md', `p([CI](https://ci.com) [Guia](${BASE}/docs/g.md) [ci](https://ci.com) a[0])`],
    ['nome de referência perigoso', '[a][__proto__] [constructor]\n\n[x]: https://a.com', 'p([a][forte<proto>] [constructor])'],
    ['relativo, âncora e endereço solto', '[a](./docs/b.md) [c](#d) <https://e.com>', `p([a](${BASE}/docs/b.md) c [https://e.com](https://e.com))`]
  ])('%s', (_nome, markdown, esperado) => {
    expect(ler(markdown)).toBe(esperado)
  })

  it('sem base, link relativo é só texto', () => {
    expect(resumo(analisarMarkdown('[a](docs/b.md)'))).toBe('p(a)')
  })
})

describe('HTML do README', () => {
  it.each([
    ['cabeçalho centralizado', '<h1 align="center">\n  Nome\n  <img src="x" alt="logo > 1">\n</h1>\n<p align="center">Olá <b>mundo</b></p>', 'h1(Nome logo > 1 ) p(Olá mundo)'],
    ['<a> sem fechar não engole o resto', '## Oi\n<div>\n<a href="https://github.com/x">\n<img alt="A" src="a"/>\n</div>\n\n## B\n<a href="https://yt.com" target="_blank"><img src="b" alt="YT"></a>', 'h2(Oi) p(A) h2(B) p([YT](https://yt.com))'],
    ['somem com o conteúdo', 'a<script>alert(1)</script>b<style>x{}</style><iframe src="x">y</iframe><svg><script>1</script></svg>c<!-- d -->', 'p(abc)'],
    ['listas', '<ul>\n<li>a\n<ul><li>b</li></ul></li>\n<li>c</li></ul>', 'ul(p(a) ul(p(b)) ; p(c))'],
    ['tabela HTML', '<table><tr><th>A</th><th>B</th></tr>\n<tr><td>1</td>\n<td>2</td></tr></table>', 'p(A · B) p(1 · 2)'],
    ['bloco dentro de célula não quebra a tabela', '|a|b|\n|-|-|\n|<p>x</p>y<br>z|<ul><li>k</li></ul>|', 'tab(a|b / x y⏎z|k)'],
    ['código intocado', '```html\n<div>a</div>\n```\n`<b>` e Array<string>', 'cod:html(<div>a</div>) p(`<b>` e Array<string>)']
  ])('%s', (_nome, markdown, esperado) => {
    expect(ler(markdown).replace(/\s+/g, ' ').replace(/ (?=[()|])/g, '')).toBe(esperado.replace(/\s+/g, ' ').replace(/ (?=[()|])/g, ''))
  })
})

const HOSTIL = `
<script>alert(1)</script><scr<script></script>ipt>alert(1)</script>
<svg onload=alert(1)><img src=x onerror=alert(1)><iframe src="javascript:alert(1)"></iframe>
<a href="javascript:alert(1)">a</a> <a href="JAVASCRIPT:alert(1)">b</a> <a href=" java&#10;script:alert(1)">c</a> <a href='https://x.com/" onclick="alert(1)'>d</a>
[e](javascript:alert(1)) [f](JaVaScript:alert(1)) [g](&#106;avascript:alert(1)) [h](data:text/html,x) [i][mau] <javascript:alert(1)> [j](//mal.com)
&lt;img src=x onerror=alert(1)&gt; &#60;script&#62; \\<b onclick=x>

| <img src=x onerror=alert(1)> | [k](javascript:alert(1)) |
|---|---|
| <svg onload=alert(1)> | " onmouseover="alert(1) |

\`\`\`"><img src=x onerror=alert(1)>
</code></pre><script>alert(1)</script>
\`\`\`

[mau]: javascript:alert(1)
`

describe('README hostil', () => {
  it('não cria elemento nem atributo perigoso', async () => {
    const html = await desenhar(Markdown, { texto: HOSTIL, base: BASE })
    const { marcas, atributos } = elementos(html)
    const PERMITIDAS = ['div', 'p', 'a', 'pre', 'code', 'table', 'thead', 'tbody', 'tr', 'th', 'td']
    expect([...marcas].filter((marca) => !PERMITIDAS.includes(marca))).toEqual([])
    expect([...atributos].filter((nome) => /^on|^src|^style|srcdoc/.test(nome))).toEqual([])
    const enderecos = [...html.matchAll(/href="([^"]*)"/g)].map(([, endereco]) => endereco)
    expect(enderecos.length).toBeGreaterThan(0)
    for (const endereco of enderecos) expect(endereco).toMatch(/^https:\/\/(?:x\.com|github\.com\/meunik\/alfa)/)
  })

  it('escapa o que sobra', async () => {
    const html = await desenhar(Markdown, { texto: '```\n<img src=x onerror=alert(1)>\n```\n&lt;script&gt;' })
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).toContain('&lt;script&gt;')
  })

  const PEDACOS = ['<!--', '<script', '<script ', '![', '[', ']', '[a]', '<a href="x">', '<a ', '<a \'', '<a b="', '[![', '[a](((((', '[a](', '[a](x ', '[a](x "', '[a][b]', '| - ', '|-', '|', '_a ', '*a ', '**a', '*a_', '~~', '***', ' ', '[\n ', '</td> ', 'x \\ ', '#', ' #', '`', '`a\n', '``a`', '>', '> ', '- ', '1. ', '  - a\n', '-', '&#', '&lt', '<h1>', '<li>', '<ul><li>', '<', '</', '\\', '\n', 'a\n', '```\n', '"', '<https://', '<h', '&', '&a', '\u0001', '[a]: b\n', '😀', '|-|\n|-|\n']
  it('README de 40.000 caracteres repetitivos sai em menos de 300 ms', () => {
    const tempos = PEDACOS.map((pedaco) => {
      const texto = `${pedaco.repeat(Math.ceil(40_000 / pedaco.length)).slice(0, 39_000)}\n\n[z]: https://a.com`
      const inicio = performance.now()
      analisarMarkdown(texto, { base: BASE })
      return { pedaco, ms: Math.round(performance.now() - inicio) }
    }).sort((a, b) => b.ms - a.ms)
    process.stdout.write(`markdown, mais lentos: ${JSON.stringify(tempos.slice(0, 5))}\n`)
    expect(tempos.filter(({ ms }) => ms >= 300)).toEqual([])
  })

  it('aguenta aninhamento sem fim', async () => {
    for (const texto of ['>'.repeat(20_000) + ' a', '- '.repeat(20_000) + 'a', Array.from({ length: 200 }, (_, n) => `${' '.repeat(2 * n)}- a`).join('\n')]) {
      await expect(desenhar(Markdown, { texto })).resolves.toContain('a')
    }
  })
})

describe('Markdown', () => {
  it('avisa quando corta', async () => {
    expect(await desenhar(Markdown, { texto: 'a'.repeat(20), limite: 10 })).toContain('primeiros 10 caracteres')
    expect(await desenhar(Markdown, { texto: 'a'.repeat(10), limite: 10 })).not.toContain('cortado')
  })
})
