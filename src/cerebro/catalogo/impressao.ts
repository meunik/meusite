import type { Ferramenta } from './esquema'
import { DADOS } from '@/dados'
import { esquema, ex } from './esquema'

const LAYOUTS = DADOS.layoutsImpressao.map((l) => l.id)
const SECOES = DADOS.secoesCurriculo.map((s) => s.id)

export const FERRAMENTAS_DE_IMPRESSAO: Ferramenta[] = [
  {
    nome: 'imprimir_curriculo',
    descricao: 'Abre a tela de impressão do currículo já no modelo e com as seções pedidas.',
    parametros: esquema({
      layout: {
        type: 'string',
        enum: LAYOUTS,
        description: `Modelo. Sem valor: ${DADOS.layoutPadrao}.`
      },
      modelo_pedido: {
        type: 'string',
        description: 'Só quando o visitante pediu um modelo que não está no enum de layout: o nome que ele disse.'
      },
      ocultar: {
        type: 'array',
        items: { type: 'string', enum: SECOES },
        description: 'Seções que ficam de fora. Para "só com experiência", todas as outras.'
      },
      secoes_pedidas: {
        type: 'array',
        items: { type: 'string' },
        description:
          'Só quando pediram uma seção que não está no enum de ocultar: os nomes que o visitante disse. A resposta lista as que existem.'
      },
      personalizado: {
        type: 'boolean',
        description:
          'true quando pediram um currículo personalizado, customizado, sob medida ou focado em algo: a resposta diz os modelos e as seções que dá para escolher. Personalizado não é nome de modelo.'
      }
    }),
    comando: '/imprimir',
    exemplos: [
      ex('imprime o currículo no modelo moderno sem a seção de projetos', { layout: 'moderno', ocultar: ['projetos'] }),
      ex('quero o currículo em pdf'),
      ex('imprimir um currículo em formato personalizado', { personalizado: true }),
      ex(`quero um currículo só com ${DADOS.secoesCurriculo[0].nome}`, { ocultar: SECOES.slice(1) })
    ]
  }
]
