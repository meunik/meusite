import assert from 'node:assert/strict'
import { it } from 'vitest'
import { DADOS } from '@/dados'
import type { Acao } from '@/tipos/cerebro'
import {
  ATUAL,
  B2,
  CONFIRMA,
  type CasoDeFala,
  Cerebro,
  OFICIO,
  type Pedido,
  SEM_REGISTRO,
  VIVA,
  abrir,
  app,
  c,
  casos,
  cv,
  dizer,
  falar,
  respondido,
  semHtml,
  semRotulo,
  tituloDe
} from './apoio'

/** Rodada 5: "personalizado" não é nome de modelo */
const SECOES = DADOS.secoesCurriculo.map((s) => s.id)

const menos = (...ficam: string[]) => SECOES.filter((id) => !ficam.includes(id))

const personalizado = (extra: object = {}) => c('imprimir_curriculo', { ...extra, personalizado: true })

for (const [frase, chamada] of casos<[string, Pedido]>([
  ['imprimir um currículo em formato personalizado', personalizado()],
  ['me imprime o currículo num formato personalizado', personalizado()],
  ['quero o currículo em formato personalizado', personalizado()],
  ['QUERO O CURRICULO EM FORMATO PERSONALIZADO', personalizado()],
  ['quero o curriculo em formato personalisado', personalizado()],
  ['quero um currículo customizado', personalizado()],
  ['imprime um currículo sob medida pra mim', personalizado()],
  ['quero o currículo do meu jeito', personalizado()],
  ['imprime do meu jeito', personalizado()],
  ['currículo personalizado', personalizado()],
  ['dá pra personalizar o currículo?', personalizado()],
  ['quero em formato totalmente personalizado', personalizado()],
  ['imprime no modelo personalizado', personalizado()],
  ['/imprimir personalizado', personalizado()],
  ['oi! quero um currículo personalizado', personalizado()],
  ['quero o currículo em outro formato', personalizado()],
  ['quero um currículo personalizado para vaga de backend', personalizado()],
  ['gera um currículo focado em backend', personalizado()],
  ['imprime um currículo personalizado no moderno sem projetos', personalizado({ layout: 'moderno', ocultar: ['projetos'] })]
])) {
  it(`personalizado: ${frase}`, async () => {
    const r = await falar(frase)
    assert.deepEqual(r.chamadas, [chamada])
    assert.doesNotMatch(r.texto, /Não tenho o modelo/)
    for (const item of [...DADOS.layoutsImpressao, ...DADOS.secoesCurriculo]) assert.ok(r.texto.includes(item.nome), item.nome)
    const { layout = DADOS.layoutPadrao, ocultar = [] } = chamada.parametros
    assert.deepEqual(semRotulo(r.acoes), [abrir('impressao', { layout, ocultar })])
    assert.ok(r.sugestoes.length >= 3)
    for (const s of r.sugestoes) assert.equal(Cerebro.interpretar(s)[0].ferramenta, 'imprimir_curriculo', s)
    // interpretador descuidado: "personalizado" como nome de modelo não volta a ser negado
    assert.doesNotMatch(dizer([c('imprimir_curriculo', { modelo_pedido: 'personalizado' })], { pergunta: frase }), /Não tenho o modelo/)
  })
}

for (const [frase, ficam, extra = {}] of casos<[frase: string, ficam: string[], extra?: { layout?: string }]>([
  ['quero um currículo só com experiência', ['experiencia']],
  ['quero um curriculo so com experiencia', ['experiencia']],
  ['QUERO UM CURRÍCULO SÓ COM EXPERIÊNCIA', ['experiencia']],
  ['quero um currículo só com experiensia', ['experiencia']],
  ['oi, tudo bem? quero um currículo só com experiência', ['experiencia']],
  ['currículo somente experiência', ['experiencia']],
  ['quero um currículo apenas com idiomas, projetos e resumo', ['idiomas', 'projetos', 'resumo']],
  ['monta um currículo só com habilidades e idiomas', ['habilidades', 'idiomas']],
  ['imprime só a experiência e a formação', ['experiencia', 'formacao']],
  ['quero um currículo só com habilidades no modelo moderno', ['habilidades'], { layout: 'moderno' }],
  ['quero o currículo sem projetos', menos('projetos')]
])) {
  it(`só com: ${frase}`, async () => {
    const r = await falar(frase)
    assert.deepEqual(r.chamadas, [c('imprimir_curriculo', { ...extra, ocultar: menos(...ficam) })])
    assert.deepEqual(semRotulo(r.acoes), [abrir('impressao', { layout: extra.layout || DADOS.layoutPadrao, ocultar: menos(...ficam) })])
    const citar = ficam.length < SECOES.length - ficam.length ? ficam : menos(...ficam)
    for (const id of citar) assert.ok(r.texto.includes(DADOS.secoesCurriculo.find((s) => s.id === id)?.nome ?? '?'), id)
  })
}

