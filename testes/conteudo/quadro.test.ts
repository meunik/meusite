import { effectScope, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import QuadroExterno from '@/componentes/conteudo/QuadroExterno.vue'
import { avisoDoQuadro, useQuadro } from '@/componentes/conteudo/useQuadro'
import { DADOS } from '@/dados'
import { desenhar } from './apoio'

const SITE = 'https://qr.marcospaulo.dev'

function montar(inicial = SITE) {
  const endereco = ref(inicial)
  const escopo = effectScope()
  const quadro = escopo.run(() => useQuadro(() => endereco.value))!
  return { endereco, escopo, ...quadro }
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('useQuadro', () => {
  it('carregou e o site responde: página à vista', async () => {
    const pedir = vi.fn(async () => new Response())
    vi.stubGlobal('fetch', pedir)
    const { estado, aoCarregar } = montar()
    expect(estado.value).toBe('carregando')
    await aoCarregar()
    expect(estado.value).toBe('carregada')
    expect(pedir).toHaveBeenCalledWith(SITE, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer' })
    vi.advanceTimersByTime(20_000)
    expect(estado.value).toBe('carregada')
  })

  it('carregou mas o pedido falha: dúvida, e dá para mostrar a página', async () => {
    vi.stubGlobal('fetch', async () => { throw new TypeError('x') })
    const { estado, aoCarregar, mostrar } = montar()
    await aoCarregar()
    expect(estado.value).toBe('duvida')
    mostrar()
    expect(estado.value).toBe('carregada')
  })

  it('demora 12 s: avisa, e aceita o load atrasado', async () => {
    vi.stubGlobal('fetch', async () => new Response())
    const { estado, aoCarregar } = montar()
    vi.advanceTimersByTime(12_000)
    expect(estado.value).toBe('demorando')
    await aoCarregar()
    expect(estado.value).toBe('carregada')
  })

  it('a resposta de uma tentativa anterior é descartada', async () => {
    let falhar = () => {}
    vi.stubGlobal('fetch', () => new Promise((_, rejeitar) => { falhar = () => rejeitar(new Error('x')) }))
    const { estado, tentativa, aoCarregar, carregar } = montar()
    const primeira = aoCarregar()
    const chave = tentativa.value
    carregar()
    expect(tentativa.value).not.toBe(chave)
    falhar()
    await primeira
    expect(estado.value).toBe('carregando')
  })

  it('a página fica coberta até a conferência responder, e o relógio vale também para ela', async () => {
    let responder = () => {}
    vi.stubGlobal('fetch', () => new Promise((resolver) => { responder = () => resolver(new Response()) }))
    const { estado, aoCarregar } = montar()
    const carga = aoCarregar()
    expect(estado.value).toBe('carregando')
    vi.advanceTimersByTime(12_000)
    expect(estado.value).toBe('demorando')
    responder()
    await carga
    expect(estado.value).toBe('carregada')
  })

  it('Fotos: recusado hoje vira dúvida; no dia em que o servidor liberar, aparece sem mudar nada', async () => {
    let liberado = false
    vi.stubGlobal('fetch', async () => { if (!liberado) throw new TypeError('x'); return new Response() })
    const { estado, aoCarregar, carregar } = montar(DADOS.fotos.url)
    await aoCarregar()
    expect(estado.value).toBe('duvida')
    liberado = true
    carregar()
    await aoCarregar()
    expect(estado.value).toBe('carregada')
  })

  it('trocar de endereço recomeça', async () => {
    const { estado, endereco } = montar()
    endereco.value = 'http://a.com'
    await nextTick()
    expect(estado.value).toBe('invalido')
  })

  it('fechar encerra o relógio', () => {
    const { estado, tentativa, escopo } = montar()
    const chave = tentativa.value
    escopo.stop()
    expect(tentativa.value).toBe(chave) // mexer nela aqui faria o componente de fora se redesenhar em laço
    vi.advanceTimersByTime(20_000)
    expect(estado.value).toBe('carregando')
  })

  it('os avisos dizem o site', () => {
    expect(avisoDoQuadro('duvida', 'QR')?.titulo).toBe('QR pode não ter carregado.')
    expect(avisoDoQuadro('carregada', 'QR')).toBeNull()
  })
})

describe('QuadroExterno', () => {
  it('põe no iframe só https, com sandbox e sem allow-top-navigation', async () => {
    const html = await desenhar(QuadroExterno, { titulo: 'QR', endereco: SITE })
    expect(html).toMatch(/<iframe[^>]* src="https:\/\/qr\.marcospaulo\.dev"/)
    expect(html).toContain('sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads allow-modals"')
    expect(html).toContain('referrerpolicy="no-referrer"')
  })

  it.each(['http://a.com', 'javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'data:text/html,<script>1</script>', '/relativo', '', ' java\nscript:x'])(
    'recusa %j com aviso', async (endereco) => {
      const html = await desenhar(QuadroExterno, { titulo: 'X', endereco })
      expect(html).not.toContain('<iframe')
      expect(html).toContain('não pode ser aberto dentro desta janela')
      if (!endereco.startsWith('http:')) expect(html).not.toContain('href=')
    })

  it('Fotos também é tentado, com a saída para outra aba à vista desde o começo', async () => {
    const html = await desenhar(QuadroExterno, { titulo: 'Fotos', endereco: DADOS.fotos.url })
    expect(html).toContain('<iframe')
    expect(html).toContain('Carregando Fotos')
    expect(html).toContain(`href="${DADOS.fotos.url}"`)
  })
})
