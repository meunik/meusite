import { describe, expect, it, vi } from 'vitest'
import { falaEmTexto, responder } from '@/cerebro'
import { lerPedidoDeArquivo } from '@/cerebro/leitura/arquivos'
import type { ArquivosDoChat } from '@/tipos/cerebro'

const HORA = 3_600_000
const ficha = (nome: string, horas = 5, pasta = 'Arquivos') => ({ nome, pasta, criadoEm: 0, expiraEm: horas * HORA, versao: 0 })
const EXISTEM = ['teste.txt', 'teste', 'Minhas notas', 'currículo', 'script.js', 'ele']

const ler = (frase: string, nomes = EXISTEM) => lerPedidoDeArquivo(frase, nomes)?.map(({ ferramenta, parametros }) => [ferramenta, ...(parametros.nomes ?? [])]) ?? null

describe('leitura', () => {
  it.each([
    'quais arquivos existem?', 'lista os arquivos', 'Que arquivos tem no VSCode?', 'me mostra todos os arquivos salvos', 'arquivos',
    'tem arquivos no vscode?', 'tem algum arquivo no vscode?', 'tem algum arquivo salvo?', 'existe algum arquivo criado no VS Code?', 'há arquivos?',
    'quais foram os arquivos criados no vscode?', 'me fala os arquivos que existem', 'me dá a lista de arquivos', 'lista de arquivos do vscode',
    'quais arquivos eu criei?', 'que arquivos eu salvei no vscode?', 'cadê os arquivos?', 'onde estão os meus arquivos?', 'quero ver os arquivos salvos',
    'alguém criou algum arquivo?', 'quantos arquivos tem?', 'poderia listar os arquivos por favor?', 'mostre-me os arquivos', 'tem arquivo novo?',
    'olá, quais arquivos tem no vscode?', 'oi! você sabe se tem algum arquivo salvo aí?', 'você consegue ver os arquivos do vscode?',
    'mostra os arquivos que eu fiz no outro computador', 'quais os nomes dos arquivos?', 'abre os arquivos salvos',
    'o que tem no vscode?', 'o que tem salvo no vscode?', 'tem alguma coisa salva no vscode?', 'o que foi criado no vscode?', 'o que os visitantes salvaram?',
    'quais são os documentos salvos?', 'tem alguma nota salva?', 'quais anotações existem?', 'mostra as anotações do vscode',
    'quais aquivos tem?', 'lista os arquvos', 'QUAIS ARQUIVOS EXISTEM'
  ])('lista: %s', (frase) => {
    expect(ler(frase)).toEqual([['listar_arquivos']])
  })

  it('um arquivo com nome de palavra comum não toma o lugar da lista', () => {
    expect(ler('quais arquivos existem?', ['existem', 'salvos'])).toEqual([['listar_arquivos']])
    expect(ler('lê o arquivo novo', ['novo'])).toEqual([['ler_arquivos', 'novo']])
    expect(ler('abre o arquivo "novo"', [])).toEqual([['abrir_arquivos', 'novo']])
  })

  it.each([
    ['o que tem na pasta trabalho?', 'Trabalho'], ['lista os arquivos da pasta Trabalho', 'Trabalho'], ['quais arquivos tem na pasta notas?', 'Meu/Notas'],
    ['quais arquivos tem na pasta "Meu/Notas"?', 'Meu/Notas']
  ])('de uma pasta: %s', (frase, pasta) => {
    expect(lerPedidoDeArquivo(frase, [], ['Trabalho', 'Meu/Notas'])).toEqual([{ ferramenta: 'listar_arquivos', parametros: { pasta } }])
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
    'ele sabe mexer com arquivos?', 'o marcos trabalha com arquivos PDF?', 'qual a nota dele na faculdade?',
    'me manda o arquivo do currículo', 'tem o currículo em arquivo pdf?', 'o que ele usa no vscode?', 'abre o vscode', 'quem criou o site?', 'o que tem no currículo?',
    'abre o arquivo README.md', 'abre o arquivo Setup.json', 'abre o arquivo do currículo', 'quais projetos ele tem?', 'ele usa script.js?'
  ])('não é daqui: %s', (frase) => {
    expect(ler(frase)).toBeNull()
  })

  it('sobre o Marcos, mesmo no plural', () => {
    expect(ler('quais arquivos ele manipulou na B2fly?', [])).toBeNull()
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

  it('diz a pasta de quem não está na de todos, e lista só uma quando pedem', async () => {
    const itens = [ficha('a.txt', 1), ficha('b.txt', 1, 'Trabalho'), ficha('c.txt', 1, 'Trabalho/Fundo'), ficha('d.txt', 1, 'Trabalhos')]
    const doChat = { carregarArquivos: async (): Promise<ArquivosDoChat> => ({ estado: 'ok', agora: 0, itens, textos: {} }) }
    const tudo = falaEmTexto((await responder('tem algum arquivo no vscode?', doChat)).fala)
    expect(tudo).toContain('- a.txt (expira')
    expect(tudo).toContain('- b.txt na pasta Trabalho (expira')
    const uma = falaEmTexto((await responder('o que tem na pasta trabalho?', doChat)).fala)
    for (const nome of ['b.txt', 'c.txt']) expect(uma).toContain(nome)
    for (const nome of ['a.txt', 'd.txt']) expect(uma).not.toContain(nome)
  })

  it('frase que as regras não preveem, mas que fala de arquivos, mostra a lista', async () => {
    const { chamadas } = await responder('tem algum arquivo de receita de bolo?', contexto({ 'a.txt': '' }))
    expect(chamadas).toEqual([{ ferramenta: 'listar_arquivos', parametros: {} }])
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
