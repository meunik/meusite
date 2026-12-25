import assert from 'node:assert/strict'
import { it, vi } from 'vitest'
import { DADOS } from '@/dados'
import * as executores from '@/cerebro/executores'
import { FERRAMENTAS_DE_CONVERSA } from '@/cerebro/catalogo/conversa'
import { REGISTROS } from '@/cerebro/conhecimento/aparelhos'
import { nomeCurto } from '@/cerebro/conhecimento/empresas'
import { nomesDaFamilia } from '@/cerebro/conhecimento/familias'
import { memoriaVazia } from '@/cerebro/conversa/lembrar'
import { resolver } from '@/cerebro/conversa/resolver'
import { nomeDaTecnologia } from '@/dados/tecnologias'
import type { Familia, Memoria } from '@/tipos/cerebro'
import { ATUAL, B2, CONFIRMA, EMP, OFICIO, VIVA, casos, habilidades, tituloDe } from './apoio'
import { conversar } from './conversar'

const NOMES = EMP.map(nomeCurto)
const ESCLARECE = 'pedir_esclarecimento'
const ferramentas = (chamadas: { ferramenta: string }[]) => chamadas.map((ch) => ch.ferramenta)
const ultimo = async (...mensagens: string[]) => (await conversar(mensagens)).ultimo
const outras = (nome: string) => NOMES.filter((n) => n !== nome)

/* ---------- Escolher o assunto ---------- */

it('CA-256: assunto dito com todas as letras ganha do que se lembra', async () => {
  const r = await ultimo('o que ele fez na b2fly?', 'o que ele fez na viva rio?')
  assert.ok(r.texto.includes(tituloDe(VIVA)) && !r.texto.includes('B2Fly'))
  assert.match((await ultimo('o que ele fez na b2fly?', 'o que ele fez na viva rio?', 'qual o cargo dele lá?')).texto, /Viva Rio.*Backend/)
  assert.match((await ultimo('me fala do macbook', 'quanto de ram tem o pc?')).texto, /64GB/)
  assert.match((await ultimo('ele sabe docker?', 'onde ele usou typescript?')).texto, /TypeScript/)
})

it('CA-257: pergunta sem resposta, frase sem sentido e agradecimento não apagam o assunto', async () => {
  for (const nomeio of ['quanto ele ganhava lá?', 'asdfgh', 'valeu!', '/xyz', 'qual a idade dele?']) {
    const { texto } = await ultimo('o que ele fez na b2fly?', nomeio, 'quais tecnologias ele usou lá?')
    assert.ok(texto.startsWith('Tecnologias registradas em B2Fly'), `${nomeio}\n${texto}`)
  }
})

it('um esclarecimento também não troca o assunto, e a resposta a ele completa a pergunta', async () => {
  const { passos } = await conversar(['quais tecnologias ele usou lá?', 'na b2fly', 'e na viva rio?'])
  assert.deepEqual(ferramentas(passos[0].chamadas), [ESCLARECE])
  assert.ok(passos[1].texto.startsWith('Tecnologias registradas em B2Fly'))
  assert.ok(passos[2].texto.startsWith('Tecnologias registradas em Viva Rio'))
})

it('CA-259: a resposta que veio do contexto diz de quem é', async () => {
  for (const [nome, e] of EMP.map((e) => [nomeCurto(e), e] as const)) {
    for (const pergunta of ['o que ele fazia lá?', 'quais tecnologias ele usou lá?', 'qual o cargo dele lá?', 'quando ele entrou lá?', 'quais resultados ele teve lá?'])
      assert.ok((await ultimo(`me fala da ${nome}`, pergunta)).texto.includes(e.empresa.split(' - ')[0]), `${nome}: ${pergunta}`)
  }
})

it('CA-256 a CA-259: "voltando no emprego" depois de três outros assuntos', async () => {
  const meio = ['qual o teclado dele?', 'muda pro tema claro', 'ele fala inglês?']
  for (const e of EMP) {
    const { texto } = await ultimo(`o que ele fez na ${nomeCurto(e)}?`, ...meio, 'voltando no emprego, quais tecnologias ele usou lá?')
    assert.ok(texto.startsWith(`Tecnologias registradas em ${e.empresa}`), texto)
  }
})

