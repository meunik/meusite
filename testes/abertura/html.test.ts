import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { describe, expect, it, vi } from 'vitest'
import { abrirCortina, aoSairDaAbertura, fecharCortina } from '@/abertura/saida'
import { papeis } from '@/sistema/papeis'
import { temas } from '@/sistema/temas'
import { porAbertura } from '../../ferramentas/plugin-abertura'
import { lerEstilo } from '../estilos/cores'

const html = porAbertura(readFileSync('index.html', 'utf8'))

describe('a abertura dentro do index.html', () => {
  it('leva o desenho, o estilo, todos os temas e todos os papéis de parede, sem pedir nada à rede', () => {
    expect(html).not.toMatch(/<!--(?:abertura|personagem)|__TEMAS__|__PAPEIS__|@import|url\((?!"data:|%23)/)
    expect(html).toContain('class="pb-pulo"')
    for (const { id } of temas) {
      const destaque = /--destaque:\s*([^;]+);/.exec(lerEstilo(`temas/${id}.css`))?.[1]
      expect(html).toContain(`html[data-tema="${id}"] #abertura{`)
      expect(html).toContain(`--destaque:${destaque}}`)
      expect(html).toContain(`"${id}"`)
    }
    for (const { id } of papeis) {
      expect(html).toContain(`"${id}"`)
      if (id !== 'liso') expect(html).toContain(`.papel[data-papel="${id}"]{`)
    }
  })

  it('continua leve: cabe nos primeiros pacotes da rede', () => {
    expect(gzipSync(html).length).toBeLessThan(14_000)
  })
})

describe('quem espera a abertura sair', () => {
  it('sem abertura na frente roda na hora; com ela, só quando sai, uma vez', () => {
    const aviso = vi.fn()
    aoSairDaAbertura(aviso)
    expect(aviso).toHaveBeenCalledTimes(1)
    abrirCortina()
    aoSairDaAbertura(aviso)
    expect(aviso).toHaveBeenCalledTimes(1)
    fecharCortina()
    fecharCortina()
    expect(aviso).toHaveBeenCalledTimes(2)
  })
})
