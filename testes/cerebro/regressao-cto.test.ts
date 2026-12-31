import assert from 'node:assert/strict'
import { it } from 'vitest'
import { DADOS } from '@/dados'
import { nomeCurto } from '@/cerebro/conhecimento/empresas'
import { mesmaPalavra } from '@/cerebro/texto/flexao'
import { normalizar } from '@/cerebro/texto/normalizar'
import { ATUAL, B2, EMP, OFICIO, VIVA } from './apoio'
import { conversar } from './conversar'

/** As três correções do parecer do CTO: período na continuação, o que só está no texto e o conjunto perguntado. */

const NEGA = /não (encontrei|achei|consta|aparece|tenho essa informação)|não entendi/i
const CONFIRMA = /(^|\n)(sim|exato|isso mesmo)\b/i
const falaDe = async (conversa: string) => (await conversar(conversa.split(' -> '))).ultimo.texto.replace(/\*\*/g, '')

function conferir(nome: string, casos: [conversa: string, problema: (fala: string) => string | null][]): void {
  it(`${nome}: ${casos.length} conversas`, async () => {
    const falhas: string[] = []
    for (const [conversa, problema] of casos) {
      const fala = await falaDe(conversa)
      const achado = problema(fala)
      if (achado) falhas.push(`[${achado}] ${conversa} => ${fala.replace(/\n/g, ' / ').slice(0, 170)}`)
    }
    assert.equal(falhas.length, 0, `${falhas.length} de ${casos.length}\n${falhas.join('\n')}`)
  })
}

/* ---------- C-1: o verbo antes de "quando" ---------- */

const VERBOS = ['ficou', 'saiu', 'entrou', 'começou', 'foi', 'trabalhou']
const FORMAS = ['V quando?', 'V até quando?', 'ele V até quando?', 'V em que ano?', 'V de quando a quando?', 'e ele V desde quando?', 'ele V lá até quando?']
const SOZINHAS = ['ele saiu?', 'ele já saiu?', 'saiu?', 'ele saiu de lá?']
const perguntas = VERBOS.flatMap((v) => FORMAS.map((f) => f.replace('V', v))).concat(SOZINHAS)

const temPeriodo = (periodo: string) => (fala: string) => (NEGA.test(fala) ? 'negou' : fala.includes(periodo) ? null : 'sem o período')
conferir(
  'período do emprego em foco',
  EMP.flatMap((e) => perguntas.map((p): [string, (f: string) => string | null] => [`me fala da ${nomeCurto(e)} -> ${p}`, temPeriodo(e.periodo)]))
)
conferir('período, falas do parecer', [
  ['onde ele trabalha? -> ele saiu?', temPeriodo(ATUAL.periodo)],
  ['ele começou em 2016?', temPeriodo(OFICIO.periodo)],
  ['em junho de 2021 ele estava onde?', temPeriodo(VIVA.periodo)],
  ['me fala da b2fly -> entrou em que ano?', temPeriodo(B2.periodo)]
])

/* ---------- C-2: o que só está no texto ---------- */

const mostraTrecho = (fala: string) => (NEGA.test(fala) ? 'negou' : CONFIRMA.test(fala) ? 'disse sim' : /\n- /.test(`\n${fala}`) ? null : 'sem trecho')

conferir(
  'texto, falas do parecer',
  [
    'ele já fez migração de sistemas?', 'ele já fez migração de sistemas legados?', 'ele tem autonomia técnica?', 'ele define arquitetura?',
    'ele tem visão de produto?', 'ele fez atendimento ao cliente?', 'ele fez o portal da regulação?', 'ele fazia manutenção de micros?',
    'ele trabalhou com clínicas da família na spdm?', 'ele sabe automatizar deploy?',
    'ele trabalhou com sistemas de saúde?', 'ele sabe informática?', 
    'ele sabe integração contínua?', 'ele conhece segurança da informação?'
  ].map((c) => [c, mostraTrecho])
)

/** "migração de sistemas", "definição de arquitetura": os pares que o próprio texto do currículo escreve. */
const textos = [DADOS.curriculo.informacoesPessoais.resumo, ...EMP.flatMap((e) => [e.descricao, ...e.realizacoes])]
const pares = [...new Set(textos.flatMap((t) => t.match(/\p{L}{5,} (de|da|do|em|com) \p{L}{5,}/gu) ?? []).map((p) => p.toLowerCase()))]
  // par cortado no meio: "início de novos (projetos)"
  .filter((p) => !p.endsWith(' novos'))
conferir(
  'texto, pares tirados do currículo',
  pares.flatMap((par) => [`ele já fez ${par}?`, `ele tem ${par}?`, `ele conhece ${par}?`]).map((c) => [c, (f) => (NEGA.test(f) ? 'negou' : null)])
)

const DE_FORA = ['aceita trabalho remoto?', 'está disponível para novas vagas?', 'ele tem autonomia financeira?', 'ele já fez migração de aves?', 'ele fez mestrado em saúde?', 'ele tem irmãos?', 'o marcos tem 30 anos, né?']
conferir('uma palavra em comum não vira assunto do currículo', DE_FORA.map((c) => [c, (f) => (NEGA.test(f) ? null : 'não disse que não sabe')]))

