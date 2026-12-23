import type { Leitor } from './frase'
import { chamada } from '../leitura/chamadas'
import { tem } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { PREFERENCIA } from './palavras'
import { soTem } from './frase'

const TOPICOS: [topico: string, nomes: string[]][] = [
  ['projetos', emPalavras('projeto projetos')],
  [
    'habilidades',
    emPalavras(
      'tecnologia tecnologias linguagem linguagens framework frameworks ferramenta ferramentas stack habilidade habilidades tech techs'
    )
  ],
  ['experiencia', emPalavras('emprego empregos trabalho trabalhos experiencia experiencias empresa')]
]

const GOSTO = emPalavras('preferido preferida preferidos preferidas favorito favorita favoritos favoritas gosta')

const LIGA = emPalavras(
  'qual quais que foi e sao o a os as ele dele marcos de do da programacao seu sua com tem usa trabalha sabe ja fez teve na no opiniao'
)

/** "qual o melhor projeto dele?": os dados listam, e não escolhem. */
export const lerEscolha: Leitor = (c) => {
  const [topico, nomes] = TOPICOS.find((t) => tem(c, t[1])) ?? []
  // o gosto dele não consta em lugar nenhum: a resposta de sempre, "não tenho essa informação", já é a certa
  if (topico === 'habilidades' && tem(c, GOSTO)) return null
  if (!topico || !nomes || !tem(c, PREFERENCIA) || !soTem(c, [...PREFERENCIA, ...nomes, ...LIGA])) return null
  return [chamada('sem_preferencia', { topico })]
}
