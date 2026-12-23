import type { Ferramenta } from './esquema'
import { DADOS } from '@/dados'
import { idDaAplicacao } from '../conhecimento/aplicacoes'
import { APPS } from './apps'
import { esquema, ex } from './esquema'

export const FERRAMENTAS_DE_APLICATIVOS: Ferramenta[] = [
  {
    nome: 'mostrar_curriculo',
    descricao: 'Pedido para ver o currículo: abre a janela dele.',
    parametros: esquema({
      pediu_envio: {
        type: 'boolean',
        description: 'true quando pediram para mandar o currículo por e-mail: a resposta avisa que o chat não envia.'
      }
    }),
    comando: '/curriculo',
    exemplos: [ex('quero ver o currículo'), ex('me mostra o cv dele')]
  },
  {
    nome: 'mostrar_setup',
    descricao: 'Pedido para ver o setup: abre a janela dele.',
    parametros: esquema(),
    comando: '/setup',
    exemplos: [ex('me mostra o setup dele'), ex('abre o setup')]
  },
  {
    nome: 'abrir_app',
    descricao: 'Abre um aplicativo do desktop. Para currículo e setup prefira mostrar_curriculo e mostrar_setup.',
    parametros: esquema(
      {
        app: { type: 'string', enum: APPS, description: 'Id do app.' },
        arquivo: {
          type: 'string',
          enum: ['README.md', 'Profissional/Curriculo.md', 'Setup.json', 'Profissional/GitHub'],
          description: 'Só com app vscode: o arquivo que já abre na aba.'
        }
      },
      ['app']
    ),
    exemplos: [
      ex('abre o vscode', { app: 'vscode' }),
      ex('quero ver as fotos', { app: 'fotos' }),
      ex('abre o currículo no vscode', { app: 'vscode', arquivo: 'Profissional/Curriculo.md' })
    ]
  },
  {
    nome: 'listar_aplicacoes',
    descricao: 'Pergunta sobre as aplicações que o Marcos tem no ar.',
    parametros: esquema({
      aplicacao: { type: 'string', enum: DADOS.aplicacoes.map(idDaAplicacao), description: 'Só quando a pergunta é sobre uma delas.' }
    }),
    exemplos: [ex('quais aplicações ele tem no ar?'), ex('que apps ele publicou?')]
  },
  {
    nome: 'listar_repositorios',
    descricao: 'Pergunta ou pedido sobre os repositórios públicos no GitHub.',
    parametros: esquema(),
    comando: '/repos',
    exemplos: [ex('quais repositórios ele tem?'), ex('me mostra o github dele')]
  }
]
