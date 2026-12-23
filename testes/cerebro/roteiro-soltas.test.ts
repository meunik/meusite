import assert from 'node:assert/strict'
import { it } from 'vitest'
import { DADOS } from '@/dados'
import { Cerebro, c, cv, falar } from './apoio'

/* D-02: R-233 a R-255 (perguntas soltas e premissas falsas) e CA-260 (escrita informal). As frases vão como estão no roteiro. */

const [atual, anterior, b2fly, cartorio] = DADOS.curriculo.experiencia
const MODELOS = DADOS.layoutsImpressao.map((l) => l.nome)
const SECOES = DADOS.secoesCurriculo.map((s) => s.nome)
const [formado, incompleto] = DADOS.curriculo.formacao
const NEGA = /^Não é o que consta nos dados: /
const DUVIDA = /Não entendi/

type Conversa = { id: string; frase: string; tem: string[]; naoTem?: (string | RegExp)[]; abre?: RegExp; acoes?: number }

const ROTEIRO: Conversa[] = [
  { id: 'R-234', frase: 'me fala mais dele', tem: ['Marcos Paulo', DADOS.curriculo.informacoesPessoais.cargo], naoTem: [DUVIDA] },
  { id: 'R-237', frase: 'oq ele faz hj', tem: ['SPDM', atual.cargo, atual.periodo] },
  { id: 'R-238', frase: 'PQ EU DEVERIA CONTRATAR ELE', tem: ['6+ anos', 'saúde pública', 'PHP/Laravel', 'Docker'], naoTem: [/melhor/i] },
  { id: 'R-239', frase: 'qual o último emprego dele antes da spdm?', tem: ['Viva Rio', anterior.periodo] },
  { id: 'R-240', frase: 'onde ele tava em 2020?', tem: ['B2Fly', b2fly.periodo], naoTem: ['Viva Rio', 'SPDM'] },
  { id: 'R-241', frase: 'quanto tempo ele ficou na b2fly?', tem: [b2fly.periodo] },
  { id: 'R-242', frase: 'ele já trabalhou na área da saúde?', tem: ['sim', 'SPDM', 'hospitais', 'UPAs', 'saúde pública'], naoTem: ['22º'] },
  {
    id: 'R-243',
    frase: 'ele usava php no emprego anterior?',
    abre: /^Sim, PHP/,
    tem: ['Viva Rio', anterior.periodo],
    naoTem: ['habilidades']
  },
  { id: 'R-244', frase: 'ele foi o ceo da b2fly, né?', abre: NEGA, tem: [b2fly.cargo] },
  { id: 'R-245', frase: 'ele saiu da spdm em 2024, certo?', abre: NEGA, tem: [atual.periodo], naoTem: ['2024'] },
  { id: 'R-246', frase: 'ele trabalha na viva rio hoje?', abre: NEGA, tem: ['SPDM', atual.periodo, anterior.periodo] },
  { id: 'R-247', frase: 'o pc dele tem uma rtx 4090, né?', abre: NEGA, tem: ['AMD Radeon RX 6750 XT', 'MSI'], naoTem: ['4090'] },
  {
    id: 'R-248',
    frase: 'ele é formado em engenharia pela usp?',
    abre: NEGA,
    tem: [formado.curso, 'Estácio', 'concluído', incompleto.curso, 'UERJ', 'incompleto'],
    naoTem: [/usp/i]
  },
  { id: 'R-249', frase: 'o macbook dele tem 32gb de ram, certo?', abre: NEGA, tem: ['MacBook Air M2', '8GB RAM'], naoTem: ['32', '64GB'] },
  { id: 'R-250', frase: 'imprime o currículo, mas não imprime os projetos', tem: ['sem Projetos'], naoTem: ['todas as seções'], acoes: 1 },
  { id: 'R-251', frase: 'quais formatos de currículo existem?', tem: [...MODELOS, ...SECOES] },
  {
    id: 'R-252',
    frase: 'esse site foi feito com o que?',
    tem: ['Meu Site Pessoal', 'VS Code', 'Vue.js', 'Tailwind CSS', 'Docker', 'registro do currículo'],
    naoTem: ['SeilaColor', 'Pinia', 'TypeScript']
  },
  { id: 'R-253', frase: 'imprimir um currículo em formato personalizado', tem: [...MODELOS, ...SECOES], naoTem: [/não tenho o modelo/i], acoes: 1 },
  { id: 'R-254', frase: 'valeu', abre: /^De nada/, tem: [], naoTem: [DUVIDA, /Olá/, '\n'] },
  { id: 'R-255', frase: 'ele trabalha remoto? quantos filhos tem?', abre: /^Não tenho essa informação/, tem: [], naoTem: ['SPDM'] }
]

