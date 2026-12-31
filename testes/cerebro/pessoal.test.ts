import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import { DADOS } from '@/dados'
import { falar, pessoal } from './apoio'
import { conversar } from './conversar'

const CASADO = 'O Marcos é casado.'
const SEM_FILHOS = 'O Marcos não tem filhos e tem um gato gordo.'
const GATO = 'O Marcos tem um gato gordo.'
const SO_ISSO = 'Mais do que isso não está nos dados dele.'

/** A última resposta da conversa, sem a linha da foto. */
const dizer = async (conversa: string) => (await conversar(conversa.split(' -> '))).ultimo.texto.split('\n').filter((linha) => !linha.startsWith('Foto: '))

describe('vida pessoal', () => {
  it.each([
    ...['ele é casado?', 'você é casado?', 'vc namora?', 'o marcos tem namorada?', 'ele é solteiro?', 'qual o estado civil dele?', 'ele tem mulher?', 'mostra a foto da esposa dele', 'is he married?'].map((f) => [f, CASADO]),
    ...['ele tem filhos?', 'você tem filho?', 'quantos filhos ele tem?', 'ele é pai?', 'ele tem crianças?'].map((f) => [f, SEM_FILHOS]),
    ...['ele tem pet?', 'ele tem animal de estimação?', 'ele gosta de animais?', 'qual seu gosto de animais?', 'qual o animal favorito dele?', 'ele prefere cachorro ou gato?', 'ele tem cachorro?', 'mostra o gato'].map((f) => [f, GATO]),
    ...['ele é casado e tem filhos?', 'ele é casado? tem filhos? tem pet?', 'ele tem família?', 'me fala da vida pessoal dele'].map((f) => [f, 'O Marcos é casado, não tem filhos e tem um gato gordo.'])
  ])('%s', async (frase, certa) => {
    const { fala, texto } = await falar(frase)
    assert.equal(texto, `${certa}\nFoto: ${DADOS.pessoal.foto.descricao}`)
    assert.deepEqual(fala.filter((b) => b.tipo === 'imagem'), [{ tipo: 'imagem', ...DADOS.pessoal.foto }])
  })

  it.each([
    ['qual o nome da esposa dele?', [CASADO, SO_ISSO]],
    ['ele é casado com uma médica, né?', [CASADO, SO_ISSO]],
    ['qual a raça do gato?', [GATO, SO_ISSO]],
    ['ele é casado? -> qual o nome dela?', [CASADO, SO_ISSO]],
    ['ele é casado? -> onde ela trabalha?', [CASADO, SO_ISSO]],
    ['ele tem pet? -> qual o nome dele?', [GATO, SO_ISSO]],
    ['ele tem pet? -> qual a raça?', [GATO, SO_ISSO]],
    ['ele é casado? -> e filhos?', [SEM_FILHOS]]
  ])('não inventa o que não está nos dados: %s', async (conversa, certa) => assert.deepEqual(await dizer(conversa), certa))

  it.each([
    ['ele é casado? -> qual o nome dele?', 'Marcos Paulo'],
    ['ele tem pet? -> onde ele trabalha?', 'SPDM'],
    ['ele é casado? -> me fala mais', 'Não tenho mais detalhes'],
    ['quem é o pai dele?', 'Não tenho essa informação'],
    ['ele trabalhou com clínicas da família na spdm?', 'Clínicas da Família']
  ])('continua sendo outra pergunta: %s', async (conversa, trecho) => {
    const texto = (await dizer(conversa)).join('\n')
    assert.ok(texto.toLowerCase().includes(trecho.toLowerCase()), texto)
    assert.ok(!texto.includes('gato gordo') && !texto.includes(CASADO), texto)
  })

  it('duas perguntas, uma foto só', async () => {
    const { chamadas, fala } = await falar('ele é casado? ele tem gato?')
    assert.deepEqual(chamadas, [pessoal('estado_civil', 'pets')])
    assert.equal(fala.filter((b) => b.tipo === 'imagem').length, 1)
  })
})
