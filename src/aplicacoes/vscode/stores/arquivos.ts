import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useGithubStore } from '@/stores/github'
import { chaveDoNome } from '@/utilitarios/arquivoSalvo'
import { achatar, chaveDe, juntar, montarArvore, paiDe, pastasAte } from '../arquivos/arvore'
import { ITENS_FIXOS, TEXTOS_FIXOS } from '../arquivos/fixos'
import { recusaDoNome } from '../arquivos/nomes'
import { itensDosRepositorios, textoDoRepositorio } from '../arquivos/repositorios'
import { abaDoArquivo } from '../editor/abas'
import { PASTA_DO_GITHUB, type ItemDaArvore } from '../tipos'
import { useEditorStore } from './editor'
import { useSalvosStore } from './salvos'

/**
 * Os arquivos do VSCode. O que se digita vive só na página até ser salvo (`salvamento.ts`): recarregar volta ao começo.
 * Arquivo novo é um rascunho: tem aba, mas só entra na árvore depois de salvo.
 */
export const useArquivosStore = defineStore('vscode-arquivos', () => {
  const github = useGithubStore()
  const salvos = useSalvosStore()
  const pastas = ref<ItemDaArvore[]>([])
  const rascunhos = ref<ItemDaArvore[]>([])
  const editados = ref(new Map<string, string>())
  const abertas = ref(new Set([paiDe(PASTA_DO_GITHUB), PASTA_DO_GITHUB]))
  const selecionado = ref<string | null>(null)

  const itensSalvos = computed(() => salvos.lista.map(({ nome, chave }): ItemDaArvore =>
    ({ caminho: nome, nome, tipo: 'arquivo', editor: 'texto', editavel: chave !== null, origem: 'salvo' })))
  const arvore = computed(() => montarArvore([...ITENS_FIXOS, ...itensDosRepositorios(github.itens), ...itensSalvos.value, ...pastas.value]))
  const todos = computed(() => achatar(arvore.value).map(({ item }) => item))
  const porCaminho = computed(() => new Map(todos.value.map((item) => [chaveDe(item.caminho), item])))

  const naArvore = (caminho: string) => porCaminho.value.get(chaveDe(caminho)) ?? null
  const achar = (caminho: string) => naArvore(caminho) ?? rascunhos.value.find((item) => item.caminho === caminho) ?? null

  /** Onde entra a pasta nova, como no VSCode: a pasta selecionada, ou a do arquivo selecionado. `''` é a raiz. */
  const destino = computed(() => {
    const item = selecionado.value ? naArvore(selecionado.value) : null
    if (!item) return ''
    return item.tipo === 'pasta' ? item.caminho : paiDe(item.caminho)
  })

  /** O que o visitante criou ou mudou. */
  const alteracoes = computed(() => [
    ...[...editados.value.keys()].filter((caminho) => TEXTOS_FIXOS.has(caminho)).map((caminho) => ({ caminho, tipo: 'M' as const })),
    ...itensSalvos.value.filter(({ editavel }) => editavel).map(({ caminho }) => ({ caminho, tipo: 'U' as const }))
  ])

  /** O texto de antes de qualquer edição, ou `null` se ele ainda está na rede. */
  function textoOriginal({ caminho, origem, repo }: ItemDaArvore): string | null {
    if (repo) return null
    if (origem === 'salvo') return salvos.textos.get(chaveDoNome(caminho)) ?? null
    return TEXTOS_FIXOS.get(caminho)?.() ?? ''
  }
  const textoLocal = (item: ItemDaArvore): string | null => editados.value.get(item.caminho) ?? textoOriginal(item)

  /** Tem texto que se perde ao fechar a aba. O cenário (`package.json`) não conta: mexer nele é só brincadeira. */
  const pendente = (caminho: string) => editados.value.has(caminho) && Boolean(achar(caminho)?.origem)

  /** Rejeita se o GitHub ou o servidor não respondeu; o editor mostra "Tentar de novo". */
  async function conteudo(caminho: string): Promise<string> {
    const item = achar(caminho)
    if (!item) return ''
    const repo = item.repo && github.itens.find(({ nome }) => nome === item.repo)
    if (repo) {
      const leitura = await github.buscarReadme(repo.nome)
      if (!leitura.ok && !leitura.ausente) throw new Error('O GitHub não respondeu')
      return textoDoRepositorio(repo, leitura)
    }
    return textoLocal(item) ?? (item.origem === 'salvo' ? salvos.buscar(item.nome) : '')
  }

  function definirConteudo(caminho: string, texto: string): void {
    const item = achar(caminho)
    if (!item?.editavel) return
    if (texto === textoOriginal(item)) editados.value.delete(item.caminho)
    else editados.value.set(item.caminho, texto)
  }

  /** Abre as pastas até o item e o seleciona. O que não está na árvore (uma extensão, um rascunho) só tira a seleção. */
  function revelar(caminho: string): void {
    const item = naArvore(caminho)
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

  /** O próximo "Sem título-N" livre, ou o nome dado. */
  function novoRascunho(nome?: string, texto = ''): ItemDaArvore {
    let numero = 1
    while (rascunhos.value.some(({ caminho }) => caminho === `rascunho:${numero}`)) numero++
    const caminho = `rascunho:${numero}`
    const item: ItemDaArvore = { caminho, nome: nome ?? `Sem título-${numero}`, tipo: 'arquivo', editor: 'texto', editavel: true, origem: 'rascunho' }
    rascunhos.value.push(item)
    if (texto) editados.value.set(caminho, texto)
    return item
  }

  /** Esquece o que não foi salvo; um rascunho deixa de existir. */
  function descartar(caminho: string): void {
    editados.value.delete(caminho)
    rascunhos.value = rascunhos.value.filter((item) => item.caminho !== caminho)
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
    recusaDoNome(nome, ((destino.value ? naArvore(destino.value)?.filhos : arvore.value) ?? []).map((item) => item.nome))

  function criarPasta(nome: string): { ok: boolean; motivo?: string } {
    const motivo = recusa(nome)
    if (motivo) return { ok: false, motivo }
    const caminho = juntar(destino.value, nome.trim())
    pastas.value.push({ caminho, nome: nome.trim(), tipo: 'pasta' })
    revelar(caminho)
    return { ok: true }
  }

  return {
    arvore, todos, abertas, selecionado, destino, alteracoes, achar, abrirArquivo, conteudo, textoLocal, definirConteudo, pendente,
    novoRascunho, descartar, criarPasta, recusa, alternar, abrirPasta, recolherTodas, revelar
  }
})
