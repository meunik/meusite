import assert from 'node:assert/strict'
import { it } from 'vitest'
import { PC } from '@/cerebro/conhecimento/dados'
import { DADOS } from '@/dados'
import { APARELHOS } from './frases'
import { CONFIRMA, Cerebro, c, falar, semHtml } from './apoio'

for (const [frase, contem, naoContem = []] of APARELHOS) {
  it(`aparelho: ${frase}`, async () => {
    const r = await falar(frase)
    assert.doesNotMatch(r.texto, CONFIRMA, r.texto)
    for (const trecho of contem) assert.ok(r.texto.includes(trecho), `faltou "${trecho}" em: ${r.texto}`)
    for (const trecho of naoContem) assert.ok(!r.texto.includes(trecho), `não podia ter "${trecho}" em: ${r.texto}`)
    assert.equal(r.acoes.length, 0)
    assert.ok(!r.chamadas.some((ch) => ch.ferramenta === 'nao_entendi'), JSON.stringify(r.chamadas))
    semHtml(r)
  })
}

/* Varredura: cada item do setup, cada atributo. Nenhum valor de outro item, e o que falta é dito que falta. */
const S = {
  ...PC,
  perifericos: DADOS.setup.perifericos ?? [],
  armazenamento: DADOS.setup.armazenamento ?? [],
  outrosDispositivos: DADOS.setup.outrosDispositivos ?? []
}

type Item = [nome: string, dados: object]
const ITENS: Item[] = [
  ...S.video.monitores.map((m): Item => [`monitor ${m.nome}`, m]),
  ...S.armazenamento.map((d): Item => [d.modelo ?? '', d]),
  ...S.perifericos.map((p): Item => [p.nome, p]),
  ...S.outrosDispositivos.map((o): Item => [o.nome, o]),
  ['processador', { nome: S.cpu.nome }],
  ['placa mãe', { nome: S.placaMae.nome, socket: S.placaMae.socket }],
  ['placa de vídeo', { nome: S.video.gpu.nome, fabricante: S.video.gpu.fabricante }],
  ['monitor LG', S.video.monitores[0]],
  ['aoc', S.video.monitores[1]],
  ['macbook', S.outrosDispositivos[0]],
  ['notebook', S.outrosDispositivos[0]],
  ['laptop', S.outrosDispositivos[0]],
  ['mac', S.outrosDispositivos[0]],
  ['tablet', S.outrosDispositivos[1]],
  ['galaxy tab', S.outrosDispositivos[1]],
  ['ssd kingston fury', S.armazenamento[0]],
  ['hd seagate', S.armazenamento[3]],
  ['mouse', S.perifericos[0]],
  ['teclado', S.perifericos[1]],
  ['cadeira', S.perifericos[2]],
  ['fone', S.perifericos[3]],
  ['microfone', S.perifericos[4]],
  ['caixa de som', S.perifericos[5]]
]

/* atributo perguntado e como reconhecer, no registro, que ele existe */
const ATRIBUTOS: [string, RegExp][] = [
  ['a memória ram', /\bRAM\b/],
  ['o processador', /Silicon/],
  ['a placa de vídeo', /^$/],
  ['o armazenamento', /"capacidade"/],
  ['a capacidade', /"capacidade"|\bRAM\b/],
  ['a tela', /"resolucao"/],
  ['o tamanho', /"tamanho"/],
  ['a resolução', /"resolucao"/],
  ['a taxa de atualização', /Hz"/],
  ['a cor', /"cor"/],
  ['a potência', /\dW\b/],
  ['a bateria', /^$/],
  ['a velocidade', /^$/]
]

const folhas = (o: object) =>
  Object.entries(o)
    .filter(([k]) => !['icone', 'categoria'].includes(k))
    .flatMap(([, v]) => String(v).split(', '))

const VALORES = [...ITENS.map(([, d]) => d), { a: S.memoriaRam.quantidade, b: S.memoriaRam.detalhes }]
  .flatMap(folhas)
  .filter((v) => v.length > 2)

it('varredura: nenhum valor de um item na resposta sobre outro', async () => {
  const erros = []
  let perguntas = 0
  for (const [nome, dados] of ITENS) {
    const proprio = JSON.stringify(dados).replace(/\\"/g, '"')
    const alheios = [...new Set(VALORES)].filter((v) => !proprio.toLowerCase().includes(v.toLowerCase()))
    for (const [atributo, existe] of ATRIBUTOS) {
      if (nome === 'processador' && atributo === 'o processador') continue
      if (nome === 'placa de vídeo' && atributo === 'a placa de vídeo') continue
      for (const frase of [
        `qual ${atributo} do ${nome}?`,
        `${atributo.slice(2)} do ${nome}`,
        `o ${nome} dele tem ${atributo.slice(2)}?`,
        `ele tem ${nome}? qual ${atributo} dele?`
      ]) {
        // na segunda frase, peça de computador depois de um periférico é do PC, e a fala diz isso
        if (
          /^ele tem/.test(frase) &&
          !S.outrosDispositivos.some((o) => o === dados) &&
          /memória|processador|placa|armaz|tela|capacidade/.test(atributo)
        )
          continue
        perguntas++
        const { texto } = await falar(frase)
        const vazou = alheios.filter((v) =>
          new RegExp(`(^|[^\\p{L}\\d])${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\d])`, 'iu').test(texto)
        )
        if (vazou.length) erros.push(`${frase} => vazou ${vazou.join(' / ')} em: ${texto}`)
        if (!existe.test(proprio) && !/não informam|Não tenho|não achei/i.test(texto)) erros.push(`${frase} => não disse que falta: ${texto}`)
        if (existe.test(proprio) && /Não tenho|Não achei|Não entendi/.test(texto)) erros.push(`${frase} => tem o dado e negou: ${texto}`)
      }
    }
  }
  console.log(`  (${perguntas} perguntas na varredura)`)
  assert.equal(erros.length, 0, `${erros.length} erros\n${erros.slice(0, 40).join('\n')}`)
})

it('trava da LLM: aparelhos e atributos', () => {
  const fala = (parametros: object) => Cerebro.falaEmTexto(Cerebro.executar([c('consultar_setup', parametros)]).fala)
  assert.doesNotMatch(fala({ itens: ['memoria'], aparelhos: ['MacBook Air M2'] }), /64GB/)
  assert.match(fala({ itens: ['outros'], aparelhos: ['MacBook Air M2'], atributos: ['armazenamento'] }), /não informam o armazenamento/)
  assert.match(fala({ itens: ['outros'], aparelhos: ['toString'] }), /Não entendi/)
  assert.match(fala({ itens: ['outros'], atributos: ['constructor'] }), /Não entendi/)
})