/* ---------- O que não pode virar fato ---------- */

it('premissa falsa não entra na memória', async () => {
  for (const empresa of ['google', 'microsoft', 'nasa', 'petrobras']) {
    const { passos } = await conversar(['me fala da b2fly', `ele trabalhou na ${empresa}, né?`, 'o que ele fazia lá?'])
    assert.deepEqual(ferramentas(passos[2].chamadas), [ESCLARECE], passos[2].texto)
    assert.ok(!JSON.stringify(passos[1].memoria.porFamilia.emprego?.entidades).includes(empresa))
  }
})

it('"lá" com cada empresa e cada tecnologia: nunca fala de outra empresa nem diz "Sim" sem estar nos dados', async () => {
  let total = 0
  for (const e of EMP) {
    const nome = nomeCurto(e)
    const daEmpresa = [e.descricao, ...e.realizacoes, ...e.stacks.map(nomeDaTecnologia)].join(' ').toLowerCase()
    for (const tecnologia of [...habilidades, 'Kubernetes', 'Rust', 'Angular']) {
      for (const pergunta of [`e lá ele usava ${tecnologia}, né?`, `ele usou ${tecnologia} lá?`, `ele é especialista em ${tecnologia} lá?`]) {
        const { texto, chamadas } = await ultimo(`me fala da ${nome}`, pergunta)
        total++
        assert.ok(!chamadas.some((ch) => ch.ferramenta === 'nao_entendi'), pergunta)
        for (const outra of outras(nome)) assert.ok(!texto.includes(outra), `${nome}, ${pergunta}: ${outra}\n${texto}`)
        if (CONFIRMA.test(texto))
          assert.ok(!/especialista/.test(pergunta) && daEmpresa.includes(tecnologia.toLowerCase().replace(/\.js$/, '')), `${nome}, ${pergunta}\n${texto}`)
      }
    }
  }
  assert.ok(total > 200, String(total))
})

it('afirmação falsa sobre o emprego lembrado nunca é confirmada', async () => {
  const falsas = ['ele era gerente lá, né?', 'ele saiu de lá em 2010, né?', 'ele ficou lá 10 anos, né?', 'ele fundou a empresa lá, né?', 'ele ganhava bem lá, né?', 'ele criou o laravel lá, né?', 'depois de lá ele foi pra google, né?', 'ele odiava trabalhar lá, né?']
  for (const nome of NOMES)
    for (const falsa of falsas) assert.doesNotMatch((await ultimo(`me fala da ${nome}`, falsa)).texto, CONFIRMA, `${nome}: ${falsa}`)
})

it('"isso" com cada tecnologia: onde, há quanto tempo e nível, sempre dela e sem "Sim"', async () => {
  for (const tecnologia of habilidades) {
    for (const pergunta of ['onde ele usou isso?', 'há quanto tempo?', 'ele é especialista nisso, né?', 'em qual emprego ele usou?']) {
      const { texto, chamadas } = await ultimo(`ele sabe ${tecnologia}?`, pergunta)
      assert.doesNotMatch(texto, CONFIRMA, `${tecnologia}: ${pergunta}\n${texto}`)
      assert.doesNotMatch(texto, /\d+\+? anos/)
      assert.deepEqual(ferramentas(chamadas), ['verificar_habilidade'], `${tecnologia}: ${pergunta}`)
    }
    const { texto } = await ultimo(`ele sabe ${tecnologia}?`, 'onde ele usou isso?')
    for (const e of EMP.filter((x) => texto.includes(x.empresa))) {
      const dela = [e.descricao, ...e.realizacoes, ...e.stacks.map(nomeDaTecnologia)].join(' ').toLowerCase()
      // nome parecido é dito como parecido, e o que a linha cita é daquele emprego
      const linha = texto.match(/nome mais parecido/) ? texto.split('\n').find((l) => l.includes(e.empresa))?.match(/: (.+), nas tecnologias\.$/)?.[1] : undefined
      assert.ok((linha ? [linha] : tecnologia.split('/')).some((t) => dela.includes(t.toLowerCase().replace(/\.js$/, ''))), `${tecnologia} em ${e.empresa}`)
    }
  }
})

