import type { Ferramenta } from './esquema'
import { DADOS } from '@/dados'
import { nomeCurto } from '../conhecimento/empresas'
import { parametrosExtras, topicosExtras } from './conversa'
import { esquema, ex } from './esquema'

export const FERRAMENTAS_DE_CONSULTA: Ferramenta[] = [
  {
    nome: 'consultar_curriculo',
    descricao: 'Responde uma pergunta sobre o Marcos com o que está no currículo, sem abrir janela.',
    parametros: esquema(
      {
        topico: {
          type: 'string',
          enum: [
            'quem',
            'resumo',
            'emprego_atual',
            'empregos_anteriores',
            'experiencia',
            'formacao',
            'habilidades',
            'idiomas',
            'projetos',
            'contato',
            'cidade',
            'como_trabalha',
            ...topicosExtras
          ],
          description:
            'Assunto. resumo também responde o tempo total de experiência; como_trabalha é o jeito de programar hoje (editor, IA).'
        },
        empresa: {
          type: 'string',
          description:
            'Só com topico experiencia: a empresa citada pelo visitante, mesmo que não conste no currículo. Com ordem, é a empresa de referência.'
        },
        ordem: {
          type: 'string',
          enum: ['anterior', 'posterior', 'primeira', 'mais_recente', 'completa'],
          description:
            'Só com topico experiencia. anterior: o emprego antes de empresa; posterior: o depois dela (sem empresa, a referência é o emprego atual); primeira: a experiência mais antiga; mais_recente: a mais nova; completa: todas em ordem, quando não der para saber qual é a referência. Para "antes de X e depois de Y", uma chamada para cada. Quem calcula é o código, pelas datas. "antes de 2020" não é ordem: use experiencia sozinho.'
        },
        premissa: {
          type: 'string',
          description:
            'Só com ordem: a empresa que o visitante afirma estar nessa posição ("o primeiro emprego foi na X, certo?"). O código confere pelas datas e pela pergunta original, e só nega quando elas desmentem.'
        },
        ...parametrosExtras
      },
      ['topico']
    ),
    exemplos: [
      ex('quem é o marcos?', { topico: 'quem' }),
      ex('onde ele trabalha hoje?', { topico: 'emprego_atual' }),
      ex('qual a formação dele?', { topico: 'formacao' }),
      ex('quantos anos de experiência ele tem?', { topico: 'resumo' }),
      ex('ele usa o vscode ainda?', { topico: 'como_trabalha' }),
      ex('qual o emprego antes do atual?', { topico: 'experiencia', ordem: 'anterior' })
    ].concat(
      DADOS.curriculo.experiencia
        .slice(0, 1)
        .map(nomeCurto)
        .map((nome) => ex(`onde ele trabalhava antes da ${nome}?`, { topico: 'experiencia', ordem: 'anterior', empresa: nome }))
    )
  },
  {
    nome: 'verificar_habilidade',
    descricao:
      'Diz se uma tecnologia ou assunto específico consta no currículo. Nunca informa nível. Para uma tecnologia em uma empresa, chame junto consultar_curriculo com topico experiencia e a empresa.',
    parametros: esquema(
      {
        termo: {
          type: 'string',
          description: 'A tecnologia como o visitante escreveu, sem trocar por outra parecida (java não é javascript).'
        },
        ressalva: {
          type: 'string',
          enum: ['tempo', 'nivel', 'sistema', 'onde', 'neutra', 'outro'],
          description:
            'Pista do que a pergunta tem além de "ele conhece X?". Só tira a confirmação da resposta: quem decide confirmar é o código, com a pergunta original. tempo: há quantos anos; nivel: se é bom ou especialista; sistema: o sistema do PC dele; onde: em quais empresas usou; neutra: pergunta com negação ou sem verbo; outro: qualquer outra coisa (criou, dá aula de, trabalha na). Na dúvida, outro.'
        }
      },
      ['termo']
    ),
    exemplos: [
      ex('ele manja de docker?', { termo: 'docker' }),
      ex('ele sabe java?', { termo: 'java' }),
      ex('ele é o criador do laravel?', { termo: 'laravel', ressalva: 'outro' }),
      ex('ele usa php há 10 anos?', { termo: 'php', ressalva: 'tempo' })
    ]
  }
]
