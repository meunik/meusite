import { ehFundo } from '@/sistema/fundos'
import { ehPapel } from '@/sistema/papeis'
import { ehPele } from '@/sistema/peles'
import { ehTema } from '@/sistema/temas'
import type { ArgsApp, ParametrosDaPagina } from '@/tipos/sistema'

const busca = new URLSearchParams(location.search)

function se<T>(nome: string, conferir: (valor: unknown) => valor is T): T | undefined {
  const valor = busca.get(nome)
  return conferir(valor) ? valor : undefined
}

/** '1' mostra os componentes de base; um id de aplicação, só ela. */
export const alvo = busca.get('vitrine') ?? '1'

/** Os parâmetros da página que fazem sentido na vitrine: tema, fundo, papel e pele. */
export const parametrosDaVitrine: ParametrosDaPagina = {
  abrir: [], args: {}, comandos: [], maximizar: false, semChat: true, semBloqueio: true,
  rapido: busca.get('rapido') === '1',
  githubFalha: busca.get('github') === 'falha',
  tema: se('tema', ehTema),
  fundo: se('fundo', ehFundo),
  papel: se('papel', ehPapel),
  so: se('so', ehPele)
}

/** `?curriculo.secao=projetos` vira `{ secao: 'projetos' }`, como nos links diretos. */
export function argsDe(app: string): ArgsApp {
  const args: ArgsApp = Object.create(null)
  for (const [nome, valor] of busca) {
    if (nome.startsWith(`${app}.`)) args[nome.slice(app.length + 1)] = valor
  }
  return args
}
