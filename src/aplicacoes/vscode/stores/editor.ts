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

/** Abas abertas, aba ativa, recentes e painel lateral. O caminho é a identidade da aba. */
export const useEditorStore = defineStore('vscode-editor', () => {
  const abas = ref<Aba[]>([])
  const ativa = ref<string | null>(null)
  /** Caminhos dos últimos arquivos abertos, do mais novo para o mais velho. Pode haver algum que não existe mais. */
  const recentes = ref([...new Set(ler(CHAVE_DOS_RECENTES, ehListaDeTextos, [], 10_000))].slice(0, MAXIMO_DE_RECENTES))
  const painel = ref<IdPainel | null>('explorador')

  const abaAtiva = computed(() => abas.value.find((aba) => aba.caminho === ativa.value) ?? null)

  watch(recentes, (lista) => gravar(CHAVE_DOS_RECENTES, lista))

  /** Abre no fim da faixa; aba que já existe só é ativada. */
  function abrir(aba: Aba): void {
    if (!abas.value.some(({ caminho }) => caminho === aba.caminho)) abas.value.push(aba)
    ativa.value = aba.caminho
    if (ehArquivo(aba)) {
      recentes.value = [...new Set([aba.caminho, ...recentes.value])].slice(0, MAXIMO_DE_RECENTES)
    }
  }

  function ativar(caminho: string): void {
    if (abas.value.some((aba) => aba.caminho === caminho)) ativa.value = caminho
  }

  /** Fechar a ativa passa a vez para a da direita ou, sem ela, para a da esquerda. */
  function fechar(caminho: string): void {
    const indice = abas.value.findIndex((aba) => aba.caminho === caminho)
    if (indice < 0) return
    abas.value.splice(indice, 1)
    if (ativa.value === caminho) ativa.value = (abas.value[indice] ?? abas.value[indice - 1])?.caminho ?? null
  }

  /** Põe outra aba no mesmo lugar: o rascunho que foi salvo, o arquivo que venceu. */
  function trocar(caminho: string, nova: Aba): void {
    abas.value = abas.value.map((aba) => (aba.caminho === caminho ? nova : aba))
    if (ativa.value === caminho) ativa.value = nova.caminho
  }

  function fecharTodas(): void {
    abas.value = []
    ativa.value = null
  }

  function reordenar(caminhos: string[]): void {
    const porCaminho = new Map(abas.value.map((aba) => [aba.caminho, aba]))
    abas.value = conciliarOrdem(caminhos, [...porCaminho.keys()]).map((caminho) => porCaminho.get(caminho)!)
  }

  /** Troca a faixa inteira de uma vez, sem mexer nos recentes. Só a sessão usa, ao trazer de volta o que estava aberto. */
  function definirAbas(lista: Aba[], caminhoAtivo: string | null): void {
    abas.value = lista
    ativa.value = lista.some((aba) => aba.caminho === caminhoAtivo) ? caminhoAtivo : (lista[0]?.caminho ?? null)
  }

  /** Mostra o painel; se já é ele que está à vista, recolhe. */
  function alternarPainel(id: IdPainel): void {
    painel.value = painel.value === id ? null : id
  }

  return { abas, ativa, abaAtiva, recentes, painel, abrir, ativar, fechar, trocar, fecharTodas, reordenar, definirAbas, alternarPainel }
})
