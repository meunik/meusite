import type { Ferramenta, Regra } from './esquema'
import { esquema, ex } from './esquema'

const NOMES: Regra = { type: 'array', items: { type: 'string' }, description: 'Os nomes, como estão em listar_arquivos.' }

/** Os arquivos que os visitantes salvam no VSCode e que duram 24 horas. Não são os da árvore, como o README.md. */
export const FERRAMENTAS_DE_ARQUIVOS: Ferramenta[] = [
  {
    nome: 'listar_arquivos',
    descricao: 'Lista os arquivos que os visitantes salvaram no VSCode e quanto tempo falta para cada um sair do ar.',
    parametros: esquema({ pasta: { type: 'string', description: 'Só os desta pasta. Sem ela, todos.' } }),
    comando: '/arquivos',
    exemplos: [ex('quais arquivos existem?'), ex('tem algum arquivo no VSCode?'), ex('o que tem salvo no vscode?')]
  },
  {
    nome: 'abrir_arquivos',
    descricao: 'Abre no VSCode um ou mais arquivos salvos por visitantes.',
    parametros: esquema({ nomes: NOMES }, ['nomes']),
    exemplos: [ex('abre o arquivo teste.txt', { nomes: ['teste.txt'] }), ex('abre o arquivo "minhas notas" no vscode', { nomes: ['minhas notas'] })]
  },
  {
    nome: 'ler_arquivos',
    descricao: 'Mostra no chat o conteúdo de um ou mais arquivos salvos por visitantes.',
    parametros: esquema({ nomes: NOMES }, ['nomes']),
    exemplos: [ex('lê o arquivo teste.txt', { nomes: ['teste.txt'] }), ex('o que tem no arquivo teste?', { nomes: ['teste'] })]
  }
]
