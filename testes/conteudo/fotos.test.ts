import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { porAno } from '@/componentes/fotos/porAno'
import { useFotosStore } from '@/stores/fotos'

const ALBUM = { titulo: 'Fotos', descricao: '', fotos: [{ id: 'a', proporcao: 1.5 }] }

beforeEach(() => { setActivePinia(createPinia()) })
afterEach(() => { vi.unstubAllGlobals() })

it('a janela e a aba do VSCode dividem a mesma busca', async () => {
  const buscar = vi.fn(async () => Response.json(ALBUM))
  vi.stubGlobal('fetch', buscar)
  const fotos = useFotosStore()
  await Promise.all([fotos.buscar(), fotos.buscar()])
  await fotos.buscar()
  expect(buscar).toHaveBeenCalledOnce()
  expect([fotos.estado, fotos.album]).toEqual(['ok', ALBUM])
})

it.each([
  ['servidor fora', () => Response.json({ erro: 'x' }, { status: 502 })],
  ['resposta estranha', () => Response.json({ fotos: [{ id: 1 }] })],
  ['página no lugar dos dados', () => new Response('<!doctype html>')]
])('%s vira erro, e tentar de novo funciona', async (_, ruim) => {
  const buscar = vi.fn(async () => Response.json(ALBUM)).mockImplementationOnce(async () => ruim())
  vi.stubGlobal('fetch', buscar)
  const fotos = useFotosStore()
  await fotos.buscar()
  expect(fotos.estado).toBe('erro')
  await fotos.buscar()
  expect(fotos.estado).toBe('ok')
})

it('por ano, sem perder o número de cada foto; sem data ou corrido, um grupo só', () => {
  const fotos = [2025, 2023, 2023, 2019].map((ano, i) => ({ id: String(i), proporcao: 1, ano }))
  expect(porAno(fotos, true).map(({ nome, itens }) => [nome, itens.map(({ indice }) => indice)])).toEqual([['2025', [0]], ['2023', [1, 2]], ['2019', [3]]])
  expect(porAno(fotos, false)).toHaveLength(1)
  expect(porAno([{ id: 'x', proporcao: 1 }], true)[0].nome).toBe('')
})
