import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ITENS_FIXOS } from '@/aplicacoes/vscode/arquivos/fixos'
import { useSessaoStore } from '@/aplicacoes/vscode/editor/sessao'
import { contagem } from '@/aplicacoes/vscode/moldura/contagem'
import { useArquivosStore } from '@/aplicacoes/vscode/stores/arquivos'
import { useEditorStore } from '@/aplicacoes/vscode/stores/editor'
import { useSalvamentoStore } from '@/aplicacoes/vscode/stores/salvamento'
import { useSalvosStore } from '@/aplicacoes/vscode/stores/salvos'
import { useAvisosStore } from '@/stores/avisos'
import { DURACAO_DO_ARQUIVO, chaveDoNome, enderecoDosNomes, nomesDoEndereco, recusaDoNomeSalvo } from '@/utilitarios/arquivoSalvo'

/** O servidor, em memória. Sobrevive a uma visita nova, como o de verdade. */
let servidor: Map<string, { nome: string; conteudo: string; criadoEm: number; expiraEm: number; chave: string }>
let guardados: Map<string, string>

function responder(endereco: string, opcoes?: RequestInit): Response {
  const agora = Date.now()
  const nome = decodeURIComponent(endereco.split('/')[3] ?? '')
  const corpo = opcoes?.body ? JSON.parse(String(opcoes.body)) : {}
  const falhar = (status: number, erro: string) => Response.json({ erro }, { status })
  if (!endereco.startsWith('/api/arquivos')) return falhar(500, 'fora')
  const ficha = ({ chave: _, conteudo: __, ...resto }: NonNullable<ReturnType<typeof servidor.get>>) => resto
  if (opcoes?.method === 'POST') {
    if (servidor.has(chaveDoNome(corpo.nome))) return falhar(409, 'Já existe um arquivo com este nome.')
    const novo = { ...corpo, criadoEm: agora, expiraEm: agora + DURACAO_DO_ARQUIVO, chave: `chave-${corpo.nome}` }
    servidor.set(chaveDoNome(corpo.nome), novo)
    return Response.json({ agora, arquivo: ficha(novo), chave: novo.chave }, { status: 201 })
  }
  if (!nome) return Response.json({ agora, arquivos: [...servidor.values()].map(ficha) })
  const achado = servidor.get(chaveDoNome(nome))
  if (!achado) return falhar(404, 'Este arquivo não existe ou já expirou.')
  if (opcoes?.method === 'PUT') {
    if (corpo.chave !== achado.chave) return falhar(403, 'Não é seu.')
    achado.conteudo = corpo.conteudo
    return Response.json({ agora, arquivo: ficha(achado) })
  }
  const { chave: _, ...arquivo } = achado
  return Response.json({ agora, arquivo })
}

function visita(limparNavegador = false) {
  if (limparNavegador) guardados.clear()
  setActivePinia(createPinia())
  const [arquivos, editor, salvamento, salvos, sessao] = [useArquivosStore(), useEditorStore(), useSalvamentoStore(), useSalvosStore(), useSessaoStore()]
  return {
    arquivos, editor, salvamento, salvos, sessao,
    abas: () => editor.abas.map(({ titulo }) => titulo),
    naRaiz: (nome: string) => arquivos.arvore.some((item) => item.nome === nome),
    escrever: (texto: string) => arquivos.definirConteudo(editor.ativa!, texto),
    /** Cria, escreve e salva com o nome. */
    async salvarNovo(nome: string, texto = 'texto') {
      salvamento.criarRascunho()
      arquivos.definirConteudo(editor.ativa!, texto)
      await salvamento.salvar()
      return salvamento.confirmar(nome)
    }
  }
}

beforeEach(() => {
  servidor = new Map()
  guardados = new Map()
  vi.stubGlobal('localStorage', { getItem: (k: string) => guardados.get(k) ?? null, setItem: (k: string, v: string) => guardados.set(k, v) })
  vi.stubGlobal('location', { search: '', pathname: '/', hash: '' })
  vi.stubGlobal('fetch', vi.fn(async (endereco: string, opcoes?: RequestInit) => responder(endereco, opcoes)))
})
afterEach(() => { vi.unstubAllGlobals() })

describe('arquivo novo', () => {
  it('ganha aba, mas não entra no diretório nem no servidor; os nomes não se repetem', () => {
    const { arquivos, salvamento, abas, naRaiz } = visita()
    salvamento.criarRascunho()
    salvamento.criarRascunho()
    expect(abas()).toEqual(['Sem título-1', 'Sem título-2'])
    expect(naRaiz('Sem título-1')).toBe(false)
    expect(arquivos.alteracoes).toEqual([])
    expect(servidor.size).toBe(0)
  })

  it('salvar pede o nome; com ele, a aba continua no lugar e o arquivo entra no diretório', async () => {
    const { editor, salvamento, abas, naRaiz, escrever } = visita()
    salvamento.criarRascunho()
    escrever('oi')
    salvamento.criarRascunho()
    editor.ativar('rascunho:1')
    await salvamento.salvar()
    expect(salvamento.pedido).toMatchObject({ caminho: 'rascunho:1', sugestao: '' })
    expect(await salvamento.confirmar('teste.txt')).toBeNull()
    expect(abas()).toEqual(['teste.txt', 'Sem título-2'])
    expect(editor.ativa).toBe('teste.txt')
    expect(naRaiz('teste.txt')).toBe(true)
    expect(servidor.get('teste.txt')?.conteudo).toBe('oi')
  })

  it('nome recusado ou repetido volta com o motivo e nada se perde', async () => {
    const { arquivos, editor, salvamento, salvarNovo } = visita()
    await salvarNovo('teste.txt')
    expect(await salvarNovo('README.md', 'meu')).toContain('do próprio site')
    expect(await salvamento.confirmar('TESTE.txt')).toContain('Já existe')
    expect(salvamento.pedido).not.toBeNull()
    expect(await arquivos.conteudo(editor.ativa!)).toBe('meu')
  })
})

