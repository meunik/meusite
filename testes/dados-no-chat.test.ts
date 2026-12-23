import assert from 'node:assert/strict'
import { it } from 'vitest'
import { conversar } from './cerebro/conversar'
import { FAMILIAS } from './cerebro/nomesDosDados'

/* Com os dados de hoje, não com a foto de `cerebro/fatos/`: o que entrar no currículo já é perguntado ao chat aqui. */

/** Negar, ou dizer que não sabe, algo que está nos dados. "Não informa nível" é outra coisa, e fica de fora. */
const NEGA =
  /não (encontrei|achei|consta|aparece|está na lista|é o que consta|tenho essa informação|tenho mais detalhes|reconheci)|não entendi|(^|\n)não[,. ]/i

const falaDe = async (conversa: string) => (await conversar(conversa.split(' -> '))).ultimo.texto.replace(/\*\*/g, '')

for (const [familia, casos] of Object.entries(FAMILIAS))
  it(`${familia}: ${casos.length} perguntas sobre o que está nos dados, e nenhuma é negada`, async () => {
    const falhas: string[] = []
    for (const { conversa, traz } of casos) {
      const texto = await falaDe(conversa)
      const problema = texto.match(NEGA)?.[0] ?? (traz.some((t) => texto.includes(t)) ? null : 'fora do assunto')
      if (problema) falhas.push(`[${problema.trim()}] ${conversa} => ${texto.replace(/\n/g, ' / ').slice(0, 170)}`)
    }
    assert.equal(falhas.length, 0, `${falhas.length} de ${casos.length}\n${falhas.join('\n')}`)
  })

it('google sozinho é a empresa, mesmo com Google Play nas habilidades', async () => {
  assert.match(await falaDe('ele trabalhou na b2fly? -> e na google?'), /Google não aparece como nome de empresa/)
  assert.match(await falaDe('ele sabe google play?'), /^Sim, Google Play consta/)
})
