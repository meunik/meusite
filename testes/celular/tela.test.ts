import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { separar } from '@/componentes/celular/naTela'
import { ladoDoGesto } from '@/componentes/celular/useDeslizar'
import { useJanelasStore } from '@/stores/janelas'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

const app = (id: string, extra: Partial<DefinicaoApp> = {}) => ({ id, titulo: id, ...extra }) as DefinicaoApp
const fixo = { fixoNaBarra: true }
const apps = [app('a', fixo), app('b'), app('c', fixo), app('d', fixo), app('parte', { dentroDe: 'a' }), app('escondida', { naArea: false })]
const nada = { ordemDaBarra: [], ordemDosIcones: [], fixacaoTrocada: [] }
const ids = ({ dock, grade }: ReturnType<typeof separar>) => [dock, grade].map((lista) => lista.map(({ id }) => id).join())

describe('tela inicial', () => {
  it('os fixos que cabem vão para a dock e o resto para a grade, sem repetir', () => {
    expect(ids(separar(apps, nada, 5))).toEqual(['a,c,d', 'b,parte'])
    expect(ids(separar(apps, nada, 2))).toEqual(['a,c', 'b,d,parte'])
  })

  it('segue as ordens guardadas e o que foi desafixado', () => {
    expect(ids(separar(apps, { ordemDaBarra: ['d', 'a'], ordemDosIcones: ['parte', 'c'], fixacaoTrocada: ['c'] }, 5))).toEqual(['d,a', 'parte,c,b'])
  })
})

describe('gesto de deslizar', () => {
  it.each([[0, -60, 'cima'], [10, 60, 'baixo'], [-60, 20, 'esquerda'], [60, -20, 'direita'], [30, 30, null], [0, 0, null]])('%i, %i: %s', (dx, dy, lado) => {
    expect(ladoDoGesto(dx, dy)).toBe(lado)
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
