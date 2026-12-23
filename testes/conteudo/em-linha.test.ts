import { describe, expect, it } from 'vitest'
import TextoMarcado from '@/componentes/conteudo/TextoMarcado.vue'
import { DADOS } from '@/dados'
import { analisarEmLinha } from '@/utilitarios/markdown/emLinha'
import { desenhar, elementos, utilDoEsboco } from './apoio'

const { mdInline } = utilDoEsboco()

/** Só as marcas, sem classe nem os atributos de aba nova: o que se vê. */
const essencial = (html: string) => html
  .replace(/<(\/?)([a-z]+)[^>]*?(?:( href="[^"]*")[^>]*)?>/g, '<$1$2$3>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
const novo = async (texto: string) => essencial(await desenhar(TextoMarcado, { texto })).replace(/^<span>|<\/span>$/g, '')
const antigo = (texto: string) => essencial(mdInline(texto))

function textos(valor: unknown): string[] {
  if (typeof valor === 'string') return [valor]
  return valor && typeof valor === 'object' ? Object.values(valor).flatMap(textos) : []
}

describe('TextoMarcado', () => {
  it.each([
    'Usa **PHP/Laravel**, *muito* e `npm run *x*`.',
    'Veja [o **site** `x`](https://a.com/b?c=1&d=2*3*4) e ![logo](x.png) fim',
    '***os dois*** e *um **dentro** do outro*',
    '[correio](mailto:a@b.com) [fone](tel:+5521) [http](http://a.com)',
    '[x](javascript:alert(1)) [y](/relativo) [z](data:text/html,x)',
    '<b>oi</b><img src=x onerror=alert(1)> & "aspas" \'simples\'',
    'sem fechar **negrito e *ênfase e `código e [link](',
    'nome_com_traço ~~x~~ \\*a\\* &amp; https://a.com'
  ])('desenha o mesmo que o mdInline do esboço: %s', async (texto) => {
    expect(await novo(texto)).toBe(antigo(texto))
  })

  it('desenha todos os textos dos dados como o esboço', async () => {
    const todos = textos(DADOS).filter((texto) => texto !== DADOS.curriculo.readme)
    expect(todos.length).toBeGreaterThan(100)
    for (const texto of todos) expect(await novo(texto)).toBe(antigo(texto))
  })

  it('melhora dois casos do esboço: conta com asteriscos e ênfase dentro de negrito', async () => {
    expect(await novo('2 * 3 * 4')).toBe('2 * 3 * 4')
    expect(await novo('**a *b* c**')).toBe('<strong>a <em>b</em> c</strong>')
  })

  it.each([
    '<script>alert(1)</script>', '<svg onload=alert(1)>', '"><script>alert(1)</script>', '`<img src=x onerror=alert(1)>`',
    '[a](javascript:alert(1))', '[a](JaVaScRiPt:alert(1))', '[a]( javascript:alert(1))', '[a](java\nscript:alert(1))', '[a](\u0001javascript:alert(1))',
    '[a](data:text/html;base64,PHNjcmlwdD4=)', '[a](vbscript:x)', '[a](file:///c:/x)', '[a](blob:https://a.com/1)', '[a](//mal.com)',
    '![a](javascript:alert(1))', '**<img onerror=x>**'
  ])('entrada hostil só vira texto: %s', async (texto) => {
    const { marcas, atributos } = elementos(await desenhar(TextoMarcado, { texto }))
    expect([...marcas].filter((marca) => !['span', 'code', 'strong'].includes(marca))).toEqual([])
    expect([...atributos].filter((nome) => nome !== 'class')).toEqual([])
  })

  it('não deixa o endereço sair do atributo, e aceita esquema em maiúsculas', async () => {
    const html = await desenhar(TextoMarcado, { texto: '[a](https://a.com/"onmouseover="alert(1)) [b](HTTPS://b.com)' })
    expect([...elementos(html).atributos].sort()).toEqual(['class', 'href', 'rel', 'target'])
    expect(html).toContain('href="HTTPS://b.com"')
  })

  it('usa a marca pedida', async () => {
    expect(await desenhar(TextoMarcado, { texto: 'a', marca: 'p' })).toBe('<p>a</p>')
  })

  it('não deixa a árvore ficar funda', () => {
    const fundo = (nos: ReturnType<typeof analisarEmLinha>): number => Math.max(0, ...nos.map((no) => ('filhos' in no ? 1 + fundo(no.filhos) : 1)))
    for (const texto of ['*a '.repeat(5000) + ' b*'.repeat(5000), '*'.repeat(9000) + 'a' + '*'.repeat(9000), '['.repeat(3000) + 'a' + '](https://a.com)'.repeat(3000)]) {
      expect(fundo(analisarEmLinha(texto, { completo: true }))).toBeLessThan(50)
    }
  })
})