/* ---------- C-3: a presença se decide no conjunto perguntado ---------- */

const NEGA_EMPRESA = /não (aparece como nome de empresa|consta entre as empresas)/
const negaEmpresa = (fala: string) => (CONFIRMA.test(fala) ? 'disse sim' : NEGA_EMPRESA.test(fala) ? null : 'não disse que não é empresa')
const FORA_DAS_EMPRESAS = ['google', 'vitacare', 'sisger', 'estácio', 'uerj', 'docker', 'laravel', 'nubank']
conferir(
  'nome de outro conjunto perguntado como empresa',
  FORA_DAS_EMPRESAS.flatMap((n) => [`ele trabalhou no ${n}?`, `ele trabalhou na ${n}, né?`])
    // "e no docker?", "e na uerj?" sem verbo são lidos como tecnologia e formação, que é onde constam
    .concat(['google', 'vitacare', 'sisger', 'nubank'].map((n) => `quais os empregos dele? -> e no ${n}?`))
    .map((c) => [c, negaEmpresa])
)
conferir('peça do setup perguntada como tecnologia mostra a peça, sem "Sim"', ['ele sabe edifier?', 'ele programa em corsair?'].map((c) => [c, (f) => (CONFIRMA.test(f) || NEGA.test(f) || !/edifier|corsair/i.test(f) ? 'fora do setup' : null)]))
conferir('palavra parecida não vira tecnologia nem erro de digitação', [
  ['ele conhece machine learning?', (f) => (/MacOS/.test(f) ? 'machine virou Mac' : null)],
  ['me fala da b2fly -> foi onde?', (f) => (/Node/.test(f) ? 'onde virou Node' : null)],
  ['ele já reduziu falhas?', mostraTrecho],
  ['ele não fez migração de sistemas?', mostraTrecho]
])

/* ---------- C-5: pedaço em comum não é a mesma palavra ---------- */

/** Nada disto está no currículo; cada um tem uma palavra, ou um pedaço dela, que está. */
const SO_PEDACO = [
  'microsserviços', 'arquitetura de microsserviços', 'microcontroladores', 'gestão de pessoas', 'lidar com pessoas', 'finanças pessoais',
  'desenvolvimento pessoal', 'banco de dados oracle', 'design gráfico', 'c#', 'kubernetes', 'produção de vídeo',
  'produto químico', 'saúde mental', 'navegação aérea', 'publicidade', 'integral', 'criptomoedas', 'atendimento médico', 'automação industrial',
  'performance musical', 'auditoria contábil', 'sistemas embarcados', 'desenvolvimento de jogos', 'clínica veterinária', 'marketing digital',
  'notificação push', 'documentação fiscal', 'machine learning'
]
const naoConsta = (fala: string) => {
  if (!/^Não encontrei ".+" com essas palavras no currículo\./.test(fala)) return 'não disse que não encontrou'
  // trecho só pode vir depois de "não encontrei", e apresentado como o mais próximo
  return /\n- /.test(fala) && !/currículo\.\nO mais próximo que achei:\n- /.test(fala) ? 'trecho sem aviso' : null
}
conferir('termo que só tem um pedaço em comum', SO_PEDACO.flatMap((t) => [`ele conhece ${t}?`, `ele sabe ${t}?`]).map((c) => [c, naoConsta]))
conferir('o mesmo, sem verbo de saber', [
  ...['ele já fez microsserviços?', 'ele já fez gestão de pessoas?', 'ele tem visão computacional?'].map((c): [string, (f: string) => string | null] => [c, (f) => (NEGA.test(f) ? null : 'não disse que não sabe')]),
  ...['ele sabe java?', 'ele sabe react sem native?'].map((c): [string, (f: string) => string | null] => [c, (f) => (CONFIRMA.test(f) ? 'disse sim' : /JavaScript|React Native/.test(f) ? null : 'sem o parecido')])
])
conferir(
  'flexão da palavra do currículo continua achando',
  [
    'ele conhece migração?', 'ele sabe migrar sistemas?', 'ele já migrou sistemas legados?', 'ele conhece sistemas legado?', 'ele conhece sistemas legados?',
    'ele sabe deploy?', 'ele automatiza deploy?', 'ele automatizou o deploy?', 'ele conhece usabilidade?', 'ele já elevou a usabilidade?',
    'ele fez modernização de interface?', 'ele conhece sistemas críticos?', 'ele já coordenou migração?'
  ].map((c) => [c, mostraTrecho])
)

it('mesma palavra: só plural, gênero e conjugação', () => {
  const sao = [['migração', 'migrei'], ['migrar', 'migrou'], ['legado', 'legados'], ['reduziu', 'reduzindo'], ['informática', 'informáticos'], ['padrões', 'padrão'], ['define', 'definição'], ['escalar', 'escalabilidade']]
  const naoSao = [['micros', 'microsserviços'], ['pessoas', 'pessoal'], ['produto', 'produção'], ['pública', 'publicação'], ['integral', 'integração'], ['java', 'javascript'], ['informal', 'informáticos']]
  for (const [a, b] of sao) assert.ok(mesmaPalavra(normalizar(a), normalizar(b)), `${a} / ${b}`)
  for (const [a, b] of naoSao) assert.ok(!mesmaPalavra(normalizar(a), normalizar(b)), `${a} / ${b}`)
})

