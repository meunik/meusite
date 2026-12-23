import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'
import { DADOS } from '@/dados'
import { nomeDaTecnologia } from '@/dados/tecnologias'

const caminho = (relativo: string) => fileURLToPath(new URL(relativo, import.meta.url))
const lerJson = (arquivo: string) => JSON.parse(readFileSync(arquivo, 'utf8'))

const pastaDosJson = caminho('../src/dados/json/')
const pastaDaFase1 = caminho('../.ai/desktop/dados/')
const esboco = caminho('../esboco/js/dados.js')
const origem = lerJson(`${pastaDosJson}origem.json`)
/** Depois da primeira atualização pela API, a pasta da fase 1 deixa de ser a referência. Ela fica fora do git: sem ela, os 3 casos são pulados. */
const DIA_DESTA_FASE = '2026-12-22'
const daFase1 = origem.baixadoEm.startsWith(DIA_DESTA_FASE)

const ARQUIVOS = [['curriculo', 'curriculo'], ['setup', 'setup'], ['aplicacoes', 'servers']] as const

describe('JSON dos dados', () => {
  it.each(ARQUIVOS)('%s bate com a soma de origem.json', (nome) => {
    const texto = JSON.stringify(lerJson(`${pastaDosJson}${nome}.json`))
    expect(createHash('sha256').update(texto).digest('hex')).toBe(origem.sha256[nome])
  })

  it.runIf(daFase1 && existsSync(pastaDaFase1)).each(ARQUIVOS)('%s é igual ao da fase 1, na mesma ordem', (nome, arquivo) => {
    expect(JSON.stringify(DADOS[nome])).toBe(JSON.stringify(lerJson(`${pastaDaFase1}${arquivo}.json`)))
  })
})

describe('DADOS', () => {
  it.runIf(daFase1 && existsSync(esboco))('tem o mesmo conteúdo de window.DADOS do esboço', () => {
    const janela: Record<string, unknown> = {}
    vm.runInNewContext(readFileSync(esboco, 'utf8'), { window: janela, globalThis: janela })
    expect(janela.DADOS).toBeDefined()
    expect(JSON.stringify(DADOS)).toBe(JSON.stringify(janela.DADOS))
  })

  it('tem o formato mínimo', () => {
    const { curriculo, setup, aplicacoes } = DADOS
    expect(curriculo.informacoesPessoais.nome).toBeTruthy()
    expect(curriculo.informacoesPessoais.cargo).toBeTruthy()
    for (const lista of [curriculo.links, curriculo.habilidades, curriculo.experiencia, curriculo.formacao, curriculo.projetos, curriculo.idiomas]) {
      expect(lista.length).toBeGreaterThan(0)
    }
    expect(setup.cpu?.nome).toBeTruthy()
    for (const app of aplicacoes) expect(app.url).toMatch(/^https:\/\//)
  })

  it('github bate com o currículo', () => {
    expect(DADOS.github.usuario).toBe(DADOS.curriculo.informacoesPessoais.arroba)
    expect(DADOS.github.perfil).toBe(DADOS.curriculo.links.find((link) => link.tipo === 'github')?.url)
  })

  it('o modelo padrão existe, e toda aplicação tem a imagem dela', () => {
    expect(DADOS.layoutsImpressao.map((layout) => layout.id)).toContain(DADOS.layoutPadrao)
    for (const app of DADOS.aplicacoes) expect(existsSync(caminho(`../src/recursos/aplicacoes/${app.icone}`))).toBe(true)
  })

  it('está congelado até o fundo', () => {
    const conferir = (valor: unknown): void => {
      if (!valor || typeof valor !== 'object') return
      expect(Object.isFrozen(valor)).toBe(true)
      Object.values(valor).forEach(conferir)
    }
    conferir(DADOS)
  })
})

describe('nomeDaTecnologia', () => {
  it.each([
    ['devicon:vuejs', 'Vue.js'],
    ['devicon:html5', 'HTML5/CSS3'],
    ['devicon:vscode', 'VS Code'],
    ['devicon:css3', 'CSS3'],
    ['vscode-icons:file-type-light-json', 'JSON'],
    ['logos:google-play-icon', 'Google Play'],
    ['logos:apple-app-store', 'Apple App Store'],
    ['devicon:lumen', 'Lumen'],
    ['constructor', 'Constructor']
  ])('%s vira %s', (icone, nome) => expect(nomeDaTecnologia(icone)).toBe(nome))
})
