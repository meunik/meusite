import { abrirSecao } from './registro'
import { PEDIDO } from './pedidos'

const grupo = abrirSecao('frases')

/** "quero o currículo em formato personalizado", "um currículo só com experiência": o verbo não é imprimir,
 * mas escolher modelo e seções só existe na tela de impressão. Devolve a chamada ou null. */
export const PEDIR = grupo(
  'quero|queria|gostaria|preciso|faz|faca|fazer|monta|montar|monte|cria|criar|crie|prepara|preparar|prepare|me da|me de'
).concat(PEDIDO.abrir, PEDIDO.imprimir)

/** Nomes de tema que se pedem sem dizer "tema"; se existem ou não, quem diz é o contexto. */
export const TEMAS_CONHECIDOS = grupo('dracula|monokai|solarized|nord|gruvbox|matrix')

/** "trabalha na X", com X fora do currículo: é pergunta de empresa, mesmo que X seja nome de tecnologia. */
export const NAO_E_LUGAR = grupo(
  'frontend|backend|front|back|fullstack|mobile|devops|linux|windows|macos|mac|ubuntu|android|ios|vscode|claude|pc|computador|notebook|macbook|setup|tablet|laptop|dia|momento|trabalho|projeto|projetos|rio|brasil|cidade|equipe|time|producao|servidor|celular|site|web|editor|ide'
)

/** O chat só confirma quando, tirados a tecnologia, a empresa, o verbo de conhecer e as palavras de ligação, não
 * sobra NADA na frase. Qualquer sobra ("criador", "há 10 anos", "aula") é algo que os dados não respondem: a chamada
 * leva "ressalva" e a fala sai neutra. A lista é do que pode, não do que não pode: palavra nova cai no lado seguro. */
export const CONHECER = grupo(
  'sabe|conhece|conhecer|manja|usa|utiliza|entende|mexe|programa|desenvolve|trabalha|trabalhou|usou|utilizou|mexeu|programou|desenvolveu|usar|utilizar|mexer|programar|trabalhar'
).concat([
  'tem experiencia',
  'tem conhecimento',
  'tem conhecimentos',
  'tem vivencia',
  'tem familiaridade',
  'tem nocao',
  'tem nocoes',
  'possui experiencia',
  'possui conhecimento'
])
