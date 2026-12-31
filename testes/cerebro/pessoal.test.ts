import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import { DADOS } from '@/dados'
import { falar, pessoal } from './apoio'
import { conversar } from './conversar'

const CASADO = 'O Marcos é casado com a Luiza, o amor da vida dele. ❤️'
const SEM_FILHOS = 'O Marcos não tem filhos, só o Salem, um gato gordo que é tratado como um. 🐈‍⬛'
const GATO = 'O Marcos tem o Salem, um gato gordo e muito amado. 🐈‍⬛'
const FAMILIA = 'O Marcos é casado com a Luiza e não tem filhos, só o Salem, um gato gordo e muito amado. ❤️'
const SO_ISSO = 'Mais do que isso não está nos dados dele.'

/** A última resposta da conversa, sem a linha da foto. */
const dizer = async (conversa: string) => (await conversar(conversa.split(' -> '))).ultimo.texto.split('\n').filter((linha) => !linha.startsWith('Foto: '))

describe('vida pessoal', () => {
  it.each([
    ...['ele é casado?', 'você é casado?', 'vc namora?', 'o marcos tem namorada?', 'ele é solteiro?', 'qual o estado civil dele?', 'ele tem mulher?', 'mostra a foto da esposa dele', 'is he married?', 'qual o nome da esposa dele?', 'como se chama a esposa dele?', 'quem é a esposa dele?', 'com quem ele é casado?', 'quem é Luiza?', 'quem é a Luisa?', 'ele é casado com a Luiza?'].map((f) => [f, CASADO]),
    ...['ele tem filhos?', 'você tem filho?', 'quantos filhos ele tem?', 'ele é pai?', 'ele tem crianças?'].map((f) => [f, SEM_FILHOS]),
    ...['ele tem pet?', 'ele tem animal de estimação?', 'ele gosta de animais?', 'qual seu gosto de animais?', 'qual o animal favorito dele?', 'ele prefere cachorro ou gato?', 'ele tem cachorro?', 'mostra o gato', 'qual o nome do gato?', 'como o gato se chama?', 'quem é o Salem?', 'o Salem é gordo?'].map((f) => [f, GATO]),
    ...['ele é casado e tem filhos?', 'ele é casado? tem filhos? tem pet?', 'ele tem família?', 'me fala da vida pessoal dele'].map((f) => [f, FAMILIA])
  ])('%s', async (frase, certa) => {
    const { fala, texto } = await falar(frase)
    assert.equal(texto, `${certa}\nFoto: ${DADOS.pessoal.foto.descricao}`)
    assert.deepEqual(fala.filter((b) => b.tipo === 'imagem'), [{ tipo: 'imagem', ...DADOS.pessoal.foto }])
  })

  it.each([
    ['quantos anos tem a Luiza?', [CASADO, SO_ISSO]],
    ['como é a esposa dele?', [CASADO, SO_ISSO]],
    ['ele é casado com uma médica, né?', [CASADO, SO_ISSO]],
    ['qual a raça do gato?', [GATO, SO_ISSO]],
    ['ele é casado? -> qual o nome dela?', [CASADO]],
    ['ele tem pet? -> quem é ela?', [CASADO]],
    ['ele é casado? -> e o Salem?', [GATO]],
    ['ele é casado? -> onde ela trabalha?', [CASADO, SO_ISSO]],
    ['ele tem pet? -> qual o nome dele?', [GATO]],
    ['ele tem filhos? -> qual a raça dele?', [GATO, SO_ISSO]],
    ['ele tem pet? -> qual a raça?', [GATO, SO_ISSO]],
    ['ele é casado? -> e filhos?', [SEM_FILHOS]]
  ])('dá os nomes e não inventa o resto: %s', async (conversa, certa) => assert.deepEqual(await dizer(conversa), certa))

  it.each([
    ['ele é casado? -> qual o nome dele?', 'Marcos Paulo'],
    ['ele tem pet? -> onde ele trabalha?', 'SPDM'],
    ['ele é casado? -> me fala mais', 'Não tenho mais detalhes'],
    ['quem é o pai dele?', 'Não tenho essa informação'],
    ['ele trabalhou com clínicas da família na spdm?', 'Clínicas da Família']
  ])('continua sendo outra pergunta: %s', async (conversa, trecho) => {
    const texto = (await dizer(conversa)).join('\n')
    assert.ok(texto.toLowerCase().includes(trecho.toLowerCase()), texto)
    assert.ok(!/gato gordo|Luiza/.test(texto), texto)
  })

  it('duas perguntas, uma foto só', async () => {
    const { chamadas, fala, texto } = await falar('ele é casado? ele tem gato?')
    assert.deepEqual(chamadas, [pessoal('estado_civil', 'pets')])
    assert.equal(texto, `${CASADO}\n${GATO}\nFoto: Luiza e Salem`)
    assert.equal(fala.filter((b) => b.tipo === 'imagem').length, 1)
  })
})
