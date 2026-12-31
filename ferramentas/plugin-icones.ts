import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getIconData, iconToSVG } from '@iconify/utils'
import type { IconifyJSON } from '@iconify/types'
import type { Plugin } from 'vite'

/**
 * Publica `virtual:icones`: só os desenhos dos ícones cujo nome aparece, inteiro e entre aspas,
 * em `src/`. Nada vai para a rede. Os desenhos próprios ficam em `src/icones/desenhos/` (`app:<nome>`).
 */

export interface DesenhoDeIcone {
  corpo: string
  largura: number
  altura: number
}

export interface Coleta {
  icones: Record<string, DesenhoDeIcone>
  ausentes: string[]
}

const MODULO = 'virtual:icones'
const MODULO_RESOLVIDO = '\0' + MODULO
const PASTA_PADRAO = fileURLToPath(new URL('../src', import.meta.url))

const CONJUNTOS = ['devicon', 'grommet-icons', 'logos', 'lucide', 'material-icon-theme', 'mdi', 'vscode-icons']

/** O nome dos dados continua valendo, o desenho vem de outro. */
const TROCAS = new Map([
  ['devicon:linux', 'mdi:linux'], // o original tem 195 KB
  ['devicon:apple', 'mdi:apple'] // o original é preto fixo e some no tema escuro
])

/**
 * Marcas que somem num dos temas (menos de 3:1 com o fundo). A cor da marca fica no tema em que se vê;
 * no outro entra um tom próximo. `light-dark()` segue o `color-scheme` do tema.
 */
const RECOLORIR = new Map<string, Record<string, string>>([
  ['devicon:laravel', { '#f0513f': 'light-dark(#e8432f, #f0513f)' }],
  ['devicon:git', { '#f34f29': 'light-dark(#e6431c, #f34f29)' }],
  ['devicon:mysql', { '#00618a': 'light-dark(#00618a, #4fb3e8)' }],
  ['devicon:jquery', { '#0868ac': 'light-dark(#0868ac, #4fa8e8)' }],
  ['devicon:electron', { '#47848f': 'light-dark(#47848f, #6bb0bd)' }],
  ['devicon:react', { '#61dafb': 'light-dark(#087ea4, #61dafb)' }],
  ['devicon:reactnative', { '#61dafb': 'light-dark(#087ea4, #61dafb)' }],
  ['devicon:tailwindcss', { '#38bdf8': 'light-dark(#0284c7, #38bdf8)' }],
  ['logos:claude-icon', { '#d97757': 'light-dark(#c4623f, #d97757)' }],
  ['vscode-icons:file-type-light-json', { '#fbc02d': 'light-dark(#8a6500, #fbc02d)' }]
])

const NOME_DE_ICONE = new RegExp(`(?<=["'\`])(?:app|${CONJUNTOS.join('|')}):[a-z0-9]+(?:-[a-z0-9]+)*(?=["'\`])`, 'g')

const requerer = createRequire(import.meta.url)
const conjuntosLidos = new Map<string, IconifyJSON>()

function lerConjunto(prefixo: string): IconifyJSON {
  let conjunto = conjuntosLidos.get(prefixo)
  if (!conjunto) {
    conjunto = JSON.parse(readFileSync(requerer.resolve(`@iconify-json/${prefixo}/icons.json`), 'utf8')) as IconifyJSON
    conjuntosLidos.set(prefixo, conjunto)
  }
  return conjunto
}

export function nomesNoTexto(texto: string): string[] {
  return texto.match(NOME_DE_ICONE) ?? []
}

/** Cada ícone leva ids próprios: dois desenhos na mesma página não podem dividir um gradiente. */
function idsProprios(corpo: string, nome: string): string {
  const prefixo = nome.replace(':', '-')
  return corpo
    .replace(/\bid="([^"]+)"/g, `id="${prefixo}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefixo}-$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${prefixo}-$1"`)
}

function recolorir(corpo: string, nome: string): string {
  return Object.entries(RECOLORIR.get(nome) ?? {}).reduce((atual, [de, para]) => atual.replaceAll(de, para), corpo)
}