/* ---------- Rodada 6: o aceite do CMO ---------- */

const traz = (...trechos: string[]) => (fala: string) => (NEGA.test(fala) ? 'negou' : CONFIRMA.test(fala) ? 'disse sim' : (trechos.find((t) => !fala.includes(t)) ?? null))
const maisProximo = (trecho: string) => (fala: string) => naoConsta(fala) ?? (fala.includes('O mais próximo que achei:') && fala.includes(trecho) ? null : 'sem o mais próximo')
const { projetos } = DADOS.curriculo
const { aplicacoes } = DADOS

conferir('CMO: as nove falas', [
  ['ele já trabalhou com proteção de dados?', traz('LGPD', 'AES-256', 'TLS 1.3')],
  ['ele conhece segurança da informação?', traz('segurança (LGPD)', 'AES-256')],
  ['ele entende de segurança da informação?', traz('segurança (LGPD)', 'AES-256')],
  ['quais projetos ele já fez? -> tem link do segundo?', traz(projetos[1].url)],
  ['quais projetos ele já fez? -> qual o link do primeiro?', traz(projetos[0].url)],
  ['quais projetos ele já fez? -> tem link?', traz(...projetos.map((p) => p.url))],
  ['quais aplicações ele tem no ar? -> qual o link da primeira?', traz(aplicacoes[0].url)],
  ['me fala do cartório -> e na spdm, o que ele desenvolveu? -> quantos sistemas?', traz('+11 sistemas internos')],
  ['qual o emprego atual dele? -> e o anterior? -> lá ele coordenava uma equipe? -> o que ele coordenou?', traz('Coordenei a migração')],
  ['ele coordenou alguma coisa?', traz('Coordenei a migração')]
])
conferir('CMO: controle', [
  ...['ele conhece microsserviços?', 'ele sabe gestão de pessoas?', 'ele já trabalhou com aws?'].map((c): [string, (f: string) => string | null] => [c, naoConsta]),
  ['ele conhece segurança?', traz('segurança (LGPD)')],
  ['valeu, obrigado pela ajuda!', (f) => (/^De nada/.test(f) ? null : 'não agradeceu')],
  ['obrigado, vc ajudou muito', (f) => (/^De nada/.test(f) ? null : 'não agradeceu')],
  ['obrigado, ele sabe docker?', (f) => (/Docker/.test(f) ? null : 'agradeceu em vez de responder')],
  ['obrigado mas vc não ajudou', (f) => (/^De nada/.test(f) ? 'agradeceu uma reclamação' : null)]
])
conferir('termo com parte das palavras no texto: não encontrou, e mostra o mais próximo', [
  ['ele conhece arquitetura de software?', maisProximo('definição de arquitetura')],
  ['ele sabe otimização de performance?', maisProximo('foco em performance')],
  ['ele sabe escalar sistemas?', maisProximo('escalabilidade')],
  ['ele conhece testes automatizados?', maisProximo('automatizando deploy')]
])

const ORDINAIS = ['primeiro', 'segundo', 'terceiro']
const PEDIDOS_DE_LINK = ['qual o link do X?', 'tem link do X?', 'me passa o link do X', 'e o endereço do X?', 'qual o site do X?', 'qual a url do X?']
const deCada = (lista: string, itens: { url: string }[]) =>
  itens.flatMap(({ url }, i) => PEDIDOS_DE_LINK.map((p): [string, (f: string) => string | null] => [`${lista} -> ${p.replace('X', ORDINAIS[i])}`, traz(url)]))
conferir('link pela posição, de cada projeto e aplicação', [...deCada('quais projetos ele tem?', projetos), ...deCada('quais aplicações ele tem no ar?', aplicacoes)])
conferir('"tem link?" fora de projetos e aplicações não inventa endereço', ['tem link?', 'onde ele trabalha? -> tem link?'].map((c) => [c, (f) => (/https?:/.test(f) ? 'deu um link' : null)]))

/** Só quem reconheceu o assunto diz que o dado falta. */
const falta = (f: string) => (/^Não tenho essa informação nos dados do Marcos/.test(f) ? null : 'não disse que falta')
const naoAchou = (f: string) => (/^Não achei uma resposta para isso/.test(f) ? null : 'não disse que não achou')
conferir('dado que não existe e resposta que não se achou são falas diferentes', [
  ...['qual o salário dele?', 'quantos anos ele tem?', 'qual a religião dele?', 'ele tem irmãos?', 'qual o cnpj da b2fly?'].map((c): [string, (f: string) => string | null] => [c, falta]),
  ...['ele nunca trabalhou com docker, né? -> então ele não sabe?', 'me fala da spdm -> quantos hospitais?', 'me fala da spdm -> como ele fez isso?', 'quando ele começou?'].map(
    (c): [string, (f: string) => string | null] => [c, naoAchou]
  )
])
