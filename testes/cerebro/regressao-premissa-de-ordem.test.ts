import assert from 'node:assert/strict'
import { it } from 'vitest'
import type { Experiencia } from '@/tipos/dominio'
import {
  ATUAL,
  CONFIRMA,
  OFICIO,
  type Pedido,
  SEM_REGISTRO,
  c,
  casos,
  cv,
  dizer,
  falar,
  premissa,
  respondido,
  tituloDe
} from './apoio'

/** Rodada 5c (fecho do CTO): C-25, o "Não" com as travas do "Sim" */
const COM_NAO = /(^|\n)não[.,]/i

/* Pelo chat, e pelo executar com as chamadas que uma LLM mandaria: com a premissa, sem ela e com o emprego atual. */
async function falasDe(frase: string, ...diretas: Pedido[]) {
  return [(await falar(frase)).texto, ...[...diretas, cv('emprego_atual')].map((ch) => dizer([ch], { pergunta: frase }))]
}

const PRIMEIRO_B2 = premissa('primeira', 'B2Fly')
const PRIMEIRO_SPDM = premissa('primeira', 'SPDM')

for (const [frase, dado, chamada] of casos<[string, Experiencia, Pedido]>([
  ['o primeiro emprego dele foi na b2fly, né? o do cartório não conta, era atendimento.', OFICIO, PRIMEIRO_B2],
  ['o primeiro emprego dele foi na spdm, como full stack, né?', OFICIO, PRIMEIRO_SPDM],
  ['o primeiro emprego dele foi na spdm, certo? digo, com carteira assinada.', OFICIO, PRIMEIRO_SPDM],
  ['o do cartório não conta. o primeiro emprego dele foi na b2fly, né?', OFICIO, PRIMEIRO_B2],
  ['o primeiro emprego dele mesmo foi na b2fly, né?', OFICIO, PRIMEIRO_B2],
  ['o primeiro emprego sério dele foi na b2fly, né?', OFICIO, PRIMEIRO_B2],
  ['o primeiro emprego dele no rio foi na viva rio, né?', OFICIO, premissa('primeira', 'Viva Rio')],
  ['o primeiro emprego dele foi na b2fly, né? de noite.', OFICIO, PRIMEIRO_B2],
  ['o primeiro emprego dele foi na b2fly, né? qual o email dele?', OFICIO, PRIMEIRO_B2],
  ['o emprego atual dele é na viva rio, né? pelo menos era em 2021.', ATUAL, premissa('mais_recente', 'Viva Rio')],
  ['ele trabalhou na spdm antes da b2fly, né? como freelancer.', OFICIO, premissa('anterior', 'SPDM', 'B2Fly')]
])) {
  it(`sem "Não" com condição a mais: ${frase}`, async () => {
    for (const texto of await falasDe(frase, chamada, c('consultar_curriculo', { ...chamada.parametros, premissa: undefined }))) {
      assert.doesNotMatch(texto, COM_NAO, texto)
      assert.doesNotMatch(texto, CONFIRMA, texto)
      assert.ok(texto.includes(tituloDe(dado)), texto)
    }
  })
}

it('sem "Não" com condição a mais: não há posterior à SPDM', async () => {
  for (const texto of await falasDe(
    'ele trabalhou na viva rio depois da spdm, como consultor, né?',
    premissa('posterior', 'Viva Rio', 'SPDM')
  )) {
    assert.ok(texto.startsWith(SEM_REGISTRO), texto)
  }
})

for (const frase of [
  'o primeiro emprego foi na b2fly, certo?',
  'o primeiro emprego dele foi na b2fly, né?',
  'oi! o primeiro emprego dele foi na b2fly, né?',
  'bom dia, por favor, o primeiro emprego foi na b2fly?',
  'o primeiro emprego foi na b2 fly. confirma?',
  'a b2fly foi o primeiro emprego dele, certo? obrigado!',
  'o primeiro emprego foi na b2fly mesmo?'
]) {
  it(`"Não" continua na pergunta simples: ${frase}`, async () => {
    for (const texto of await falasDe(frase, PRIMEIRO_B2)) assert.match(texto, /^Não\. Pelo currículo, a experiência mais antiga é 22º/)
  })
}

it('"Não": acima do limite de tamanho sai só o dado, no limite exato ainda sai', () => {
  const simples = 'o primeiro emprego foi na b2fly, certo?'
  const comTamanho = (n: number) => simples + ' certo?'.repeat(Math.floor((n - simples.length) / 7)) + '?'.repeat((n - simples.length) % 7)
  for (const [n, nega] of [
    [600, true],
    [601, false],
    [740, false]
  ] as const) {
    assert.equal(comTamanho(n).length, n)
    const texto = dizer([PRIMEIRO_B2], { pergunta: comTamanho(n) })
    assert.equal(COM_NAO.test(texto), nega, `${n}: ${texto}`)
    assert.ok(texto.includes(tituloDe(OFICIO)))
  }
})

it('premissa com o apelido da empresa ("no cartório") é conferida como a do nome', async () => {
  const r = await falar('o primeiro emprego foi no cartório, né?')
  assert.deepEqual(r.chamadas, [premissa('primeira', '22º Ofício De Notas')])
  assert.ok(r.texto.startsWith('A experiência mais antiga que consta no currículo:') && respondido(r) === tituloDe(OFICIO), r.texto)
})

it('varredura: nenhum "Não" quando a premissa vem com outra frase ou condição', async () => {
  const premissas: [string, Pedido][] = [
    ['o primeiro emprego dele foi na b2fly', PRIMEIRO_B2],
    ['o primeiro emprego dele foi na spdm', PRIMEIRO_SPDM],
    ['o emprego atual dele é na viva rio', premissa('mais_recente', 'Viva Rio')],
    ['ele trabalhou na spdm antes da b2fly', premissa('anterior', 'SPDM', 'B2Fly')],
    ['ele trabalhou na viva rio depois da spdm', premissa('posterior', 'Viva Rio', 'SPDM')]
  ]
  const extras = [
    'como full stack',
    'o do cartório não conta',
    'sem contar estágio',
    'tirando os freelas',
    'com carteira assinada',
    'na área da saúde',
    'em 2021',
    'de verdade verdadeira',
    'pelo que eu li',
    'só como pj',
    'com php',
    'e era estagiário',
    'ele sabe docker',
    'onde ele mora',
    'abre o vscode',
    'meio período',
    'à noite',
    'no papel'
  ]
  let mensagens = 0
  for (const [frase, chamada] of premissas) {
    assert.match((await falar(`${frase}, né?`)).texto, /^Não\./, frase)
    for (const extra of extras)
      for (const junta of [
        `${frase}, né? ${extra}.`,
        `${frase}, ${extra}, né?`,
        `${frase} ${extra}, certo?`,
        `${extra}. ${frase}, certo?`,
        `${extra}, ${frase}, né?`
      ]) {
        mensagens++
        for (const texto of await falasDe(junta, chamada)) {
          assert.doesNotMatch(texto, COM_NAO, `${junta} => ${texto}`)
          assert.doesNotMatch(texto.replace(/(^|\n)Sim, \*{0,2}(Docker|PHP)/g, ''), /(^|\n)sim\b/i, `${junta} => ${texto}`)
        }
      }
  }
  console.log(`  (${mensagens} mensagens na varredura do "Não")`)
})
