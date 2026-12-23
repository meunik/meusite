import type { Parametros } from '../tipos'
import type { Assunto } from './assuntos'
import type { Nivel } from './memoria'
import { CV } from '../conhecimento/dados'
import { ehAtual, nomeCurto } from '../conhecimento/empresas'
import { cronologia } from '../conhecimento/empresas'
import { vizinhanca } from '../conhecimento/vizinhos'
import { trechosCom } from '../fala/trechos'
import { empresasCitadas } from '../leitura/empresas'
import { normalizar } from '../texto/normalizar'

const TUDO: Nivel[] = ['descricao', 'resultados', 'tecnologias']
const NOMES = CV.experiencia.map(nomeCurto)

const assunto = (entidades: string[], dito: Nivel[] = [], mostrado = entidades): Assunto => ({
  familia: 'emprego',
  entidades,
  mostrado,
  dito
})

function daEmpresa(pedida: string): Assunto {
  const citadas = empresasCitadas({ frase: normalizar(pedida) }).map((e) => nomeCurto(e.exp))
  if (citadas.length) return assunto(citadas, TUDO)
  // a empresa que o visitante disse não está nos dados: nada dela fica na memória
  return assunto([], [], trechosCom(normalizar(pedida)).length ? [] : NOMES)
}

function daOrdem({ ordem, empresa }: Parametros): Assunto | null {
  const ordenadas = cronologia()
  if (!ordenadas) return null
  if (ordem === 'completa') return assunto(ordenadas.map(nomeCurto))
  if (ordem === 'primeira') return assunto([nomeCurto(ordenadas[0])], TUDO)
  if (ordem === 'mais_recente') return assunto([nomeCurto(ordenadas[ordenadas.length - 1])], TUDO)
  const citadas = empresa ? empresasCitadas({ frase: normalizar(empresa) }).map((e) => e.exp) : null
  if (citadas && !citadas.length) return null
  const vizinhos = vizinhanca(ordem === 'posterior' ? 'posterior' : 'anterior', citadas)
  if (!vizinhos) return null
  // "não registra emprego anterior": a referência fica onde está
  if (!vizinhos.vizinhas.length) return assunto([nomeCurto(vizinhos.referencia)])
  const nomes = vizinhos.vizinhas.map(nomeCurto)
  return assunto(nomes.slice(0, 1), TUDO, nomes)
}

/** De que empregos a resposta de `consultar_curriculo` tratou. null quando o tópico é outro. */
export function empregosDaChamada(p: Parametros): Assunto | null {
  if (p.ordem) return daOrdem(p)
  const pedidas = p.empresas?.length ? p.empresas : NOMES
  switch (p.topico) {
    case 'emprego_atual':
      return assunto(CV.experiencia.filter(ehAtual).map(nomeCurto), ['descricao'])
    case 'empregos_anteriores':
      return assunto(CV.experiencia.filter((e) => !ehAtual(e)).map(nomeCurto))
    case 'experiencia':
      return p.empresa ? daEmpresa(p.empresa) : assunto(NOMES)
    case 'atividades':
      return assunto(pedidas, pedidas.length === 1 ? ['descricao', 'resultados'] : ['descricao'])
    case 'resultados':
      return assunto(pedidas, ['resultados'])
    case 'tecnologias_do_emprego':
      return assunto(pedidas, ['tecnologias'])
    case 'periodo':
    case 'cargo':
    case 'chefia':
      return assunto(pedidas)
    default:
      return null
  }
}
