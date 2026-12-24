import { describe, expect, it } from 'vitest'
import { daBarra } from '@/componentes/sistema/listas'
import { peles } from '@/sistema/peles'
import { acharApp, aplicacoes } from '@/sistema/registro'

/** O registro de verdade, com as aplicações que existem: cada uma foi escrita numa tarefa, e só juntas dá para conferir. */
describe('registro das aplicações', () => {
  it('a barra começa com os cinco aplicativos fixos, na ordem, mesmo sem nada aberto', () => {
    expect(daBarra(aplicacoes, []).map(({ id }) => id)).toEqual(['marcos-code', 'vscode', 'curriculo', 'fotos', 'configuracoes'])
  })

  it('Meu Setup e Aplicações moram em Configurações, e continuam com ícone na área de trabalho', () => {
    const partes = aplicacoes.filter(({ dentroDe }) => dentroDe)
    expect(partes.map(({ id, dentroDe }) => [id, dentroDe])).toEqual([['setup', 'configuracoes'], ['aplicacoes', 'configuracoes']])
    expect(partes.every(({ naArea }) => naArea !== false)).toBe(true)
  })

  it('o botão de menu não repete o símbolo de nenhum aplicativo, nem a marca', () => {
    const usados = ['app:marca', ...aplicacoes.map(({ icone }) => icone)]
    expect(Object.values(peles).filter(({ botaoDeMenu }) => usados.includes(botaoDeMenu.icone))).toEqual([])
  })

  it('id, título, ordem e apelido não se repetem', () => {
    for (const campo of ['id', 'titulo', 'ordem'] as const) {
      const valores = aplicacoes.map((app) => app[campo])
      expect(new Set(valores).size, campo).toBe(valores.length)
    }
    const nomes = aplicacoes.flatMap(({ id, apelidos = [] }) => [id, ...apelidos])
    expect(new Set(nomes).size).toBe(nomes.length)
  })

  it('todo id e todo apelido abrem a aplicação certa', () => {
    for (const { id, apelidos = [] } of aplicacoes) for (const nome of [id, ...apelidos]) expect(acharApp(nome)?.id).toBe(id)
  })

  it('a janela nasce maior ou igual ao mínimo dela', () => {
    for (const app of aplicacoes) {
      expect(app.largura, app.id).toBeGreaterThanOrEqual(app.larguraMinima)
      expect(app.altura, app.id).toBeGreaterThanOrEqual(app.alturaMinima)
    }
  })
})