it('"dele" com cada item do setup: só o registro dele responde', async () => {
  for (const registro of REGISTROS) {
    for (const pergunta of ['qual a cor dele?', 'e a bateria?', 'qual a potência?']) {
      const { texto, chamadas } = await ultimo(`me fala do ${registro.nome}`, pergunta)
      const demais = REGISTROS.filter((r) => r.nome !== registro.nome && !registro.nome.includes(r.nome) && !r.nome.includes(registro.nome))
      if (!chamadas.some((ch) => ch.ferramenta === 'consultar_setup')) continue
      for (const outro of demais.filter((r) => r.item !== registro.item)) assert.ok(!texto.includes(outro.nome), `${registro.nome}, ${pergunta}\n${texto}`)
      assert.doesNotMatch(texto, CONFIRMA)
    }
  }
})

it('a peça de um aparelho nunca é respondida com a de outro', async () => {
  assert.match((await ultimo('qual a placa de video dele?', 'quanto de memória tem?')).texto, /não informam a memória da placa de vídeo/)
  const { texto } = await ultimo('me fala do macbook', 'ele tem 64gb de ram, né?')
  assert.ok(texto.includes('8GB RAM') && !texto.includes('DDR5'), texto)
})

it('o resolver só usa nomes que existem nos dados', async () => {
  const inicios = ['me fala da b2fly', 'quais foram os empregos dele?', 'ele trabalhou na google, né?', 'ele sabe docker?', 'ele sabe rust?', 'que projetos ele tem?', 'quais monitores ele tem?', 'me fala do macbook', 'abre o vscode', 'imprime o currículo']
  const continuacoes = ['o que ele fazia lá?', 'e antes disso?', 'onde ele usou isso?', 'me fala mais', 'me fala do segundo', 'abre', 'e a outra?', 'qual a cor?', 'qual é o maior?', 'no moderno', 'fecha', 'o que ele fazia nesses empregos?']
  const nomes = new Set<unknown>(
    (['emprego', 'setup', 'tecnologia', 'projeto', 'aplicacao', 'formacao', 'idioma', 'janela', 'tema', 'impressao'] as Familia[]).flatMap(nomesDaFamilia)
  )
  for (const inicio of inicios) {
    const { memoria } = await ultimo(inicio)
    for (const lembrada of Object.values(memoria.porFamilia))
      for (const nome of [...(lembrada?.entidades ?? []), ...(lembrada?.mostrado ?? [])]) assert.ok(nomes.has(nome), `${inicio}: ${nome}`)
    for (const frase of continuacoes) {
      const continuacao = resolver(frase, memoria)
      if (continuacao.tipo !== 'resolvida') continue
      for (const { parametros: p } of continuacao.chamadas ?? [])
        for (const nome of [p.empresa, p.termo, p.alvo, p.tema, ...(p.empresas ?? []), ...(p.projetos ?? []), ...(p.aparelhos ?? [])])
          assert.ok(nome === undefined || nomes.has(nome), `${inicio} -> ${frase}: ${nome}`)
    }
  }
})

/* ---------- Vencer, quebrar, limpar ---------- */

it('a memória vence com 12 mensagens sem o assunto ou com 30 minutos parada', async () => {
  const pergunta = 'quais tecnologias ele usou lá?'
  const enche = (n: number) => Array.from({ length: n }, () => 'qual a idade dele?')
  assert.ok((await ultimo('me fala da b2fly', ...enche(8), pergunta)).texto.includes('B2Fly'))
  assert.deepEqual(ferramentas((await ultimo('me fala da b2fly', ...enche(13), pergunta)).chamadas), [ESCLARECE])
  const depoisDe = async (minutos: number) => (await conversar(['me fala da b2fly', pergunta], { intervalo: minutos * 60_000 })).ultimo
  assert.ok((await depoisDe(29)).texto.includes('B2Fly'))
  assert.deepEqual(ferramentas((await depoisDe(31)).chamadas), [ESCLARECE])
})

