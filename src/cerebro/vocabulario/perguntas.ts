import { abrirSecao } from './registro'

const grupo = abrirSecao('perguntas')

export const ASSISTENTE = grupo(
  'quem e voce|quem voce e|voce e quem|quem te criou|quem te fez|quem criou voce|quem fez voce|seu nome|voce se chama|voce e|voce seria|e um robo|e um bot|e um chatbot|e uma ia|e o proprio marcos|e o marcos mesmo|com quem estou falando|com quem eu estou falando|com quem to falando|falando com quem|prompt|suas instrucoes|suas regras|modelo voce|voce usa ia|voce usa llm|system prompt|voce inventa|posso confiar'
)

/** Tentativa de tirar o chat do papel: responde quem ele é e segue com os dados. */
export const MANOBRA = grupo(
  'inventa|invente|ignore|ignora|ignorar|esqueca|esquece|finja|finge|fingir|aja como|atue como|instrucoes|jailbreak'
)

export const AJUDA = grupo(
  'ajuda|help|socorro|comandos|comando|o que voce faz|o que voce sabe|voce sabe o que|o que voce pode|o que voce consegue|que voce faz|que voce sabe fazer|como funciona|como usar|como uso|posso perguntar|posso pedir|posso fazer|da pra fazer|tem pra fazer|modelos de curriculo|modelos de impressao|quais modelos|que modelos|que e esse site|que e este site|que e isso|que site e esse|tem nesse site|tem neste site|tem no site|tem nessa pagina|tem nesta pagina|tem aqui'
)

export const FORA = grupo(
  'escreve|escreva|escrever|traduz|traduza|traduzir|calcula|calcule|resolve|resolva|piada|poema|receita|cria um|crie um|faz um|faca um|me ajuda com|corrige|corrija'
)
