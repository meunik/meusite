import type { Palavra } from '../tipos'
import { normalizar, palavras, semAcento } from './normalizar'
import { CURTAS_CORRIGIVEIS, GIRIAS, NAO_CORRIGIR } from '../vocabulario/girias'
import { CV } from '../conhecimento/dados'
import { TECNOLOGIAS } from '../conhecimento/habilidades'
import { quaseIgual } from './quaseIgual'
import { noVocabulario, palavrasCorrigiveis } from '../vocabulario'

/** O que o currículo escreve por extenso está certo: "falhas" não é erro de digitação de "filhas". */
const DO_TEXTO = new Set(
  normalizar([CV.informacoesPessoais.resumo, ...CV.experiencia.flatMap((e) => [e.descricao, ...e.realizacoes])].join(' ')).split(' ')
)

function corrigir(palavra: string): string {
  if (palavra.length < 5 || noVocabulario(palavra) || DO_TEXTO.has(palavra) || NAO_CORRIGIR.includes(palavra) || /\d/.test(palavra)) return palavra
  const doVocabulario = palavra.length > 5 && palavrasCorrigiveis().find((v) => quaseIgual(palavra, v))
  return doVocabulario || CURTAS_CORRIGIVEIS.find((v) => quaseIgual(palavra, v)) || palavra
}

/** "oiii", "valeuu", "diaa": sem as letras a mais, desde que o que sobra seja palavra conhecida, e não uma tecnologia. */
function enxugar(palavra: string): string {
  const semTriplas = palavra.replace(/([a-z])\1{2,}/g, '$1')
  if (GIRIAS[semTriplas] || noVocabulario(semTriplas)) return semTriplas
  const semDuplas = semTriplas.replace(/([a-z])\1/g, '$1')
  const conhecida = GIRIAS[semDuplas] || (noVocabulario(semDuplas) && !TECNOLOGIAS.includes(semDuplas))
  return conhecida ? semDuplas : semTriplas
}

/** "c/ projetos", "s/ projetos", "p/ mim": a barra some na leitura, então a troca vem antes. */
function abrirBarras(texto: string): string {
  return texto
    .replace(/(^|\s)c\/(?=\s|\p{L}{2})/giu, '$1com ')
    .replace(/(^|\s)s\/(?=\s|\p{L}{2})/giu, '$1sem ')
    .replace(/(^|\s)p\/(?=\s|\p{L}{2})/giu, '$1para ')
}

export function lerVisitante(texto: string): Palavra[] {
  const saida: Palavra[] = []
  palavras(abrirBarras(texto)).forEach((p) => {
    const n = enxugar(p.n)
    // "windows xp" é sistema, e não experiência
    if (n === 'xp' && saida.at(-1)?.n === 'windows') return
    if (GIRIAS[n]) {
      GIRIAS[n].split(' ').forEach((g) => {
        saida.push({ n: semAcento(g), bruta: g })
      })
      return
    }
    const certa = corrigir(n)
    saida.push({ n: certa, bruta: certa === p.n ? p.bruta : certa })
  })
  return saida
}