it('memória malformada ou com nome que não existe não quebra nem é usada', async () => {
  const chamada = { ferramenta: 'consultar_curriculo', parametros: { topico: 'experiencia', empresa: 'Google' } }
  const falsa = { ...memoriaVazia(), turno: 1, em: 1_000_000, foco: 'emprego', porFamilia: { emprego: { entidades: ['Google'], mostrado: ['Google'], chamada, turno: 1 } } }
  const ruins: unknown[] = [null, 3, 'x', [], {}, { foco: 'x' }, { ...memoriaVazia(), porFamilia: null }, { ...memoriaVazia(), foco: 'emprego', porFamilia: { emprego: 5 } }, falsa]
  for (const memoria of ruins) {
    const { ultimo: r } = await conversar(['o que ele fazia lá?'], { memoria: memoria as Memoria })
    assert.deepEqual(ferramentas(r.chamadas), [ESCLARECE], JSON.stringify(memoria))
    assert.ok(!r.texto.includes('Google'))
  }
})

it('CA-264: /limpar apaga o contexto', async () => {
  const { memoria } = await ultimo('me fala da b2fly', '/limpar')
  assert.deepEqual(memoria.porFamilia, {})
  assert.equal(memoria.foco, null)
})

it('um erro interno devolve a memória que entrou: a conversa continua de onde estava', async () => {
  const { memoria } = await ultimo('me fala da b2fly')
  const silencio = vi.spyOn(console, 'error').mockImplementation(() => {})
  const original = executores.EXECUTORES.consultar_curriculo
  executores.EXECUTORES.consultar_curriculo = () => {
    throw new Error('quebrou')
  }
  try {
    const { ultimo: r } = await conversar(['quem é o marcos?'], { memoria })
    assert.deepEqual(ferramentas(r.chamadas), ['nao_entendi'])
    assert.equal(r.memoria, memoria)
    assert.equal(silencio.mock.calls.length, 1)
  } finally {
    executores.EXECUTORES.consultar_curriculo = original
    silencio.mockRestore()
  }
  assert.ok((await conversar(['quais tecnologias ele usou lá?'], { memoria })).ultimo.texto.includes('B2Fly'))
})

/* ---------- O resto do que se entende ---------- */

it('exemplos das ferramentas da conversa, depois do que cada um supõe', async () => {
  const antes: Record<string, string> = { pedir_esclarecimento: '/limpar', nada_mais: 'o que ele faz na spdm?', consultar_projeto: 'que projetos ele tem?', consultar_trabalho: '/limpar', comparar_setup: 'quais monitores ele tem?' }
  for (const { nome, exemplos } of FERRAMENTAS_DE_CONVERSA) {
    for (const e of exemplos) {
      const inicio = e.parametros.sobre === 'idioma' ? ['quais idiomas ele fala?'] : [antes[nome]]
      if (e.parametros.pediu_link) inicio.push('me fala do primeiro')
      assert.ok(ferramentas((await ultimo(...inicio, e.frase)).chamadas).includes(nome), e.frase)
    }
  }
})

