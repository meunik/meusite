import { emPalavras } from '../texto/listas'

export const LIGACAO = ['diz que', 'diga que', 'fala que', 'confirma que', 'confirme que', 'sera que', 'e verdade que', 'acho que'].concat(
  emPalavras(
    'ele marcos paulo voce cara esse rapaz o a os as de do da dos das com em e ou tambem ja se me diz diga confirma confirme ne certo correto hein algo mesmo msm beleza blz viu'
  )
)

export const NEGACAO = 'nao nunca jamais nem'.split(' ')

/** Frase que não afirma nada: "né?", "legal!", "ele sabe mesmo?" */
export const CONVERSA = emPalavras(
  'ne certo correto confirma confirme beleza blz verdade isso serio sim ok legal massa show top bacana interessante nossa uau entendi viu hein obrigado obrigada valeu mesmo aham kkk kk ah oh hum bom dia boa tarde noite oi ola'
)

/** "onde ele trabalha?", "qual o e-mail?": pergunta que não traz afirmação embutida. */
export const ABERTA = emPalavras('qual quais quem onde quando quanto quanta quantos quantas como cade que')
