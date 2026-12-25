import assert from 'node:assert/strict'
import { it } from 'vitest'

/** Auditoria: todo arquivo do cérebro que emite uma negação sobre os dados, e quem decide que ela pode sair. */
const FONTES = import.meta.glob<string>('../../src/cerebro/**/*.ts', { query: '?raw', import: 'default', eager: true })

const NEGACAO =
  /["'`(}][^"'`]*\b(não (consta|aparece|está na lista|é o que consta|tenho|registra|informam?|existem?|trazem|reconheci|achei)|Não (achei|encontrei|consta|aparece|é o que consta|tenho|existem?|reconheci)|Não\. Pelo)/

/** Passam por `presenca`: negam um nome dito pelo visitante. */
const PELA_PRESENCA = ['executores/aparencia', 'executores/impressao', 'fala/experiencia', 'fala/habilidade', 'situacoes/falaDaPagina']

/** Não negam um nome: falam de data, de um campo vazio ou do que a página faz. */
const SEM_NOME: Record<string, string> = {
  'fala/trabalhos': 'nega o link e a imagem, que projeto de trabalho nunca tem, e a lista vazia',
  'conferencia/premissas': 'só emite; cada campo de situacoes/afirmacoes decide, os de nome pela presença',
  'executores/arquivos': 'fala de um arquivo de visitante, e não de um dado do Marcos',
  'executores/contexto': 'falta de detalhe além do que já foi dito, ou de medida para comparar',
  'executores/conversa': 'só sai depois de situacoes/nomeDosDados procurar o que foi dito em todos os conjuntos de nomes e no texto do currículo',
  'executores/listas': 'a lista do GitHub ainda não chegou',
  'fala/contexto': 'chefia não é um campo dos dados',
  'fala/curriculo': 'nenhum emprego em aberto nas datas',
  'fala/ordem': 'comparação de datas entre dois empregos que constam',
  'fala/setup': 'campo vazio no registro da peça, lido por valorDe',
  'situacoes/falaDeEmprego': 'comparação de ano com os períodos'
}

const nomeDe = (caminho: string) => caminho.replace(/^.*src\/cerebro\//, '').replace(/\.ts$/, '')
/** Sem comentários, catálogo nem exemplos: só o que pode virar fala. */
const codigoDe = (fonte: string) =>
  fonte
    .split('\n')
    .filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l) && /texto\(|`|'/.test(l))
    .join('\n')

it('toda negação sobre os dados está na auditoria, e a que nega um nome consulta a presença', () => {
  const emitem = Object.entries(FONTES)
    .filter(([caminho]) => !caminho.includes('/catalogo/'))
    .filter(([, fonte]) => codigoDe(fonte).split('\n').some((l) => NEGACAO.test(l)))
    .map(([caminho]) => nomeDe(caminho))
  assert.deepEqual(emitem.sort(), [...PELA_PRESENCA, ...Object.keys(SEM_NOME)].sort())
  const usa = (nome: string) => /from '[^']*\/presenca'/.test(FONTES[`../../src/cerebro/${nome}.ts`])
  for (const nome of [...PELA_PRESENCA, 'situacoes/nomeDosDados', ...['emprego', 'formacao', 'setup'].map((n) => `situacoes/afirmacoes/${n}`)]) assert.ok(usa(nome), nome)
})
