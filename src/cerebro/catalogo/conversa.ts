import type { Familia } from '@/tipos/cerebro'
import type { Ferramenta, Regra } from './esquema'
import { DADOS } from '@/dados'
import { nomeCurto } from '../conhecimento/empresas'
import { FAMILIAS_DE_ASSUNTO } from '../conversa/memoria'
import { esquema, ex } from './esquema'

/** Tópicos a mais de `consultar_curriculo`: um lado só de um emprego. A fala de cada um está em `FALAS_DE_TOPICOS`. */
export const topicosExtras = ['atividades', 'resultados', 'tecnologias_do_emprego', 'periodo', 'cargo', 'chefia']

/** Do que o chat pode precisar perguntar; `geral` é quando não dá para saber nem o assunto. */
export type SobreO = Familia | 'geral'

/** Parâmetros que só as ferramentas daqui usam. */
export type ParametrosDeConversa = {
  empresas?: string[]
  sobre?: SobreO
  nomes?: string[]
  projetos?: string[]
  trabalhos?: string[]
  pediu_link?: boolean
  criterio?: 'maior' | 'menor'
  categoria?: 'monitores' | 'armazenamento'
  procurado?: string
  contando?: boolean
}

const EMPRESAS = DADOS.curriculo.experiencia.map(nomeCurto)
const PROJETOS = DADOS.curriculo.projetos.map((p) => p.nome)
const TRABALHOS = DADOS.trabalhos.flatMap(({ projetos }) => projetos.map((p) => p.nome))
const ASSUNTOS: SobreO[] = [...FAMILIAS_DE_ASSUNTO, 'geral']

/** Parâmetros a mais de `consultar_curriculo`. */
export const parametrosExtras: Record<string, Regra> = {
  empresas: {
    type: 'array',
    items: { type: 'string', enum: EMPRESAS },
    description:
      'Só com atividades (o que ele fazia), resultados, tecnologias_do_emprego, periodo, cargo e chefia: os empregos de que se fala. Sem ela, valem todos. Vários empregos cabem em uma chamada só.'
  }
}

export const FERRAMENTAS_DE_CONVERSA: Ferramenta[] = [
  {
    nome: 'pedir_esclarecimento',
    descricao: 'A mensagem depende de algo que não foi dito ("e antes disso?" no começo da conversa). Pergunta do que se trata e oferece opções.',
    parametros: esquema(
      {
        sobre: { type: 'string', enum: ASSUNTOS, description: 'O que falta saber. geral: nem o assunto está claro.' },
        topico: { type: 'string', enum: topicosExtras, description: 'Só com sobre emprego: o que o visitante quer saber do emprego.' }
      },
      ['sobre']
    ),
    exemplos: [ex('e antes disso?', { sobre: 'emprego' }), ex('abre', { sobre: 'janela' })]
  },
  {
    nome: 'nada_mais',
    descricao: 'O visitante pediu mais detalhes de um assunto que os dados já esgotaram.',
    parametros: esquema(
      {
        sobre: { type: 'string', enum: ASSUNTOS },
        nomes: { type: 'array', items: { type: 'string' }, description: 'De quem ou do que já se falou tudo.' }
      },
      ['sobre']
    ),
    exemplos: [ex('me fala mais', { sobre: 'emprego', nomes: EMPRESAS.slice(0, 1) }), ex('tem mais detalhes?', { sobre: 'idioma' })]
  },
  {
    nome: 'consultar_projeto',
    descricao: 'Mostra um ou mais projetos do currículo, com as tecnologias e o link de cada um. Não abre janela.',
    parametros: esquema({
      projetos: { type: 'array', items: { type: 'string', enum: PROJETOS } },
      pediu_link: { type: 'boolean', description: 'O visitante pediu para abrir o projeto, que fica fora desta página.' }
    }),
    exemplos: [ex('me fala do primeiro', { projetos: PROJETOS.slice(0, 1) }), ex('abre', { projetos: PROJETOS.slice(0, 1), pediu_link: true })]
  },
  {
    nome: 'consultar_trabalho',
    descricao: 'Mostra os sistemas de clientes e empregadores em que o Marcos atuou: o que cada um faz e a parte dele. Não têm link. Sem nomes, lista todos por empresa.',
    parametros: esquema({ trabalhos: { type: 'array', items: { type: 'string', enum: TRABALHOS } } }),
    exemplos: [ex('quais os projetos de trabalho dele?', {}), ex('em que sistemas internos ele atuou?', {}), ...TRABALHOS.slice(0, 1).map((nome) => ex(`me fala do ${nome}`, { trabalhos: [nome] }))]
  },
  {
    nome: 'buscar_no_texto',
    descricao: 'Mostra as frases do currículo que falam de um verbo ou de um assunto que não tem tópico próprio.',
    parametros: esquema(
      {
        procurado: { type: 'string', description: 'As palavras do assunto, sem a moldura da pergunta.' },
        empresas: { type: 'array', items: { type: 'string', enum: EMPRESAS }, description: 'Os empregos de que se fala. Sem ela, o currículo todo.' },
        contando: { type: 'boolean', description: 'O visitante perguntou quantos: só valem as frases com o número.' }
      },
      ['procurado']
    ),
    exemplos: [ex('quantos sistemas?', { procurado: 'sistemas', contando: true }), ex('o que ele coordenou?', { procurado: 'coordenou' })]
  },
  {
    nome: 'comparar_setup',
    descricao: 'Diz qual é o maior ou o menor monitor (pelo tamanho) ou disco (pela capacidade). Quem compara é o código.',
    parametros: esquema(
      {
        categoria: { type: 'string', enum: ['monitores', 'armazenamento'] },
        criterio: { type: 'string', enum: ['maior', 'menor'] }
      },
      ['categoria', 'criterio']
    ),
    exemplos: [
      ex('qual é o maior?', { categoria: 'monitores', criterio: 'maior' }),
      ex('e o menor?', { categoria: 'monitores', criterio: 'menor' })
    ]
  }
]
