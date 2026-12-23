import type { Regra } from '../catalogo/esquema'
import { DADOS } from '@/dados'
import { SINONIMOS_SECAO } from '../leitura/impressao'
import { unicos } from '../texto/listas'
import { normalizar, tabela } from '../texto/normalizar'
import { TITULOS } from '../vocabulario/aplicacoes'

/** Os outros nomes que um valor de lista fechada tem na tela ou na boca do visitante. */
const ROTULOS = tabela<string[]>({})

function rotular(id: string, nomes: string[]): void {
  ROTULOS[id] = (ROTULOS[id] || []).concat(nomes.filter(Boolean))
}

Object.keys(TITULOS).forEach((id) => {
  rotular(`app:${id}`, [TITULOS[id]])
})

DADOS.layoutsImpressao.forEach((l) => {
  rotular(`layout:${l.id}`, [l.nome, l.id === 'moderno' ? 'moderna' : ''])
})

DADOS.secoesCurriculo.forEach((s) => {
  rotular(`ocultar:${s.id}`, [s.nome].concat((SINONIMOS_SECAO[s.id] || '').split('|')))
})

/** Sem acento, caixa, hífen e plural: "Experiências" e "experiencia" dão a mesma chave. */
function chaveDe(valor: string): string {
  return normalizar(String(valor).replace(/_/g, ' '))
    .replace(/\bduas\b/g, '2')
    .split(' ')
    .map((p) =>
      p
        .replace(/[oa]es$/, 'ao')
        .replace(/ns$/, 'm')
        .replace(/([rz])es$/, '$1')
        .replace(/([ae])is$/, '$1l')
        .replace(/s$/, '')
    )
    .join('')
}

/** O valor da lista fechada que corresponde ao recebido; o próprio recebido quando já é exato ou quando não há um só. */
export function valorDaLista(valor: unknown, opcoes: string[], campo: string): unknown {
  if (typeof valor !== 'string' || opcoes.includes(valor)) return valor
  const rotulos = campo === 'alvo' || campo === 'aplicacao' ? 'app' : campo
  const semTipo = normalizar(valor).replace(/^(modelo|layout|secao|secoes) (d[aeo] )?/, '')
  const chaves = [chaveDe(valor), chaveDe(semTipo)].filter(Boolean)
  const achados = opcoes.filter((o) => [o].concat(ROTULOS[`${rotulos}:${o}`] || []).some((nome) => chaves.includes(chaveDe(nome))))
  return achados.length === 1 ? achados[0] : valor
}

export function acertarValor(valor: unknown, regra: Regra, campo: string): unknown {
  if (regra.enum) return valorDaLista(valor, regra.enum, campo)
  const opcoes = regra.items?.enum
  if (!opcoes || !Array.isArray(valor)) return valor
  const certos = valor.map((v) => valorDaLista(v, opcoes, campo))
  return certos.some((v, i) => v !== valor[i]) ? unicos(certos) : valor
}
