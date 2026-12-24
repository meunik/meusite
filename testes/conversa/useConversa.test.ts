import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { isReactive, ref } from 'vue'
import type { Acao, ContextoDoChat, Memoria, Resposta } from '@/tipos/cerebro'

const responder = vi.hoisted(() => vi.fn<(texto: string, contexto: ContextoDoChat) => Promise<Resposta>>())
vi.mock('@/cerebro', async (original) => ({ ...await original<typeof import('@/cerebro')>(), responder }))
vi.mock('@/sistema/registro', () => import('../janelas/registroDeProva'))
vi.mock('@/composables/useAmbiente', () => ({
  definirPeleDeCelular: () => {},
  useAmbiente: () => ({ ehCelular: ref(false), movimento: ref('nenhum'), duracao: () => 0 })
}))
const cerebro = await vi.importActual<typeof import('@/cerebro')>('@/cerebro')
const { FERRAMENTAS } = await import('@/cerebro/catalogo')
const { aparar, useConversa } = await import('@/aplicacoes/marcos-code/composables/useConversa')
const { useConversaStore } = await import('@/stores/conversa')
const { useGithubStore } = await import('@/stores/github')
const { useJanelasStore } = await import('@/stores/janelas')
const { useAvisosStore } = await import('@/stores/avisos')

const memoriaDe = (turno: number): Memoria => ({ turno, em: 0, foco: null, porFamilia: {}, opcoes: null })
const dizer = (texto: string, acoes: Acao[] = [], memoria = memoriaDe(1)): Resposta => ({
  fala: texto ? [{ tipo: 'texto', texto }] : [], acoes, sugestoes: ['e aí?'], chamadas: [], memoria
})
const LIMPAR: Acao = { tipo: 'limpar', rotulo: 'Limpar conversa' }

function montar() {
  const tela = {
    irPara: vi.fn(async () => {}), acompanhar: vi.fn(async () => {}), irParaOComeco: vi.fn(async () => {}),
    surgir: vi.fn(async () => {}), completarTexto: vi.fn()
  }
  const conversa = useConversaStore()
  const textos = () => conversa.turnos.map(({ texto }) => texto)
  const acabar = () => vi.waitFor(() => {
    if (conversa.fila.length || conversa.turnos.some(({ etapa }) => etapa !== 'pronto')) throw new Error('ainda respondendo')
  })
  return { conversa, textos, acabar, ...useConversa(tela) }
}

beforeEach(() => {
  setActivePinia(createPinia())
  useJanelasStore().definirArea({ largura: 1440, altura: 852 })
  responder.mockReset()
  responder.mockImplementation(async (texto) => dizer(`re: ${texto}`))
})

describe('fila', () => {
  it('uma resposta por vez, na ordem, com a mensagem digitada na tela na hora', async () => {
    const { conversa, enviar, textos, acabar } = montar()
    enviar('um'); enviar('dois'); enviar('três')
    expect(textos()).toEqual(['um', 'dois', 'três'])
    expect(conversa.turnos.map(({ etapa }) => etapa)).toEqual(['pensando', 'esperando', 'esperando'])
    await acabar()
    expect(responder.mock.calls.map(([texto]) => texto)).toEqual(['um', 'dois', 'três'])
    expect(conversa.turnos.map(({ desfecho }) => desfecho?.emTexto)).toEqual(['re: um', 're: dois', 're: três'])
  })
  it('frase do link só aparece na vez dela, e nunca depois do que foi digitado em seguida', async () => {
    const { enviar, receber, textos, acabar } = montar()
    receber(['a', 'b', 'c'])
    expect(textos()).toEqual(['a'])
    enviar('digitada')
    expect(textos()).toEqual(['a', 'b', 'c', 'digitada'])
    await acabar()
  })
  it.each([[undefined], [null], [7], [{}], [[]], [['', '  ', 3, null]]])('args.comandos = %j não envia nada', (pedidos) => {
    const { conversa, receber } = montar()
    receber(pedidos)
    expect([conversa.turnos.length, conversa.fila.length]).toEqual([0, 0])
  })
  it('fechar a janela descarta a resposta a caminho, sem executar a ação dela', async () => {
    const { conversa, enviar, encerrar } = montar()
    let entregar = (_resposta: Resposta) => {}
    responder.mockReturnValue(new Promise((pronto) => { entregar = pronto }))
    enviar('um'); enviar('dois')
    await vi.waitFor(() => expect(responder).toHaveBeenCalledTimes(1))
    encerrar()
    entregar(dizer('abri', [{ tipo: 'abrir', app: 'editor', rotulo: 'Abrir' }]))
    await new Promise((pronto) => setTimeout(pronto, 20))
    expect(responder).toHaveBeenCalledTimes(1)
    expect(conversa.turnos).toEqual([])
    expect(useJanelasStore().janelas).toEqual([])
  })
})

