import type { Clausula } from '../tipos'
import { topicosExtras } from '../catalogo/conversa'

const palavra = (nomes: string) => new RegExp(`(^| )(${nomes})( |$)`)

const PERMANENCIA = 'ficou|ficava|permaneceu|saiu|deixou|entrou|comecou|iniciou|terminou|foi|esteve|estava|trabalhou|trabalhava'

/** Que lado do emprego a frase pergunta, na ordem em que se confere. */
const ASPECTOS: [topico: string, padrao: RegExp][] = [
  ['chefia', palavra('chefe|gerente|lider|lidera|liderou|liderava|diretor|coordenador|supervisor|gestor')],
  ['periodo', /^((ate|desde) )?(quando|(em )?que (ano|mes)|(em )?qual ano|(ha |por )?quanto tempo|qual( foi| era)?( o)? periodo)( |$)/],
  // "ficou até quando?", "saiu em que ano?", "ficou de quando a quando?": o verbo na frente pergunta a mesma coisa
  ['periodo', new RegExp(`(^| )(${PERMANENCIA})( .*)? (quando|(que|qual) (ano|mes)|quanto tempo)( |$)`)],
  ['periodo', new RegExp(`^(ele )?(ja |ainda )?(${PERMANENCIA})( (de |da )?la)?$`)],
  ['periodo', /(^| )(?<!meio )(datas|periodo|periodos)( |$)/],
  // "ele saiu de lá em 2018, né?": o período que consta responde, sem confirmar nem negar
  ['periodo', /(^| )(saiu|entrou|comecou|ficou|esta|trabalha|trabalhou|trabalhava)( .*)? (\d{4}|\d+ (anos?|mes|meses))( |$)/],
  ['resultados', palavra('resultado|resultados|realizacao|realizacoes|conquista|conquistas|entrega|entregas|conquistou|alcancou')],
  ['tecnologias_do_emprego', palavra('tecnologia|tecnologias|stack|stacks|linguagem|linguagens|ferramenta|ferramentas|framework|frameworks|tecs|techs')],
  ['tecnologias_do_emprego', /(^| )(que|com que) (ele )?(usava|usou|usa)$/],
  ['cargo', palavra('cargo|funcao|posicao')],
  ['cargo', /(^| )(era|foi) o que$|trabalha(va)? (de|como) que$/],
  ['atividades', /(^| )que (e que )?(ele |o marcos )?(fazia|fez|faz|desenvolvia|desenvolveu)( |$)/],
  ['atividades', /(^| )(fazia|fez|faz|trabalhava|trabalha) (o|com|em) que( |$)/],
  ['atividades', /^(fazia|fez) que$|^como (era|foi)( |$)/],
  ['atividades', palavra('atividade|atividades|responsabilidade|responsabilidades|tarefas|atribuicoes|funcoes|atuacao|dia a dia')]
]

export function aspectoDe(c: Clausula): string | null {
  // "quem era o chefe dele lá?" é sobre outra pessoa
  if (/(^| )quem |^por ?que /.test(c.frase)) return null
  const frase = c.frase.replace(/^(la|ali) /, '')
  return ASPECTOS.find(([, padrao]) => padrao.test(frase))?.[0] ?? null
}

/** O lado do emprego que a última resposta mostrou, para "e na <empresa>?". */
export function aspectoDaChamada(parametros: Record<string, unknown> | undefined): string | null {
  return topicosExtras.find((topico) => topico === parametros?.topico) ?? null
}