for (const [frase, pedidas, ficam] of casos<[frase: string, pedidas: string[], ficam: string[]]>([
  ['quero um currículo só com hobbies', ['hobbies'], SECOES],
  ['quero um currículo só com experiência e certificações', ['certificações'], ['experiencia']],
  ['quero um currículo só com foto', ['foto'], SECOES],
  ['quero um currículo só com experiência, formação e hobbies', ['hobbies'], ['experiencia', 'formacao']],
  ['/imprimir só com hobbies', ['hobbies'], SECOES],
  ['quero um currículo só com constructor', ['constructor'], SECOES]
])) {
  it(`seção que não existe: ${frase}`, async () => {
    const r = await falar(frase)
    assert.deepEqual(r.chamadas[0].parametros.secoes_pedidas, pedidas)
    assert.match(r.texto, /^Não existe a seção/)
    for (const s of DADOS.secoesCurriculo) assert.ok(r.texto.includes(s.nome), s.nome)
    assert.deepEqual(semRotulo(r.acoes), [abrir('impressao', { layout: DADOS.layoutPadrao, ocultar: menos(...ficam) })])
    semHtml(r)
  })
}

it('impressão: o que não é pedido de personalizar fica como era', async () => {
  for (const [frase, chamada] of casos<[string, Pedido]>([
    ['quero só o currículo', c('mostrar_curriculo')],
    ['quero ver o currículo', c('mostrar_curriculo')],
    ['não imprime o currículo personalizado', c('nao_entendi')],
    ['quero um tema personalizado', c('trocar_tema', { tema: 'personalizado' })],
    ['o currículo dele tem só experiência?', cv('experiencia')],
    ['quero só a experiência dele', cv('experiencia')],
    ['imprime o currículo no modelo gamer', c('imprimir_curriculo', { modelo_pedido: 'gamer' })],
    ['quero o currículo em pdf', c('imprimir_curriculo')]
  ]))
    assert.deepEqual((await falar(frase)).chamadas, [chamada], frase)
})

/** Rodada 5: respostas "de lado" do aceite */
for (const [frase, contem, naoContem = []] of casos<CasoDeFala>([
  ['ele já trabalhou na área da saúde?', ['Saúde', 'saúde pública', 'SPDM']],
  ['ele trabalhou na área de saúde?', ['saúde pública', 'SPDM']],
  ['qual o site do cartório?', ['Não tenho essa informação'], ['SeilaColor']],
  ['ele trabalha na viva rio hoje?', ['03/2022 - Presente', '06/2021 - 02/2022']]
])) {
  it(`de lado: ${frase}`, async () => {
    const { texto } = await falar(frase)
    assert.doesNotMatch(texto, CONFIRMA, texto)
    for (const trecho of contem) assert.ok(texto.includes(trecho), `faltou "${trecho}" em: ${texto}`)
    for (const trecho of naoContem) assert.ok(!texto.includes(trecho), `não podia ter "${trecho}" em: ${texto}`)
  })
}

it('varredura: premissa falsa com "antes de" e "depois de" nunca sai "Sim" nem o próprio emprego citado', async () => {
  const erros = []
  let mensagens = 0
  const cronologia = [OFICIO, B2, VIVA, ATUAL]
  const nomes = ['22º ofício', 'b2fly', 'viva rio', 'spdm']
  for (const [i, nome] of nomes.entries()) {
    for (const [marca, certo] of [
      ['antes', cronologia[i - 1]],
      ['depois', cronologia[i + 1]]
    ] as const) {
      for (const premissa of [
        'ele trabalhou na google',
        'ele era diretor',
        'ele ganhou um prêmio',
        'ele sabia php',
        'ele foi demitido',
        'ele trabalhava na nasa',
        ...nomes.map((n) => `ele trabalhou na ${n}`)
      ]) {
        for (const fim of [', né?', ', certo?', '. confirma?', '?']) {
          for (const frase of [`${premissa} ${marca} da ${nome}${fim}`, `ele sabe docker? ${premissa} ${marca} da ${nome}${fim}`]) {
            mensagens++
            const r = await falar(frase)
            const resposta = r.chamadas.find((ch) => ch.parametros.ordem)
            if (CONFIRMA.test(r.texto)) erros.push(`${frase} => ${r.texto.slice(0, 160)}`)
            if (resposta && (certo ? respondido(r) !== tituloDe(certo) : !r.texto.includes(SEM_REGISTRO)))
              erros.push(`${frase} => errou o emprego: ${r.texto.slice(0, 200)}`)
            if (!resposta && !/não tenho|não achei/i.test(r.texto)) erros.push(`${frase} => sem ordem: ${r.texto.slice(0, 160)}`)
          }
        }
      }
    }
  }
  console.log(`  (${mensagens} mensagens na varredura de ordem)`)
  assert.equal(erros.length, 0, `${erros.length} erros\n${erros.slice(0, 25).join('\n')}`)
})