describe('contexto', () => {
  it('a memória devolvida volta na mensagem seguinte, com o histórico e o retrato do sistema', async () => {
    const { enviar, acabar } = montar()
    const memoria = memoriaDe(5)
    responder.mockResolvedValueOnce(dizer('na B2Fly', [], memoria))
    enviar('onde ele trabalhou?')
    await acabar()
    enviar('e antes?')
    await acabar()
    const [primeiro, segundo] = responder.mock.calls.map(([, contexto]) => contexto)
    expect(primeiro.memoria).toBeUndefined()
    expect(segundo.memoria).toBe(memoria)
    expect(segundo.historico).toEqual([{ de: 'visitante', texto: 'onde ele trabalhou?' }, { de: 'assistente', texto: 'na B2Fly' }])
    expect(segundo).toMatchObject({ janelas: [], tema: 'seilaColor' })
    expect(segundo.apps).toContain('vscode')
  })
  it('o histórico leva só as 6 últimas falas', async () => {
    const { enviar, acabar } = montar()
    for (const texto of ['1', '2', '3', '4', '5']) enviar(texto)
    await acabar()
    expect(responder.mock.calls.at(-1)?.[1].historico?.map(({ texto }) => texto)).toEqual(['2', 're: 2', '3', 're: 3', '4', 're: 4'])
  })
})

describe('com o cérebro de verdade', () => {
  beforeEach(() => { responder.mockImplementation(cerebro.responder) })

  it('guarda a resposta sem proxy: as chamadas ainda lembram a pergunta', async () => {
    const { conversa, enviar, acabar } = montar()
    enviar('ele sabe docker?')
    await acabar()
    const { resposta, fala } = conversa.turnos[0].desfecho!
    expect(isReactive(resposta) || isReactive(resposta.chamadas)).toBe(false)
    expect(cerebro.executar(resposta.chamadas, {}).fala).toEqual(fala)
    expect(cerebro.falaEmTexto(fala)).toMatch(/^Sim/)
  })
  it('repositórios: fica pensando até a lista chegar, e então a mostra', async () => {
    const { conversa, enviar, acabar } = montar()
    const github = useGithubStore()
    let chegar = () => {}
    github.buscarRepositorios = vi.fn(() => new Promise<void>((pronto) => {
      chegar = () => {
        github.estado = 'ok'
        github.itens = [{
          nome: 'repo-de-prova', descricao: 'x', linguagem: 'PHP', extensao: 'php', nomeArquivo: 'repo-de-prova.php',
          url: 'https://github.com/meunik/repo-de-prova', estrelas: 0, forks: 0, atualizadoEm: null, arquivado: false, fork: false
        }]
        pronto()
      }
    }))
    enviar('quais repositórios ele tem?')
    await new Promise((pronto) => setTimeout(pronto, 50))
    expect(github.buscarRepositorios).toHaveBeenCalledTimes(1)
    expect(conversa.turnos[0].etapa).toBe('pensando')
    chegar()
    await acabar()
    expect(conversa.turnos[0].desfecho?.emTexto).toContain('repo-de-prova')
  })
})

