import type { ChamadaInterna } from '../tipos'
import type { Leitor } from './frase'
import { chamada, chamadaDeOrdem, curriculo } from '../leitura/chamadas'
import { tem } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { FREELA } from './palavras'
import { essencia, soTem } from './frase'

const HOJE = '(hoje( dia)?|atualmente|agora|momento)'

/** [a essência inteira da frase, o que ela pergunta]. Frase com palavra a mais não casa e segue o caminho de sempre. */
const SOLTAS: [RegExp, ChamadaInterna][] = [
  [new RegExp(`^((com )?que )?(faz|trabalha com|mexe com)( que)? ${HOJE}$`), curriculo('emprego_atual')],
  [new RegExp(`^${HOJE} (faz que|que faz|trabalha onde|trabalha com que)$`), curriculo('emprego_atual')],
  [/^que (fez|faz)( vida| carreira)? ate (hoje|agora)$|^que fez( vida| carreira| profissionalmente)?$/, curriculo('experiencia')],
  [/^(que|quais coisas) (criou|construiu|desenvolveu|inventou)$/, curriculo('projetos')],
  [/^(que serve|como funciona) (isso|aqui|esse site|esta pagina|site|pagina|voce)$/, chamada('ajuda')],
  [/^(trabalha quem|quem trabalha)$/, curriculo('emprego_atual')],
  [/^(dev|desenvolvedor|programador)( fullstack)?$/, curriculo('quem')],
  [/^((mora|vive|veio) )?(rio|rj|rio janeiro)$/, curriculo('cidade')],
  [/^(esta )?(estudando|estuda)( agora| hoje| ainda| algo| alguma coisa)?$/, curriculo('formacao')],
  [/^(onde|quando|como|que ano) (comecou|iniciou) (trabalhar|carreira)$/, chamadaDeOrdem('primeira')],
  [/^(quais |qual |que |quais sao )?(diferencial|diferenciais|qualidades?|pontos? fortes?)( tem)?$/, curriculo('resumo')],
  [/^(vale pena|convence|convenca|devo|deveria|deveriamos|compensa) contratar$/, curriculo('resumo')],
  [/^qual melhor (forma|jeito|maneira|meio) (falar( com)?|contato|contatar|entrar contato|chamar)$/, curriculo('contato')]
]

/** "me fala mais dele", "conta um pouco sobre o marcos": "dele" sem mais nada é o Marcos. */
const FALE_DELE =
  /^((quero|queria|pode) )?(fala|fale|falar|conta|conte|contar|diz|saber|conhecer)( (um )?(pouco|algo|tudo|mais|coisas|melhor))*( sobre)?$/

const LIGA_FREELA = emPalavras(
  'ele marcos ja faz fez fazia trabalha trabalhou trabalhava como com de tem e foi um uma alguns algum ne quais que'
)

const VERBOS_DE_FREELA = emPalavras('faz fez fazia trabalha trabalhou trabalhava tem foi quais ja')

export const lerSolta: Leitor = (c) => {
  const nucleo = essencia(c)
  const casou = SOLTAS.find(([padrao]) => padrao.test(nucleo))
  if (casou) return [casou[1]]
  if (tem(c, ['ele', 'dele', 'marcos']) && FALE_DELE.test(nucleo)) return [curriculo('quem')]
  // o que os dados trazem de freela está nos períodos. Sem verbo ("como freelancer") é resto de outra frase
  return tem(c, FREELA) && tem(c, VERBOS_DE_FREELA) && soTem(c, [...FREELA, ...LIGA_FREELA]) ? [curriculo('experiencia')] : null
}