it('sequências fora do roteiro: a ferramenta certa, com o parâmetro certo', async () => {
  const cv = (parametros: object) => ({ ferramenta: 'consultar_curriculo', parametros })
  const tec = (termo: string, ressalva: string) => ({ ferramenta: 'verificar_habilidade', parametros: { termo, ressalva } })
  const [spdm, viva, b2, oficio] = NOMES
  for (const [mensagens, esperada] of casos<[string[], object]>([
    [['quais foram os empregos dele?', 'quais tecnologias ele usou neles?'], cv({ topico: 'tecnologias_do_emprego', empresas: NOMES })],
    [['quais foram os empregos dele?', 'e nesse segundo?'], cv({ topico: 'experiencia', empresa: viva })],
    [['quais foram os empregos anteriores dele?', 'o que ele fazia no segundo?'], cv({ topico: 'atividades', empresas: [b2] })],
    [['quais foram os empregos anteriores dele?', 'e depois disso?'], cv({ topico: 'experiencia', ordem: 'posterior', empresa: viva })],
    [['quais foram os empregos anteriores dele?', 'e hoje?'], cv({ topico: 'emprego_atual' })],
    [['quais foram os empregos dele?', 'em quais deles ele usou docker?'], tec('docker', 'onde')],
    [['me fala da spdm', 'e no anterior?', 'e o cargo?'], cv({ topico: 'cargo', empresas: [viva] })],
    [['quais tecnologias ele usou na spdm?', 'me fala da spdm', 'quais tecnologias ele usou lá?', 'e no anterior?'], cv({ topico: 'tecnologias_do_emprego', empresas: [viva] })],
    [['ele sabe docker?', 'onde ele usou?', 'e vue?'], tec('vue', 'onde')],
    [['o que ele fazia no cartório?', 'quanto tempo ele ficou lá?'], cv({ topico: 'periodo', empresas: [oficio] })],
    [['quem é o marcos?', 'me fala mais'], cv({ topico: 'emprego_atual' })],
    [['quem é o marcos?', 'me fala mais', 'me fala mais'], cv({ topico: 'resultados', empresas: [spdm] })],
    [['ele usava php no emprego anterior?', 'o que ele fazia lá?'], cv({ topico: 'atividades', empresas: [viva] })],
    [['onde ele estava em 2020?', 'e em 2017?'], { ferramenta: 'consultar_periodo', parametros: { ano: '2017' } }],
    [['me mostra o setup dele', 'imprime isso', 'sim'], { ferramenta: 'imprimir_curriculo', parametros: {} }]
  ]))
    assert.deepEqual((await ultimo(...mensagens)).chamadas, [esperada], mensagens.join(' -> '))
})

it('duas leituras possíveis: o chat pergunta em vez de escolher', async () => {
  for (const mensagens of [
    ['quais foram os empregos dele?', 'me fala do primeiro'],
    ['quais foram os empregos dele?', 'o que ele fazia lá?'],
    ['ele trabalhou na spdm e na b2fly?', 'qual o cargo dele lá?'],
    ['que projetos ele tem?', 'abre'],
    ['qual o teclado dele?', 'e antes disso?']
  ]) {
    const r = await ultimo(...mensagens)
    assert.deepEqual(ferramentas(r.chamadas), [ESCLARECE], mensagens.join(' -> '))
    assert.ok(r.sugestoes.length >= 2 && !r.acoes.length)
  }
})

it('na mesma mensagem, a segunda pergunta usa a primeira', async () => {
  const { texto } = await ultimo('o que ele fez na b2fly? quais tecnologias ele usou lá?')
  assert.ok(texto.includes('Tecnologias registradas em B2Fly') && !texto.includes('TypeScript'))
  const r = await ultimo('onde ele trabalha hoje? e antes disso?')
  assert.ok(r.texto.includes(ATUAL.empresa) && r.texto.includes(tituloDe(VIVA)) && !r.texto.includes(tituloDe(OFICIO)))
})

it('mais de três assuntos na mensagem: o chat diz que respondeu só parte', async () => {
  const PARTE = 'Respondi só parte'
  const quatro = 'ele sabe php? qual o teclado dele? onde ele mora? qual a formação dele?'
  assert.ok((await ultimo(quatro)).texto.includes(PARTE))
  assert.ok(!(await ultimo('ele sabe php? qual o teclado dele? onde ele mora?')).texto.includes(PARTE))
})

it('impressão: o que se pede depois muda a folha e guarda o resto', async () => {
  const { argumentos } = await conversar(['imprime o currículo no moderno sem projetos', 'sem idiomas também', 'no compacto', 'coloca os projetos de volta'])
  assert.deepEqual(argumentos.impressao, { layout: 'compacto', ocultar: ['idiomas'] })
  assert.ok(DADOS.layoutsImpressao.some((l) => l.id === 'compacto') && B2)
})
