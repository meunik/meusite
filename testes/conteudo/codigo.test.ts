import { describe, expect, it } from 'vitest'
import CodigoColorido from '@/componentes/conteudo/CodigoColorido.vue'
import { colorir, type LinguagemColorida } from '@/componentes/conteudo/motorDeRealce'
import { realcar } from '@/componentes/conteudo/realce'
import { desenhar } from './apoio'

const LINGUAGENS: LinguagemColorida[] = ['bash', 'css', 'javascript', 'json', 'markdown', 'php', 'python', 'sql', 'typescript', 'xml', 'yaml']
const HOSTIS = [
  '<img src=x onerror=alert(1)>', '"</span><script>alert(1)</script>"', '<!-- <svg onload=alert(1)> -->', '[a](javascript:alert(1)) `<b>`',
  '<script>const a = "</script><img onerror=x>"</script>', '<style>a{b:url("</style><svg onload=x>")}</style>', '<?php echo "<script>"; ?> & \' "', '{"<b>": "</code></pre><b>"}'
]
const semMarcas = (html: string) => html.replace(/<\/?span[^>]*>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')

describe('CodigoColorido', () => {
  it.each(LINGUAGENS)('em %s, código hostil só gera <span class="...">, e o texto é o mesmo', (linguagem) => {
    for (const codigo of HOSTIS) {
      const html = colorir(codigo, linguagem)
      expect(html.replace(/<span class="[\w -]+">|<\/span>/g, '')).not.toMatch(/[<>]/)
      expect(semMarcas(html)).toBe(codigo)
    }
  })

  it('antes de o motor chegar, mostra o texto puro escapado, com os números', async () => {
    const html = await desenhar(CodigoColorido, { codigo: '<b>\n2', linguagem: 'html' })
    expect(html).toContain('&lt;b&gt;\n2</code>')
    expect(html).toContain('1\n2</pre>')
    expect(await desenhar(CodigoColorido, { codigo: 'a', linguagem: 'html', numeros: false })).not.toContain('aria-hidden')
  })

  it('entende apelidos; linguagem desconhecida e código enorme ficam sem cor', async () => {
    realcar('a', 'vue')
    await expect.poll(() => realcar('const a = 1', 'TS')).toContain('hljs-keyword')
    for (const nome of ['vue', 'html', 'php', 'py', 'sh', 'yml', 'md', 'jsx']) expect(realcar('a', nome)).not.toBeNull()
    for (const nome of ['', 'brainfuck', 'constructor', '__proto__']) expect(realcar('a', nome)).toBeNull()
    expect(realcar('a'.repeat(20_001), 'js')).toBeNull()
  })

  it('código repetitivo no limite de 20.000 caracteres não segura a tela', () => {
    const tempos = LINGUAGENS.flatMap((linguagem) => ['(', '<a ', '"', '/*', '{', '`${', '**', '- ', '<?php ', '[', '\\', 'a.', '$', '<!--', '= '].map((pedaco) => {
      const inicio = performance.now()
      colorir(pedaco.repeat(Math.ceil(20_000 / pedaco.length)), linguagem)
      return { linguagem, pedaco, ms: Math.round(performance.now() - inicio) }
    })).sort((a, b) => b.ms - a.ms)
    process.stdout.write(`realce, mais lentos: ${JSON.stringify(tempos.slice(0, 3))}\n`)
    expect(tempos[0].ms).toBeLessThan(1000)
  }, 60_000)
})
