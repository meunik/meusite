import { readdirSync, readFileSync } from 'node:fs'
import { basename, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { papeis } from '../src/sistema/papeis'

/**
 * Põe a abertura (`src/abertura/`) dentro do index.html: ela aparece antes de qualquer outro arquivo chegar.
 * As cores e os papéis de parede saem dos estilos do site, para não haver uma segunda lista a manter.
 */
const PASTA = fileURLToPath(new URL('../src/abertura', import.meta.url))
const TEMAS = fileURLToPath(new URL('../src/estilos/temas', import.meta.url))
const PAPEIS = fileURLToPath(new URL('../src/estilos/papeis.css', import.meta.url))
const CORES = [
  '--papel-1', '--papel-2', '--papel-cor', '--papel-cor-clara', '--papel-traco', '--texto-principal', '--texto-sobre-papel',
  '--destaque-claro', '--destaque-escuro', '--destaque'
]

const ler = (nome: string) => readFileSync(join(PASTA, nome), 'utf8')
const enxugar = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};]) ?/g, '$1').trim()

function coresDosTemas(): { ids: string[]; css: string } {
  const temas = readdirSync(TEMAS).filter((nome) => nome.endsWith('.css')).map((nome) => {
    const texto = readFileSync(join(TEMAS, nome), 'utf8')
    const cores = CORES.map((cor) => {
      const valor = new RegExp(`${cor}:\\s*([^;]+);`).exec(texto)?.[1]
      if (!valor) throw new Error(`Abertura: falta ${cor} em ${nome}`)
      return `${cor}:${valor}`
    })
    return { id: basename(nome, '.css'), cores: cores.join(';') }
  })
  return { ids: temas.map(({ id }) => id), css: temas.map(({ id, cores }) => `html[data-tema="${id}"] #abertura{${cores}}`).join('') }
}

export function porAbertura(html: string): string {
  const { ids, css } = coresDosTemas()
  const antes = ler('antes.js').replace(/^\s*\/\/.*$/gm, '')
    .replace('__TEMAS__', JSON.stringify(ids)).replace('__PAPEIS__', JSON.stringify(papeis.map(({ id }) => id))).trim()
  const cabeca = `<style>${css}${enxugar(readFileSync(PAPEIS, 'utf8'))}${enxugar(ler('personagem.css'))}${enxugar(ler('abertura.css'))}</style>\n    <script>${antes}</script>`
  const corpo = ler('abertura.html').replace('<!--personagem-->', () => ler('personagem.svg').trim()).trim()
  return html.replace('<!--abertura:cabeca-->', () => cabeca).replace('<!--abertura-->', () => corpo)
}

export function pluginAbertura(): Plugin {
  return {
    name: 'abertura',
    // Depois do Vite, que senão trataria o estilo e o script daqui como arquivos do site.
    transformIndexHtml: { order: 'post', handler: porAbertura },
    handleHotUpdate({ file, server }) {
      const doHtml = normalize(file).startsWith(PASTA) && !file.endsWith('.ts')
      if (doHtml || normalize(file).startsWith(TEMAS) || normalize(file) === PAPEIS) server.ws.send({ type: 'full-reload' })
    }
  }
}
