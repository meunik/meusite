import type { ChamadaInterna, Clausula, ContextoCompleto } from '../tipos'
import type { Leitor } from './frase'
import { chamada } from '../leitura/chamadas'
import { mesclar } from '../leitura/juntar'
import { lerMensagem, separarClausulas } from '../leitura/mensagem'
import { lerArea } from './area'
import { lerCargo } from './cargo'
import { lerCurso } from './curso'
import { lerTecnologiaNoEmprego } from './emprego'
import { lerEscolha } from './escolha'
import { semCortesia } from './frase'
import { lerFormatos, lerImpressaoComposta } from './impressao'
import { lerModeloDePeca } from './modeloDePeca'
import { lerLadoDoEmprego } from './ladoDoEmprego'
import { lerAppInexistente, lerSite } from './pagina'
import { lerPeriodo } from './periodo'
import { lerSocial } from './social'
import { lerSolta } from './soltas'

const LEITORES: Leitor[] = [
  lerLadoDoEmprego,
  lerCargo,
  lerPeriodo,
  lerTecnologiaNoEmprego,
  lerArea,
  lerFormatos,
  lerEscolha,
  lerSite,
  lerAppInexistente,
  lerSolta,
  lerCurso,
  lerModeloDePeca
]


/** As outras frases. Já há uma resposta, e por isso o cumprimento some e o que não se entendeu vira "não achei". */
function lerResto(resto: Clausula[], contexto: ContextoCompleto): ChamadaInterna[] {
  return lerMensagem(resto, contexto)
    .filter((ch) => ch.ferramenta !== 'saudar')
    .map((ch) => (ch.ferramenta === 'nao_entendi' ? chamada('sem_informacao') : ch))
}

/** Junta as frases que são daqui com as outras, que seguem as regras de sempre, na ordem em que foram ditas. */
function juntarFrases(clausulas: Clausula[], lidas: (ChamadaInterna[] | null)[], contexto: ContextoCompleto): ChamadaInterna[] {
  const resto = clausulas.filter((c, i) => !lidas[i] && semCortesia(c).palavras.length)
  const outras = resto.length ? lerResto(resto, contexto) : []
  const primeiraDoResto = lidas.indexOf(null)
  return mesclar(lidas.flatMap((chamadas, i) => chamadas ?? (i === primeiraDoResto ? outras : [])))
}

/** As perguntas soltas que as regras de sempre não respondem, ou respondem de lado. null: não há nenhuma na mensagem. */
export function lerSituacao(texto: string, contexto: ContextoCompleto): ChamadaInterna[] | null {
  const clausulas = separarClausulas(texto)
  const inteira = lerSocial(clausulas) ?? lerImpressaoComposta(clausulas)
  if (inteira) return inteira
  const lidas = clausulas.map((c) => {
    const frase = semCortesia(c)
    return LEITORES.reduce<ChamadaInterna[] | null>((lida, ler) => lida ?? ler(frase, contexto), null)
  })
  return lidas.some(Boolean) ? juntarFrases(clausulas, lidas, contexto) : null
}
