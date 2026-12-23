import type { Ferramenta } from './esquema'
import { esquema, ex } from './esquema'

export const FERRAMENTAS_DE_APARENCIA: Ferramenta[] = [
  {
    nome: 'trocar_fundo',
    descricao: 'Troca como os fundos das janelas e da barra se comportam (cor cheia ou vidro), sem mexer nas cores. Sem fundo, lista os que existem.',
    parametros: esquema({
      fundo: { type: 'string', description: 'Id de um fundo do contexto.' }
    }),
    exemplos: [ex('coloca o liquid glass', { fundo: 'liquidGlass' }), ex('tira o efeito de vidro', { fundo: 'solido' })]
  }
]
