import assert from 'node:assert/strict'
import { it } from 'vitest'
import { DADOS } from '@/dados'
import { PREMISSAS } from './frases'
import { CONFIRMA, Cerebro, type Pedido, abrir, app, c, cv, falar, hab, janelas, pessoal, sem, semHtml, semRotulo, setup } from './apoio'

for (const [frase, contem, naoContem = []] of PREMISSAS) {
  it(`premissa: ${frase}`, async () => {
    const r = await falar(frase)
    assert.doesNotMatch(r.texto, CONFIRMA, r.texto)
    for (const trecho of contem) assert.ok(r.texto.includes(trecho), `faltou "${trecho}" em: ${r.texto}`)
    for (const trecho of naoContem) assert.ok(!r.texto.includes(trecho), `não podia ter "${trecho}" em: ${r.texto}`)
    assert.equal(r.acoes.length, 0)
    assert.ok(!r.chamadas.some((ch) => ch.ferramenta === 'nao_entendi'))
    semHtml(r)
  })
}

/* O outro lado: pergunta simples que os dados sustentam continua confirmada. */
for (const [frase, inicio] of [
  ['ele sabe docker?', 'Sim, Docker'],
  ['ele sabe php, né?', 'Sim, PHP'],
  ['ele já trabalhou com laravel?', 'Sim, Laravel'],
  ['o marcos conhece vue.js?', 'Sim, Vue.js'],
  ['ele tem experiência com python?', 'Sim, Python'],
  ['você sabe usar git?', 'Sim, Git'],
  ['ele sabe linux?', 'Sim, Linux'],
  ['ele é casado? ele usa docker?', 'O Marcos é casado'],
  ['ele usa php na spdm?', 'Sim, PHP'],
  ['ele trabalhou com lumen na b2fly?', 'Sim, Lumen'],
  ['ele usou typescript no 22º ofício?', 'Sim, TypeScript'],
  ['ele trabalha com docker na spdm, certo?', 'Sim, Docker']
]) {
  it(`confirma: ${frase}`, async () => {
    const { texto } = await falar(frase)
    assert.ok(texto.startsWith(inicio), texto)
  })
}

it('confirma só a parte que se sustenta', async () => {
  const { texto } = await falar('ele sabe php e é o criador do vue?')
  assert.match(texto, /Sim, PHP/)
  assert.doesNotMatch(texto, /Sim, Vue/)
  assert.match(texto, /Vue\.js.*não achei a resposta/s)
})

it('ressalva em chamada da LLM tira o "Sim"; empresa que não consta também', () => {
  const fala = (...chamadas: Pedido[]) => Cerebro.falaEmTexto(Cerebro.executar(chamadas).fala)
  assert.doesNotMatch(fala(c('verificar_habilidade', { termo: 'php', ressalva: 'outro' })), CONFIRMA)
  assert.doesNotMatch(fala(cv('experiencia', 'nasa'), hab('php')), CONFIRMA)
})

/** Rodada 2: achados médios */
const MEDIOS: [frase: string, chamadas: Pedido[], contem: string[], naoContem?: string[]][] = [
  ['qual a placa mãe', [setup('placa_mae')], ['ASUS TUF GAMING B760M-PLUS WIFI II', 'LGA1700']],
  ['qual a placa-mãe dele?', [setup('placa_mae')], ['ASUS']],
  ['placa mae', [setup('placa_mae')], ['ASUS']],
  ['qual o nome da mãe dele?', [sem('outro')], ['Não tenho']],
  ['ele sabe php e go?', [hab('php'), hab('go')], ['PHP', 'Não encontrei "Go"']],
  ['ele sabe php, java e go?', [hab('php'), hab('java'), hab('go')], ['Não encontrei "Go"', 'O que consta nas tecnologias do currículo é JavaScript']],
  ['ele sabe php e haskell?', [hab('php'), hab('haskell')], ['Não encontrei "Haskell"']],
  ['ele sabe haskell, php e go?', [hab('haskell'), hab('php'), hab('go')], ['Não encontrei "Haskell"']],
  ['em que empresa ele ta agora', [cv('emprego_atual')], ['SPDM'], ['B2Fly']],
  ['ele está procurando emprego?', [sem('outro')], ['Não tenho essa informação'], ['B2Fly']],
  ['como funciona o youtube downloader', [sem('outro'), c('listar_aplicacoes')], ['YouTube Downloader'], ['/ajuda']],
  ['desliga o computador', [c('nao_entendi')], ['Não entendi']],
  ['formata o pc', [c('nao_entendi')], ['Não entendi']],
  ['open vscode', [app('vscode')], ['Abri VSCode']],
  ['ele publicou app na loja?', [hab('app store')], ['B2Fly', 'Google Play']],
  ['quais apps ele publicou?', [c('listar_aplicacoes')], ['FileShare', 'App Store', 'B2Fly']],
  ['me manda o curriculo por email', [c('mostrar_curriculo', { pediu_envio: true })], ['Não envio']],
  ['o que é o SISGER?', [hab('sisger')], ['SPDM']],
  ['quantos downloads tem o seilacolor?', [sem('outro')], ['Não tenho']],
  ['qual o salario e a idade dele?', [sem('salario'), sem('idade')], ['Não tenho']],
  ['who is marcos?', [cv('quem')], ['Marcos Paulo']],
  ['where does he work?', [cv('emprego_atual')], ['SPDM']],
  ['how old is he?', [sem('idade')], ['Não tenho']],
  ['does he speak english?', [cv('idiomas')], ['Intermediário']],
  ['is he married?', [pessoal('estado_civil')], ['O Marcos é casado']]
]

