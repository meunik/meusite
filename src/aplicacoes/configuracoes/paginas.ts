import type { Component } from 'vue'
import { DADOS } from '@/dados'
import { aplicacaoAssincrona } from '@/componentes/janelas/aplicacaoAssincrona'
import { fundos } from '@/sistema/fundos'
import { papeis } from '@/sistema/papeis'
import { peles } from '@/sistema/peles'
import { aplicacoes } from '@/sistema/registro'
import { temas } from '@/sistema/temas'
import { simples } from '@/utilitarios/simples'
import { projetos, semProjeto } from '../projetos/lista'
import Cores from './paginas/Cores.vue'
import Fundos from './paginas/Fundos.vue'
import Papeis from './paginas/Papeis.vue'
import Sistema from './paginas/Sistema.vue'

export interface Pagina {
  /** O valor de `args.aba`, que vem do endereço ou do chat. */
  id: string
  titulo: string
  icone: string
  /** Classe de fundo do ícone, onde o sistema o põe num quadrado. */
  cor: string
  /** O que a busca acha além do título. */
  palavras: readonly string[]
  /** É outra aplicação (`dentroDe`, no registro), que rola sozinha. */
  parte?: boolean
  componente: Component | null
}

const nomes = (lista: readonly { nome: string }[]) => lista.map(({ nome }) => nome)

const proprias: Pagina[] = [
  { id: 'tema', titulo: 'Cores do tema', icone: 'lucide:palette', cor: 'bg-destaque', palavras: ['Claro', 'Escuro', ...nomes(temas)], componente: Cores },
  { id: 'fundo', titulo: 'Fundo das janelas', icone: 'lucide:layers', cor: 'bg-info', palavras: ['Vidro', 'Transparência', ...nomes(fundos)], componente: Fundos },
  { id: 'papel', titulo: 'Papel de parede', icone: 'lucide:image', cor: 'bg-sucesso', palavras: nomes(papeis), componente: Papeis },
  { id: 'sistema', titulo: 'Sistema', icone: 'lucide:monitor', cor: 'bg-icone-normal', palavras: nomes(Object.values(peles)), componente: Sistema }
]

/** Aplicação nova com `dentroDe: 'configuracoes'` já aparece; aqui só entra o que é enfeite dela na lista. */
const DETALHES = new Map<string, Pick<Pagina, 'icone' | 'cor' | 'palavras'>>([
  ['setup', { icone: 'lucide:cpu', cor: 'bg-aviso', palavras: ['Processador', 'Placa de vídeo', 'Memória', 'Monitores', 'Periféricos'] }],
  ['projetos', { icone: 'lucide:folder-code', cor: 'bg-erro', palavras: ['Aplicações', ...projetos.map(({ nome }) => nome), ...semProjeto.map(({ app }) => app.titulo), 'Trabalho', ...DADOS.trabalhos.flatMap(({ empresa, projetos: feitos }) => [empresa, ...nomes(feitos)])] }]
])

const partes: Pagina[] = aplicacoes.filter((app) => app.dentroDe === 'configuracoes').map(({ id, titulo, icone }) => ({
  id, titulo, icone, cor: 'bg-destaque', palavras: [], ...DETALHES.get(id), parte: true, componente: aplicacaoAssincrona(id)
}))

export const paginas: readonly Pagina[] = [...proprias, ...partes]

/** Só vale o que está na lista (`__proto__` não está). */
export function acharPagina(id: unknown): Pagina | null {
  return paginas.find((pagina) => pagina.id === id) ?? null
}

export interface Achado { pagina: Pagina; detalhe?: string }

/** Sem busca, todas. `detalhe` é a palavra que casou, quando não foi o título. */
export function buscar(texto: string): Achado[] {
  const busca = simples(texto)
  return paginas.flatMap((pagina) => {
    if (simples(pagina.titulo).includes(busca)) return [{ pagina }]
    const detalhe = pagina.palavras.find((palavra) => simples(palavra).includes(busca))
    return detalhe ? [{ pagina, detalhe }] : []
  })
}