describe('ações', () => {
  it('executa e mostra o detalhe; nenhuma outra janela muda (CA-242)', async () => {
    const { conversa, enviar, acabar } = montar()
    const janelas = useJanelasStore()
    janelas.abrir('setup')
    const antes = JSON.stringify(janelas.janelas[0].geometria)
    responder.mockResolvedValue(dizer('Abri.', [{ tipo: 'abrir', app: 'vscode', rotulo: 'Abrir VSCode' }]))
    enviar('abre o vscode')
    await acabar()
    expect(conversa.turnos[0].desfecho?.feitas[0].resultado).toEqual({ ok: true, detalhe: 'Janela aberta' })
    expect(JSON.stringify(janelas.janelas[0].geometria)).toBe(antes)
  })
  it('ação que falha troca a fala', async () => {
    const { conversa, enviar, acabar } = montar()
    responder.mockResolvedValue(dizer('Fechei.', [{ tipo: 'fechar', alvo: 'vscode', rotulo: 'Fechar VSCode' }]))
    enviar('fecha')
    await acabar()
    expect(conversa.turnos[0].desfecho?.emTexto).toMatch(/^Não consegui fazer isso: .*não está aberto\.$/)
    expect(conversa.anuncio.texto).not.toContain('Fechei')
  })
})

describe('/limpar (CA-264)', () => {
  it('zera mensagens, histórico e memória, e anuncia a abertura', async () => {
    const { conversa, enviar, acabar } = montar()
    enviar('oi')
    await acabar()
    responder.mockResolvedValueOnce(dizer('', [LIMPAR], memoriaDe(9)))
    enviar('/limpar')
    await acabar()
    expect(conversa.turnos).toEqual([])
    expect(conversa.memoria).toBeUndefined()
    expect(conversa.historico(6)).toEqual([])
    expect(conversa.anuncio.texto).toContain('Bem-vindo')
  })
  it('o que esperava na fila continua, e o pedido junto com o limpar fica', async () => {
    const { enviar, textos, acabar } = montar()
    enviar('antiga')
    await acabar()
    responder.mockResolvedValueOnce(dizer('Limpei.', [LIMPAR]))
    enviar('limpa e diz oi'); enviar('depois')
    await acabar()
    expect(textos()).toEqual(['limpa e diz oi', 'depois'])
  })
})

describe('anúncio e corte', () => {
  it('cada resposta é anunciada uma vez, mesmo repetida', async () => {
    const { conversa, enviar, acabar } = montar()
    enviar('oi'); enviar('oi')
    await acabar()
    expect(conversa.anuncio).toEqual({ vez: 2, texto: 're: oi' })
    expect(conversa.enviadas).toEqual(['oi'])
  })
  it('corta em 600 com aviso, sem deixar meio emoji', async () => {
    const { conversa, receber, acabar } = montar()
    receber([`${'a'.repeat(599)}😀fim`])
    await acabar()
    expect(conversa.turnos[0].texto).toBe('a'.repeat(599))
    expect(useAvisosStore().avisos[0].texto).toContain('600')
    expect(aparar('  oi ')).toEqual({ texto: 'oi', cortou: false })
  })
})

it('nenhum nome de ferramenta no código da tela', () => {
  const fontes = Object.values(import.meta.glob<string>(
    ['/src/aplicacoes/marcos-code/**/*.{ts,vue}', '/src/stores/conversa.ts'],
    { query: '?raw', import: 'default', eager: true }
  )).join('\n')
  expect(fontes).toContain('montarContexto')
  expect(FERRAMENTAS.map(({ nome }) => nome).filter((nome) => new RegExp(`\\b${nome}\\b`).test(fontes))).toEqual([])
})
