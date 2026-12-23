import assert from 'node:assert/strict'
import { it } from 'vitest'
import { ROTEIRO, VARIACOES, VISITANTES } from './frases'
import { falar, habilidades, semHtml, semRotulo } from './apoio'

for (const [id, frase, chamadas, contem = [], naoContem = [], acoes = []] of ROTEIRO) {
  it(`${id} ${frase}`, async () => {
    const r = await falar(frase)
    assert.deepEqual(r.chamadas, chamadas)
    for (const trecho of contem) assert.ok(r.texto.includes(trecho), `faltou "${trecho}" em: ${r.texto}`)
    for (const trecho of naoContem) {
      assert.ok(!(trecho instanceof RegExp ? trecho.test(r.texto) : r.texto.includes(trecho)), `não podia ter "${trecho}": ${r.texto}`)
    }
    assert.deepEqual(semRotulo(r.acoes), acoes)
    semHtml(r)
  })
}

it('R-09 nenhuma habilidade a mais', async () => {
  const { fala } = await falar('quais tecnologias ele usa')
  const ditas = fala.flatMap((b) => (b.tipo === 'pares' ? b.itens : [])).flatMap(([, valor]) => valor.split(', '))
  assert.deepEqual(ditas, habilidades)
})

for (const [grupo, frases] of [
  ['variação', VARIACOES],
  ['visitante', VISITANTES]
] as const) {
  for (const [frase, chamadas] of frases) {
    it(`${grupo}: ${frase}`, async () => {
      const r = await falar(frase)
      assert.deepEqual(r.chamadas, chamadas)
      semHtml(r)
      if (chamadas.every((ch) => ch.ferramenta === 'sem_informacao' || ch.ferramenta === 'nao_entendi')) {
        assert.equal(r.acoes.length, 0)
        // telefone é exceção: a resposta traz o link do LinkedIn, que tem números
        if (!chamadas.some((ch) => ch.parametros.assunto === 'telefone'))
          assert.doesNotMatch(r.texto, /\d/, `número numa resposta sem dado: ${r.texto}`)
        assert.ok(r.sugestoes.length)
      }
    })
  }
}
