import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DURACAO_DO_ARQUIVO, MAXIMO_DO_CONTEUDO } from '@/utilitarios/arquivoSalvo'
import { criarGuarda } from '../../servidor/guarda'
import { criarPresenca } from '../../servidor/presenca'

let pasta: string
let agora: number
const relogio = () => agora
beforeEach(async () => { pasta = await mkdtemp(path.join(os.tmpdir(), 'guarda-')); agora = 1_000_000 })
afterEach(() => rm(pasta, { recursive: true, force: true }))

describe('guarda dos arquivos de 24 horas', () => {
  it('cria, lista e lê; outra guarda na mesma pasta encontra o mesmo arquivo', async () => {
    const guarda = criarGuarda(pasta, relogio)
    const arquivo = await guarda.criar(' teste.txt ', 'olá')
    expect(arquivo).toEqual({ nome: 'teste.txt', pasta: 'Arquivos', criadoEm: agora, expiraEm: agora + DURACAO_DO_ARQUIVO, versao: agora })
    expect(await guarda.listar()).toEqual([arquivo])
    expect(await criarGuarda(pasta, relogio).ler('TESTE.txt')).toEqual({ ...arquivo, conteudo: 'olá' })
  })

  it('ler o que não existe recusa e não cria nada', async () => {
    const guarda = criarGuarda(pasta, relogio)
    await expect(guarda.ler('nada.txt')).rejects.toMatchObject({ status: 404 })
    expect(await readdir(pasta)).toEqual([])
  })

  it('qualquer um salva por cima, mas só partindo da última versão; o prazo não muda', async () => {
    const guarda = criarGuarda(pasta, relogio)
    const arquivo = await guarda.criar('a.txt', '1')
    agora += 5000
    await expect(guarda.salvar('a.txt', '2', undefined)).rejects.toMatchObject({ status: 409 })
    const salvo = await guarda.salvar('a.txt', '2', arquivo.versao)
    expect(salvo).toEqual({ ...arquivo, versao: arquivo.versao + 1 })
    await expect(guarda.salvar('a.txt', '3', arquivo.versao)).rejects.toMatchObject({ status: 409 })
    expect(await guarda.ler('a.txt')).toEqual({ ...salvo, conteudo: '2' })
    expect(await guarda.salvar('a.txt', '2', salvo.versao)).toEqual(salvo)
  })

  it('dois salvamentos ao mesmo tempo, da mesma versão: só um passa', async () => {
    const guarda = criarGuarda(pasta, relogio)
    const { versao } = await guarda.criar('a.txt', '')
    const feitos = await Promise.allSettled([guarda.salvar('a.txt', 'um', versao), guarda.salvar('a.txt', 'dois', versao)])
    expect(feitos.map(({ status }) => status)).toEqual(['fulfilled', 'rejected'])
  })

  it('o arquivo gravado antes de haver pasta e versão continua valendo, e pode ser mudado', async () => {
    const antigo = { nome: 'prompt', conteudo: 'oi', criadoEm: agora, expiraEm: agora + 1000, selo: 'abc' }
    await writeFile(path.join(pasta, 'prompt.json'), JSON.stringify(antigo))
    const guarda = criarGuarda(pasta, relogio)
    const [ficha] = await guarda.listar()
    expect(ficha).toEqual({ nome: 'prompt', pasta: 'Arquivos', criadoEm: agora, expiraEm: agora + 1000, versao: agora })
    await guarda.salvar('prompt', 'mudei', ficha.versao)
    expect((await guarda.ler('prompt')).conteudo).toBe('mudei')
    expect(await readFile(path.join(pasta, 'prompt.json'), 'utf8')).not.toContain('selo')
  })

  it('guarda na pasta pedida; o nome não se repete nem em outra', async () => {
    const guarda = criarGuarda(pasta, relogio)
    expect(await guarda.criar('a.txt', '', 'Trabalho/Notas')).toMatchObject({ pasta: 'Trabalho/Notas' })
    expect(await guarda.criar('b.txt', '', 'src/minha')).toMatchObject({ pasta: 'src/minha' })
    await expect(guarda.criar('A.txt', '')).rejects.toMatchObject({ status: 409 })
  })

  it.each(['', '/', 'a//b', '../x', '.x', 'a/../b', ' a', 'src', 'Profissional/GitHub', 'a<b>', 'a/b/c/d/e/f/g', 3, null])('recusa a pasta %j', async (naPasta) => {
    await expect(criarGuarda(pasta, relogio).criar('a.txt', '', naPasta)).rejects.toMatchObject({ status: 400 })
  })

  it('pasta e arquivo não ficam no mesmo caminho', async () => {
    const guarda = criarGuarda(pasta, relogio)
    await guarda.criar('notas', '')
    await expect(guarda.criar('x', '', 'arquivos/Notas')).rejects.toMatchObject({ status: 409 })
    await guarda.criar('y', '', 'Arquivos/fundo/mais')
    await expect(guarda.criar('Fundo', '')).rejects.toMatchObject({ status: 409 })
    await expect(guarda.criar('fund', '')).resolves.toBeTruthy()
  })

  it('conta cada mudança a quem ouve: criado, salvo, vencido e apagado à mão', async () => {
    const guarda = criarGuarda(pasta, relogio)
    const ouvidas: string[] = []
    const parar = guarda.ouvir((mudanca) => ouvidas.push(mudanca.tipo === 'saiu' ? `saiu ${mudanca.nome}` : `${mudanca.tipo} ${mudanca.arquivo.nome}`))
    const { versao } = await guarda.criar('a.txt', '')
    await guarda.salvar('a.txt', 'x', versao)
    await rm(path.join(pasta, 'a.txt.json'))
    await guarda.listar()
    await guarda.criar('b.txt', '')
    agora += DURACAO_DO_ARQUIVO
    await guarda.listar()
    parar()
    await guarda.criar('c.txt', '')
    expect(ouvidas).toEqual(['mudou a.txt', 'mudou a.txt', 'saiu a.txt', 'mudou b.txt', 'saiu b.txt'])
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

describe('quem está vendo segura o arquivo', () => {
  const MINUTO = 60_000
  function comGente() {
    const presenca = criarPresenca()
    presenca.entrar('canal', 'pessoa')
    return { presenca, guarda: criarGuarda(pasta, relogio, presenca) }
  }
  const nomes = async (guarda: ReturnType<typeof criarGuarda>) => (await guarda.listar()).map(({ nome }) => nome)

  it('completou 24 horas com alguém vendo: ganha mais 24; sem ninguém, sai', async () => {
    const { presenca, guarda } = comGente()
    const { versao } = await guarda.criar('a.txt', 'texto')
    await guarda.criar('b.txt', 'texto')
    presenca.abrir('canal', ['A.txt'])
    agora += DURACAO_DO_ARQUIVO
    expect(await guarda.listar()).toMatchObject([{ nome: 'a.txt', expiraEm: agora + DURACAO_DO_ARQUIVO, versao }])
    presenca.sair('canal')
    agora += DURACAO_DO_ARQUIVO - 1
    expect(await nomes(guarda)).toEqual(['a.txt'])
    agora += 1
    expect(await nomes(guarda)).toEqual([])
  })

  it('vazio e sem ninguém sai depois de 1 minuto, contado de quando os dois passaram a valer', async () => {
    const { presenca, guarda } = comGente()
    const { versao } = await guarda.criar('a.txt', ' \n')
    presenca.abrir('canal', ['a.txt'])
    await guarda.conferir()
    agora += 10 * MINUTO
    expect(await nomes(guarda)).toEqual(['a.txt'])
    presenca.abrir('canal', [])
    await guarda.conferir()
    agora += MINUTO - 1
    expect(await nomes(guarda)).toEqual(['a.txt'])
    // Alguém volta a abrir, e a contagem recomeça ao sair.
    presenca.abrir('canal', ['a.txt'])
    await guarda.conferir()
    presenca.abrir('canal', [])
    await guarda.conferir()
    agora += MINUTO - 1
    expect(await nomes(guarda)).toEqual(['a.txt'])
    // Escreveram nele: não é mais vazio.
    const { versao: nova } = await guarda.salvar('a.txt', 'oi', versao)
    agora += 5 * MINUTO
    expect(await nomes(guarda)).toEqual(['a.txt'])
    await guarda.salvar('a.txt', '', nova)
    await guarda.conferir()
    agora += MINUTO
    expect(await nomes(guarda)).toEqual([])
    expect(await readdir(pasta)).toEqual([])
  })

  it('o prazo se cumpre sozinho, sem ninguém pedir nada', async () => {
    const guarda = criarGuarda(pasta)
    await writeFile(path.join(pasta, 'a.txt.json'), JSON.stringify({ nome: 'a.txt', conteudo: 'x', criadoEm: 1, expiraEm: Date.now() + 300 }))
    expect(await nomes(guarda)).toEqual(['a.txt'])
    await expect.poll(() => readdir(pasta), { timeout: 3000 }).toEqual([])
  })

  it('conta pessoas, e não páginas', () => {
    const presenca = criarPresenca()
    presenca.entrar('c1', 'ana')
    presenca.entrar('c2', 'ana')
    presenca.entrar('c3', 'bia')
    presenca.abrir('c1', ['a.txt', 'b.txt', '<x>', 3])
    presenca.abrir('c2', ['A.TXT'])
    presenca.abrir('c3', ['a.txt'])
    expect(presenca.contar()).toEqual([['a.txt', 2], ['b.txt', 1]])
    expect(presenca.abrir('caiu', ['a.txt'])).toBe(false)
  })
})

describe('trocar o nome e excluir', () => {
  it('renomeia sem mudar texto, versão nem prazo; o nome antigo fica livre', async () => {
    const guarda = criarGuarda(pasta, relogio)
    const ouvidas: unknown[] = []
    const antes = await guarda.criar('a.txt', 'oi')
    await guarda.criar('b.txt', '1')
    guarda.ouvir((mudanca) => ouvidas.push(mudanca))
    await expect(guarda.renomear('a.txt', 'B.txt')).rejects.toMatchObject({ status: 409 })
    await expect(guarda.renomear('a.txt', 'README.md')).rejects.toMatchObject({ status: 400 })
    await expect(guarda.renomear('nada', 'c.txt')).rejects.toMatchObject({ status: 404 })
    const novo = await guarda.renomear('a.txt', ' c.txt ')
    expect(novo).toEqual({ ...antes, nome: 'c.txt' })
    expect(ouvidas).toEqual([{ tipo: 'renomeou', de: 'a.txt', arquivo: novo }])
    expect((await readdir(pasta)).sort()).toEqual(['b.txt.json', 'c.txt.json'])
    expect((await guarda.renomear('c.txt', 'C.txt')).nome).toBe('C.txt')
    expect(await guarda.ler('c.txt')).toMatchObject({ nome: 'C.txt', conteudo: 'oi' })
  })

  it('pasta: renomear leva tudo o que há dentro, e excluir apaga tudo o que há dentro', async () => {
    const guarda = criarGuarda(pasta, relogio)
    await guarda.criar('a', '1', 'Trabalho')
    await guarda.criar('b', '2', 'Trabalho/Notas')
    await guarda.criar('c', '3', 'Trabalhos')
    await expect(guarda.renomearPasta('Trabalho', 'trabalhos')).rejects.toMatchObject({ status: 409 })
    await expect(guarda.renomearPasta('Trabalho', 'Trabalho/x')).rejects.toMatchObject({ status: 400 })
    await expect(guarda.renomearPasta('Trabalho', 'src')).rejects.toMatchObject({ status: 400 })
    await guarda.renomearPasta('Trabalho', 'Casa')
    expect(Object.fromEntries((await guarda.listar()).map(({ nome, pasta: onde }) => [nome, onde]))).toEqual({ a: 'Casa', b: 'Casa/Notas', c: 'Trabalhos' })
    expect(await guarda.excluirPasta('casa')).toBe(2)
    expect((await guarda.listar()).map(({ nome }) => nome)).toEqual(['c'])
    await guarda.excluir('C')
    expect(await readdir(pasta)).toEqual([])
    await expect(guarda.excluir('c')).rejects.toMatchObject({ status: 404 })
  })
})
