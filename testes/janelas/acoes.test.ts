import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { executarAcao } from '@/sistema/acoes'
import { useAvisosStore } from '@/stores/avisos'
import { useJanelasStore } from '@/stores/janelas'
import type { Acao } from '@/tipos/cerebro'

const ehCelular = ref(false)
vi.mock('@/sistema/registro', () => import('./registroDeProva'))
vi.mock('@/composables/useAmbiente', () => ({ definirPeleDeCelular: () => {}, useAmbiente: () => ({ ehCelular, movimento: ref('normal'), duracao: () => 0 }) }))

/** O que vem da conversa pode não ser uma `Acao` bem formada: o executor tem de aguentar. */
const agir = (acao: object) => executarAcao({ rotulo: 'x', ...acao } as Acao)
const certo = (detalhe: string) => ({ ok: true, detalhe })
const errado = (detalhe: string) => ({ ok: false, detalhe })

beforeEach(() => {
  setActivePinia(createPinia())
  ehCelular.value = false
  useJanelasStore().definirArea({ largura: 1440, altura: 852 })
})

describe('tabela de ações (fase 1, 6.5)', () => {
  it('abrir', () => {
    expect(agir({ tipo: 'abrir', app: 'editor', args: { arquivo: 'a' } })).toEqual(certo('Janela aberta'))
    expect(useJanelasStore().janelas[0].args).toEqual({ arquivo: 'a' })
    expect(agir({ tipo: 'abrir', app: 'vscode' })).toEqual(certo('Janela trazida para a frente'))
    expect(agir({ tipo: 'abrir', app: 'x' })).toEqual(errado('O app "x" não está disponível'))
    expect(useAvisosStore().avisos).toHaveLength(0)
  })
  it('abrir uma que está com erro na tela', () => {
    agir({ tipo: 'abrir', app: 'setup' })
    useJanelasStore().definirFalha('j1', true)
    expect(agir({ tipo: 'abrir', app: 'setup' })).toEqual(errado('O app "Meu Setup" abriu com erro'))
  })
  it.each([
    ['minimizar', 'Janela minimizada'], ['maximizar', 'Janela maximizada'],
    ['restaurar', 'Janela restaurada'], ['fechar', 'Janela fechada']
  ])('%s', (tipo, detalhe) => {
    agir({ tipo: 'abrir', app: 'setup' })
    expect(agir({ tipo, alvo: 'setup' })).toEqual(certo(detalhe))
    expect(agir({ tipo, alvo: 'editor' })).toEqual(errado('VSCode não está aberto'))
    expect(agir({ tipo, alvo: 'xis' })).toEqual(errado('xis não está aberto'))
    expect(agir({ tipo })).toEqual(errado('Esse app não está aberto'))
  })
  it('todas, com exceção e no singular', () => {
    for (const app of ['marcos-code', 'vscode', 'setup', 'fotos']) agir({ tipo: 'abrir', app })
    agir({ tipo: 'minimizar', alvo: 'fotos' })
    expect(agir({ tipo: 'minimizar', alvo: 'todas', exceto: 'marcos-code' })).toEqual(certo('2 janelas minimizadas'))
    expect(agir({ tipo: 'minimizar', alvo: 'todas', exceto: 'chat' })).toEqual(errado('Não há outra janela aberta'))
    expect(agir({ tipo: 'fechar', alvo: 'todas', exceto: 'marcos-code' })).toEqual(certo('3 janelas fechadas'))
    expect(agir({ tipo: 'fechar', alvo: 'todas' })).toEqual(certo('1 janela fechada'))
    expect(agir({ tipo: 'fechar', alvo: 'todas' })).toEqual(errado('Não há outra janela aberta'))
    expect(agir({ tipo: 'maximizar', alvo: 'todas' })).toEqual(errado('Só dá para fechar ou minimizar todas as janelas'))
    expect(agir({ tipo: 'restaurar', alvo: 'todas' })).toEqual(errado('Só dá para fechar ou minimizar todas as janelas'))
  })
  it('restaurar no celular só vale para a minimizada', () => {
    ehCelular.value = true
    agir({ tipo: 'abrir', app: 'setup' })
    expect(agir({ tipo: 'restaurar', alvo: 'setup' })).toEqual(errado('Nesta tela as janelas ficam sempre maximizadas'))
    agir({ tipo: 'minimizar', alvo: 'setup' })
    expect(agir({ tipo: 'restaurar', alvo: 'setup' })).toEqual(certo('Janela restaurada'))
  })
  it('tema, fundo e papel de parede', () => {
    expect(agir({ tipo: 'tema', id: 'light' })).toEqual(certo('Tema: Light'))
    expect(agir({ tipo: 'tema', id: 'x' })).toEqual(errado('O tema "x" não existe'))
    expect(agir({ tipo: 'fundo', id: 'liquidGlass' })).toEqual(certo('Fundo: Liquid Glass'))
    expect(agir({ tipo: 'fundo', id: 'x' })).toEqual(errado('O fundo "x" não existe'))
    expect(agir({ tipo: 'papel', id: 'ondas' })).toEqual(certo('Papel de parede: Ondas'))
    expect(agir({ tipo: 'papel', id: 'x' })).toEqual(errado('O papel de parede "x" não existe'))
  })
  it('qualquer outro tipo', () => {
    expect(agir({ tipo: 'limpar' })).toEqual(errado('Ação desconhecida: limpar'))
    expect(agir({ tipo: 'constructor' })).toEqual(errado('Ação desconhecida: constructor'))
    expect(executarAcao(undefined as unknown as Acao)).toEqual(errado('Ação desconhecida: undefined'))
  })
})
