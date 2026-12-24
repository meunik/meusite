import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { useAvisosStore } from '@/stores/avisos'
import { useJanelasStore } from '@/stores/janelas'

const ehCelular = ref(false)
vi.mock('@/sistema/registro', () => import('./registroDeProva'))
vi.mock('@/composables/useAmbiente', () => ({ definirPeleDeCelular: () => {}, useAmbiente: () => ({ ehCelular, movimento: ref('normal'), duracao: () => 0 }) }))

const SEIS = ['marcos-code', 'vscode', 'curriculo', 'setup', 'fotos', 'aplicacoes']
let store: ReturnType<typeof useJanelasStore>
const app = (id: string) => store.janelas.find((janela) => janela.app === id)
const ordem = () => store.retratos.map((janela) => janela.app)

beforeEach(() => {
  setActivePinia(createPinia())
  ehCelular.value = false
  store = useJanelasStore()
  store.definirArea({ largura: 1440, altura: 852 })
})

describe('abrir', () => {
  it('não muda geometria nem estado de nenhuma outra (CA-242)', () => {
    const foto = () => JSON.stringify(store.janelas.map(({ id, geometria, minimizada, maximizada }) => ({ id, geometria, minimizada, maximizada })))
    SEIS.forEach((id, n) => {
      const antes = foto()
      store.abrir(id)
      expect(foto().startsWith(antes.slice(0, -1))).toBe(true)
      if (n === 1) store.maximizar('vscode')
      if (n === 2) store.minimizar('curriculo')
    })
    expect(store.janelas).toHaveLength(6)
    expect(store.ativa?.app).toBe('aplicacoes')
  })
  it('a que já existe troca os args, restaura e vem para a frente', () => {
    const args = { secao: 'projetos' }
    const primeira = store.abrir('vscode', args)
    const argsDaPrimeira = primeira?.args
    store.abrir('setup')
    store.minimizar('vscode')
    expect(store.abrir('editor', args)?.id).toBe(primeira?.id)
    expect(store.janelas).toHaveLength(2)
    expect(app('vscode')).toMatchObject({ minimizada: false, args })
    expect(app('vscode')?.args).not.toBe(argsDaPrimeira)
    expect(store.ativa?.app).toBe('vscode')
  })
  it('a que mora em outra abre na janela dela, na página certa, e só é achada enquanto está à mostra', () => {
    const janela = store.abrir('parte', { destaque: 'x' })
    expect(janela).toMatchObject({ app: 'configuracoes', parte: 'parte', args: { destaque: 'x', aba: 'parte' } })
    expect(store.abrir('configuracoes')?.id).toBe(janela?.id)
    expect(store.janelas).toHaveLength(1)
    expect(store.achar('parte')?.id).toBe(janela?.id)
    store.definirParte(janela?.id ?? '', undefined)
    expect(store.achar('parte')).toBeNull()
    expect(store.achar('configuracoes')?.id).toBe(janela?.id)
  })
  it('aplicação que não existe devolve null e avisa, fora quando silencioso', () => {
    expect(store.abrir('nada', undefined, { silencioso: true })).toBeNull()
    expect(useAvisosStore().avisos).toHaveLength(0)
    expect(store.abrir('__proto__')).toBeNull()
    expect(useAvisosStore().avisos[0]).toMatchObject({ texto: 'O app "__proto__" não está disponível', tipo: 'aviso' })
  })
  it('a que está fechando volta, sem nascer outra', () => {
    const id = store.abrir('setup')?.id
    store.fechar('setup')
    expect(store.abrir('setup')?.id).toBe(id)
    store.concluirFase(id ?? '')
    expect(store.janelas).toHaveLength(1)
    expect(app('setup')?.fase).toBe('parada')
  })
  it('aberta antes de a área ser medida ganha lugar na primeira medida', () => {
    setActivePinia(createPinia())
    store = useJanelasStore()
    store.abrir('setup')
    store.definirArea({ largura: 1440, altura: 852 })
    expect(app('setup')?.geometria).toEqual({ x: 290, y: 146, largura: 860, altura: 560 })
  })
})

describe('janela nova num canto (rodada 2)', () => {
  const lugar = (id: string) => app(id)!.geometria
  const direita = (id: string) => lugar(id).x + lugar(id).largura

  it('foge da que está em foco e continua do mesmo canto', () => {
    store.abrir('marcos-code')
    const doChat = { ...lugar('marcos-code') }
    ;['setup', 'vscode', 'fotos', 'aplicacoes'].forEach((id) => store.abrir(id))
    expect(['setup', 'vscode', 'fotos', 'aplicacoes'].map((id) => [direita(id), lugar(id).y])).toEqual([[1424, 16], [1392, 48], [1360, 80], [1328, 112]])
    expect(lugar('marcos-code')).toEqual(doChat)
  })
  it('voltar ao chat entre uma e outra não empilha no mesmo ponto', () => {
    store.abrir('marcos-code')
    store.abrir('setup')
    store.focar('marcos-code')
    store.abrir('fotos')
    expect([direita('fotos'), lugar('fotos').y]).toEqual([1392, 48])
  })
  it('a que o visitante arrastou deixa de mandar na cascata', () => {
    store.abrir('marcos-code')
    store.abrir('setup')
    store.definirGeometria('j2', { x: 560, y: 16, largura: 860, altura: 560 })
    store.abrir('aplicacoes')
    expect(lugar('aplicacoes').x).toBe(112)
  })
  it('nada em foco, ou área estreita: a cascata de sempre', () => {
    store.abrir('marcos-code')
    store.minimizar('marcos-code')
    store.abrir('setup')
    expect(lugar('setup')).toMatchObject({ x: 112, y: 16 })
    store.definirArea({ largura: 1024, altura: 720 })
    store.abrir('fotos')
    expect(lugar('fotos')).toMatchObject({ x: 144, y: 48 })
  })
})