for (const [frase, chamadas, contem, naoContem = []] of MEDIOS) {
  it(`médio: ${frase}`, async () => {
    const r = await falar(frase)
    assert.deepEqual(r.chamadas, chamadas)
    for (const trecho of contem) assert.ok(r.texto.includes(trecho), `faltou "${trecho}" em: ${r.texto}`)
    for (const trecho of naoContem) assert.ok(!r.texto.includes(trecho), `não podia ter "${trecho}" em: ${r.texto}`)
    assert.equal(r.texto.split('Não tenho essa informação').length <= 2, true, 'parágrafo repetido')
  })
}

it('nomes do Object.prototype não vazam', async () => {
  for (const nome of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf', 'isPrototypeOf']) {
    const frases = [
      `ele sabe ${nome}?`,
      `coloca o tema ${nome}`,
      `/tema ${nome}`,
      `o que ele fez na ${nome}?`,
      `/imprimir ${nome}`,
      `imprime no modelo ${nome}`,
      `/${nome}`,
      `abre o ${nome}`,
      nome,
      `ele sabe php e ${nome}?`
    ]
    for (const frase of frases) assert.doesNotMatch((await falar(frase)).texto, /native code|\[object|undefined/, frase)
    for (const ch of [
      hab(nome),
      cv('experiencia', nome),
      c('trocar_tema', { tema: nome }),
      c('imprimir_curriculo', { modelo_pedido: nome })
    ]) {
      assert.doesNotMatch(Cerebro.falaEmTexto(Cerebro.executar([ch]).fala), /native code|\[object|undefined/, nome)
    }
  }
  assert.match((await falar('ele sabe constructor?')).texto, /Não encontrei "Constructor" com essas palavras no currículo/)
})

it('modelo de impressão que não existe avisa e lista os 6', async () => {
  for (const frase of [
    'imprime o currículo no modelo gamer',
    '/imprimir gamer',
    'quero o currículo no estilo gamer em pdf',
    'quero o modelo gamer'
  ]) {
    const r = await falar(frase)
    assert.deepEqual(r.chamadas, [c('imprimir_curriculo', { modelo_pedido: 'gamer' })], frase)
    assert.match(r.texto, /^Não tenho o modelo Gamer/)
    for (const l of DADOS.layoutsImpressao) assert.ok(r.texto.includes(l.nome), l.nome)
    assert.deepEqual(semRotulo(r.acoes), [abrir('impressao', { layout: DADOS.layoutPadrao, ocultar: [] })])
  }
  for (const frase of [
    'imprime o currículo',
    '/imprimir sem projetos',
    'quero o currículo em pdf',
    'imprime no modelo padrão',
    'imprime o currículo no formato pdf'
  ]) {
    assert.ok(!('modelo_pedido' in (await falar(frase)).chamadas[0].parametros), frase)
  }
})

it('"essa janela" é a da frente, fora o chat', async () => {
  const varias = janelas('vscode', 'fotos', 'setup') // SO.contexto() entrega de trás para a frente
  assert.deepEqual(semRotulo((await falar('fecha essa janela', varias)).acoes), [{ tipo: 'fechar', alvo: 'setup' }])
  varias.janelas[3].estado = 'minimizada'
  assert.deepEqual(semRotulo((await falar('minimiza essa janela', varias)).acoes), [{ tipo: 'minimizar', alvo: 'fotos' }])
  assert.deepEqual(semRotulo((await falar('restaura essa janela', varias)).acoes), [{ tipo: 'restaurar', alvo: 'setup' }])
  varias.janelas[0].ativa = false
  varias.janelas[1].ativa = true
  assert.deepEqual(semRotulo((await falar('fecha essa janela', varias)).acoes), [{ tipo: 'fechar', alvo: 'vscode' }])
  for (const frase of ['fecha essa janela', 'minimiza essa janela', 'fecha']) {
    const r = await falar(frase, janelas())
    assert.equal(r.acoes.length, 0)
    assert.match(r.texto, /Não há outra janela aberta/)
  }
})