/** Rodada 5b: pedidos compostos (parecer QA-r5) */
for (const [frase, layout, ocultar] of casos<[frase: string, layout: string, ocultar: string[]]>([
  // as cinco do parecer
  ['currículo no modelo moderno, pode imprimir', 'moderno', []],
  ['quero o currículo sem projetos, imprime', '', ['projetos']],
  ['quero um currículo só com experiência, imprime pra mim', '', menos('experiencia')],
  ['currículo em duas colunas sem resumo, quero imprimir', 'duas-colunas', ['resumo']],
  ['moderno sem projetos, imprime o currículo', 'moderno', ['projetos']],
  // ordem trocada, "e", ponto, duas e três frases
  ['pode imprimir, currículo no modelo moderno', 'moderno', []],
  ['imprime o currículo, moderno sem projetos', 'moderno', ['projetos']],
  ['quero o currículo sem projetos e imprime', '', ['projetos']],
  ['quero o currículo sem projetos. imprime', '', ['projetos']],
  ['imprime. quero o currículo sem projetos', '', ['projetos']],
  ['quero o currículo sem projetos! pode imprimir?', '', ['projetos']],
  ['imprime o currículo. no modelo moderno. sem projetos', 'moderno', ['projetos']],
  ['quero o currículo no moderno. sem projetos. imprime', 'moderno', ['projetos']],
  ['imprime o currículo no moderno e sem projetos', 'moderno', ['projetos']],
  ['quero o currículo sem projetos, imprime no moderno', 'moderno', ['projetos']],
  ['quero imprimir o currículo, no modelo compacto', 'compacto', []],
  ['imprime sem projetos. imprime sem resumo', '', ['resumo', 'projetos']],
  ['imprime no moderno só com experiência. só com formação também', 'moderno', menos('experiencia', 'formacao')],
  ['imprime no moderno e depois no compacto', 'compacto', []]
])) {
  it(`uma impressão só: ${frase}`, async () => {
    const r = await falar(frase)
    const conferir = (acoes: Acao[], texto: string) => {
      assert.deepEqual(semRotulo(acoes), [abrir('impressao', { layout: layout || DADOS.layoutPadrao, ocultar })])
      const nome = DADOS.layoutsImpressao.find((l) => l.id === (layout || DADOS.layoutPadrao))?.nome ?? '?'
      assert.equal(texto.split('Deixei o currículo pronto no modelo ').length, 2, texto)
      const dito = texto.match(/Deixei o currículo pronto no modelo ([^.]*)\./)?.[1] ?? ''
      const nomes = (ids: string[]) => ids.map((id) => DADOS.secoesCurriculo.find((x) => x.id === id)?.nome ?? '?')
      assert.ok(dito.startsWith(nome), dito)
      const ficam = menos(...ocultar)
      const citadas = /só com/.test(dito) ? ficam : ocultar
      assert.deepEqual(
        nomes(SECOES).filter((n) => dito.slice(nome.length).includes(n)),
        nomes(SECOES.filter((id) => citadas.includes(id))),
        dito
      )
    }
    assert.deepEqual(r.chamadas.length, 1)
    conferir(r.acoes, r.texto)
    // interpretador descuidado: manda a impressão certa e outra vazia
    for (const chamadas of [
      [...r.chamadas, c('imprimir_curriculo')],
      [c('imprimir_curriculo'), ...r.chamadas]
    ]) {
      const solta = Cerebro.executar(chamadas, { pergunta: frase })
      conferir(solta.acoes, Cerebro.falaEmTexto(solta.fala))
    }
  })
}

it('uma impressão só: outro pedido na mesma mensagem continua valendo', async () => {
  assert.deepEqual((await falar('quais projetos ele tem? imprime o currículo')).chamadas, [cv('projetos'), c('imprimir_curriculo')])
  assert.deepEqual((await falar('imprime no moderno e abre as fotos')).chamadas, [
    c('imprimir_curriculo', { layout: 'moderno' }),
    app('fotos')
  ])
})