for (const { id, frase, tem, naoTem = [], abre, acoes = 0 } of ROTEIRO) {
  it(`${id}: ${frase}`, async () => {
    const r = await falar(frase)
    if (abre) assert.match(r.texto, abre)
    for (const trecho of tem) assert.ok(r.texto.includes(trecho), `faltou "${trecho}" em: ${r.texto}`)
    for (const trecho of naoTem)
      assert.ok(typeof trecho === 'string' ? !r.texto.includes(trecho) : !trecho.test(r.texto), `sobrou ${trecho} em: ${r.texto}`)
    assert.equal(r.acoes.length, acoes)
  })
}

it('R-250: a impressão abre com Projetos desmarcado', async () => {
  const { chamadas } = await falar('imprime o currículo, mas não imprime os projetos')
  assert.deepEqual(chamadas, [c('imprimir_curriculo', { ocultar: ['projetos'] })])
})

/** A regra é da T-216: aqui só se confere que o chat pergunta, com opções, em vez de adivinhar. */
for (const [id, frase, opcoes] of [
  ['R-233', 'e antes disso?', 2],
  ['R-235', 'quais tecnologias ele usou lá?', 4],
  ['R-236', 'abre', 2]
] as [string, string, number][]) {
  it(`${id}: ${frase}`, async () => {
    const r = await falar(frase)
    assert.match(r.texto, /\?$/, r.texto)
    assert.ok(r.sugestoes.length >= opcoes, JSON.stringify(r.sugestoes))
    assert.equal(r.acoes.length, 0)
  })
}

/* ---------- CA-260 ---------- */
const EXPERIENCIA = cv('experiencia')
const ATUAL = cv('emprego_atual')
const php = c('verificar_habilidade', { termo: 'php' })

/** [abreviação, frases em que ela aparece, com a chamada da frase bem escrita] */
const ABREVIACOES: [string, [string, object][]][] = [
  ['q', [['q pc ele usa', c('consultar_setup', { itens: ['tudo'] })], ['em q ele se formou', cv('formacao')]]],
  ['oq', [['oq ele faz hj', ATUAL], ['oq ele ja criou', cv('projetos')]]],
  ['vc', [['vc eh quem', c('sobre_assistente')], ['oq vc sabe fzr', c('ajuda')]]],
  ['pq', [['pq eu deveria contratar ele', cv('resumo')], ['pq ele saiu da viva rio', c('sem_informacao', { assunto: 'outro' })]]],
  ['tb', [['ele sabe php tb', php], ['tb sabe php?', php]]],
  ['tbm', [['ele sabe php tbm?', php], ['tbm sabe php?', php]]],
  ['hj', [['onde ele trabalha hj', ATUAL], ['hj ele trabalha onde', ATUAL]]],
  ['ta', [['ele ta empregado?', ATUAL], ['hj ele ta em qual empresa', ATUAL]]],
  ['pra', [['trabalha pra quem', ATUAL], ['como faço pra falar com ele', cv('contato')]]],
  ['né', [['ele sabe php né', php], ['ele sabe php ne', php]]],
  ['qto', [['qto ele ganha', c('sem_informacao', { assunto: 'salario' })], ['faz qto tempo q ele programa?', cv('resumo')]]],
  ['blz', [['blz?', c('saudar')], ['blz, qual o trampo dele hj', ATUAL]]],
  ['cadê', [['kd o curriculo', c('mostrar_curriculo')], ['cade o cv dele', c('mostrar_curriculo')]]],
  ['trampo', [['onde ele trampa', ATUAL], ['quais trampos ele ja teve', EXPERIENCIA]]]
]

for (const [abreviacao, frases] of ABREVIACOES) {
  it(`escrita informal: ${abreviacao}`, () => {
    for (const [frase, chamada] of frases) assert.deepEqual(Cerebro.interpretar(frase), [chamada], frase)
  })
}

const IGUAIS: [string, string][] = [
  ['onde ele trabalha?', 'ONDE ELE TRABALHA'],
  ['qual a formação dele?', 'QUAL A FORMACAO DELE'],
  ['quais são os projetos dele?', 'quais sao os projeto dele'],
  ['quais tecnologias ele usa?', 'quais tecnolgias ele usa'],
  ['qual a experiência dele?', 'qual a expriencia dele'],
  ['qual processador ele usa?', 'qual procesador ele usa'],
  ['qual teclado ele usa?', 'qual tecladu ele usa'],
  ['me mostra o currículo', 'me mostra o curiculo'],
  ['ele usava php no emprego anterior?', 'ELE USAVA PHP NO EMPREGO ANTERIOR'],
  ['quais formatos de currículo existem?', 'quais formatos de curriculo existem']
]

it('maiúsculas, sem acento, sem pontuação e com erro de uma letra: a mesma leitura', () => {
  for (const [certa, solta] of IGUAIS) assert.deepEqual(Cerebro.interpretar(solta), Cerebro.interpretar(certa), solta)
})

