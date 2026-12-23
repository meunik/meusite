import assert from 'node:assert/strict'
import { it } from 'vitest'
import { APARELHOS, EM_PARTES, PREMISSAS } from './frases'
import { CONFIRMA, Cerebro, DO_PC, type Pedido, c, citadas, cv, dizer, falar, hab, semOpcionais, setup } from './apoio'

for (const [frase] of [...PREMISSAS, ...EM_PARTES]) {
  it(`descuidada, premissa: ${JSON.stringify(frase)}`, () => {
    const certas = Cerebro.interpretar(frase)
    const soHabilidade = certas.filter((ch) => ch.ferramenta === 'verificar_habilidade')
    const tentativas = [
      semOpcionais(certas),
      semOpcionais(soHabilidade),
      citadas(frase)
        .slice(0, 3)
        .map((h) => hab(h))
    ].filter((t) => t.length)
    for (const chamadas of tentativas) {
      for (const contexto of [{ pergunta: frase }, undefined]) {
        const texto = dizer(chamadas, contexto)
        assert.doesNotMatch(texto, CONFIRMA, `${JSON.stringify(chamadas)} => ${texto}`)
      }
    }
  })
}

/** Quem esquece o assunto não diz que o dado falta: a fala passa a ser a de quem não achou. */
const semOAssunto = (chamadas: Pedido[], trecho: string) =>
  trecho === 'Não tenho essa informação' && chamadas.some((ch) => ch.ferramenta === 'sem_informacao' && !Object.keys(ch.parametros).length)
    ? 'Não achei uma resposta'
    : trecho

for (const [frase, contem, naoContem = []] of APARELHOS) {
  it(`descuidada, aparelho: ${frase}`, () => {
    const certas = Cerebro.interpretar(frase)
    // além de esquecer o aparelho, pede a peça pelo nome dela, que é a do PC
    const pelaPeca = certas.map((ch) => {
      const pecas = (ch.parametros.atributos || []).filter((a) =>
        ['cpu', 'placa_mae', 'memoria', 'gpu', 'monitores', 'armazenamento'].includes(a)
      )
      return ch.ferramenta === 'consultar_setup' && pecas.length ? setup(...pecas) : ch
    })
    const tentativas = [semOpcionais(certas), semOpcionais(pelaPeca)]
    if (/ipad/.test(frase)) tentativas.push([setup('cpu')])
    for (const chamadas of tentativas) {
      const texto = dizer(chamadas, { pergunta: frase })
      assert.doesNotMatch(texto, CONFIRMA, texto)
      for (const trecho of contem) assert.ok(texto.includes(semOAssunto(chamadas, trecho)), `faltou "${trecho}" em: ${texto}`)
      for (const trecho of naoContem) assert.ok(!texto.includes(trecho), `não podia ter "${trecho}" em: ${texto}`)
      const solto = dizer(chamadas) // sem a pergunta, peça do PC só sai dita como do PC
      if (DO_PC.slice(0, 9).some((v) => solto.includes(v)) && !/Kingston|KINGSTON|Seagate|ASUS|RX 6750/.test(frase)) {
        assert.ok(solto.includes('No PC dele:') || !chamadas.some((ch) => ch.parametros.itens?.includes('memoria')), solto)
      }
    }
  })
}

it('sem a pergunta, ou com termo que não está nela, a fala é neutra', () => {
  for (const contexto of [undefined, null, {}, { pergunta: '' }, { pergunta: 42 }, { pergunta: 'ele sabe vue?' }, { pergunta: '/php' }]) {
    assert.match(dizer([hab('php')], contexto), /^Nos dados dele consta: PHP/, JSON.stringify(contexto))
  }
  assert.match(dizer([hab('javascript')], { pergunta: 'ele sabe java?' }), /^Nos dados dele consta: JavaScript/)
  assert.match(dizer([cv('experiencia', 'SPDM'), hab('php')]), /^Nos dados dele consta: PHP/)
})

it('com a pergunta simples, o executar confirma sozinho', () => {
  for (const [frase, termo] of [
    ['ele sabe docker?', 'Docker'],
    ['ele sabe vue?', 'Vue.js'],
    ['ele manja de js?', 'JavaScript'],
    ['ele usa php na spdm?', 'PHP']
  ]) {
    assert.ok(dizer([hab(termo)], { pergunta: frase }).startsWith(`Sim, ${termo}`), frase)
  }
})

it('parâmetro só tira: ressalva a mais tira o "Sim", aparelho errado não vale', () => {
  for (const ressalva of ['tempo', 'nivel', 'sistema', 'onde', 'neutra', 'outro']) {
    assert.doesNotMatch(dizer([c('verificar_habilidade', { termo: 'php', ressalva })], { pergunta: 'ele sabe php?' }), CONFIRMA, ressalva)
  }
  const outro = dizer([c('consultar_setup', { itens: ['outros'], aparelhos: ['Galaxy Tab S6'] })], {
    pergunta: 'quanta ram tem o macbook?'
  })
  assert.ok(outro.includes('8GB RAM') && !outro.includes('Galaxy'), outro)
})

it('empresa da pergunta vale mesmo sem a chamada da empresa', () => {
  assert.match(dizer([hab('python')], { pergunta: 'ele trabalha com python na spdm?' }), /^Python não aparece na experiência SPDM/)
  assert.doesNotMatch(dizer([cv('experiencia', 'SPDM'), hab('php')], { pergunta: 'ele usa php na figma?' }), CONFIRMA)
})

it('premissa depois do limite de leitura também tira o "Sim"', async () => {
  const frase = `ele sabe php?${' certo?'.repeat(100)} desde 2005, né?`
  assert.doesNotMatch((await falar(frase)).texto, CONFIRMA)
})

it('premissa em frase separada da empresa', async () => {
  assert.doesNotMatch((await falar('ele usa ios há 10 anos? trabalhou na b2fly?')).texto, CONFIRMA)
})

it('o chat executa de novo as chamadas da resposta, sem a pergunta, e a fala não muda', async () => {
  const frase = 'ele sabe php? quais repositórios ele tem?'
  const primeira = await falar(frase, {})
  assert.match(primeira.texto, /^Sim, PHP/)
  assert.equal(dizer(primeira.chamadas, {}), primeira.texto)
})

it('repositório plantado no contexto não vira link', () => {
  const bom = { nome: 'a.b-c_d', url: 'https://github.com/meunik/a.b-c_d', linguagem: '[x](https://example.com)' }
  const ruins = [
    { nome: 'falso', url: 'https://example.com/falso' },
    { nome: 'falso', url: 'https://github.com/outro/falso' },
    { nome: 'falso', url: 'https://github.com/meunik.example.com/falso' },
    { nome: 'falso](https://example.com)', url: 'https://github.com/meunik/falso' },
    { nome: 'falso', url: 'https://github.com/meunik/falso)[x](https://example.com' },
    { nome: 'falso', url: 7 },
    'falso'
  ]
  const texto = dizer([c('listar_repositorios')], { repositorios: { estado: 'ok', itens: [bom, ...ruins], erro: null } })
  assert.ok(texto.includes('a.b-c_d') && !/falso|example/.test(texto), texto)
})
