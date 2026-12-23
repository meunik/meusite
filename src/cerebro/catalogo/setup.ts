import type { Ferramenta } from './esquema'
import { PC } from '../conhecimento/dados'
import { unicos } from '../texto/listas'
import { esquema, ex } from './esquema'

const NOMES_DO_SETUP = unicos([
  ...[...PC.video.monitores, ...PC.perifericos, ...PC.outrosDispositivos].map((item) => item.nome),
  ...PC.armazenamento.map((disco) => disco.modelo)
])

export const FERRAMENTAS_DE_SETUP: Ferramenta[] = [
  {
    nome: 'consultar_setup',
    descricao: 'Responde uma pergunta sobre o computador e os periféricos, sem abrir janela.',
    parametros: esquema(
      {
        itens: {
          type: 'array',
          items: {
            type: 'string',
            enum: [
              'tudo',
              'cpu',
              'placa_mae',
              'memoria',
              'gpu',
              'monitores',
              'armazenamento',
              'perifericos',
              'teclado',
              'mouse',
              'audio',
              'microfone',
              'cadeira',
              'outros'
            ]
          },
          description: 'As peças pedidas, que são as do PC. outros são notebook e tablet.'
        },
        aparelhos: {
          type: 'array',
          items: { type: 'string', enum: NOMES_DO_SETUP },
          description:
            'O item que a pergunta nomeia (o notebook, o tablet, um monitor, um disco, um periférico): a resposta sai só do registro dele. O código confere com a pergunta original. Para notebook e tablet, itens é ["outros"].'
        },
        atributos: {
          type: 'array',
          items: {
            type: 'string',
            enum: [
              'cpu',
              'placa_mae',
              'memoria',
              'gpu',
              'monitores',
              'armazenamento',
              'perifericos',
              'teclado',
              'mouse',
              'audio',
              'microfone',
              'cadeira',
              'cor',
              'tamanho',
              'resolucao',
              'taxa',
              'painel',
              'capacidade',
              'velocidade',
              'nucleos',
              'conexao',
              'potencia',
              'bateria',
              'sistema',
              'ano',
              'camera',
              'tempo',
              'outro'
            ]
          },
          description:
            'O que foi perguntado sobre o item (a RAM do notebook é memoria). O que o registro não traz sai como não informado. tempo: desde quando ele tem; outro: qualquer outra coisa.'
        }
      },
      ['itens']
    ),
    exemplos: [
      ex('quanto de RAM ele tem?', { itens: ['memoria'] }),
      ex('qual teclado e mouse ele usa?', { itens: ['teclado', 'mouse'] }),
      ex('qual a cor da cadeira?', { itens: ['cadeira'], atributos: ['cor'] })
    ].concat(
      PC.outrosDispositivos
        .slice(0, 1)
        .map((o) => ex(`quanta ram tem o ${o.nome}?`, { itens: ['outros'], aparelhos: [o.nome], atributos: ['memoria'] }))
    )
  }
]
