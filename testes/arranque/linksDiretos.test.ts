import { describe, expect, it } from 'vitest'
import { avisosDosLimites, lerParametros } from '@/arranque/linksDiretos'

describe('lerParametros', () => {
  it('sem nada, tudo no padrão', () => {
    expect(lerParametros('')).toEqual({
      abrir: [], args: {}, comandos: [], tema: undefined, fundo: undefined, papel: undefined, so: undefined,
      maximizar: false, semChat: false, rapido: false, semBloqueio: false, githubFalha: false
    })
  })

  it('lê todos os parâmetros da fase 1', () => {
    const lido = lerParametros('?abrir=vscode, Setup,,&vscode.arquivo=Profissional/Curriculo.md&cmd=/contato&cmd=%20&cmd=e o monitor?&tema=light&fundo=liquidGlass&papel=ondas&max=1&semchat=1&rapido=1&github=falha')
    expect(lido.abrir).toEqual(['vscode', 'setup'])
    expect({ ...lido.args.vscode }).toEqual({ arquivo: 'Profissional/Curriculo.md' })
    expect(lido.comandos).toEqual(['/contato', 'e o monitor?'])
    expect(lido).toMatchObject({ tema: 'light', fundo: 'liquidGlass', papel: 'ondas', maximizar: true, semChat: true, rapido: true, githubFalha: true })
  })

  it.each(['windows', 'macos', 'linux', 'android', 'ios'])('so=%s', (so) => expect(lerParametros(`so=${so}`).so).toBe(so))

  it('bloqueio só é pulado com 0', () => {
    expect(lerParametros('bloqueio=0').semBloqueio).toBe(true)
    expect(lerParametros('bloqueio=1').semBloqueio).toBe(false)
    expect(lerParametros('bloqueio').semBloqueio).toBe(false)
  })

  it('valor desconhecido é ignorado', () => {
    for (const valor of ['xyz', '__proto__', 'constructor', 'toString', '']) {
      expect(lerParametros(`so=${valor}&tema=${valor}&fundo=${valor}&papel=${valor}&max=${valor}`)).toMatchObject({
        so: undefined, tema: undefined, fundo: undefined, papel: undefined, maximizar: false
      })
    }
  })

  it('no máximo 10 frases de 600 caracteres, com aviso do que ficou de fora', () => {
    const doze = Array.from({ length: 12 }, (_, i) => `cmd=${i === 2 ? 'x'.repeat(700) : `frase ${i}`}`).join('&')
    const { comandos } = lerParametros(doze)
    expect(comandos).toHaveLength(10)
    expect(comandos[2]).toHaveLength(600)
    expect(comandos[9]).toBe('frase 9')
    expect(avisosDosLimites(doze)).toEqual([
      'O link trazia 12 mensagens. Só as 10 primeiras foram enviadas.',
      'Uma mensagem do link passava de 600 caracteres e foi cortada.'
    ])
    expect(avisosDosLimites('cmd=oi')).toEqual([])
  })

  it('nome de protótipo é um texto como outro: não polui nada', () => {
    const { abrir, args } = lerParametros('abrir=__proto__,constructor&__proto__.x=1&constructor.prototype=2&vscode.__proto__=3&.y=1&z.=1')
    expect(abrir).toEqual(['__proto__', 'constructor'])
    expect(Object.getPrototypeOf(args)).toBeNull()
    expect(Object.keys(args).sort()).toEqual(['__proto__', 'constructor', 'vscode'])
    expect(Object.getPrototypeOf(args.vscode)).toBeNull()
    expect(Object.getOwnPropertyDescriptor(args.vscode, '__proto__')?.value).toBe('3')
    expect(({} as Record<string, unknown>).x).toBeUndefined()
  })
})
