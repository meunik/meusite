import assert from 'node:assert/strict'
import { it } from 'vitest'
import type { Experiencia } from '@/tipos/dominio'
import { ATUAL, B2, CONFIRMA, OFICIO, VIVA, c, casos, dizer, falar, tituloDe } from './apoio'

/* Sob cada cabeçalho "Emprego imediatamente ...", o primeiro nome tem de ser o do vizinho certo. */
const CRONO = [OFICIO, B2, VIVA, ATUAL]

type Lado = 'anterior' | 'posterior'
function conferirVizinhos(texto: string, pares: [Lado, Experiencia][]) {
  const linhas = texto.split('\n')
  const achados = linhas.flatMap((l, i) => {
    const m = l.match(/^Emprego imediatamente (anterior|posterior) (?:a|ao atual,) (.+) \(\d\d\/.*:$/)
    return m ? [[m[1], m[2], linhas[i + 1]]] : []
  })
  assert.deepEqual(
    achados.map(([lado, nome]) => [lado, nome]),
    pares.map(([lado, e]) => [lado, e.empresa]),
    texto
  )
  for (const [lado, nome, seguinte] of achados) {
    const vizinho = CRONO[CRONO.findIndex((e) => e.empresa === nome) + (lado === 'anterior' ? -1 : 1)]
    assert.ok(seguinte.includes(vizinho.empresa), `${lado} a ${nome} => ${seguinte}`)
  }
}

const A = 'anterior'
const P = 'posterior'

for (const [frase, ...pares] of casos<[string, ...[Lado, Experiencia][]]>([
  // as do parecer
  ['me fala da viva rio e do emprego antes da spdm', [A, ATUAL]],
  ['o que ele fez na viva rio e antes da spdm?', [A, ATUAL]],
  ['o que ele fez depois da b2fly e antes da spdm?', [P, B2], [A, ATUAL]],
  ['antes da spdm e depois da b2fly', [A, ATUAL], [P, B2]],
  ['onde ele estava antes da spdm e depois da b2fly?', [A, ATUAL], [P, B2]],
  ['antes e depois da viva rio', [A, VIVA], [P, VIVA]],
  // variações
  ['depois da b2fly, antes da spdm', [P, B2], [A, ATUAL]],
  ['antes da spdm, depois da b2fly', [A, ATUAL], [P, B2]],
  ['antes da spdm. depois da b2fly', [A, ATUAL], [P, B2]],
  ['onde ele trabalhou antes da spdm? e depois da b2fly?', [A, ATUAL], [P, B2]],
  ['depois e antes da viva rio', [P, VIVA], [A, VIVA]],
  ['onde ele estava antes da viva rio e depois?', [A, VIVA], [P, VIVA]],
  ['o que veio antes e o que veio depois da viva rio?', [A, VIVA], [P, VIVA]],
  ['antes da b2fly e antes da viva rio', [A, B2], [A, VIVA]],
  ['antes da viva rio e depois do 22º ofício', [A, VIVA], [P, OFICIO]],
  ['me fala da b2fly. e o emprego antes da viva rio?', [A, VIVA]],
  ['qual empresa veio logo depois do primeiro emprego?', [P, OFICIO]]
])) {
  it(`ordem composta: ${frase}`, async () => {
    const r = await falar(frase)
    assert.doesNotMatch(r.texto, CONFIRMA)
    conferirVizinhos(r.texto, pares)
  })
}

for (const frase of [
  'antes ou depois da viva rio?',
  'antes da viva rio e da b2fly onde ele trabalhou?',
  'me fala do emprego antes da spdm e da viva rio'
]) {
  it(`ordem sem referência segura lista tudo: ${frase}`, async () => {
    const { texto } = await falar(frase)
    assert.doesNotMatch(texto, /anterior|posterior/i)
    const posicoes = CRONO.map((e) => texto.indexOf(`${e.empresa} (${e.periodo})`))
    assert.ok(
      posicoes.every((p, i) => p >= 0 && (!i || p > posicoes[i - 1])),
      texto
    )
  })
}

it('varredura: duas marcas e duas empresas, sempre o vizinho de cada uma', async () => {
  const nomes = ['22º ofício', 'b2fly', 'viva rio', 'spdm']
  let mensagens = 0
  for (const [i, x] of nomes.entries())
    for (const [j, y] of nomes.entries())
      for (const [m1, l1] of [
        ['antes', A],
        ['depois', P]
      ] as const)
        for (const [m2, l2] of [
          ['antes', A],
          ['depois', P]
        ] as const) {
          if (i === j && m1 === m2) continue
          const pares = casos<[Lado, number]>([
            [l1, i],
            [l2, j]
          ])
            .filter(([l, k]) => CRONO[k + (l === A ? -1 : 1)])
            .map(([l, k]): [Lado, Experiencia] => [l, CRONO[k]])
          for (const liga of [' e ', ', ', '. ', '? e '])
            for (const abre of ['', 'onde ele trabalhou ']) {
              mensagens++
              const { texto } = await falar(`${abre}${m1} da ${x}${liga}${m2} da ${y}?`)
              assert.doesNotMatch(texto, CONFIRMA)
              conferirVizinhos(texto, pares)
            }
        }
  console.log(`  (${mensagens} mensagens na varredura de ordem composta)`)
})

it('premissa de ordem: "Não" só quando as datas desmentem', async () => {
  const nomes = ['22º ofício', 'b2fly', 'viva rio', 'spdm']
  for (const [i, nome] of nomes.entries()) {
    for (const frase of [
      `o primeiro emprego foi na ${nome}, certo?`,
      `o primeiro emprego dele foi na ${nome}, né?`,
      `a ${nome} foi o primeiro emprego dele?`
    ]) {
      const { texto } = await falar(frase)
      assert.doesNotMatch(texto, CONFIRMA)
      assert.equal(/^Não\./.test(texto), i > 0, `${frase} => ${texto}`)
      assert.ok(texto.includes(tituloDe(OFICIO)), texto)
    }
    const atual = (await falar(`o emprego atual dele é na ${nome}, né?`)).texto
    assert.doesNotMatch(atual, CONFIRMA)
    assert.ok(atual.includes(tituloDe(ATUAL)), atual)
    if (nome === 'viva rio') assert.match(atual, /^Não\./)
    if (nome === 'spdm') assert.doesNotMatch(atual, /^Não/)
    for (const [j, outro] of nomes.entries())
      if (i !== j) {
        const antes = (await falar(`ele trabalhou na ${nome} antes da ${outro}, certo?`)).texto
        assert.equal(/^Não\./.test(antes), i > j, antes)
        const depois = (await falar(`ele trabalhou na ${nome} depois da ${outro}, certo?`)).texto
        if (i > j) assert.doesNotMatch(depois, /^Não\./)
      }
  }
  assert.doesNotMatch((await falar('ele não trabalhou na spdm antes da b2fly, né?')).texto, /^Não\./)
  // premissa inventada pelo interpretador não vira "Não"
  const inventada = c('consultar_curriculo', { topico: 'experiencia', ordem: 'primeira', premissa: 'B2Fly' })
  assert.doesNotMatch(dizer([inventada], { pergunta: 'qual o primeiro emprego dele?' }), /^Não/)
})
