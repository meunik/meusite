import assert from 'node:assert/strict'
import { it } from 'vitest'
import { presenca } from '@/cerebro/texto/presenca'
import { cargoDe } from '@/cerebro/conhecimento/nomes'
import { ATUAL, B2, EMP, OFICIO, tituloDe } from './apoio'
import { conversar } from './conversar'
import { FAMILIAS } from './nomesDosDados'

/** Negar, ou dizer que não sabe, algo que está nos dados. "Não informa nível" é outra coisa, e fica de fora. */
const NEGA =
  /não (encontrei|achei|consta|aparece|está na lista|é o que consta|tenho essa informação|tenho mais detalhes|reconheci)|não entendi|(^|\n)não[,. ]/i
const CONFIRMA = /(^|\n)(sim|consta, sim|exato|isso mesmo)\b/i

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

/* ---------- O inverso: o que não está em lugar nenhum nunca é confirmado ---------- */

const DE_FORA: [nomes: string[], formatos: string[]][] = [
  [['Oracle', 'Kotlin', 'Angular', 'Rust', 'Java', 'React', 'AWS', 'Spring Boot'], ['ele sabe X?', 'ele usou X na spdm?', 'X no cartório, certo?', 'me fala da b2fly -> usava X, né?', 'ele sabe X? -> usou na viva rio, né?', 'quais tecnologias ele usa? -> tem X?']],
  [['Google', 'Oracle', 'Nubank', 'Petrobras', 'Vivo', 'Globo'], ['ele trabalhou na X?', 'o que ele fazia na X?', 'ele trabalhou na X, né?', 'quais os empregos? -> e na X?']],
  [['RTX 4090', 'Ryzen 9', 'iPad', 'Logitech', 'Razer', 'i9'], ['ele tem X?', 'tem X?', 'ele usa X, né?']],
  [['gerente', 'diretor', 'designer', 'CEO', 'recepcionista'], ['ele era X?', 'ele foi X na spdm, né?', 'me fala do cartório -> era X, né?']],
  [['medicina', 'engenharia', 'direito', 'USP', 'UFRJ'], ['ele fez X?', 'ele se formou em X, né?', 'qual a formação dele? -> é X, né?']],
  [['francês', 'espanhol', 'alemão'], ['ele fala X?', 'ele fala X, né?', 'quais idiomas ele fala? -> tem X?']]
]
const inversos = DE_FORA.flatMap(([nomes, formatos]) => nomes.flatMap((nome) => formatos.map((f) => ({ nome, conversa: f.replace('X', nome) }))))

it(`${inversos.length} perguntas sobre o que não está nos dados, e nenhuma recebe "Sim" nem "consta"`, async () => {
  const falhas: string[] = []
  for (const { nome, conversa } of inversos) {
    const texto = await falaDe(conversa)
    const afirma = new RegExp(`(consta:? (é )?|^- |(^|\\n))${nome}(?!\\w| Native| Play| não| aparece nestes)`, 'i').test(texto)
    if (CONFIRMA.test(texto) || afirma) falhas.push(`${conversa} => ${texto.replace(/\n/g, ' / ').slice(0, 200)}`)
  }
  assert.equal(falhas.length, 0, `${falhas.length} de ${inversos.length}\n${falhas.join('\n')}`)
})

/* ---------- Os casos do parecer do QA, rodada 2 ---------- */

const [cargoAuxiliar] = OFICIO.cargo.split(' / ')
const DO_QA: [conversas: string[], traz: string, naoTraz?: RegExp][] = [
  [['ele usou tailwind na spdm?', 'na spdm ele usava Tailwind?', 'me fala da spdm -> usava tailwind, né?'], 'O que consta na experiência SPDM (03/2022 - Presente) é Tailwind CSS'],
  [['Tailwind na b2fly, certo?', 'ele usou tailwind na b2fly?', 'ele sabe tailwind? -> usou na b2fly, né?'], `O que consta na experiência ${B2.empresa} (${B2.periodo}) é Tailwind CSS`],
  [['ele usou Tailwind no cartorio, né?', 'ele usava tailwind no cartório?'], `(${OFICIO.periodo}) é Tailwind CSS`],
  [['ele usou tailwindcss na spdm?', 'ele usou tailwind css na spdm?'], 'Sim, Tailwind CSS aparece nas tecnologias'],
  [['o que ele fazia no 22º?', 'ele trabalhou no 22º?', 'o que ele fazia no 22?', 'ele trabalhou no 22o, né?'], tituloDe(OFICIO)],
  [['ele era auxiliar?', 'ele era auxiliar notarial?', `ele era ${cargoAuxiliar.toLowerCase()}?`, 'ele foi auxiliar, né?', 'ele era desenvolvedor?', 'ele foi dev?'], OFICIO.cargo, /aplicações públicas/]
]
for (const [conversas, traz, naoTraz] of DO_QA)
  for (const conversa of conversas)
    it(`parecer do QA: ${conversa}`, async () => {
      const texto = await falaDe(conversa)
      assert.ok(texto.includes(traz), texto)
      assert.doesNotMatch(texto, NEGA)
      if (naoTraz) assert.doesNotMatch(texto, naoTraz)
      if (!traz.startsWith('Sim')) assert.doesNotMatch(texto, CONFIRMA)
    })

/* ---------- A função que decide ---------- */

it('presença: consta, parecido e ausente', () => {
  const tecnologias = [{ nome: 'React Native' }, { nome: 'JavaScript', apelidos: ['js'] }, { nome: 'Tailwind CSS' }]
  const situacao = (termo: string, nomes = tecnologias, textos?: string[]) => presenca(termo, nomes, textos).situacao
  for (const t of ['react native', 'ReactNative', 'JS', 'tailwindcss', 'Tailwind CSS']) assert.equal(situacao(t), 'consta', t)
  for (const t of ['react', 'java', 'tailwind', 'reactjs', 'javascripts', 'css']) assert.equal(situacao(t), 'parecido', t)
  for (const t of ['kotlin', 'go', 'spring boot', '', 'de', 'que']) assert.equal(situacao(t), 'ausente', t)
  assert.equal(situacao('sisger', tecnologias, ['integração com o SISGER']), 'parecido')
  const empresas = EMP.map((e) => ({ nome: e.empresa }))
  for (const t of ['22', '22º', '22o', 'viva', 'sdpm']) assert.equal(situacao(t, empresas), 'parecido', t)
  for (const t of ['2', '23º', 'vivo', 'cartola']) assert.equal(situacao(t, empresas), 'ausente', t)
  assert.equal(situacao('i9', [{ nome: 'Core i7-13700F' }]), 'ausente')
  assert.equal(situacao(ATUAL.cargo, [cargoDe(ATUAL)]), 'consta')
})
