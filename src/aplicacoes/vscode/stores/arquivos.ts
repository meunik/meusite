import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useGithubStore } from '@/stores/github'
import { achatar, chaveDe, juntar, montarArvore, paiDe, pastasAte } from '../arquivos/arvore'
import { ITENS_FIXOS, TEXTOS_FIXOS } from '../arquivos/fixos'
import { recusaDoNome } from '../arquivos/nomes'
import { itensDosRepositorios, textoDoRepositorio } from '../arquivos/repositorios'
import { abaDoArquivo } from '../editor/abas'
import { PASTA_DO_GITHUB, type ItemDaArvore } from '../tipos'
import { useEditorStore } from './editor'

type TipoDeItem = ItemDaArvore['tipo']

/** Os arquivos do VSCode. Nada daqui vai para servidor nem fica guardado: recarregar volta ao começo. */
export const useArquivosStore = defineStore('vscode-arquivos', () => {
  const github = useGithubStore()
  const criados = ref<ItemDaArvore[]>([])
  const editados = ref(new Map<string, string>())
  const abertas = ref(new Set([paiDe(PASTA_DO_GITHUB), PASTA_DO_GITHUB]))
  const selecionado = ref<string | null>(null)

  const arvore = computed(() => montarArvore([...ITENS_FIXOS, ...itensDosRepositorios(github.itens), ...criados.value]))
  const todos = computed(() => achatar(arvore.value).map(({ item }) => item))
  const porCaminho = computed(() => new Map(todos.value.map((item) => [chaveDe(item.caminho), item])))

  const achar = (caminho: string) => porCaminho.value.get(chaveDe(caminho)) ?? null

  /** Onde entra o que for criado, como no VSCode: a pasta selecionada, ou a do arquivo selecionado. `''` é a raiz. */
  const destino = computed(() => {
    const item = selecionado.value ? achar(selecionado.value) : null
    if (!item) return ''
    return item.tipo === 'pasta' ? item.caminho : paiDe(item.caminho)
  })

  /** O que o visitante criou ou mudou. */
  const alteracoes = computed(() => [
    ...[...editados.value.keys()].filter((caminho) => TEXTOS_FIXOS.has(caminho)).map((caminho) => ({ caminho, tipo: 'M' as const })),
    ...criados.value.filter((item) => item.tipo === 'arquivo').map(({ caminho }) => ({ caminho, tipo: 'U' as const }))
  ])

  /** O texto que já está aqui; o de repositório vem da rede e dá `null`. */
  function textoLocal(item: ItemDaArvore): string | null {
    if (item.repo) return null
    return editados.value.get(item.caminho) ?? TEXTOS_FIXOS.get(item.caminho)?.() ?? ''
  }

  /** Rejeita se o GitHub não respondeu; o editor mostra "Tentar de novo". */
  async function conteudo(caminho: string): Promise<string> {
    const item = achar(caminho)
    const repo = item?.repo && github.itens.find(({ nome }) => nome === item.repo)
    if (repo) {
      const leitura = await github.buscarReadme(repo.nome)
      if (!leitura.ok && !leitura.ausente) throw new Error('O GitHub não respondeu')
      return textoDoRepositorio(repo, leitura)
    }
    return (item && textoLocal(item)) ?? ''
  }

  function definirConteudo(caminho: string, texto: string): void {
    const item = achar(caminho)
    if (!item?.editavel) return
    if (texto === TEXTOS_FIXOS.get(item.caminho)?.()) editados.value.delete(item.caminho)
    else editados.value.set(item.caminho, texto)
  }

  /** Abre as pastas até o item e o seleciona. O que não está na árvore (uma extensão) só tira a seleção. */
  function revelar(caminho: string): void {
    const item = achar(caminho)
    selecionado.value = item?.caminho ?? null
    if (item) pastasAte(item.caminho).forEach((pasta) => abertas.value.add(pasta))
  }

  function abrirArquivo(caminho: string): boolean {
    const item = achar(caminho)
    if (item?.tipo !== 'arquivo') return false
    revelar(item.caminho)
    useEditorStore().abrir(abaDoArquivo(item))
    return true
  }

  function alternar(caminho: string): void {
    if (!abertas.value.delete(caminho)) abertas.value.add(caminho)
  }

  function abrirPasta(caminho: string): void {
    ;[...pastasAte(caminho), caminho].forEach((pasta) => abertas.value.add(pasta))
  }

  function recolherTodas(): void {
    abertas.value.clear()
    selecionado.value = null
  }

  const recusa = (nome: string) =>
    recusaDoNome(nome, ((destino.value ? achar(destino.value)?.filhos : arvore.value) ?? []).map((item) => item.nome))

  function criar(tipo: TipoDeItem, nome: string): { ok: boolean; motivo?: string } {
    const motivo = recusa(nome)
    if (motivo) return { ok: false, motivo }
    const caminho = juntar(destino.value, nome.trim())
    const arquivo = tipo === 'arquivo' ? { editor: 'texto' as const, editavel: true } : {}
    criados.value.push({ caminho, nome: nome.trim(), tipo, criadoPeloVisitante: true, ...arquivo })
    if (!abrirArquivo(caminho)) revelar(caminho)
    return { ok: true }
  }

  return {
    arvore, todos, abertas, selecionado, destino, alteracoes,
    achar, abrirArquivo, conteudo, textoLocal, definirConteudo, criar, recusa, alternar, abrirPasta, recolherTodas, revelar
  }
})
