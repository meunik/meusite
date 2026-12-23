import assert from 'node:assert/strict'
import { it, vi } from 'vitest'
import { DADOS } from '@/dados'
import type { Dados, Experiencia } from '@/tipos/dominio'
import {
  ATUAL,
  B2,
  CONFIRMA,
  type CasoDeChamada,
  Cerebro,
  EMP,
  OFICIO,
  c,
  SEM_REGISTRO,
  VIVA,
  app,
  casos,
  cv,
  dizer,
  falar,
  ordem,
  respondido,
  sem,
  semOpcionais,
  setup,
  tituloDe
} from './apoio'

/** [frase, emprego respondido (null: não há registro), tem de conter] */
const ORDEM: [frase: string, certo: Experiencia | null, contem?: string[]][] = [
  // as quatro falas erradas do aceite
  ['qual o emprego antes do atual?', VIVA],
  ['qual o último emprego dele antes da spdm?', VIVA],
  ['o que ele fazia antes da spdm?', VIVA],
  ['onde ele trabalhava antes da b2fly?', OFICIO],
  // variações: sem acento, maiúsculas, digitação
  ['último emprego antes da spdm?', VIVA],
  ['qual o ultimo emprego antes da spdm', VIVA],
  ['ONDE ELE TRABALHAVA ANTES DA B2FLY?', OFICIO],
  ['onde ele trabalhava antes da b2 fly', OFICIO],
  ['onde ele trablhava antes da viva rio?', B2],
  ['qual o emprgo anterior dele', VIVA],
  ['qual o emprego anteiror?', VIVA],
  ['onde ele trabalhava atnes da spdm', VIVA],
  ['o que ele fez depios da b2fly', VIVA],
  ['o que ele fazia dps da b2fly', VIVA],
  ['emprego anterior', VIVA],
  ['qual o trabalho anterior dele?', VIVA],
  ['qual o penúltimo emprego?', VIVA],
  ['onde trabalhava antes?', VIVA],
  ['onde trabalhou anteriormente?', VIVA],
  ['qual a empresa anterior à b2fly?', OFICIO],
  ['antes da spdm, onde ele trabalhava?', VIVA],
  ['antes da b2fly, qual era o emprego dele?', OFICIO],
  ['onde ele trabalhava antes de entrar na spdm?', VIVA],
  ['onde ele trabalhou entre a b2fly e a spdm?', VIVA],
  ['qual o cargo dele no emprego anterior?', VIVA],
  ['antes do complexo regulador ele trabalhava onde?', B2],
  ['antes?', VIVA],
  // depois
  ['ele trabalhou depois da b2fly onde?', VIVA],
  ['depois da viva rio ele foi pra onde?', ATUAL],
  ['depois de sair da viva rio, foi pra onde?', ATUAL],
  ['qual o emprego seguinte à b2fly?', VIVA],
  ['onde ele trabalhou após o 22º ofício?', B2],
  // não há anterior nem posterior
  ['onde trabalhou antes do 22º ofício?', null],
  ['o que ele fez depois da spdm?', null],
  ['onde ele trabalhou depois do emprego atual?', null],
  ['ele trabalhou na viva rio depois da spdm, né?', null],
  // pontas
  ['qual o primeiro emprego dele?', OFICIO],
  ['qual a experiência mais recente dele?', ATUAL],
  ['qual o último emprego dele?', ATUAL],
  ['qual foi a primeira empresa dele?', OFICIO],
  // em outra frase
  ['oi! qual o emprego antes do atual?', VIVA],
  ['ele sabe php? qual o emprego antes do atual?', VIVA],
  ['antes de tudo, qual o emprego anterior dele?', VIVA],
  // premissa falsa
  ['ele trabalhou na b2fly antes da spdm, né?', VIVA],
  ['ele trabalhou na spdm antes da b2fly, certo?', OFICIO],
  ['ele era ceo antes da spdm, né?', VIVA],
  ['ele trabalhou na google antes da spdm, né?', VIVA, ['Google não aparece como nome de empresa']],
  ['antes da spdm ele trabalhava na microsoft, certo?', VIVA, ['Microsoft não consta entre as empresas']],
  ['ele criou o laravel antes da spdm, né?', VIVA, ['não achei a resposta']],
  ['ele usava python antes da spdm, né?', VIVA, ['Python', 'não achei a resposta']]
]

