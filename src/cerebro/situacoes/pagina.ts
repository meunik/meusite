import type { Leitor } from './frase'
import { chamada } from '../leitura/chamadas'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { clausula, tem, tirar } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { noVocabulario } from '../vocabulario'
import { PEDIDO } from '../vocabulario/pedidos'
import { soTem } from './frase'

const SITE = emPalavras('site pagina portfolio portifolio')

const FEITURA = emPalavras(
  'feito feita fez construido construida desenvolvido desenvolvida programado programada criado criada usou usa usado usada tecnologia tecnologias stack linguagem linguagens framework frameworks'
)

const LIGA = emPalavras(
  'esse essa este esta deste desse desta dessa nesse nessa neste nesta seu pessoal foi e o a do da de no na com em que qual quais como quem por ele marcos dele voce aqui tem sao foram para fazer'
)

/** "esse site foi feito com o quê?" */
export const lerSite: Leitor = (c) => {
  if (!tem(c, SITE) || !tem(c, FEITURA)) return null
  // "foi feito em vue?": a resposta já traz as tecnologias
  const citadas = tecnologiasCitadas(c).flatMap((t) => t.split(' '))
  // "foi feito em react?": o que se chuta também vale, mesmo que não esteja nos dados
  const [, chutada] = c.frase.match(/ (?:feito|feita|construido|construida|desenvolvido|criado|programado) (?:em|com) (\S+)$/) ?? []
  return soTem(c, [...SITE, ...FEITURA, ...LIGA, ...citadas, ...(chutada ? [chutada] : [])]) ? [chamada('explicar_site')] : null
}

const VERBOS = emPalavras('abre abrir abra abri open inicia iniciar executa executar')

const ENFEITE = emPalavras('o a os as um uma pra para mim me ai aqui agora app aplicativo programa')

const NAO_E_APP = emPalavras(
  'primeiro primeira segundo segunda terceiro terceira quarto quarta ultimo ultima outro outra anterior isso isto esse essa ele ela tudo todos link algo coisa mais mao'
)

/** "abre o spotify": o que se pediu não existe nesta página. Uma palavra só, para não confundir com outra conversa. */
export const lerAppInexistente: Leitor = (c) => {
  if (!VERBOS.includes(c.palavras[0]?.n)) return null
  const nome = tirar(c.palavras, [...PEDIDO.abrir, ...ENFEITE])
  if (nome.length !== 1 || nome[0].n.length < 3 || NAO_E_APP.includes(nome[0].n)) return null
  const conhecida = noVocabulario(nome[0].n) && !tecnologiasCitadas(clausula(nome)).length
  return conhecida ? null : [chamada('app_inexistente', { pedido: nome[0].bruta })]
}