function desenhoDoConjunto(nome: string): DesenhoDeIcone | null {
  const [prefixo, icone] = (TROCAS.get(nome) ?? nome).split(':')
  const dados = getIconData(lerConjunto(prefixo), icone)
  if (!dados) return null
  const svg = iconToSVG(dados)
  const [x, y, largura, altura] = svg.viewBox
  const corpo = x || y ? `<g transform="translate(${-x} ${-y})">${svg.body}</g>` : svg.body
  return { corpo: recolorir(idsProprios(corpo, nome), nome), largura, altura }
}

/** Lê o SVG próprio; os atributos de desenho do `<svg>` passam para um `<g>`. */
export function lerDesenhoProprio(svg: string): DesenhoDeIcone {
  const partes = /<svg([^>]*)>([\s\S]*)<\/svg>/.exec(svg)
  const caixa = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(partes?.[1] ?? '')
  if (!partes || !caixa) throw new Error('SVG sem viewBox="0 0 L A"')
  const atributos = partes[1].replace(/\s(?:xmlns|viewBox|width|height)="[^"]*"/g, '').trim()
  return { corpo: atributos ? `<g ${atributos}>${partes[2]}</g>` : partes[2], largura: Number(caixa[1]), altura: Number(caixa[2]) }
}

function desenhosProprios(pasta: string): Coleta['icones'] {
  const pastaDosDesenhos = join(pasta, 'icones', 'desenhos')
  if (!existsSync(pastaDosDesenhos)) return {}
  const arquivos = readdirSync(pastaDosDesenhos).filter((arquivo) => arquivo.endsWith('.svg')).sort()
  return Object.fromEntries(arquivos.map((arquivo) => [
    `app:${arquivo.slice(0, -4)}`,
    lerDesenhoProprio(readFileSync(join(pastaDosDesenhos, arquivo), 'utf8'))
  ]))
}

export function coletarIcones(nomes: Iterable<string>, pasta = PASTA_PADRAO): Coleta {
  const icones = desenhosProprios(pasta)
  const ausentes: string[] = []
  for (const nome of [...new Set(nomes)].sort()) {
    if (Object.hasOwn(icones, nome)) continue
    const desenho = nome.startsWith('app:') ? null : desenhoDoConjunto(nome)
    if (desenho) icones[nome] = desenho
    else ausentes.push(nome)
  }
  return { icones, ausentes }
}

export function nomesUsados(pasta = PASTA_PADRAO, comVitrine = true): Set<string> {
  const arquivos = readdirSync(pasta, { recursive: true, encoding: 'utf8' })
    .filter((arquivo) => /\.(vue|ts|json)$/.test(arquivo))
    .filter((arquivo) => comVitrine || !arquivo.startsWith('vitrine' + sep))
  return new Set(arquivos.flatMap((arquivo) => nomesNoTexto(readFileSync(join(pasta, arquivo), 'utf8'))))
}

export function pluginIcones(pasta = PASTA_PADRAO): Plugin {
  let noBuild = false
  let publicados = new Set<string>()

  return {
    name: 'desktop:icones',
    configResolved(config) {
      noBuild = config.command === 'build'
    },
    resolveId(id) {
      return id === MODULO ? MODULO_RESOLVIDO : undefined
    },
    load(id) {
      if (id !== MODULO_RESOLVIDO) return
      const nomes = nomesUsados(pasta, !noBuild)
      const { icones, ausentes } = coletarIcones(nomes, pasta)
      if (ausentes.length) {
        const mensagem = `Ícone que não existe: ${ausentes.join(', ')}`
        if (noBuild) this.error(mensagem)
        this.warn(mensagem)
      }
      publicados = nomes
      return `export default ${JSON.stringify(icones)}`
    },
    configureServer(servidor) {
      const conferir = (arquivo: string) => {
        const desenho = arquivo.endsWith('.svg') && arquivo.includes('desenhos')
        if (!desenho && !/\.(vue|ts|json)$/.test(arquivo)) return
        if (!join(arquivo).startsWith(join(pasta))) return
        if (!desenho && nomesNoTexto(readFileSync(arquivo, 'utf8')).every((nome) => publicados.has(nome))) return
        const modulo = servidor.moduleGraph.getModuleById(MODULO_RESOLVIDO)
        if (modulo) void servidor.reloadModule(modulo)
      }
      servidor.watcher.on('add', conferir)
      servidor.watcher.on('change', conferir)
    }
  }
}