/** Com 6 letras ou mais ("larvel") a correção já existia no esboço e a paridade a segura; a tolerância nova é só a de 5. */
it('palavra de 5 letras com erro nunca vira nome de tecnologia, empresa ou aparelho', async () => {
  for (const frase of ['ele sabe pyton?', 'ele sabe dcker?', 'ele sabe dockr?', 'ele sabe reatc?', 'ele trabalhou na b2fli?']) {
    const { texto } = await falar(frase)
    assert.doesNotMatch(texto, /^Sim/, `${frase}\n${texto}`)
  }
})

/* ---------- Perguntas soltas ---------- */
it('conversa social: uma frase, sem ação e sem "não entendi"', async () => {
  const social = 'obrigado|vlw|obg|mto obrigado|tchau|flw|ate mais|legal|kkkk|show|ok, obrigado|adorei o site|valeu mesmo'
  for (const frase of social.split('|')) {
    const r = await falar(frase)
    assert.equal(r.chamadas[0].ferramenta, 'agradecer', frase)
    assert.equal(r.fala.length, 1, frase)
    assert.equal(r.acoes.length, 0, frase)
  }
  for (const frase of ['oi', 'oie', 'bom diaa', 'eae', 'fala mano, blz?', 'boa tarde, tudo bom com vc?'])
    assert.deepEqual(Cerebro.interpretar(frase), [c('saudar')], frase)
})

it('agradecimento com pergunta junto: quem responde é a pergunta', () => {
  assert.deepEqual(Cerebro.interpretar('valeu! e o email dele?'), [cv('contato')])
  assert.deepEqual(Cerebro.interpretar('legal, e quais projetos ele fez?'), [cv('projetos')])
})

it('ano: só os empregos cujo período cobre o ano; fora deles, não inventa', async () => {
  const { texto } = await falar('o que ele fazia em 2019?')
  assert.ok(texto.includes(cartorio.periodo) && texto.includes(b2fly.periodo) && !texto.includes('SPDM'), texto)
  const antes = (await falar('onde ele trabalhava em 2010?')).texto
  assert.match(antes, /^O currículo não registra emprego em 2010\./)
  assert.ok(antes.includes(cartorio.periodo), antes)
  for (const ano of ['2099', '1', 'constructor'])
    assert.match(Cerebro.falaEmTexto(Cerebro.executar([c('consultar_periodo', { ano })]).fala), /^Não (tenho essa informação|entendi)/, ano)
})

it('tecnologia que não consta no emprego: diz que não aparece nele', async () => {
  const { texto } = await falar('ele usava docker no emprego anterior?')
  assert.match(texto, /^Docker não aparece na experiência Viva Rio/)
})

it('"melhor" e "principal": os dados não escolhem', async () => {
  for (const [frase, topico] of [
    ['qual o melhor projeto dele?', 'projetos'],
    ['qual a principal linguagem dele?', 'habilidades'],
    ['qual o emprego mais importante dele?', 'experiencia']
  ]) {
    const r = await falar(frase)
    assert.deepEqual(r.chamadas, [c('sem_preferencia', { topico })], frase)
    assert.match(r.texto, /^Os dados não/, frase)
  }
})

it('valor que não existe: avisa e lista os que existem', async () => {
  for (const frase of ['imprime no gamer, só com experiência', 'imprime no modelo gamer', 'quero o currículo no formato gamer']) {
    const { texto } = await falar(frase)
    assert.match(texto, /^Não tenho o modelo Gamer/, frase)
    for (const nome of MODELOS) assert.ok(texto.includes(nome), nome)
  }
  const r = await falar('abre o spotify')
  assert.match(r.texto, /^Não tenho Spotify nesta página/)
  assert.equal(r.acoes.length, 0)
})

it('impressão: "não coloca", "nem" e "sem o resto" tiram seções; "não imprime" sozinho não abre nada', async () => {
  const ocultar = async (frase: string) => (await falar(frase)).chamadas[0].parametros.ocultar
  assert.deepEqual(await ocultar('imprime o currículo e não coloca os idiomas'), ['idiomas'])
  assert.deepEqual(await ocultar('imprime o curriculo e nao mostra os projetos nem idiomas'), ['projetos', 'idiomas'])
  assert.deepEqual(await ocultar('imprime o currículo com experiência, formação e habilidades, sem o resto'), ['resumo', 'projetos', 'idiomas'])
  assert.equal((await falar('não imprime o currículo')).acoes.length, 0)
})

it('nenhum número das falas novas está fora dos dados', async () => {
  const base = JSON.stringify(DADOS)
  for (const { frase } of ROTEIRO)
    for (const numero of (await falar(frase)).texto.match(/\d+/g) ?? [])
      assert.ok(base.includes(numero) || frase.includes(numero), `${numero} em "${frase}"`)
})
