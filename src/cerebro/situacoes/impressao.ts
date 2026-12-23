import type { ChamadaInterna, Clausula, Palavra } from '../tipos'
import type { Leitor } from './frase'
import { chamada } from '../leitura/chamadas'
import { soDescreveFolha } from '../leitura/folha'
import { NAO_E_MODELO, lerImpressao } from '../leitura/impressao'
import { clausula, tem } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { noVocabulario } from '../vocabulario'
import { APELIDOS } from '../vocabulario/aplicacoes'
import { PEDIR } from '../vocabulario/frases'
import { PEDIDO } from '../vocabulario/pedidos'
import { FORMATO } from './palavras'
import { soTem } from './frase'

const palavra = (n: string): Palavra => ({ n, bruta: n })

const INCLUIR = emPalavras(
  'imprime imprimir imprima coloca colocar coloque bota botar poe por ponha inclui incluir inclua quero queria precisa preciso mostra mostrar deixa deixar traz aparece aparecer'
)

/** "imprime, mas não coloca os idiomas": é um "sem". Só depois do pedido: "não imprime o currículo" não pede nada. */
function trocarNegacao(lista: Palavra[]): Palavra[] {
  const pedido = lista.findIndex((p, i) => [...PEDIDO.imprimir, ...PEDIR].includes(p.n) && lista[i - 1]?.n !== 'nao')
  const nega = lista.some((p, i) => i > pedido && p.n === 'nao' && INCLUIR.includes(lista[i + 1]?.n))
  if (pedido < 0 || !nega) return lista
  return lista.flatMap((p, i) => {
    if (i > pedido && p.n === 'nao' && INCLUIR.includes(lista[i + 1]?.n)) return [palavra('sem')]
    if (i > pedido && p.n === 'nem') return [palavra('e')]
    return i > pedido && INCLUIR.includes(p.n) && lista[i - 1]?.n === 'nao' ? [] : [p]
  })
}

/** "com experiência e formação, sem o resto": é um "só com". */
function trocarResto(lista: Palavra[]): Palavra[] {
  const fim = clausula(lista).frase.match(/ sem (o )?(resto|restante)$/)
  const com = lista.findIndex((p) => p.n === 'com')
  if (!fim || com < 0) return lista
  return [...lista.slice(0, com), palavra('so'), ...lista.slice(com, lista.length - fim[0].trim().split(' ').length)]
}

const NAO_E_NOME = emPalavras('celular computador navegador word final maximo minimo trabalho tamanho jeito site estilo modelo formato')

/** "imprime no gamer": o nome desconhecido depois de "no" é o de um modelo. */
function nomearModelo(lista: Palavra[]): Palavra[] {
  const em = lista.findIndex((p, i) => {
    const desconhecida = p.n.length > 2 && !noVocabulario(p.n) && !NAO_E_MODELO.includes(p.n) && !NAO_E_NOME.includes(p.n)
    return desconhecida && lista[i - 1]?.n === 'no'
  })
  return em < 0 ? lista : [...lista.slice(0, em), palavra('modelo'), ...lista.slice(em)]
}

/** Pedido de impressão que as regras de sempre leem pela metade. Só vale se, reescrito, não sobrar nada sem resposta. */
export function lerImpressaoComposta(clausulas: Clausula[]): ChamadaInterna[] | null {
  const original = clausula(clausulas.flatMap((c) => c.palavras))
  const imprime = tem(original, PEDIDO.imprimir)
  if (!imprime && !(tem(original, PEDIR) && tem(original, APELIDOS.curriculo) && tem(original, FORMATO))) return null
  const folha = clausula(nomearModelo(trocarResto(trocarNegacao(original.palavras))))
  const pedido = lerImpressao(folha)
  const mudou = folha.frase !== original.frase || !!pedido.modelo_pedido
  return mudou && soDescreveFolha(folha) ? [chamada('imprimir_curriculo', pedido)] : null
}

const PERGUNTA_FORMATO = emPalavras(
  'quais qual que tem existe existem ha sao os as o a outro outros outras de do da dos em curriculo cv impressao imprimir para pra posso da voce disponivel disponiveis opcao opcoes tipo tipos lista escolher melhor recomenda indica secoes ele marcos no na e'
)

/** "quais formatos de currículo existem?" */
export const lerFormatos: Leitor = (c) => {
  const pergunta = tem(c, ['quais', 'qual', 'que', 'tem', 'existe', 'existem', 'lista'])
  const deCurriculo = tem(c, APELIDOS.curriculo.concat('impressao', 'imprimir'))
  return pergunta && deCurriculo && tem(c, [...FORMATO, 'secoes', 'opcoes']) && soTem(c, [...FORMATO, ...PERGUNTA_FORMATO]) ? [chamada('listar_modelos')] : null
}
