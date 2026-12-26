import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { achatar } from '@/aplicacoes/vscode/arquivos/arvore'
import { ITENS_FIXOS } from '@/aplicacoes/vscode/arquivos/fixos'
import { useSessaoStore } from '@/aplicacoes/vscode/editor/sessao'
import { contagem } from '@/aplicacoes/vscode/moldura/contagem'
import { useArquivosStore } from '@/aplicacoes/vscode/stores/arquivos'
import { opcoesDoMenu } from '@/aplicacoes/vscode/menu/opcoes'
import { useEditorStore } from '@/aplicacoes/vscode/stores/editor'
import { useMenuStore } from '@/aplicacoes/vscode/stores/menu'
import { useSalvamentoStore } from '@/aplicacoes/vscode/stores/salvamento'
import { useSalvosStore } from '@/aplicacoes/vscode/stores/salvos'
import { useSincroniaStore } from '@/aplicacoes/vscode/stores/sincronia'
import { useAvisosStore } from '@/stores/avisos'
import type { ArquivoLido } from '@/tipos/arquivos'
import { DURACAO_DO_ARQUIVO, chaveDoNome, enderecoDosNomes, nomesDoEndereco, recusaDaPasta, recusaDoNomeSalvo } from '@/utilitarios/arquivoSalvo'

/** O servidor, em memória. Sobrevive a uma visita nova, como o de verdade. */
let servidor: Map<string, ArquivoLido>
let guardados: Map<string, string>
/** As páginas com o canal ao vivo ligado. */
let ligadas: ReturnType<typeof useSincroniaStore>[]
/** Põe algo entre o pedido e a resposta: queda de rede, outra pessoa salvando no meio. */
let noCaminho: (metodo: string) => void

function tirar(nome: string): void {
  servidor.delete(chaveDoNome(nome))
  ligadas.forEach((sincronia) => sincronia.soltar(nome))
}
function mudarNome(arquivo: ArquivoLido, novo: Partial<ArquivoLido>): void {
  const de = arquivo.nome
  servidor.delete(chaveDoNome(de))
  servidor.set(chaveDoNome(Object.assign(arquivo, novo).nome), arquivo)
  const { conteudo: _, ...ficha } = arquivo
  ligadas.forEach((sincronia) => sincronia.aoRenomear(de, { ...ficha }))
}

function responder(endereco: string, opcoes?: RequestInit): Response {
  const agora = Date.now()
  const nome = decodeURIComponent(endereco.split('/')[3] ?? '')
  const corpo = opcoes?.body ? JSON.parse(String(opcoes.body)) : {}
  const falhar = (status: number, erro: string) => Response.json({ erro }, { status })
  if (endereco.startsWith('/api/pastas/')) {
    const naPasta = decodeURIComponent(endereco.slice('/api/pastas/'.length))
    const dela = [...servidor.values()].filter(({ pasta }) => `${pasta}/`.startsWith(`${naPasta}/`))
    if (opcoes?.method === 'DELETE') dela.forEach(({ nome: qual }) => tirar(qual))
    else dela.forEach((arquivo) => mudarNome(arquivo, { pasta: corpo.pasta + arquivo.pasta.slice(naPasta.length) }))
    return Response.json({ agora, quantos: dela.length, arquivos: dela.map(({ conteudo: _, ...resto }) => resto) })
  }
  if (!endereco.startsWith('/api/arquivos')) return falhar(500, 'fora')
  const ficha = ({ conteudo: _, ...resto }: ArquivoLido) => resto
  const contar = (arquivo: ArquivoLido) => ligadas.forEach((sincronia) => sincronia.aoMudar(ficha(arquivo)))
  if (opcoes?.method === 'POST') {
    if (servidor.has(chaveDoNome(corpo.nome))) return falhar(409, 'Já existe um arquivo com este nome.')
    const novo = { ...corpo, criadoEm: agora, expiraEm: agora + DURACAO_DO_ARQUIVO, versao: agora }
    servidor.set(chaveDoNome(corpo.nome), novo)
    contar(novo)
    return Response.json({ agora, arquivo: ficha(novo) }, { status: 201 })
  }
  if (!nome) return Response.json({ agora, arquivos: [...servidor.values()].map(ficha) })
  const achado = servidor.get(chaveDoNome(nome))
  if (!achado) return falhar(404, 'Este arquivo não existe ou já expirou.')
  if (opcoes?.method === 'DELETE') {
    tirar(nome)
    return Response.json({ agora, quantos: 1 })
  }
  if (opcoes?.method === 'PATCH') {
    mudarNome(achado, { nome: corpo.nome })
    return Response.json({ agora, arquivo: ficha(achado) })
  }
  if (opcoes?.method === 'PUT') {
    if (corpo.versao !== achado.versao) return falhar(409, 'Mudou.')
    if (corpo.conteudo.length > 100) return falhar(413, 'Grande demais.')
    Object.assign(achado, { conteudo: corpo.conteudo, versao: achado.versao + 1 })
    contar(achado)
    return Response.json({ agora, arquivo: ficha(achado) })
  }
  return Response.json({ agora, arquivo: achado })
}