describe('ordem e estados', () => {
  beforeEach(() => { ['marcos-code', 'vscode', 'setup'].forEach((id) => store.abrir(id)) })

  it('a lista fica na ordem de abertura; os retratos, do fundo para a frente', () => {
    store.focar('chat')
    expect(store.janelas.map((janela) => janela.app)).toEqual(['marcos-code', 'vscode', 'setup'])
    expect(ordem()).toEqual(['vscode', 'setup', 'marcos-code'])
    expect(store.retratos.at(-1)).toEqual({ id: 'j1', app: 'marcos-code', titulo: 'Marcos Code', estado: 'normal', ativa: true })
  })
  it('minimizada não é ativa; volta maximizada se estava', () => {
    store.maximizar('setup')
    store.minimizar('setup')
    expect(store.ativa?.app).toBe('vscode')
    expect(store.retratos.at(-1)?.estado).toBe('minimizada')
    store.restaurar('setup')
    expect(store.retratos.at(-1)?.estado).toBe('maximizada')
    const { geometria } = app('setup')!
    store.restaurar('setup')
    expect(store.retratos.at(-1)?.estado).toBe('normal')
    expect(app('setup')?.geometria).toEqual(geometria)
  })
  it('fechando já não conta; só sai da lista ao concluir', () => {
    expect(store.fechar('setup')).toBe(true)
    expect(ordem()).toEqual(['marcos-code', 'vscode'])
    expect(store.janelas).toHaveLength(3)
    expect(store.fechar('setup')).toBe(false)
    store.concluirFase('j3')
    expect(store.janelas).toHaveLength(2)
  })
  it('item da barra: fechada abre, ativa minimiza, outra foca, minimizada restaura', () => {
    store.acionarNaBarra('fotos')
    expect(store.ativa?.app).toBe('fotos')
    store.acionarNaBarra('fotos')
    expect(app('fotos')?.minimizada).toBe(true)
    store.acionarNaBarra('vscode')
    expect(store.ativa?.app).toBe('vscode')
    store.acionarNaBarra('fotos')
    expect(app('fotos')?.minimizada).toBe(false)
    expect(store.ativa?.app).toBe('fotos')
  })
  it('pede o foco para quem fica na frente', () => {
    store.fechar('setup')
    expect(store.pedidoDeFoco).toEqual({ para: 'j2', saindo: 'setup' })
    store.minimizar('vscode')
    store.minimizar('marcos-code')
    expect(store.pedidoDeFoco).toEqual({ para: null, saindo: 'marcos-code' })
  })
  it('argumento errado devolve false, sem lançar', () => {
    for (const metodo of ['fechar', 'minimizar', 'maximizar', 'restaurar', 'alternarMaximizada', 'focar'] as const) {
      expect(store[metodo]('nada')).toBe(false)
      expect(store[metodo]('constructor')).toBe(false)
    }
    store.concluirFase('nada')
    store.definirTitulo('nada', 'x')
  })
  it('título vazio volta ao da aplicação', () => {
    store.definirTitulo('j2', 'arquivo.md')
    expect(app('vscode')?.titulo).toBe('arquivo.md')
    store.definirTitulo('j2', '  ')
    expect(app('vscode')?.titulo).toBe('VSCode')
  })
  it('página que encolhe não perde a posição escolhida', () => {
    store.definirGeometria('j3', { x: 560, y: 280, largura: 860, altura: 560 })
    store.definirArea({ largura: 1000, altura: 700 })
    expect(store.naTela(app('setup')!)).toEqual({ x: 140, y: 140, largura: 860, altura: 560 })
    store.definirArea({ largura: 1440, altura: 852 })
    expect(store.naTela(app('setup')!)).toEqual({ x: 560, y: 280, largura: 860, altura: 560 })
  })
  it('no celular toda janela é maximizada, sem marcar', () => {
    ehCelular.value = true
    expect(store.retratos.map((janela) => janela.estado)).toEqual(['maximizada', 'maximizada', 'maximizada'])
    store.maximizar('setup')
    expect(store.alternarMaximizada('setup')).toBe(false)
    expect(app('setup')?.maximizada).toBe(false)
  })
})
