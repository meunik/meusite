import { describe, expect, it, vi } from 'vitest'
import { falaEmTexto, responder } from '@/cerebro'
import { lerPedidoDeArquivo } from '@/cerebro/leitura/arquivos'
import type { ArquivosDoChat } from '@/tipos/cerebro'

const HORA = 3_600_000
const ficha = (nome: string, horas = 5) => ({ nome, criadoEm: 0, expiraEm: horas * HORA })
const EXISTEM = ['teste.txt', 'teste', 'Minhas notas', 'currículo', 'script.js', 'ele']

const ler = (frase: string, nomes = EXISTEM) => lerPedidoDeArquivo(frase, nomes)?.map(({ ferramenta, parametros }) => [ferramenta, ...(parametros.nomes ?? [])]) ?? null

describe('leitura', () => {
  it.each(['quais arquivos existem?', 'lista os arquivos', 'Que arquivos tem no VSCode?', 'me mostra todos os arquivos salvos', 'arquivos', 'tem algum arquivo salvo?'.replace('algum ', '')])('lista: %s', (frase) => {
    expect(ler(frase)).toEqual([['listar_arquivos']])
  })

  it.each([
    ['abre o arquivo teste.txt', 'abrir_arquivos', 'teste.txt'], ['abre o arquivo teste', 'abrir_arquivos', 'teste'],
    ['Abra o teste.txt no VSCode', 'abrir_arquivos', 'teste.txt'], ['mostra o arquivo teste no vscode', 'abrir_arquivos', 'teste'],
    ['lê o arquivo minhas notas', 'ler_arquivos', 'Minhas notas'], ['o que está escrito no teste.txt?', 'ler_arquivos', 'teste.txt'],
    ['mostra o conteúdo do script.js', 'ler_arquivos', 'script.js'], ['abre o conteúdo do arquivo teste aqui no chat', 'ler_arquivos', 'teste'],
    ['lê o arquivo sumido.txt, por favor', 'ler_arquivos', 'sumido.txt'], ['abre o arquivo "coisa nova" no vscode', 'abrir_arquivos', 'coisa nova'],
    ['abre o arquivo currículo', 'abrir_arquivos', 'currículo']
  ])('%s', (frase, ferramenta, nome) => {
    expect(ler(frase)).toEqual([[ferramenta, nome]])
  })

  it('vários de uma vez', () => {
    expect(ler('abre os arquivos teste.txt e script.js')).toEqual([['abrir_arquivos', 'teste.txt', 'script.js']])
  })

  it.each([
    'abre o currículo', 'ele sabe Vue.js?', 'mostra o teste', 'quem é ele?', 'ele já trabalhou com arquivos XML?', 'abre o README.md',
    'abre o arquivo README.md', 'abre o arquivo Setup.json', 'abre o arquivo do currículo', 'quais projetos ele tem?', 'ele usa script.js?'
  ])('não é daqui: %s', (frase) => {
    expect(ler(frase)).toBeNull()
  })

  it('"arquivo curriculo.md" é o da árvore quando não há outro com esse nome', () => {
    expect(ler('abre o arquivo curriculo.md', [])).toBeNull()
  })
})

const contexto = (textos: Record<string, string>, estado: ArquivosDoChat['estado'] = 'ok') => ({
  carregarArquivos: async (): Promise<ArquivosDoChat> => ({ estado, agora: 0, itens: Object.keys(textos).map((nome, i) => ficha(nome, i + 1)), textos: {} }),
  lerArquivo: vi.fn(async (nome: string) => textos[nome])
})

describe('resposta', () => {
  it('lista com o prazo e sugere ler e abrir', async () => {
    const { fala, sugestoes } = await responder('quais arquivos existem?', contexto({ 'a.txt': '', 'b.txt': '' }))
    expect(falaEmTexto(fala)).toContain('- a.txt (expira em 1 h)')
    expect(sugestoes).toEqual(['Lê o arquivo a.txt', 'Abre o arquivo a.txt'])
  })

  it('lê: o conteúdo vai cru, num bloco de código, e só o pedido é buscado', async () => {
    const maldade = '<img src=x onerror=alert(1)> **negrito** [x](javascript:alert(1))'
    const doChat = contexto({ 'a.txt': maldade, 'b.txt': 'outro' })
    const { fala, acoes } = await responder('lê o arquivo a.txt', doChat)
    expect(fala).toContainEqual({ tipo: 'codigo', texto: maldade, linguagem: 'txt' })
    expect(fala[0]).toMatchObject({ texto: expect.stringContaining('escrito por um visitante') })
    expect(doChat.lerArquivo.mock.calls).toEqual([['a.txt']])
    expect(acoes).toEqual([])
  })

  it('texto longo mostra só o começo; vazio diz que está vazio', async () => {
    const { fala } = await responder('lê o arquivo a.txt', contexto({ 'a.txt': 'linha\n'.repeat(500) }))
    expect(fala[1]).toMatchObject({ tipo: 'codigo', texto: expect.not.stringMatching(/(linha\n){60}/) })
    expect(falaEmTexto(fala)).toContain('só o começo')
    expect(falaEmTexto((await responder('lê o arquivo a.txt', contexto({ 'a.txt': '' }))).fala)).toContain('vazio')
  })

  it('abre no VSCode', async () => {
    const { acoes } = await responder('abre o arquivo a.txt', contexto({ 'a.txt': '' }))
    expect(acoes).toEqual([{ tipo: 'abrir', app: 'vscode', args: { arquivos: ['a.txt'] }, rotulo: 'Abrir VSCode (a.txt)' }])
  })

  it('o que não existe não abre nada e diz por quê', async () => {
    const { fala, acoes } = await responder('abre o arquivo sumido.txt', contexto({}))
    expect(falaEmTexto(fala)).toContain('Não encontrei o arquivo sumido.txt')
    expect(acoes).toEqual([])
  })

  it('sem servidor, avisa em vez de dizer que não há arquivos', async () => {
    const { fala } = await responder('quais arquivos existem?', { carregarArquivos: () => Promise.reject(new Error('fora')) })
    expect(falaEmTexto(fala)).toContain('Não consegui falar com o servidor')
  })

  it('nome de arquivo não vira pergunta sobre o Marcos', async () => {
    const { fala } = await responder('lê o arquivo ele sabe java', contexto({ 'ele sabe java': 'x' }))
    expect(falaEmTexto(fala)).not.toMatch(/java.*(currículo|experiência)/i)
  })
})
