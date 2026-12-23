import { abrirSecao } from './registro'

const grupo = abrirSecao('comuns')

/** Palavras comuns parecidas com as do vocabulário: ficam como estão. */
grupo(
  'formato|cansado|senhor|senhora|direito|direita|contado|projeta|aberto|aberta|fechou|fechado|mostrou|trabalho|programas|modelo|modelos|secao|secoes|numero|numeros|sistema|sistemas|passou|gostaria|contrario|pessoas|mensagens|conversa|janela|janelas|historia|historias|marcas|modulo|modulos|sozinho|moderna|servidor|servidores'
)

/** Pedidos sobre o PC de verdade: nada aqui faz isso. */
export const MEXER_NO_PC = grupo(
  'desliga|desligar|desligue|formata|formatar|formate|reinicia|reiniciar|instala|instalar|desinstala|desinstalar|hackeia|hackear|invade|invadir'
)
