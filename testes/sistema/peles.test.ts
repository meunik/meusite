import { describe, expect, it } from 'vitest'
import { detectarPele, ehPele, peles } from '@/sistema/peles'

const semToque = 0
const comToque = 5

describe('detectarPele', () => {
  it.each([
    ['Windows, Chrome', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', semToque, 'windows'],
    ['Windows, Firefox', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0', semToque, 'windows'],
    ['Windows com tela de toque', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0', 10, 'windows'],
    ['macOS, Safari', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15', semToque, 'macos'],
    ['macOS, Firefox', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:146.0) Gecko/20100101 Firefox/146.0', semToque, 'macos'],
    ['Ubuntu, Firefox', 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0', semToque, 'linux'],
    ['Linux, Chrome', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', semToque, 'linux'],
    ['Android', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', comToque, 'android'],
    ['Android, Firefox', 'Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0', comToque, 'android'],
    ['Android de tablet', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', comToque, 'linux'],
    ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1', comToque, 'ios'],
    ['iPhone, Chrome', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.0.0 Mobile/15E148 Safari/604.1', comToque, 'ios'],
    ['iPad que se diz Macintosh', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15', comToque, 'macos'],
    ['iPad antigo', 'Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1', comToque, 'macos'],
    ['ChromeOS', 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', semToque, 'linux'],
    ['vazio', '', semToque, 'windows'],
    ['desconhecido', 'Mozilla/5.0 (PlayStation 5) AppleWebKit/605.1.15', semToque, 'windows']
  ])('%s', (_nome, userAgent, maxTouchPoints, esperada) => {
    expect(detectarPele({ userAgent, maxTouchPoints })).toBe(esperada)
  })

  it.each([
    ['Windows', 'windows'], ['macOS', 'macos'], ['Linux', 'linux'], ['Android', 'linux'], ['Chrome OS', 'linux'], ['Chromium OS', 'linux'], ['iOS', 'ios']
  ])('a plataforma "%s" ganha do user agent', (plataforma, esperada) => {
    const userAgent = esperada === 'windows' ? 'Macintosh' : 'Windows NT 10.0'
    expect(detectarPele({ userAgent, plataforma, maxTouchPoints: semToque })).toBe(esperada)
  })

  it('o Android diz se é celular ou tablet, e isso ganha do user agent', () => {
    const android = (movel: boolean, userAgent: string) => detectarPele({ userAgent, plataforma: 'Android', movel, maxTouchPoints: comToque })
    expect([android(true, 'Android 10; K'), android(false, 'Android 10; K Mobile')]).toEqual(['android', 'linux'])
  })

  it('sem plataforma, o `movel` do navegador não conta: vale o texto', () => {
    expect(detectarPele({ userAgent: 'Linux; Android 10; K Mobile', plataforma: '', movel: false, maxTouchPoints: comToque })).toBe('android')
  })

  it.each(['', 'Unknown'])('plataforma "%s" não decide: vale o user agent', (plataforma) => {
    expect(detectarPele({ userAgent: 'X11; Linux x86_64', plataforma, maxTouchPoints: semToque })).toBe('linux')
  })
})

describe('peles', () => {
  it('as três de computador diferem em cada ponto do CA-250', () => {
    const lista = Object.values(peles).filter(({ celular }) => !celular)
    const distintas = (ler: (pele: (typeof lista)[number]) => unknown) => new Set(lista.map((pele) => JSON.stringify(ler(pele)))).size
    expect(distintas((pele) => [pele.barra.lado, pele.barra.formato])).toBe(3)
    expect(distintas((pele) => pele.barra.indicador)).toBe(3)
    expect(distintas((pele) => pele.janela.formato)).toBe(3)
    expect(distintas((pele) => pele.menu)).toBe(3)
    expect(distintas((pele) => pele.bloqueio)).toBe(3)
    expect(distintas((pele) => pele.avisos)).toBe(3)
  })

  it('as duas de celular diferem em tudo o que é delas', () => {
    const { android, ios } = peles
    const campos = Object.keys(android.celular ?? {}) as (keyof NonNullable<typeof android.celular>)[]
    expect(campos).toHaveLength(7)
    expect(campos.filter((campo) => JSON.stringify(android.celular?.[campo]) === JSON.stringify(ios.celular?.[campo]))).toEqual([])
    expect(android.bloqueio).not.toEqual(ios.bloqueio)
    expect([android.fundo, ios.fundo]).toEqual(['fosco', 'liquidGlass'])
  })

  it('só os cinco ids valem', () => {
    expect(['windows', 'macos', 'linux', 'android', 'ios'].every(ehPele)).toBe(true)
    expect(['xyz', 'toString', '__proto__', '', null, 3].some(ehPele)).toBe(false)
  })
})
