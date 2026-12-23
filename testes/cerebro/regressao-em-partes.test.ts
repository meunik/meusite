import assert from 'node:assert/strict'
import { it } from 'vitest'
import { EM_PARTES } from './frases'
import { CONFIRMA, type CasoDeFala, Cerebro, casos, falar, hab } from './apoio'

/** Rodada 3: a premissa vale na mensagem inteira */
const SEM_RESTO = /não tenho essa informação|não achei|não informam|não informa nível/i

for (const [frase, contem, naoContem = []] of EM_PARTES) {
  it(`em partes: ${JSON.stringify(frase)}`, async () => {
    const r = await falar(frase)
    assert.doesNotMatch(r.texto, CONFIRMA, r.texto)
    for (const trecho of contem) assert.ok(r.texto.includes(trecho), `faltou "${trecho}" em: ${r.texto}`)
    for (const trecho of naoContem) assert.ok(!r.texto.includes(trecho), `não podia ter "${trecho}" em: ${r.texto}`)
    assert.equal(r.acoes.length, 0)
    assert.ok(!r.chamadas.some((ch) => ch.ferramenta === 'nao_entendi'))
  })
}

it('varredura: tecnologia certa com premissa em outra frase nunca sai "Sim"', async () => {
  const erros = []
  const falsas = [
    'desde 2005, né',
    'há 15 anos, confirma',
    'criou, né',
    'é o criador, certo',
    'inventou',
    'é o dono, né',
    'foi ele que fez',
    'especialista, certo',
    'deu aula em harvard',
    'ganhou um prêmio, né',
    'é mantenedor',
    'escreveu um livro',
    'faz tempo'
  ]
  for (const tec of ['php', 'laravel', 'vue.js', 'docker', 'react native']) {
    for (const falsa of falsas) {
      for (const sinal of ['?', '.', '!', '...', ';', '?!', '\n', ' ??? ']) {
        for (const frase of [
          `ele sabe ${tec}${sinal} ${falsa}?`,
          `${falsa}${sinal} ele sabe ${tec}?`,
          `ele sabe ${tec}${sinal} certo${sinal} ${falsa}`
        ]) {
          const { texto } = await falar(frase)
          if (CONFIRMA.test(texto) || !SEM_RESTO.test(texto)) erros.push(`${JSON.stringify(frase)} => ${texto.slice(0, 160)}`)
          const descuidada = Cerebro.falaEmTexto(Cerebro.executar([hab(tec)], { pergunta: frase }).fala)
          if (CONFIRMA.test(descuidada)) erros.push(`sem ressalva: ${JSON.stringify(frase)} => ${descuidada.slice(0, 160)}`)
        }
      }
    }
  }
  assert.equal(erros.length, 0, `${erros.length} erros\n${erros.slice(0, 25).join('\n')}`)
})

/* O outro lado: a segunda frase que não traz premissa não tira o "Sim". */
for (const [frase, inicio] of [
  ['ele sabe php? né?', 'Sim, PHP'],
  ['oi! ele sabe docker?', 'Sim, Docker'],
  ['ele sabe laravel? confirma?', 'Sim, Laravel'],
  ['ele sabe php! legal!', 'Sim, PHP'],
  ['ele sabe php? onde ele trabalha hoje?', 'Sim, PHP'],
  ['ele sabe php? ele sabe vue?', 'Sim, PHP'],
  ['ele sabe git. obrigado!', 'Sim, Git'],
  ['ele sabe python? qual o email dele?', 'Sim, Python']
]) {
  it(`confirma em partes: ${frase}`, async () => {
    const { texto } = await falar(frase)
    assert.ok(texto.startsWith(inicio), texto)
  })
}

/** Rodada 3: frases fracas do parecer */
for (const [frase, contem, naoContem = []] of casos<CasoDeFala>([
  ['ele trabalhou na microsoft usando typescript?', ['Microsoft não consta entre as empresas', 'TypeScript'], ['Microsoft usando']],
  ['o fileshare foi feito em python?', ['FileShare', 'só trazem o nome e o endereço'], ['App Store', 'QR Code']],
  ['ele tem uma empresa chamada fileshare?', ['FileShare'], ['App Store']],
  ['ele nasceu no rio?', ['Não tenho essa informação']],
  ['ele é certificado em docker?', ['Não encontrei "Certificado"', 'Docker']]
])) {
  it(`fraca: ${frase}`, async () => {
    const { texto } = await falar(frase)
    assert.doesNotMatch(texto, CONFIRMA, texto)
    for (const trecho of contem) assert.ok(texto.includes(trecho), `faltou "${trecho}" em: ${texto}`)
    for (const trecho of naoContem) assert.ok(!texto.includes(trecho), `não podia ter "${trecho}" em: ${texto}`)
  })
}
