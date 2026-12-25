import type { Clausula, Palavra } from '../tipos'
import { clausula, fraseDe } from './clausulas'
import { lerVisitante } from './correcao'
import { ehMarca } from '../vocabulario/empregos'
import { PEDIDO, PERGUNTA } from '../vocabulario/pedidos'

export const VERBOS = [
  ...PEDIDO.abrir,
  ...PEDIDO.imprimir,
  ...PEDIDO.fechar,
  ...PEDIDO.minimizar,
  ...PEDIDO.maximizar,
  ...PEDIDO.restaurar,
  ...PEDIDO.limpar,
  'muda',
  'mudar',
  'mude',
  'troca',
  'trocar',
  'troque',
  'coloca',
  'bota',
  'ativa',
  'deixa'
]

/** Um pedaço abre uma ideia nova quando começa com verbo de pedido ou palavra de pergunta. */
function comecaIdeia(lista: Palavra[], quantas: number): boolean {
  return lista.slice(0, quantas).some((p) => VERBOS.includes(p.n) || PERGUNTA.includes(p.n))
}

export function dividir(texto: string): Clausula[] {
  const saida: Palavra[][] = []
  // "php.desde 2005": ponto colado entre duas palavras também separa, menos em nome de arquivo, site e tecnologia
  const separado = String(texto).replace(/(\p{L}{2,})\.(?=(\p{L}{2,}))/gu, (tudo, antes, depois) =>
    /^(js|net|md|json|pdf|com|dev|br|org|io|rio)$/i.test(depois) ? tudo : `${antes}. `
  )
  separado.split(/[?!;\n]+|\.(?=\s|$)/).forEach((frase) => {
    const pedacos: Palavra[][] = []
    frase.split(',').forEach((trecho) => {
      const lista = lerVisitante(trecho)
      if (!lista.length) return
      lista[0].virgula = true // "php, java e go": a vírgula separa itens
      // "antes de <empresa>, onde ele trabalhava?" é uma pergunta só
      const ordemAberta =
        pedacos.length &&
        /^(e |mas )?(antes|depois|apos|entre) (d[aeo]s? |a |o )/.test(fraseDe(pedacos[pedacos.length - 1])) &&
        !lista.slice(0, 3).some((p) => VERBOS.includes(p.n))
      if (ordemAberta) lista[0].virgula = false
      // "depois da <empresa>, antes da <outra>": a segunda marca abre outra pergunta
      const outraMarca =
        pedacos.length && /^(e |mas )?(antes|depois|apos)( |$)/.test(fraseDe(lista)) && pedacos[pedacos.length - 1].some((p) => ehMarca(p))
      if (outraMarca) pedacos.push(lista)
      else if (pedacos.length && (ordemAberta || !comecaIdeia(lista, 3)))
        pedacos[pedacos.length - 1] = pedacos[pedacos.length - 1].concat(lista)
      else pedacos.push(lista)
    })
    pedacos.forEach((lista) => {
      let atual: Palavra[] = []
      lista.forEach((p, i) => {
        const seguinte = lista[i + 1]?.n
        // "depois da <empresa>" e "trabalhou onde depois?" falam de ordem; "abre isto, depois aquilo" emenda pedidos
        const ordem =
          p.n === 'depois' &&
          (!seguinte ||
            (seguinte === 'e' && lista[i + 2] && ehMarca(lista[i + 2])) ||
            /^(d[aeo]s?|dess[ae]|dest[ae]|disso|del[ae])$/.test(seguinte))
        const novaOrdem = p.n === 'depois' && /^(onde|foi|pra|para|trabalhou)$/.test(seguinte || '') // "... e depois foi pra onde?"
        const emenda = (p.bruta === 'e' && comecaIdeia(lista.slice(i + 1), 2)) || (p.n === 'depois' && !ordem)
        if (emenda && atual.length) {
          saida.push(atual)
          atual = []
        }
        if (!emenda || novaOrdem) atual.push(p)
      })
      if (atual.length) saida.push(atual)
    })
  })
  return saida.map(clausula)
}
