import type { Ferramenta } from './esquema'
import { esquema, ex } from './esquema'

const ASSUNTOS_PESSOAIS = ['estado_civil', 'filhos', 'pets'] as const
export type AssuntoPessoal = (typeof ASSUNTOS_PESSOAIS)[number]

/** Parâmetros que só a ferramenta daqui usa. */
export type ParametrosPessoais = { assuntos?: AssuntoPessoal[]; detalhe?: boolean }

export const FERRAMENTAS_PESSOAIS: Ferramenta[] = [
  {
    nome: 'consultar_pessoal',
    descricao: 'Diz com quem o Marcos é casado, se tem filhos e que animal de estimação tem, com os nomes, e mostra a foto da esposa com o gato.',
    parametros: esquema(
      {
        assuntos: {
          type: 'array',
          items: { type: 'string', enum: [...ASSUNTOS_PESSOAIS] },
          description: 'estado_civil: casamento, namoro, esposa; pets: animais, e se ele gosta deles.'
        },
        detalhe: { type: 'boolean', description: 'O visitante quer saber algo além disso (idade, raça, profissão), que não está nos dados.' }
      },
      ['assuntos']
    ),
    exemplos: [
      ex('ele é casado?', { assuntos: ['estado_civil'] }),
      ex('ele tem filhos?', { assuntos: ['filhos'] }),
      ex('ele gosta de animais?', { assuntos: ['pets'] }),
      ex('qual o nome da esposa dele?', { assuntos: ['estado_civil'] }),
      ex('qual a raça do gato dele?', { assuntos: ['pets'], detalhe: true })
    ]
  }
]