function visita(limparNavegador = false) {
  if (limparNavegador) guardados.clear()
  setActivePinia(createPinia())
  const [arquivos, editor, salvamento, salvos, sessao] = [useArquivosStore(), useEditorStore(), useSalvamentoStore(), useSalvosStore(), useSessaoStore()]
  const [sincronia, avisos, menu] = [useSincroniaStore(), useAvisosStore(), useMenuStore()]
  ligadas.push(sincronia)
  return {
    arquivos, editor, salvamento, salvos, sessao, sincronia, avisos, menu,
    abas: () => editor.abas.map(({ titulo }) => titulo),
    naArvore: (caminho: string) => achatar(arquivos.arvore).some(({ item }) => item.caminho === caminho),
    texto: (nome: string) => arquivos.textoLocal(arquivos.achar(nome)!),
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

const passar = (ms = 300) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  vi.useFakeTimers()
  ligadas = []
  noCaminho = () => {}
  servidor = new Map()
  guardados = new Map()
  vi.stubGlobal('localStorage', { getItem: (k: string) => guardados.get(k) ?? null, setItem: (k: string, v: string) => guardados.set(k, v) })
  vi.stubGlobal('location', { search: '', pathname: '/', hash: '' })
  vi.stubGlobal('fetch', vi.fn(async (endereco: string, opcoes?: RequestInit) => {
    noCaminho(opcoes?.method ?? 'GET')
    return responder(endereco, opcoes)
  }))
})
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('arquivo novo', () => {
  it('ganha aba, mas não entra no diretório nem no servidor; os nomes não se repetem', () => {
    const { arquivos, salvamento, abas, naArvore } = visita()
    salvamento.criarRascunho()
    salvamento.criarRascunho()
    expect(abas()).toEqual(['Sem título-1', 'Sem título-2'])
    expect(naArvore('Arquivos/Sem título-1')).toBe(false)
    expect(arquivos.alteracoes).toEqual([])
    expect(servidor.size).toBe(0)
  })

  it('salvar pede o nome; com ele, a aba continua no lugar e o arquivo entra no diretório', async () => {
    const { editor, salvamento, abas, naArvore, escrever } = visita()
    salvamento.criarRascunho()
    escrever('oi')
    salvamento.criarRascunho()
    editor.ativar('rascunho:1')
    await salvamento.salvar()
    expect(salvamento.pedido).toMatchObject({ caminho: 'rascunho:1', sugestao: '' })
    expect(await salvamento.confirmar('teste.txt')).toBeNull()
    expect(abas()).toEqual(['teste.txt', 'Sem título-2'])
    expect(editor.ativa).toBe('Arquivos/teste.txt')
    expect(naArvore('Arquivos/teste.txt')).toBe(true)
    expect(servidor.get('teste.txt')).toMatchObject({ conteudo: 'oi', pasta: 'Arquivos' })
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

  it('outro visitante, sem nada guardado, abre pelo endereço, muda e salva', async () => {
    await visita().salvarNovo('a.txt', 'um')
    const { arquivos, sessao, salvamento, escrever } = visita(true)
    await sessao.abrirSalvos(['a.txt'])
    expect(await arquivos.conteudo('a.txt')).toBe('um')
    expect(arquivos.achar('a.txt')).toMatchObject({ caminho: 'Arquivos/a.txt', editavel: true })
    escrever('dois')
    await salvamento.salvar()
    expect(salvamento.pedido).toBeNull()
    expect(servidor.get('a.txt')?.conteudo).toBe('dois')
  })

  it('abrir pelo endereço o que não existe avisa e não cria nada', async () => {
    const { sessao, arquivos, abas } = visita()
    await sessao.abrirSalvos(['sumido.txt'])
    expect(useAvisosStore().avisos).toHaveLength(1)
    expect(arquivos.achar('sumido.txt')).toBeNull()
    expect(abas()).not.toContain('sumido.txt')
    expect(servidor.size).toBe(0)
  })

  it('ao vencer, sai do diretório e o texto fica na tela como não salvo', async () => {
    const { arquivos, editor, salvos, sincronia, salvarNovo, abas } = visita()
    await salvarNovo('a.txt', 'importante')
    salvos.acertarRelogio(Date.now() + DURACAO_DO_ARQUIVO)
    expect(salvos.vencidos.map(({ nome }) => nome)).toEqual(['a.txt'])
    sincronia.soltar('a.txt')
    expect(arquivos.achar('a.txt')).toBeNull()
    expect(abas()).toEqual(['a.txt'])
    expect(editor.ativa).toMatch(/^rascunho:/)
    expect(await arquivos.conteudo(editor.ativa!)).toBe('importante')
  })
})

describe('pasta', () => {
  it('a criada pelo visitante recebe o arquivo; as do site, não', async () => {
    const { arquivos, salvarNovo, naArvore } = visita()
    arquivos.selecionado = 'src'
    await salvarNovo('a.txt')
    expect(naArvore('Arquivos/a.txt')).toBe(true)
    arquivos.selecionado = null
    expect(arquivos.criarPasta('Trabalho')).toEqual({ ok: true })
    await salvarNovo('b.txt')
    expect(naArvore('Trabalho/b.txt')).toBe(true)
    expect(servidor.get('b.txt')?.pasta).toBe('Trabalho')
    const outro = visita(true)
    outro.sincronia.aoListar({ agora: Date.now(), arquivos: [...servidor.values()] })
    expect(outro.naArvore('Trabalho/b.txt')).toBe(true)
  })

  it('criar a pasta depois de escrever também vale', async () => {
    const { arquivos, salvamento, escrever } = visita()
    salvamento.criarRascunho()
    escrever('x')
    arquivos.criarPasta('Depois')
    await salvamento.salvar()
    await salvamento.confirmar('c.txt')
    expect(servidor.get('c.txt')?.pasta).toBe('Depois')
  })

  it('nenhuma pasta que vem com a página pode receber arquivo', () => {
    const doSite = achatar(useArquivosStore(createPinia()).arvore).filter(({ item }) => item.tipo === 'pasta' && item.caminho !== 'Arquivos')
    expect(doSite.length).toBeGreaterThan(4)
    for (const { item } of doSite) expect(recusaDaPasta(item.caminho), item.caminho).not.toBeNull()
  })
})

describe('ao vivo', () => {
  /** Dois computadores com o mesmo arquivo aberto. */
  async function dois(inicial = 'um dois três') {
    const a = visita()
    await a.salvarNovo('a.txt', inicial)
    const b = visita(true)
    await b.sessao.abrirSalvos(['a.txt'])
    return { a, b }
  }

  it('o que um escreve sobe sozinho e aparece no outro', async () => {
    const { a, b } = await dois()
    a.escrever('um dois três quatro')
    await passar()
    expect(servidor.get('a.txt')?.conteudo).toBe('um dois três quatro')
    expect(b.texto('a.txt')).toBe('um dois três quatro')
    b.escrever('zero um dois três quatro')
    await passar()
    expect(a.texto('a.txt')).toBe('zero um dois três quatro')
    expect([a, b].map(({ arquivos }) => arquivos.pendente('a.txt'))).toEqual([false, false])
  })

  it('os dois ao mesmo tempo: nada se perde e os textos ficam iguais', async () => {
    const { a, b } = await dois()
    a.escrever('UM dois três')
    b.escrever('um dois três!')
    await passar(3000)
    expect(servidor.get('a.txt')?.conteudo).toBe('UM dois três!')
    expect([a.texto('a.txt'), b.texto('a.txt')]).toEqual(['UM dois três!', 'UM dois três!'])
  })

  it('escrever sem parar, dos dois lados, termina igual nos dois', async () => {
    const { a, b } = await dois('|')
    for (let i = 0; i < 40; i++) {
      a.escrever(`${a.texto('a.txt')!.split('|')[0]}a|${a.texto('a.txt')!.split('|')[1]}`)
      b.escrever(`${b.texto('a.txt')}b`)
      await passar(70)
    }
    await passar(5000)
    const final = servidor.get('a.txt')!.conteudo
    expect(final).toBe(`${'a'.repeat(40)}|${'b'.repeat(40)}`)
    expect([a.texto('a.txt'), b.texto('a.txt')]).toEqual([final, final])
  })

  it('a resposta se perdeu depois de salvar: o texto não entra em dobro', async () => {
    const { a } = await dois('A\nB')
    const buscar = globalThis.fetch
    let perdida = false
    vi.stubGlobal('fetch', vi.fn(async (endereco: string, opcoes?: RequestInit) => {
      const resposta = await buscar(endereco, opcoes)
      if (opcoes?.method !== 'PUT' || perdida) return resposta
      perdida = true
      throw new Error('caiu')
    }))
    a.escrever('A\nfoo\nB')
    await passar()
    a.escrever('A\nfoo bar\nB')
    await passar(20_000)
    expect(servidor.get('a.txt')?.conteudo).toBe('A\nfoo bar\nB')
  })

  it('sem rede, avisa uma vez, guarda o texto e tenta de novo até conseguir', async () => {
    const { a } = await dois()
    const avisar = vi.spyOn(a.avisos, 'avisar')
    noCaminho = () => { throw new Error('sem rede') }
    a.escrever('novo')
    await passar(12_000)
    expect(vi.mocked(fetch).mock.calls.filter(([, opcoes]) => opcoes?.method === 'PUT').length).toBeGreaterThan(2)
    expect(avisar).toHaveBeenCalledTimes(1)
    expect(a.salvamento.sePerde('Arquivos/a.txt')).toBe(true)
    expect(a.salvamento.fechar('Arquivos/a.txt')).toBe(false)
    a.salvamento.cancelar()
    noCaminho = () => {}
    await passar(6000)
    expect(servidor.get('a.txt')?.conteudo).toBe('novo')
    expect(a.salvamento.sePerde('Arquivos/a.txt')).toBe(false)
  })

  it('recusado pelo servidor, não insiste no mesmo texto; mudou, tenta de novo', async () => {
    const { a } = await dois()
    const envios = () => vi.mocked(fetch).mock.calls.filter(([, opcoes]) => opcoes?.method === 'PUT').length
    a.escrever('x'.repeat(101))
    await passar(20_000)
    expect(envios()).toBe(1)
    a.escrever('cabe')
    await passar()
    expect(servidor.get('a.txt')?.conteudo).toBe('cabe')
  })

  it('fechar a aba logo depois de escrever não perde nada e não pergunta', async () => {
    const { a } = await dois()
    a.escrever('último')
    expect(a.salvamento.fechar('Arquivos/a.txt')).toBe(true)
    await passar()
    expect(servidor.get('a.txt')?.conteudo).toBe('último')
  })

  it('o que mudou com a aba fechada vem novo ao abrir', async () => {
    const { a, b } = await dois()
    b.salvamento.fechar('Arquivos/a.txt')
    a.escrever('outro')
    await passar()
    expect(await b.arquivos.conteudo('a.txt')).toBe('outro')
  })

  it('voltar a conexão acerta tudo: o que mudou, o que apareceu e o que saiu', async () => {
    const { a, b } = await dois()
    await a.salvarNovo('sai.txt', 'texto')
    await b.sessao.abrirSalvos(['sai.txt'])
    ligadas = []
    a.editor.ativar('Arquivos/a.txt')
    a.escrever('mudou longe')
    await a.salvarNovo('novo.txt')
    await passar()
    servidor.delete('sai.txt')
    expect(b.texto('a.txt')).toBe('um dois três')
    await passar(10)
    b.sincronia.aoListar({ agora: Date.now(), arquivos: [...servidor.values()] })
    await passar()
    expect(b.texto('a.txt')).toBe('mudou longe')
    expect(b.naArvore('Arquivos/novo.txt')).toBe(true)
    expect(b.arquivos.achar('sai.txt')).toBeNull()
    expect(b.abas()).toContain('sai.txt')
    expect(b.avisos.avisos.at(-1)?.texto).toContain('não está mais no servidor')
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

describe('completar 24 horas', () => {
  const vencer = (pagina: ReturnType<typeof visita>) => {
    vi.advanceTimersByTime(DURACAO_DO_ARQUIVO)
    pagina.salvos.acertarRelogio()
    return Promise.all(pagina.salvos.vencidos.map(({ nome }) => pagina.sincronia.aoVencer(nome)))
  }

  it('aberto, e o servidor deu mais 24: continua como estava', async () => {
    const a = visita()
    await a.salvarNovo('a.txt', 'texto')
    servidor.get('a.txt')!.expiraEm += DURACAO_DO_ARQUIVO
    await vencer(a)
    expect(a.salvos.vencidos).toEqual([])
    expect(a.editor.ativa).toBe('Arquivos/a.txt')
    expect(a.avisos.avisos).toEqual([])
  })

  it('aberto, e o servidor não tem mais: o texto fica, sem salvar. Sem resposta, espera', async () => {
    const a = visita()
    await a.salvarNovo('a.txt', 'texto')
    noCaminho = () => { throw new Error('sem rede') }
    await vencer(a)
    expect(a.editor.ativa).toBe('Arquivos/a.txt')
    noCaminho = () => {}
    servidor.clear()
    await passar(3000)
    await vencer(a)
    expect(a.editor.ativa).toMatch(/^rascunho:/)
  })
})

describe('menu do botão direito', () => {
  it('num arquivo salvo, as opções na ordem do VSCode; o que não vale aparece apagado', () => {
    const base = { caminho: 'x', nome: 'x', tipo: 'arquivo' as const }
    const salvo = opcoesDoMenu({ ...base, origem: 'salvo' }, { renomeavel: true, excluivel: true, recebe: false, temChat: true })
    expect(salvo.map(({ titulo }) => titulo)).toEqual([
      'Abrir ao Lado', 'Abrir no Chat', 'Compartilhar', 'Copiar', 'Copiar o Caminho', 'Copiar nome do arquivo', 'Renomear...', 'Excluir'
    ])
    expect(salvo.filter(({ separa }) => separa).map(({ id }) => id)).toEqual(['compartilhar', 'copiar', 'renomear'])
    expect(salvo.some(({ desativada }) => desativada)).toBe(false)
    const apagadas = (origem?: 'rascunho') => opcoesDoMenu({ ...base, origem }, { renomeavel: false, excluivel: false, recebe: false, temChat: true }).filter(({ desativada }) => desativada).map(({ id }) => id)
    expect(apagadas()).toEqual(['renomear', 'excluir'])
    expect(apagadas('rascunho')).toEqual(['compartilhar', 'copiar-caminho', 'renomear'])
  })

  it('renomear leva junto a aba e o que ainda não subiu, aqui e em quem está vendo', async () => {
    const a = visita()
    await a.salvarNovo('a.txt', 'um')
    const b = visita(true)
    await b.sessao.abrirSalvos(['a.txt'])
    b.escrever('um dois')
    expect(await a.menu.renomear('Arquivos/a.txt', 'README.md')).toContain('do próprio site')
    expect(await a.menu.renomear('Arquivos/a.txt', 'z.txt')).toBeNull()
    expect([a.abas(), b.abas()]).toEqual([['z.txt'], ['z.txt']])
    expect(b.editor.ativa).toBe('Arquivos/z.txt')
    expect(b.texto('z.txt')).toBe('um dois')
    await passar()
    expect(servidor.get('z.txt')?.conteudo).toBe('um dois')
    expect(a.texto('z.txt')).toBe('um dois')
    await passar(5000)
    expect([a.avisos.avisos, b.avisos.avisos]).toEqual([[], []])
    expect(b.arquivos.achar('a.txt')).toBeNull()
  })

  it('o nome muda com um salvamento a caminho: nada se perde e não sobra o nome antigo', async () => {
    const a = visita()
    await a.salvarNovo('a.txt', 'um')
    a.escrever('um dois')
    noCaminho = (metodo) => {
      if (metodo !== 'PUT') return
      noCaminho = () => {}
      mudarNome(servidor.get('a.txt')!, { nome: 'b.txt' })
    }
    await passar(5000)
    expect(servidor.get('b.txt')?.conteudo).toBe('um dois')
    expect(a.salvos.lista.map(({ nome }) => nome)).toEqual(['b.txt'])
    expect(a.abas()).toEqual(['b.txt'])
  })

  it('excluir fecha a aba de quem excluiu; no outro computador o texto fica, sem salvar', async () => {
    const a = visita()
    await a.salvarNovo('a.txt', 'um')
    const b = visita(true)
    await b.sessao.abrirSalvos(['a.txt'])
    expect(await a.menu.excluir('Arquivos/a.txt')).toBeNull()
    expect(servidor.size).toBe(0)
    expect(a.abas()).toEqual([])
    expect(a.avisos.avisos).toEqual([])
    expect(b.editor.ativa).toMatch(/^rascunho:/)
  })

  it('excluir a pasta apaga todos os arquivos dela e das de dentro, e só eles', async () => {
    const { arquivos, menu, salvarNovo, naArvore, abas } = visita()
    await salvarNovo('fica.txt')
    arquivos.selecionado = null
    arquivos.criarPasta('Trabalho')
    await salvarNovo('a.txt')
    arquivos.selecionado = 'Trabalho'
    arquivos.criarPasta('Notas')
    await salvarNovo('b.txt')
    expect(menu.salvosDe(arquivos.achar('Trabalho')!).sort()).toEqual(['a.txt', 'b.txt'])
    expect(await menu.renomear('Trabalho', 'Casa')).toBeNull()
    expect([naArvore('Casa/Notas/b.txt'), naArvore('Trabalho')]).toEqual([true, false])
    expect(await menu.excluir('Casa')).toBeNull()
    expect([...servidor.keys()]).toEqual(['fica.txt'])
    expect([naArvore('Casa'), naArvore('Arquivos/fica.txt')]).toEqual([false, true])
    expect(abas()).toEqual(['fica.txt'])
  })

  it('só o que é dos visitantes pode sair; a pasta de todos só se esvazia', async () => {
    const { arquivos, salvarNovo } = visita()
    for (const { item } of achatar(arquivos.arvore)) expect(arquivos.mexivel(item, 'excluir') || arquivos.mexivel(item, 'renomear'), item.caminho).toBe(false)
    await salvarNovo('a.txt')
    const deTodos = arquivos.achar('Arquivos')!
    expect([arquivos.mexivel(deTodos, 'excluir'), arquivos.mexivel(deTodos, 'renomear')]).toEqual([true, false])
  })
})

describe('abrir ao lado', () => {
  const aba = (caminho: string) => ({ caminho, titulo: caminho, icone: '', editor: 'texto' as const })

  it('divide o editor; a ativa é a da área em que se está, e fechar junta de novo', () => {
    const { editor } = visita()
    editor.abrir(aba('a'))
    editor.abrirAoLado(aba('b'))
    expect([editor.principal, editor.lado, editor.ativa]).toEqual(['a', 'b', 'b'])
    editor.focarArea(false)
    expect(editor.ativa).toBe('a')
    editor.abrir(aba('b'))
    expect([editor.principal, editor.ativa]).toEqual(['a', 'b'])
    editor.abrir(aba('c'))
    editor.fechar('c')
    expect([editor.principal, editor.lado]).toEqual(['a', 'b'])
    editor.fechar('a')
    expect([editor.principal, editor.lado, editor.ativa]).toEqual(['b', null, 'b'])
  })

  it('o mesmo arquivo cabe nos dois lados; com nada aberto, abre na área principal', () => {
    const { editor } = visita()
    editor.abrirAoLado(aba('a'))
    expect([editor.principal, editor.lado]).toEqual(['a', null])
    editor.abrirAoLado(aba('a'))
    expect([editor.principal, editor.lado]).toEqual(['a', 'a'])
    editor.trocar('a', aba('z'))
    expect([editor.principal, editor.lado]).toEqual(['z', 'z'])
    editor.fechar('z')
    expect([editor.principal, editor.lado, editor.ativa]).toEqual([null, null, null])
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
