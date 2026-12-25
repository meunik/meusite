import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { build } from 'vite'
import type { Rollup } from 'vite'
import { afterAll, describe, expect, it } from 'vitest'
import icones from 'virtual:icones'
import { DADOS } from '@/dados'
import { coletarIcones, lerDesenhoProprio, nomesNoTexto, nomesUsados, pluginIcones } from '../ferramentas/plugin-icones'

const temporaria = mkdtempSync(join(tmpdir(), 'desktop-icones-'))
afterAll(() => rmSync(temporaria, { recursive: true, force: true }))

async function construir(entrada: string, plugins = [pluginIcones(temporaria)]): Promise<string> {
  const saida = await build({
    configFile: false, root: temporaria, logLevel: 'silent', plugins,
    build: { write: false, minify: false, rollupOptions: { input: entrada } }
  }) as Rollup.RollupOutput
  return saida.output.map((parte) => (parte.type === 'chunk' ? parte.code : String(parte.source))).join('\n')
}

describe('virtual:icones', () => {
  it('tem todo ícone citado nos JSON', () => {
    const citados = nomesNoTexto(JSON.stringify([DADOS.curriculo, DADOS.setup, DADOS.aplicacoes, DADOS.trabalhos]))
    expect(citados.length).toBeGreaterThan(40)
    expect(citados.filter((nome) => !Object.hasOwn(icones, nome))).toEqual([])
  })

  it('todo nome escrito em src/ existe', () => {
    expect(coletarIcones(nomesUsados()).ausentes).toEqual([])
  })

  it('resolve apelido e troca o devicon:linux pesado', () => {
    expect(icones['mdi:office-chair'].corpo).toContain('<path')
    const { icones: coletados } = coletarIcones(['devicon:linux', 'mdi:linux'])
    expect(coletados['devicon:linux'].corpo).toBe(coletados['mdi:linux'].corpo)
    expect(coletados['devicon:linux'].corpo.length).toBeLessThan(2000)
    expect(icones['devicon:apple'].corpo).toContain('currentColor')
  })

  it('traz a logo com a cor do tema e os 8 ícones de aplicação', () => {
    expect(icones['app:marca'].corpo).toContain('var(--destaque)')
    for (const id of ['marcos-code', 'vscode', 'curriculo', 'impressao', 'setup', 'fotos', 'projetos', 'configuracoes']) {
      expect(icones[`app:${id}`]?.corpo, id).toContain('currentColor')
    }
  })

  it('nenhum id de gradiente se repete entre dois ícones', () => {
    const ids = Object.values(icones).flatMap((icone) => [...new Set(icone.corpo.match(/\bid="[^"]+"/g) ?? [])])
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('ícones dos dados se veem nos dois temas', () => {
  const luz = (hex: string) => {
    const cheio = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(cheio.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contraste = (a: string, b: string) => {
    const [clara, escura] = [luz(a), luz(b)].sort((x, y) => y - x)
    return (clara + 0.05) / (escura + 0.05)
  }
  const nomes = [...new Set(nomesNoTexto(JSON.stringify([DADOS.curriculo, DADOS.setup, DADOS.trabalhos])))]

  // O fundo é o --bg-campo de cada tema, o mais difícil, onde ficam as etiquetas.
  it.each([['escuro', '#333337', '$2'], ['claro', '#ececec', '$1']])('%s: a cor mais visível de cada um chega a 3:1', (_tema, fundo, lado) => {
    const apagados = nomes.flatMap((nome) => {
      const corpo = icones[nome].corpo.replace(/light-dark\((#\w+), (#\w+)\)/g, lado)
      if (corpo.includes('currentColor')) return []
      const cores = corpo.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) ?? []
      const melhor = Math.max(0, ...cores.map((cor) => contraste(cor, fundo)))
      return melhor < 3 ? [`${nome} ${melhor.toFixed(2)}`] : []
    })
    expect(apagados).toEqual([])
  })
})

describe('nomes no texto', () => {
  it('só conta nome inteiro e entre aspas', () => {
    expect(nomesNoTexto(`nome="lucide:x" 'mdi:mouse' // lucide:y\n 'lucide:' + n, 'lucide:arrow-' + n`)).toEqual(['lucide:x', 'mdi:mouse'])
  })
  it('SVG próprio sem viewBox é recusado', () => {
    expect(() => lerDesenhoProprio('<svg><path/></svg>')).toThrow('viewBox')
  })
})

describe('build', () => {
  it('nome errado derruba o build; nome certo entra sem endereço de rede', async () => {
    const errado = join(temporaria, 'errado.ts')
    writeFileSync(errado, `import icones from 'virtual:icones'\nconsole.log(icones['lucide:nao-existe-mesmo'])`)
    await expect(construir(errado)).rejects.toThrow('lucide:nao-existe-mesmo')
    rmSync(errado)

    const certo = join(temporaria, 'certo.ts')
    writeFileSync(certo, `import icones from 'virtual:icones'\nconsole.log(icones['lucide:x'])`)
    const codigo = await construir(certo)
    expect(codigo).toContain('lucide:x')
    expect(codigo).not.toContain('api.iconify.design')
    rmSync(certo)
  })

  it('a paleta de fábrica do Tailwind está desligada e os tokens geram classe', async () => {
    const pasta = join(temporaria, 'tailwind')
    mkdirSync(pasta)
    writeFileSync(join(pasta, 'uso.html'), 'bg-red-500 text-white rounded-lg shadow-lg text-sm bg-cartao rounded-grande font-semibold text-corpo bg-transparent')
    const tokens = fileURLToPath(new URL('../src/estilos/tokens.css', import.meta.url)).replaceAll('\\', '/')
    const tailwind = fileURLToPath(new URL('../node_modules/tailwindcss/index.css', import.meta.url)).replaceAll('\\', '/')
    writeFileSync(join(pasta, 'entrada.css'), `@import "${tailwind}" source("."); @import "${tokens}";`)
    const css = await construir(join(pasta, 'entrada.css'), [tailwindcss() as never])
    for (const classe of ['.bg-red-500', '.text-white', '.rounded-lg', '.shadow-lg', '.text-sm']) expect(css).not.toContain(classe)
    for (const classe of ['.bg-cartao', '.rounded-grande', '.font-semibold', '.text-corpo', '.bg-transparent']) expect(css).toContain(classe)
  })
})
