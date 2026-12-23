import type { Ferramenta } from './esquema'
import { APPS } from './apps'
import { esquema, ex } from './esquema'

export const FERRAMENTAS_DA_PAGINA: Ferramenta[] = [
  {
    nome: 'trocar_tema',
    descricao: 'Troca o tema de cores da página. Sem tema, lista os que existem.',
    parametros: esquema({
      tema: { type: 'string', description: 'Id de um tema do contexto, ou claro, ou escuro, ou o nome que o visitante pediu.' }
    }),
    comando: '/tema',
    exemplos: [ex('muda pro tema claro', { tema: 'claro' }), ex('quais temas tem?')]
  },
  {
    nome: 'controlar_janela',
    descricao: 'Fecha, minimiza, maximiza ou restaura uma janela aberta, ou todas menos a do chat.',
    parametros: esquema(
      {
        operacao: { type: 'string', enum: ['fechar', 'minimizar', 'maximizar', 'restaurar'] },
        alvo: {
          type: 'string',
          enum: [...APPS, 'todas', 'ativa'],
          description: 'Id do app dono da janela; todas; ou ativa, para "essa janela" (a da frente, fora a do chat).'
        }
      },
      ['operacao', 'alvo']
    ),
    exemplos: [
      ex('minimiza o vscode', { operacao: 'minimizar', alvo: 'vscode' }),
      ex('fecha todas as janelas', { operacao: 'fechar', alvo: 'todas' })
    ]
  },
  {
    nome: 'limpar_conversa',
    descricao: 'Apaga a conversa e volta o chat ao estado inicial.',
    parametros: esquema(),
    comando: '/limpar',
    exemplos: [ex('limpa a conversa'), ex('limpar o chat')]
  },
  {
    nome: 'sem_informacao',
    descricao: 'Pergunta sobre algo que não está nos dados. Use sempre que houver dúvida: nunca estime nem deduza.',
    parametros: esquema({
      assunto: {
        type: 'string',
        enum: ['salario', 'idade', 'estado_civil', 'politica', 'religiao', 'telefone', 'endereco', 'outro']
      }
    }),
    exemplos: [ex('qual o salário dele?', { assunto: 'salario' }), ex('quantos anos ele tem?', { assunto: 'idade' })]
  },
  {
    nome: 'nao_entendi',
    descricao: 'Texto sem sentido ou pedido que nada tem a ver com a página.',
    parametros: esquema(),
    exemplos: [ex('asdfgh'), ex('me conta uma piada')]
  }
]
