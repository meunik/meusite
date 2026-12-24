import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DURACAO_DO_ARQUIVO, MAXIMO_DO_CONTEUDO } from '@/utilitarios/arquivoSalvo'
import { criarGuarda } from '../../servidor/guarda'

let pasta: string
let agora: number
const relogio = () => agora
beforeEach(async () => { pasta = await mkdtemp(path.join(os.tmpdir(), 'guarda-')); agora = 1_000_000 })
afterEach(() => rm(pasta, { recursive: true, force: true }))

describe('guarda dos arquivos de 24 horas', () => {
  it('cria, lista e lê; outra guarda na mesma pasta encontra o mesmo arquivo', async () => {
    const guarda = criarGuarda(pasta, relogio)
    const { arquivo, chave } = await guarda.criar(' teste.txt ', 'olá')
    expect(arquivo).toEqual({ nome: 'teste.txt', criadoEm: agora, expiraEm: agora + DURACAO_DO_ARQUIVO })
    expect(await guarda.listar()).toEqual([arquivo])
    expect(await criarGuarda(pasta, relogio).ler('TESTE.txt')).toEqual({ ...arquivo, conteudo: 'olá' })
    expect(await readFile(path.join(pasta, 'teste.txt.json'), 'utf8')).not.toContain(chave)
  })

  it('ler o que não existe recusa e não cria nada', async () => {
    const guarda = criarGuarda(pasta, relogio)
    await expect(guarda.ler('nada.txt')).rejects.toMatchObject({ status: 404 })
    expect(await readdir(pasta)).toEqual([])
  })

  it('só a chave do dono salva por cima, e o prazo não muda', async () => {
    const guarda = criarGuarda(pasta, relogio)
    const { arquivo, chave } = await guarda.criar('a.txt', '1')
    agora += 5000
    await expect(guarda.salvar('a.txt', '2', 'outra')).rejects.toMatchObject({ status: 403 })
    await expect(guarda.salvar('a.txt', '2', undefined)).rejects.toMatchObject({ status: 403 })
    expect(await guarda.salvar('a.txt', '2', chave)).toEqual(arquivo)
    expect((await guarda.ler('a.txt')).conteudo).toBe('2')
  })

  it('dois pedidos juntos com o mesmo nome: só um cria', async () => {
    const guarda = criarGuarda(pasta, relogio)
    const feitos = await Promise.allSettled([guarda.criar('a.txt', '1'), guarda.criar('A.TXT', '2')])
    expect(feitos.map(({ status }) => status)).toEqual(['fulfilled', 'rejected'])
    expect((await guarda.ler('a.txt')).conteudo).toBe('1')
  })

  it('vence em 24 horas: sai da lista e do disco, e o nome fica livre', async () => {
    const guarda = criarGuarda(pasta, relogio)
    await guarda.criar('a.txt', '1')
    agora += DURACAO_DO_ARQUIVO - 1
    expect(await guarda.listar()).toHaveLength(1)
    agora += 1
    expect(await guarda.listar()).toEqual([])
    expect(await readdir(pasta)).toEqual([])
    await expect(guarda.criar('a.txt', '2')).resolves.toBeTruthy()
  })

  it('apagar o arquivo do disco à mão tira do ar; arquivo estragado é ignorado', async () => {
    const guarda = criarGuarda(pasta, relogio)
    await guarda.criar('a.txt', '1')
    await writeFile(path.join(pasta, 'ruim.txt.json'), '{')
    await rm(path.join(pasta, 'a.txt.json'))
    expect(await guarda.listar()).toEqual([])
  })

  it.each(['', '../x', 'a/b', '.env', 'api', 'Assets', 'README.md', 'a<b>.txt', 'x'.repeat(61)])('recusa o nome "%s"', async (nome) => {
    await expect(criarGuarda(pasta, relogio).criar(nome, '')).rejects.toMatchObject({ status: 400 })
  })

  it('recusa conteúdo grande, contando em bytes', async () => {
    const guarda = criarGuarda(pasta, relogio)
    await expect(guarda.criar('a.txt', 'é'.repeat(MAXIMO_DO_CONTEUDO / 2 + 1))).rejects.toMatchObject({ status: 413 })
    await expect(guarda.criar('a.txt', 'é'.repeat(MAXIMO_DO_CONTEUDO / 2))).resolves.toBeTruthy()
  })
})
