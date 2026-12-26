import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { gravar, ler } from '@/utilitarios/armazenar'
import { conciliarOrdem } from '@/utilitarios/ordem'
import type { Aba, IdPainel } from '../tipos'

const MAXIMO_DE_RECENTES = 10
const CHAVE_DOS_RECENTES = 'vscode.recentes'

const ehListaDeTextos = (valor: unknown): valor is string[] =>
  Array.isArray(valor) && valor.every((item) => typeof item === 'string')

const SEM_ARQUIVO = ['boas-vindas', 'quadro', 'galeria']
const ehArquivo = (aba: Aba) => !SEM_ARQUIVO.includes(aba.editor) && !aba.caminho.startsWith('rascunho:')

/**
 * Abas abertas, aba ativa, recentes e painel lateral. O caminho é a identidade da aba.
 * O editor tem uma área principal e pode ter outra ao lado. `ativa` é a aba da área em que se está mexendo.
 */
export const useEditorStore = defineStore('vscode-editor', () => {
  const abas = ref<Aba[]>([])
  /** A aba da área principal. */
  const principal = ref<string | null>(null)
  /** A aba da área ao lado. `null`: a área está fechada. */
  const lado = ref<string | null>(null)
  const noLado = ref(false)
  const ativa = computed(() => (noLado.value && lado.value !== null ? lado.value : principal.value))
  /** Caminhos dos últimos arquivos abertos, do mais novo para o mais velho. Pode haver algum que não existe mais. */
  const recentes = ref([...new Set(ler(CHAVE_DOS_RECENTES, ehListaDeTextos, [], 10_000))].slice(0, MAXIMO_DE_RECENTES))
  const painel = ref<IdPainel | null>('explorador')

  const abaAtiva = computed(() => abas.value.find((aba) => aba.caminho === ativa.value) ?? null)

  watch(recentes, (lista) => gravar(CHAVE_DOS_RECENTES, lista))

  /** O que já está ao lado é mostrado lá mesmo. */
  function mostrar(caminho: string): void {
    noLado.value = lado.value === caminho && principal.value !== caminho
    if (!noLado.value) principal.value = caminho
  }

  function porNaFaixa(aba: Aba): void {
    if (!abas.value.some(({ caminho }) => caminho === aba.caminho)) abas.value.push(aba)
    if (ehArquivo(aba)) recentes.value = [...new Set([aba.caminho, ...recentes.value])].slice(0, MAXIMO_DE_RECENTES)
  }

  /** Abre no fim da faixa; aba que já existe só é ativada. */
  function abrir(aba: Aba): void {
    porNaFaixa(aba)
    mostrar(aba.caminho)
  }

  function ativar(caminho: string): void {
    if (abas.value.some((aba) => aba.caminho === caminho)) mostrar(caminho)
  }

  /** Divide o editor em dois. Sem nada na área principal não há do lado de quê ficar: abre nela. */
  function abrirAoLado(aba: Aba): void {
    if (principal.value === null) return abrir(aba)
    porNaFaixa(aba)
    lado.value = aba.caminho
    noLado.value = true
  }

  /** A aba continua na faixa. */
  function fecharLado(): void {
    lado.value = null
    noLado.value = false
  }

  function focarArea(aoLado: boolean): void {
    noLado.value = aoLado && lado.value !== null
  }

  /** Fechar a ativa passa a vez para a da direita ou, sem ela, para a da esquerda. */
  function fechar(caminho: string): void {
    const indice = abas.value.findIndex((aba) => aba.caminho === caminho)
    if (indice < 0) return
    abas.value.splice(indice, 1)
    if (lado.value === caminho) fecharLado()
    if (principal.value !== caminho) return
    const vizinhas = [...abas.value.slice(indice), ...abas.value.slice(0, indice).reverse()]
    principal.value = (vizinhas.find((aba) => aba.caminho !== lado.value) ?? vizinhas[0])?.caminho ?? null
    if (principal.value === lado.value) fecharLado()
  }

  /** Põe outra aba no mesmo lugar: o rascunho que foi salvo, o arquivo que venceu. */
  function trocar(caminho: string, nova: Aba): void {
    abas.value = abas.value.map((aba) => (aba.caminho === caminho ? nova : aba))
    if (principal.value === caminho) principal.value = nova.caminho
    if (lado.value === caminho) lado.value = nova.caminho
  }

  function fecharTodas(): void {
    abas.value = []
    principal.value = null
    fecharLado()
  }

  function reordenar(caminhos: string[]): void {
    const porCaminho = new Map(abas.value.map((aba) => [aba.caminho, aba]))
    abas.value = conciliarOrdem(caminhos, [...porCaminho.keys()]).map((caminho) => porCaminho.get(caminho)!)
  }

  /** Troca a faixa inteira de uma vez, sem mexer nos recentes. Só a sessão usa, ao trazer de volta o que estava aberto. */
  function definirAbas(lista: Aba[], caminhoAtivo: string | null): void {
    const tem = (caminho: string | null) => lista.some((aba) => aba.caminho === caminho)
    const escolhida = caminhoAtivo === lado.value ? principal.value : caminhoAtivo
    abas.value = lista
    principal.value = tem(escolhida) ? escolhida : (lista[0]?.caminho ?? null)
    if (!tem(lado.value)) fecharLado()
  }

  /** Mostra o painel; se já é ele que está à vista, recolhe. */
  function alternarPainel(id: IdPainel): void {
    painel.value = painel.value === id ? null : id
  }

  return {
    abas, ativa, principal, lado, abaAtiva, recentes, painel, abrir, abrirAoLado, fecharLado, focarArea,
    ativar, fechar, trocar, fecharTodas, reordenar, definirAbas, alternarPainel
  }
})