for (const [frase, certo, contem = []] of ORDEM) {
  it(`ordem: ${frase}`, async () => {
    const r = await falar(frase)
    if (!frase.startsWith('ele sabe php?')) assert.doesNotMatch(r.texto, CONFIRMA, r.texto)
    if (certo) assert.equal(respondido(r), tituloDe(certo), r.texto)
    else assert.ok(r.texto.replace(/^Não\. Pelo currículo, .*\n/, '').startsWith(SEM_REGISTRO) && !respondido(r), r.texto)
    for (const trecho of contem) assert.ok(r.texto.includes(trecho), `faltou "${trecho}" em: ${r.texto}`)
    assert.equal(r.acoes.length, 0)
    // interpretador descuidado: esquece ordem e empresa, ou manda o emprego atual, ou a própria empresa citada
    const certas = Cerebro.interpretar(frase)
    const daPropria = certas.map((ch) => (ch.parametros.ordem ? cv('experiencia', ch.parametros.empresa || ATUAL.empresa) : ch))
    const atual = certas.map((ch) => (ch.parametros.ordem ? cv('emprego_atual') : ch))
    for (const chamadas of [semOpcionais(certas), daPropria, atual]) {
      const solta = Cerebro.executar(chamadas, { pergunta: frase })
      assert.equal(respondido(solta), respondido(r), `${JSON.stringify(chamadas)} => ${Cerebro.falaEmTexto(solta.fala)}`)
    }
  })
}

it('ordem: segunda pergunta parte da empresa da primeira', async () => {
  assert.deepEqual((await falar('o que ele fez na b2fly? e antes?')).chamadas, [cv('experiencia', 'B2Fly'), ordem('anterior', 'B2Fly')])
  assert.deepEqual((await falar('ele trabalhou na b2fly e depois onde?')).chamadas, [
    cv('experiencia', 'B2Fly'),
    ordem('posterior', 'B2Fly')
  ])
})

it('ordem: a fala cita a referência com o período e o resto da sequência', async () => {
  const { texto } = await falar('o que ele fazia antes da spdm?')
  for (const trecho of [ATUAL.periodo, VIVA.periodo, B2.periodo, OFICIO.periodo]) assert.ok(texto.includes(trecho), trecho)
})

for (const frase of [
  'onde ele trabalhava antes da microsoft?',
  'qual o emprego antes da nasa?',
  'onde ele trabalhava antes da faculdade?'
]) {
  it(`ordem: referência fora dos dados: ${frase}`, async () => {
    const r = await falar(frase)
    assert.deepEqual(r.chamadas, [sem('outro')])
    assert.match(r.texto, /^Não tenho essa informação/)
  })
}

it('ordem: referência fora dos dados que nenhuma regra reconheceu: não achou, sem dizer que falta', async () => {
  const r = await falar('depois da google ele foi pra onde?')
  assert.deepEqual(r.chamadas, [c('sem_informacao')])
  assert.match(r.texto, /^Não achei uma resposta/)
})

it('ordem: empresa desconhecida na chamada também dá "não tenho essa informação"', () => {
  for (const nome of ['microsoft', 'constructor', '']) {
    const texto = dizer([ordem('anterior', nome || 'x')])
    assert.match(texto, /^Não tenho essa informação/, nome)
  }
})

