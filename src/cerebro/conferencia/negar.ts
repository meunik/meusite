import type { ChamadaInterna, Leitura } from '../tipos'
import { ATE_A_EMPRESA, empresasCitadas } from '../leitura/empresas'
import { AFIRMA } from '../leitura/premissaDeOrdem'
import { clausula, tirar } from '../texto/clausulas'
import { MARCA_ANTES, MARCA_DEPOIS } from '../vocabulario/empregos'
import { LIGACAO } from '../vocabulario/ligacao'
import { CORTESIA, CUMPRIMENTO } from '../vocabulario/pedidos'
import { emPalavras } from '../texto/listas'

/** Libera o "Não": a mensagem, lida inteira, é uma afirmação só sobre a ordem, sem outra frase nem palavra que qualifique,
 * exclua ou acrescente condição. Como no "Sim", a lista é do que pode sobrar; na dúvida a fala sai só com o dado. */
const FECHA_FRASE = emPalavras(
  'ne certo correto confirma confirme verdade isso mesmo msm sim ok obrigado obrigada valeu beleza blz viu hein legal'
)

export function podeNegar(leitura: Leitura, pedidas: ChamadaInterna[]): boolean {
  if (!leitura.inteira || pedidas.length !== 1) return false
  const frases = leitura.clausulas
    .map((c) => {
      let lista = tirar(c.palavras, CORTESIA.concat(CUMPRIMENTO))
      while (lista.length && FECHA_FRASE.includes(lista[lista.length - 1].n)) lista = lista.slice(0, -1)
      while (lista.length && FECHA_FRASE.includes(lista[0].n)) lista = lista.slice(1)
      return lista
    })
    .filter((lista) => lista.length)
  if (frases.length !== 1) return false
  const empresas = empresasCitadas(clausula(frases[0]))
  const ligacao = LIGACAO.filter((p) => !['algo', 'mesmo', 'msm'].includes(p)) // "o primeiro emprego mesmo foi na ..."
  const ditas: string[] = []
  return tirar(frases[0], AFIRMA.concat(ATE_A_EMPRESA, ligacao, MARCA_ANTES, MARCA_DEPOIS)).every((p) => {
    const doNome = !ditas.includes(p.n) && empresas.some((e) => e.compacto.includes(p.n) || e.chaves.join(' ').split(' ').includes(p.n))
    ditas.push(p.n) // o nome vale uma vez: "no rio" mais o nome com "rio" já é outra condição
    return doNome
  })
}
