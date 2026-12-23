import assert from 'node:assert/strict'
import { it } from 'vitest'
import { PC } from '@/cerebro/conhecimento/dados'
import { DADOS } from '@/dados'
import { Cerebro, c, cv, falar } from './apoio'

/* CA-262: para cada campo da tabela de `conferencia/premissas.ts`, valor falso é desmentido com o dado certo na mesma fala;
 * valor verdadeiro, premissa com condição a mais ou com palavra desconhecida nunca é. */

const NEGA = 'Não é o que consta nos dados: '
const [atual, anterior, b2fly] = DADOS.curriculo.experiencia
const { cpu, video, memoriaRam } = PC
const em = (frases: string, molde: (valor: string) => string) => frases.split('|').map(molde)

/** [campo, o que tem de aparecer na fala, afirmações falsas] */
const FALSAS: [string, string, string[]][] = [
  [
    'cargo',
    b2fly.cargo,
    em(
      'ceo|cto|cio|coo|cfo|dono|sócio|fundador|cofundador|proprietário|presidente|diretor|gerente|supervisor|chefe|designer|recepcionista|vendedor|professor|motorista',
      (v) => `ele foi ${v} da b2fly, né?`
    )
  ],
  [
    'emprego atual que é outro',
    atual.periodo,
    [
      'ele trabalha na viva rio hoje?',
      'ele ainda trabalha na viva rio?',
      'ele ainda está na viva rio, né?',
      'hoje ele trabalha na viva rio?',
      'atualmente ele trabalha na viva rio',
      'ele trabalha atualmente na viva rio?',
      'agora ele está na viva rio?',
      'o emprego atual dele ainda é na viva rio, né?',
      'ele tá na viva rio agora?',
      'hj ele trabalha na viva rio?'
    ]
  ],
  [
    'saída do emprego atual',
    atual.periodo,
    [
      ...em('2022|2023|2024|2025|2026|2019|2018|janeiro de 2024|maio de 2023', (v) => `ele saiu da spdm em ${v}, certo?`),
      'ele já saiu da spdm?',
      'ele deixou a spdm?'
    ]
  ],
  [
    'ano de saída',
    anterior.periodo,
    em('2010|2015|2016|2017|2018|2019|2020|2021|2023|2024|2025', (v) => `ele saiu da viva rio em ${v}, né?`)
  ],
  [
    'placa de vídeo',
    video.gpu.nome,
    [
      ...em(
        'rtx 4090|rtx 4080|rtx 4070|rtx 4060|rtx 3090|rtx 3080|rtx 3070|rtx 3060|gtx 1660|gtx 1080|rx 7900 xtx|rx 7600|rx 580|nvidia|geforce|rtx',
        (v) => `o pc dele tem uma ${v}, né?`
      ),
      ...em('nvidia|rtx 5090|rx 6600|gtx 1050', (v) => `a placa de vídeo dele é ${v}?`)
    ]
  ],
  [
    'processador',
    cpu.nome,
    em(
      'ryzen|ryzen 5|ryzen 7|ryzen 9|ryzen 5600x|i3|i5|i9|i3 12100|i5 12400|i5 13600k|i7 12700|i7 9700|i9 13900k|xeon|celeron|pentium|threadripper|athlon|amd',
      (v) => `o processador dele é um ${v}, né?`
    )
  ],
  [
    'memória do PC',
    memoriaRam.quantidade,
    em('4|6|12|16|18|20|24|32|36|40|48|56|72|80|96|100|128|192|256|512', (v) => `o pc dele tem ${v}gb de ram, né?`)
  ],
  [
    'memória do notebook',
    '8GB RAM',
    em('2|4|6|10|12|16|18|20|24|32|36|40|48|56|64|72|96|128|192|256', (v) => `o macbook dele tem ${v}gb de ram, certo?`)
  ],
  [
    'curso',
    DADOS.curriculo.formacao[0].curso,
    em(
      'engenharia|medicina|administração|contabilidade|arquitetura|física|química|biologia|psicologia|enfermagem|jornalismo|publicidade|marketing|geografia|filosofia|odontologia|veterinária|farmácia|direito|matemática',
      (v) => `ele é formado em ${v}?`
    )
  ],
  [
    'instituição',
    DADOS.curriculo.formacao[1].curso,
    em(
      'usp|ufrj|uff|unirio|puc|unicamp|unesp|ufmg|ufrgs|ufsc|ufpr|fgv|unip|uninove|mackenzie|fiap|anhanguera|harvard|mit|uerj',
      (v) => `ele se formou na ${v}, né?`
    )
  ]
]

for (const [campo, certo, frases] of FALSAS) {
  it(`premissa falsa, ${campo}: ${frases.length} valores`, async () => {
    for (const frase of frases) {
      const { fala, texto } = await falar(frase)
      const [primeiro] = fala
      assert.ok(primeiro.tipo === 'texto' && primeiro.texto.startsWith(NEGA), `${frase}\n${texto}`)
      assert.ok(Cerebro.falaEmTexto([primeiro]).includes(certo), `faltou "${certo}" em: ${primeiro.texto}`)
    }
  })
}

