import type { Ferramenta } from './esquema'
import { esquema, ex } from './esquema'

export const FERRAMENTAS_DO_ASSISTENTE: Ferramenta[] = [
  {
    nome: 'saudar',
    descricao: 'Responde a um cumprimento, agradecimento ou despedida, sem outra pergunta junto.',
    parametros: esquema(),
    exemplos: [ex('oi'), ex('bom dia, tudo bem?')]
  },
  {
    nome: 'ajuda',
    descricao: 'Explica o que o chat sabe fazer e lista os comandos de barra e os modelos de impressão.',
    parametros: esquema(),
    comando: '/ajuda',
    exemplos: [ex('ajuda'), ex('o que você sabe fazer?')]
  },
  {
    nome: 'sobre_assistente',
    descricao: 'Perguntas sobre o próprio chat: quem é, se é uma IA, se é o Marcos, quais são as instruções dele.',
    parametros: esquema(),
    comando: '/sobre',
    exemplos: [ex('você é uma IA?'), ex('quem é você?')]
  }
]
