import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const FERRAMENTA = path.resolve(AQUI, '../../ferramentas/verificar-padroes.mjs')
const amostra = (nome: string) => path.join(AQUI, 'amostras', nome)

function verificar(raiz: string) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [FERRAMENTA, `--raiz=${raiz}`], { encoding: 'utf8' })
  return { status, stderr, linhas: stdout.trim().split('\n') }
}

/** Cada linha das amostras diz, em comentário, a regra que ela viola: `espera: cor`. */
function esperados(raiz: string): string[] {
  return fs.readdirSync(path.join(raiz, 'src'), { recursive: true, encoding: 'utf8' })
    .filter((nome) => /\.(vue|ts|css)$/.test(nome))
    .flatMap((nome) => fs.readFileSync(path.join(raiz, 'src', nome), 'utf8').split('\n').flatMap((linha, indice) => {
      const regra = /espera: ([\w-]+)/.exec(linha)?.[1]
      return regra ? [`src/${nome.replaceAll('\\', '/')}:${indice + 1} ${regra}`] : []
    }))
}

describe('verificar-padroes: amostras', () => {
  it('acha cada violação plantada, na linha certa, e nenhuma a mais', () => {
    const raiz = amostra('violacoes')
    const { status, linhas } = verificar(raiz)
    const achados = new Set(linhas.slice(0, -1).map((linha) => linha.split(' ', 2).join(' ')))
    const deFora = ['package.json:6 dependencia', 'postcss.config.mjs:1 configuracao', 'tailwind.config.js:1 configuracao']
    expect([...achados].sort()).toEqual([...esperados(raiz), ...deFora].sort())
    expect(status).toBe(1)
  })

  it('não acusa a amostra limpa', () => {
    const { status, linhas } = verificar(amostra('limpa'))
    expect(linhas).toEqual(['0 erro(s) e 0 aviso(s) em 3 arquivo(s).'])
    expect(status).toBe(0)
  })
})

describe('verificar-padroes: tamanho dos componentes', () => {
  let pasta = ''
  afterEach(() => fs.rmSync(pasta, { recursive: true, force: true }))

  function projetoCom(tamanhos: number[]): string {
    pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-padroes-'))
    fs.mkdirSync(path.join(pasta, 'src'))
    tamanhos.forEach((linhas, indice) => {
      const corpo = ['<script setup lang="ts">', '</script>', '<template>', '</template>']
      while (corpo.length < linhas) corpo.splice(3, 0, '  <br>')
      fs.writeFileSync(path.join(pasta, 'src', `C${indice}.vue`), `${corpo.join('\n')}\n`)
    })
    return pasta
  }

  it('120 linhas passam sem aviso', () => {
    expect(verificar(projetoCom([120])).linhas).toHaveLength(1)
  })

  it('de 121 a 140 é aviso, até 10% dos arquivos', () => {
    const { status, linhas } = verificar(projetoCom([140, ...Array<number>(9).fill(10)]))
    expect(linhas[0]).toMatch(/^src\/C0\.vue:140 tamanho aviso: 140 linhas/)
    expect(status).toBe(0)
  })

  it('acima de 10% dos arquivos vira erro', () => {
    const { status, linhas } = verificar(projetoCom([121, 130, ...Array<number>(8).fill(10)]))
    expect(linhas.join('\n')).toMatch(/src:0 tamanho 2 de 10 componentes/)
    expect(status).toBe(1)
  })

  it('141 linhas é erro', () => {
    expect(verificar(projetoCom([141, ...Array<number>(9).fill(10)])).status).toBe(1)
  })
})