it('ordem: data não é empresa', async () => {
  for (const frase of [
    'onde ele trabalhava antes de 2020?',
    'onde trabalhava antes de março de 2020?',
    'ele trabalhou depois de 2021?',
    'ele começou na carreira antes de 2016, né?'
  ]) {
    const r = await falar(frase)
    assert.deepEqual(r.chamadas, [cv('experiencia')], frase)
    for (const e of EMP) assert.ok(r.texto.includes(e.periodo), e.periodo)
    assert.doesNotMatch(r.texto, CONFIRMA)
  }
  assert.deepEqual((await falar('ele trabalhava na spdm antes de 2020, né?')).chamadas, [cv('experiencia', 'SPDM')])
})

it('ordem: "antes" e "depois" que não falam de emprego ficam como eram', async () => {
  for (const [frase, chamadas] of casos<CasoDeChamada>([
    ['abre o vscode e depois as fotos', [app('vscode'), app('fotos')]],
    ['antes de mais nada, abre o vscode', [app('vscode')]],
    ['antes de tudo, quem é o marcos?', [cv('quem')]],
    ['me responde o seguinte: onde ele trabalha?', [cv('emprego_atual')]],
    ['ele usava o vscode antes do claude code?', [cv('como_trabalha')]],
    ['quais foram os empregos anteriores dele', [cv('empregos_anteriores')]],
    ['qual a diferença entre a b2fly e a spdm?', [cv('experiencia', 'B2Fly'), cv('experiencia', 'SPDM')]],
    ['quanto ele ganhava antes da spdm?', [sem('salario')]],
    ['qual a placa de vídeo anterior?', [setup('gpu')]]
  ]))
    assert.deepEqual((await falar(frase)).chamadas, chamadas, frase)
})

/* O mesmo cérebro com outros dados: prova que a ordem é calculada, e não a do array. */
async function cerebroCom(mudar: (experiencia: Experiencia[]) => void) {
  const dados = structuredClone(DADOS) as Dados
  mudar(dados.curriculo.experiencia)
  vi.resetModules()
  vi.doMock('@/dados', () => ({ DADOS: dados }))
  const outro = await import('@/cerebro')
  vi.doUnmock('@/dados')
  return async (frase: string) => outro.falaEmTexto((await outro.responder(frase)).fala)
}

it('ordem vem das datas, não da posição no array', async () => {
  const inicio = (e: Experiencia) => Number(e.periodo.slice(3, 7)) * 12 + Number(e.periodo.slice(0, 2))
  assert.deepEqual(
    [...EMP].sort((a, b) => inicio(b) - inicio(a)),
    [...EMP]
  )
  for (const trocar of casos<(l: Experiencia[]) => void>([
    (l) => l.reverse(),
    (l) => l.push(...l.splice(0, 1)),
    (l) => l.unshift(...l.splice(1, 2))
  ])) {
    const perguntar = await cerebroCom(trocar)
    for (const [frase, certo] of ORDEM.filter(([f]) =>
      /^(qual o emprego antes|onde ele trabalhava antes da b2fly|depois da viva|qual o primeiro|qual o último emprego dele\?)/.test(f)
    )) {
      const texto = await perguntar(frase)
      assert.ok(certo && texto.split('\n')[1] === tituloDe(certo), `${frase} => ${texto}`)
    }
  }
})

it('ordem: período sem data não é adivinhado', async () => {
  const perguntar = await cerebroCom((l) => {
    l[1].periodo = 'há algum tempo'
  })
  assert.match(await perguntar('qual o emprego antes do atual?'), /^Não tenho essa informação/)
})

it('ordem: sem emprego atual, a referência é o mais recente e não é chamada de atual', async () => {
  const perguntar = await cerebroCom((l) => {
    l[0].periodo = '03/2022 - 01/2024'
  })
  const texto = await perguntar('qual o emprego anterior?')
  assert.ok(texto.includes(tituloDe(VIVA)) && !/ao atual/.test(texto), texto)
})
