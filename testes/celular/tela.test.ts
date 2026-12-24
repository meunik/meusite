import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { agrupar } from '@/componentes/celular/grupos'
import { itensDaTela, separar } from '@/componentes/celular/naTela'
import { modoDoGesto } from '@/componentes/celular/useGestosDoInicio'
import { ladoDoGesto } from '@/componentes/celular/usePuxada'
import { peles } from '@/sistema/peles'
import { useJanelasStore } from '@/stores/janelas'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

const app = (id: string, extra: Partial<DefinicaoApp> = {}) => ({ id, titulo: id, ...extra }) as DefinicaoApp
const fixo = { fixoNaBarra: true }
const apps = [app('a', fixo), app('b'), app('c', fixo), app('d', fixo), app('parte', { dentroDe: 'a' }), app('escondida', { naArea: false })]
const nada = { ordemDaBarra: [], ordemDosIcones: [], fixacaoTrocada: [] }
const ids = ({ dock, grade }: ReturnType<typeof separar>) => [dock, grade].map((lista) => lista.map(({ id }) => id).join())

describe('tela inicial', () => {
  it('quatro fixos vão para a dock e o resto para a grade, sem repetir', () => {
    const muitos = [...apps, app('e', fixo), app('f', fixo)]
    expect(ids(separar(muitos, nada))).toEqual(['a,c,d,e', 'b,parte,escondida,f'])
  })

  it('segue as ordens guardadas e o que foi desafixado', () => {
    expect(ids(separar(apps, { ordemDaBarra: ['d', 'a'], ordemDosIcones: ['parte', 'c'], fixacaoTrocada: ['c'] }))).toEqual(['d,a', 'parte,c,b,escondida'])
  })
})

describe('aplicativos do celular', () => {
  it('as aplicações do JSON e as redes também têm ícone, e só as redes abrem fora', () => {
    const todos = itensDaTela.map(({ id }) => id)
    expect(todos).toEqual(expect.arrayContaining(['salemdeck', 'fileshare', 'qr', 'yd', 'rede-github', 'rede-linkedin', 'rede-instagram', 'rede-email']))
    expect(itensDaTela.filter(({ endereco }) => endereco).every(({ id }) => id.startsWith('rede-'))).toBe(true)
  })

  it('a Biblioteca põe cada um em um grupo só', () => {
    const agrupados = agrupar(itensDaTela).flatMap(({ itens }) => itens.map(({ id }) => id))
    expect([...agrupados].sort()).toEqual(itensDaTela.map(({ id }) => id).sort())
  })
})

describe('gestos da tela inicial', () => {
  it.each([[0, -60, 'cima'], [10, 60, 'baixo'], [-60, 20, 'esquerda'], [60, -20, 'direita']])('%i, %i: %s', (dx, dy, lado) => {
    expect(ladoDoGesto(dx, dy)).toBe(lado)
  })

  it('Android: gaveta para cima e bloqueio para baixo, de qualquer altura', () => {
    const forma = peles.android.celular!
    expect([modoDoGesto('cima', forma, true, false), modoDoGesto('baixo', forma, true, false), modoDoGesto('baixo', forma, false, false)]).toEqual(['gaveta', 'bloqueio', 'bloqueio'])
  })

  it('iPhone: bloqueio de cima, busca do meio, e nada para cima', () => {
    const forma = peles.ios.celular!
    expect([modoDoGesto('cima', forma, true, false), modoDoGesto('baixo', forma, true, false), modoDoGesto('baixo', forma, false, false)]).toEqual([null, 'bloqueio', 'busca'])
  })

  it('de lado quem anda é a rolagem do navegador; o mouse precisa de ajuda', () => {
    expect([modoDoGesto('esquerda', peles.android.celular!, true, false), modoDoGesto('esquerda', peles.android.celular!, true, true)]).toEqual([null, 'telas'])
  })
})

describe('um aplicativo por vez', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it('voltar passa pela página de dentro antes de fechar', () => {
    const janelas = useJanelasStore()
    const { id } = janelas.abrir('curriculo')!
    const voltarDaPagina = vi.fn(() => janelas.definirInterna(id, undefined))
    janelas.definirInterna(id, { titulo: 'Página', voltar: voltarDaPagina })
    janelas.voltar(id)
    expect([voltarDaPagina.mock.calls.length, janelas.ativa?.id]).toEqual([1, id])
    janelas.voltar(id)
    expect(janelas.ativa).toBeNull()
  })

  it('página de dentro sem volta própria: fecha direto', () => {
    const janelas = useJanelasStore()
    const { id } = janelas.abrir('curriculo')!
    janelas.definirInterna(id, { titulo: 'Página' })
    janelas.voltar(id)
    expect(janelas.ativa).toBeNull()
  })

  it('ir para o início guarda todos abertos', () => {
    const janelas = useJanelasStore()
    janelas.abrir('curriculo')
    janelas.abrir('vscode')
    janelas.irParaInicio()
    expect([janelas.ativa, janelas.retratos.map(({ estado }) => estado)]).toEqual([null, ['minimizada', 'minimizada']])
  })
})