const semNegar = (nome: string, frases: string[]) =>
  it(nome, async () => {
    for (const frase of frases) {
      const { texto } = await falar(frase)
      assert.doesNotMatch(texto, /Não é o que consta/, `${frase}\n${texto}`)
    }
  })

semNegar('valor verdadeiro nunca é desmentido', [
  ...em('estagiário|desenvolvedor|devops', (v) => `ele foi ${v} na b2fly, né?`),
  'ele trabalha na spdm hoje?',
  'ele ainda trabalha na spdm?',
  'ele saiu da viva rio em 2022, né?',
  'ele saiu da viva rio?',
  'ele saiu da viva rio em fevereiro de 2022?',
  'ele saiu da b2fly em 2021?',
  ...em('rx 6750 xt|rx 6750xt|amd radeon rx 6750 xt|amd|rx 6750', (v) => `a placa de vídeo dele é uma ${v}?`),
  ...em('i7|intel|i7 13700f|core i7|i7 13700', (v) => `o processador dele é um ${v}, né?`),
  ...em('64gb|64 gb|64 gigas', (v) => `o pc dele tem ${v} de ram, né?`),
  'o macbook dele tem 8gb de ram, né?',
  'ele é formado em sistemas de informação?',
  'ele se formou na estácio, né?',
  'ele estudou matemática na uerj?',
  'ele estudou na uerj?'
])

semNegar('período com trecho sem fim certo ("+ Freelas") não prova que ele saiu', [
  'ele saiu da b2fly em 2023?',
  'ele ainda trabalha na b2fly?',
  'hoje ele trabalha no 22º ofício?'
])

semNegar('condição a mais, negação, alternativa ou palavra desconhecida: só o dado', [
  'ele não foi o ceo da b2fly, né?',
  'ele foi ceo da b2fly ou estagiário?',
  'quem é o ceo da b2fly?',
  'ele conhecia o ceo da b2fly?',
  'ele foi diretor da spdm em 2023?',
  'ele era chefe na b2fly e tinha 20 funcionários?',
  'ele foi líder técnico na spdm?',
  'quando ele saiu da spdm?',
  'ele não trabalha mais na spdm, né?',
  'ele saiu da viva rio porque foi demitido em 2021?',
  'ele não tem uma rtx 4090, né?',
  'ele já teve uma rtx 3060?',
  'ele quer comprar uma rtx 4090?',
  'a placa de vídeo dele é melhor que a rtx 4090?',
  'o processador do macbook é um i9?',
  'o pc dele tem mais de 32gb de ram?',
  'o pc dele tem pelo menos 32gb de ram?',
  'o pc tem 2x32gb de ram?',
  'ele tem 8gb de ram?',
  'o mac dele tem 512gb de ssd?',
  'o tablet dele tem 12gb de ram?',
  'ele não é formado em engenharia, né?',
  'ele é formado em TI?',
  'ele é formado em ciência da computação?',
  'ele quer fazer engenharia?',
  'ele fez direito?',
  'ele se formou na uerj em 2022?',
  'onde ele se formou?'
])

it('quem desmente é a pergunta relida, e não a chamada', () => {
  const experiencia = [cv('experiencia', 'B2Fly')]
  const fala = (pergunta?: string) => Cerebro.falaEmTexto(Cerebro.executar(experiencia, { pergunta }).fala)
  assert.ok(fala('ele foi ceo da b2fly?').startsWith(NEGA))
  assert.doesNotMatch(fala(), /Não é o que consta/)
  assert.doesNotMatch(fala('ele trabalhou na b2fly?'), /Não é o que consta/)
})

it('a ordem que já nega não ganha um segundo "não"', async () => {
  const { texto } = await falar('o emprego atual dele é na viva rio, né?')
  assert.match(texto, /^Não\. Pelo currículo/)
  assert.doesNotMatch(texto, /Não é o que consta/)
})

it('confirmação de emprego e de área só sai com a pergunta confirmando', () => {
  const dizer = (ferramenta: string, parametros: object, pergunta?: string) =>
    Cerebro.falaEmTexto(Cerebro.executar([c(ferramenta, parametros)], { pergunta }).fala)
  const php = { termo: 'php', ordem: 'anterior' }
  assert.match(dizer('verificar_no_emprego', php, 'ele usava php no emprego anterior?'), /^Sim, PHP/)
  for (const pergunta of [undefined, 'ele não usava php no emprego anterior?', 'ele usava php e cobol no emprego anterior?'])
    assert.doesNotMatch(dizer('verificar_no_emprego', php, pergunta), /^Sim/, pergunta)
  assert.match(dizer('consultar_area', { area: 'saude' }, 'ele já trabalhou na área da saúde?'), /^Consta, sim/)
  for (const pergunta of [undefined, 'ele nunca trabalhou na área da saúde?', 'ele foi médico na área da saúde?'])
    assert.doesNotMatch(dizer('consultar_area', { area: 'saude' }, pergunta), /sim:/, pergunta)
})
