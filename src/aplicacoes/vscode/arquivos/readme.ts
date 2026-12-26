import { DADOS } from '@/dados'
import { aplicacoes } from '@/sistema/registro'
import { PASTA_DOS_ARQUIVOS } from '@/utilitarios/arquivoSalvo'
import { linkEmMarkdown } from './curriculo'

/** Pedidos sugeridos no README; o editor os repete como botões, logo abaixo do texto. */
export const FRASES_DO_README = ['quem é o Marcos?', 'abre o setup', 'imprime o currículo no modelo moderno, sem projetos', '/ajuda']

const DESCRICOES = new Map([
  ['marcos-code', 'o chat. Responde perguntas e abre as outras janelas.'],
  ['vscode', 'esta janela: os arquivos da página e os repositórios públicos do GitHub.'],
  ['curriculo', 'o currículo pronto para ler.'],
  ['impressao', 'escolha o modelo e as seções, confira e imprima.'],
  ['setup', 'as peças do PC e os periféricos.'],
  ['fotos', 'a galeria de fotos.'],
  ['projetos', `${[...new Set([...DADOS.curriculo.projetos, ...DADOS.aplicacoes].map(({ nome }) => nome))].join(', ')}.`],
  ['configuracoes', 'tema, fundo das janelas, papel de parede e sistema.']
])

/** `README.md`: só cita aplicação que está registrada. */
export function gerarReadme(): string {
  const pessoa = DADOS.curriculo.informacoesPessoais
  const linhasDosApps = aplicacoes.flatMap((app) => {
    const descricao = DESCRICOES.get(app.id)
    return descricao ? [`- **${app.titulo}**: ${descricao}`] : []
  })
  return [
    `# ${pessoa.nome}`,
    `Esta é a página pessoal de **${pessoa.nome} ${pessoa.sobreNome}**, ${pessoa.cargo}. Ela funciona como a tela de um computador: cada assunto é um app que abre em uma janela, e as janelas podem ser movidas, minimizadas e maximizadas.`,
    DADOS.notas.comoTrabalha,
    '## Comece pelo Marcos Code',
    'Escreva o que você quer saber ou abrir. Alguns pedidos que funcionam:',
    FRASES_DO_README.map((frase) => `- \`${frase}\`${frase === '/ajuda' ? ' mostra todos os comandos' : ''}`).join('\n'),
    '## O que há em cada app',
    linhasDosApps.join('\n'),
    '## Os arquivos desta janela',
    [
      `- \`${PASTA_DOS_ARQUIVOS}\`: os arquivos que os visitantes criam aqui. Qualquer pessoa pode ler e mudar, tudo aparece na hora para todos, e cada um dura 24 horas, ou mais 24 se alguém estiver com ele aberto no fim`,
      '- `Profissional/Curriculo.md`: o currículo em texto',
      `- \`Profissional/GitHub\`: um arquivo por repositório público de ${linkEmMarkdown(DADOS.github.usuario, DADOS.github.perfil)}`,
      '- `Setup.json`: as peças do setup como dados',
      '- `src`, `public` e `package.json`: código de exemplo, só para compor o cenário. Pode editar à vontade: nada sai do seu navegador'
    ].join('\n')
  ].join('\n\n') + '\n'
}
