import type { Ferramenta } from './esquema'
import { esquema, ex } from './esquema'

export type MomentoDaConversa = 'agradecimento' | 'despedida' | 'comentario'

/** Parâmetros que só as ferramentas daqui usam. `termo`, `topico` e `ordem` são os de sempre. */
export type ParametrosDeSituacao = {
  momento?: MomentoDaConversa
  ano?: string
  area?: string
  pedido?: string
}

const SITUACOES_DE_EMPREGO: Ferramenta[] = [
  {
    nome: 'consultar_periodo',
    descricao: 'Diz o que o currículo registra em um ano: quem compara o ano com os períodos é o código.',
    parametros: esquema({ ano: { type: 'string', description: 'O ano, com quatro algarismos.' } }, ['ano']),
    exemplos: [ex('onde ele estava em 2020?', { ano: '2020' }), ex('o que ele fazia em 2019?', { ano: '2019' })]
  },
  {
    nome: 'consultar_area',
    descricao: 'Mostra em quais experiências do currículo uma área de atuação aparece.',
    parametros: esquema({ area: { type: 'string', enum: ['saude'], description: 'A área citada.' } }, ['area']),
    exemplos: [ex('ele já trabalhou na área da saúde?', { area: 'saude' }), ex('ele tem experiência na saúde?', { area: 'saude' })]
  },
  {
    nome: 'verificar_no_emprego',
    descricao: 'Diz se uma tecnologia aparece em um emprego citado pela posição (o anterior, o atual, o primeiro), e não pelo nome.',
    parametros: esquema(
      {
        termo: { type: 'string', description: 'A tecnologia como o visitante escreveu.' },
        ordem: { type: 'string', enum: ['anterior', 'mais_recente', 'primeira'], description: 'Qual emprego. mais_recente é o atual.' }
      },
      ['termo', 'ordem']
    ),
    exemplos: [
      ex('ele usava php no emprego anterior?', { termo: 'php', ordem: 'anterior' }),
      ex('ele usa docker no emprego atual?', { termo: 'docker', ordem: 'mais_recente' })
    ]
  }
]

const SITUACOES_DA_PAGINA: Ferramenta[] = [
  {
    nome: 'sem_preferencia',
    descricao: 'Para "qual o melhor", "o principal", "o preferido": diz que os dados não escolhem um e lista todos.',
    parametros: esquema({ topico: { type: 'string', enum: ['projetos', 'habilidades', 'experiencia'], description: 'O que listar.' } }, [
      'topico'
    ]),
    exemplos: [
      ex('qual o melhor projeto dele?', { topico: 'projetos' }),
      ex('qual a principal tecnologia dele?', { topico: 'habilidades' })
    ]
  },
  {
    nome: 'explicar_site',
    descricao: 'Com o que o site pessoal foi feito, segundo o projeto registrado no currículo.',
    parametros: esquema(),
    exemplos: [ex('esse site foi feito com o que?'), ex('qual a stack desse site?')]
  },
  {
    nome: 'listar_modelos',
    descricao: 'Lista os modelos e as seções do currículo impresso, sem abrir a impressão.',
    parametros: esquema(),
    exemplos: [ex('quais formatos de currículo existem?'), ex('quais layouts de impressão existem?')]
  },
  {
    nome: 'app_inexistente',
    descricao: 'Pediram para abrir um programa que esta página não tem: diz isso e lista os que existem.',
    parametros: esquema({ pedido: { type: 'string', description: 'O nome que o visitante disse.' } }, ['pedido']),
    exemplos: [ex('abre o spotify', { pedido: 'spotify' }), ex('abre o photoshop', { pedido: 'photoshop' })]
  },
  {
    nome: 'agradecer',
    descricao: 'Responde em uma frase a um agradecimento, a uma despedida ou a um comentário solto, sem pergunta junto.',
    parametros: esquema({
      momento: { type: 'string', enum: ['agradecimento', 'despedida', 'comentario'], description: 'O que o visitante fez.' }
    }),
    exemplos: [ex('valeu', { momento: 'agradecimento' }), ex('tchau', { momento: 'despedida' }), ex('legal', { momento: 'comentario' })]
  }
]

export const FERRAMENTAS_DE_SITUACOES: Ferramenta[] = [...SITUACOES_DE_EMPREGO, ...SITUACOES_DA_PAGINA]