describe('arquivo salvo', () => {
  it('salvar de novo muda o que está no servidor, sem perguntar', async () => {
    const { arquivos, salvamento, salvarNovo, escrever } = visita()
    await salvarNovo('a.txt', 'um')
    escrever('dois')
    expect(arquivos.pendente('a.txt')).toBe(true)
    await salvamento.salvar()
    expect(salvamento.pedido).toBeNull()
    expect(arquivos.pendente('a.txt')).toBe(false)
    expect(servidor.get('a.txt')?.conteudo).toBe('dois')
  })

  it('outro visitante lê, mas não muda: salvar oferece uma cópia', async () => {
    await visita().salvarNovo('a.txt', 'um')
    const { arquivos, sessao, salvamento, escrever } = visita(true)
    await sessao.abrirSalvos(['a.txt'])
    expect(await arquivos.conteudo('a.txt')).toBe('um')
    escrever('invadi')
    expect(await arquivos.conteudo('a.txt')).toBe('um')
    await salvamento.salvar()
    expect(salvamento.pedido?.sugestao).toBe('a-copia.txt')
  })

  it('quem criou continua dono na próxima visita', async () => {
    await visita().salvarNovo('a.txt', 'um')
    const { arquivos, sessao, salvamento, escrever } = visita()
    await sessao.abrirSalvos(['a.txt'])
    escrever('dois')
    await salvamento.salvar()
    expect(arquivos.pendente('a.txt')).toBe(false)
    expect(servidor.get('a.txt')?.conteudo).toBe('dois')
  })

  it('abrir pelo endereço o que não existe avisa e não cria nada', async () => {
    const { sessao, naRaiz, abas } = visita()
    await sessao.abrirSalvos(['sumido.txt'])
    expect(useAvisosStore().avisos).toHaveLength(1)
    expect(naRaiz('sumido.txt')).toBe(false)
    expect(abas()).not.toContain('sumido.txt')
    expect(servidor.size).toBe(0)
  })

  it('ao vencer, sai do diretório e o texto fica na tela como não salvo', async () => {
    const { arquivos, editor, salvos, salvamento, salvarNovo, naRaiz, abas } = visita()
    await salvarNovo('a.txt', 'importante')
    salvos.acertarRelogio(Date.now() + DURACAO_DO_ARQUIVO)
    expect(salvos.vencidos.map(({ nome }) => nome)).toEqual(['a.txt'])
    await salvamento.soltar('a.txt', 'venceu')
    expect(naRaiz('a.txt')).toBe(false)
    expect(abas()).toEqual(['a.txt'])
    expect(editor.ativa).toMatch(/^rascunho:/)
    expect(await arquivos.conteudo(editor.ativa!)).toBe('importante')
  })
})

describe('fechar', () => {
  it('com texto por salvar pergunta; cancelar mantém e "sem salvar" joga fora', () => {
    const { salvamento, editor, escrever, abas } = visita()
    salvamento.criarRascunho()
    escrever('x')
    expect(salvamento.fechar(editor.ativa!)).toBe(false)
    salvamento.cancelar()
    expect(abas()).toEqual(['Sem título-1'])
    salvamento.fechar(editor.ativa!)
    salvamento.fecharSemSalvar()
    expect(abas()).toEqual([])
  })

  it('vazio fecha direto; fechar todas para no que tem texto', () => {
    const { salvamento, editor, escrever, abas } = visita()
    salvamento.criarRascunho()
    expect(salvamento.fechar(editor.ativa!)).toBe(true)
    salvamento.criarRascunho()
    escrever('x')
    salvamento.criarRascunho()
    salvamento.fecharTodas()
    expect(abas()).toEqual(['Sem título-1'])
    expect(salvamento.pedido?.fechando).toBe(true)
  })
})

describe('regras do nome e do endereço', () => {
  it('nenhum item da raiz do VSCode pode ser nome de arquivo salvo', () => {
    for (const { caminho } of ITENS_FIXOS) expect(recusaDoNomeSalvo(caminho.split('/')[0]), caminho).not.toBeNull()
  })

  it.each(['', '  ', '.env', 'a/b', '../x', 'a..b', 'fim.', '<b>', 'x'.repeat(61), 'API'])('recusa %j', (nome) => {
    expect(recusaDoNomeSalvo(nome)).not.toBeNull()
  })

  it('ida e volta do endereço, com espaço e acento; o que não é nome fica de fora', () => {
    const nomes = ['teste.txt', 'teste', 'Lista de músicas']
    expect(enderecoDosNomes(['teste.txt', 'teste'])).toBe('/teste.txt/teste/')
    expect(nomesDoEndereco(enderecoDosNomes(nomes))).toEqual(nomes)
    expect(nomesDoEndereco('/%E0%A4%A/<b>/README.md/ok.txt/OK.txt')).toEqual(['ok.txt'])
  })

  it('a contagem vai de 24 horas a zero', () => {
    expect([DURACAO_DO_ARQUIVO, 3_661_000, 1, 0, -5].map(contagem)).toEqual(['24:00:00', '01:01:01', '00:00:01', '00:00:00', '00:00:00'])
  })
})
