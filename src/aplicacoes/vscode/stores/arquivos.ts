import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useGithubStore } from '@/stores/github'
import { PASTA_DOS_ARQUIVOS, recusaDaPasta } from '@/utilitarios/arquivoSalvo'
import { fundir } from '@/utilitarios/fundir'
import { achatar, chaveDe, juntar, montarArvore, nomeDe, paiDe, pastasAte } from '../arquivos/arvore'
import { ITENS_FIXOS, TEXTOS_FIXOS } from '../arquivos/fixos'
import { recusaDoNome } from '../arquivos/nomes'
import { itensDosRepositorios, textoDoRepositorio } from '../arquivos/repositorios'
import { abaDoArquivo } from '../editor/abas'
import { PASTA_DO_GITHUB, type ItemDaArvore } from '../tipos'
import { useEditorStore } from './editor'
import { useSalvosStore } from './salvos'

/**
 * Os arquivos do VSCode. O que se digita vive na página até ser salvo: num arquivo que já está no servidor isso acontece
 * sozinho (`sincronia.ts`); no resto, com Ctrl+S (`salvamento.ts`), e recarregar antes volta ao começo.
 * Arquivo novo é um rascunho: tem aba, mas só entra na árvore depois de salvo.
 */
export const useArquivosStore = defineStore('vscode-arquivos', () => {
  const github = useGithubStore()
  const salvos = useSalvosStore()
  const pastas = ref<ItemDaArvore[]>([])
  const rascunhos = ref<ItemDaArvore[]>([])
  const editados = ref(new Map<string, string>())
  const abertas = ref(new Set([paiDe(PASTA_DO_GITHUB), PASTA_DO_GITHUB, PASTA_DOS_ARQUIVOS]))
  const selecionado = ref<string | null>(null)

  const itensSalvos = computed(() => salvos.lista.map(({ nome, pasta }): ItemDaArvore =>
    ({ caminho: juntar(pasta, nome), nome, tipo: 'arquivo', editor: 'texto', editavel: true, origem: 'salvo', pasta })))
  const arvore = computed(() => montarArvore([...ITENS_FIXOS, ...itensDosRepositorios(github.itens), ...itensSalvos.value, ...pastas.value]))
  const todos = computed(() => achatar(arvore.value).map(({ item }) => item))
  const porCaminho = computed(() => new Map(todos.value.map((item) => [chaveDe(item.caminho), item])))

  const naArvore = (caminho: string) => porCaminho.value.get(chaveDe(caminho)) ?? null
  /** Pelo caminho ou, num arquivo salvo, só pelo nome: é ele que o endereço da página e o chat conhecem. */
  function achar(caminho: string): ItemDaArvore | null {
    const salvo = salvos.achar(caminho)
    return naArvore(caminho) ?? rascunhos.value.find((item) => item.caminho === caminho) ?? (salvo && naArvore(juntar(salvo.pasta, salvo.nome)))
  }

  /** Onde entra a pasta nova, como no VSCode: a pasta selecionada, ou a do arquivo selecionado. `''` é a raiz. */
  const destino = computed(() => {
    const item = selecionado.value ? naArvore(selecionado.value) : null
    if (!item) return ''
    return item.tipo === 'pasta' ? item.caminho : paiDe(item.caminho)
  })

  /** Onde salvar um arquivo novo: a pasta escolhida na árvore, se for uma criada por visitante; senão, a de quando ele nasceu ou a de todos. */
  const pastaPara = (item?: ItemDaArvore) => (recusaDaPasta(destino.value) === null ? destino.value : item?.pasta ?? PASTA_DOS_ARQUIVOS)

  /** O que os visitantes criaram e o que este mudou. */
  const alteracoes = computed(() => [
    ...[...editados.value.keys()].filter((caminho) => TEXTOS_FIXOS.has(caminho)).map((caminho) => ({ caminho, tipo: 'M' as const })),
    ...itensSalvos.value.map(({ caminho }) => ({ caminho, tipo: 'U' as const }))
  ])

  /** O texto de antes de qualquer edição, ou `null` se ele ainda está na rede. */
  function textoOriginal({ caminho, nome, origem, repo }: ItemDaArvore): string | null {
    if (repo) return null
    if (origem === 'salvo') return salvos.textoDe(nome)
    return TEXTOS_FIXOS.get(caminho)?.() ?? ''
  }
  const textoLocal = (item: ItemDaArvore): string | null => editados.value.get(item.caminho) ?? textoOriginal(item)

  /** Tem texto que se perde ao fechar a aba. O cenário (`package.json`) não conta: mexer nele é só brincadeira. */
  function pendente(caminho: string): boolean {
    const item = achar(caminho)
    return Boolean(item?.origem) && editados.value.has(item!.caminho)
  }
  /** Os arquivos do servidor com texto que ainda não foi para lá. Muda a cada letra. */
  const porEnviar = computed(() => [...editados.value].flatMap(([caminho]) => {
    const item = naArvore(caminho)
    return item?.origem === 'salvo' ? [item.nome] : []
  }))

  /** Busca a última versão no servidor e junta com ela o que se escreveu aqui e ainda não foi. Rejeita se não deu. */
  async function trazer(nome: string): Promise<void> {
    const existia = salvos.achar(nome) !== null
    const { conteudo: novo, ...ficha } = await salvos.pedir(nome)
    if (existia && !salvos.achar(nome)) return // mudou de nome ou saiu do ar durante a espera
    // Lidos depois da espera: até ela acabar, o visitante pode ter escrito mais.
    const antes = salvos.textoDe(nome)
    const caminho = juntar(ficha.pasta, ficha.nome)
    const meu = editados.value.get(caminho)
    if (!salvos.anotar(ficha, novo) || meu === undefined) return
    // O que voltou é o que saiu daqui: não é mudança de outra pessoa.
    const base = salvos.enviado(nome) === novo ? novo : antes ?? novo
    definirConteudo(caminho, fundir(base, meu, novo))
  }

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
    if (item.origem === 'salvo' && !salvos.emDia(item.nome)) await trazer(item.nome)
    return textoLocal(item) ?? ''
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
  function novoRascunho(nome?: string, texto = '', pasta = pastaPara()): ItemDaArvore {
    let numero = 1
    while (rascunhos.value.some(({ caminho }) => caminho === `rascunho:${numero}`)) numero++
    const caminho = `rascunho:${numero}`
    const item: ItemDaArvore = { caminho, nome: nome ?? `Sem título-${numero}`, tipo: 'arquivo', editor: 'texto', editavel: true, origem: 'rascunho', pasta }
    rascunhos.value.push(item)
    if (texto) editados.value.set(caminho, texto)
    return item
  }

  /** Esquece o que não foi salvo; um rascunho deixa de existir. */
  function descartar(caminho: string): void {
    editados.value.delete(caminho)
    rascunhos.value = rascunhos.value.filter((item) => item.caminho !== caminho)
  }

  /** Um arquivo ou uma pasta trocou de caminho: o que se escreveu, a seleção e as pastas abertas vão junto. */
  function mover(de: string, para: string): void {
    const novo = (caminho: string) => (caminho === de ? para : caminho.startsWith(`${de}/`) ? para + caminho.slice(de.length) : caminho)
    editados.value = new Map([...editados.value].map(([caminho, texto]) => [novo(caminho), texto]))
    abertas.value = new Set([...abertas.value].map(novo))
    pastas.value = pastas.value.map((item) => ({ ...item, caminho: novo(item.caminho), nome: nomeDe(novo(item.caminho)) }))
    rascunhos.value = rascunhos.value.map((item) => (item.pasta === undefined ? item : { ...item, pasta: novo(item.pasta) }))
    if (selecionado.value) selecionado.value = novo(selecionado.value)
  }

  /** Esquece uma pasta criada aqui e as de dentro dela. Os arquivos saem quando o servidor os apaga. */
  function tirarPasta(caminho: string): void {
    pastas.value = pastas.value.filter((item) => !`${item.caminho}/`.startsWith(`${caminho}/`))
    if (selecionado.value && `${selecionado.value}/`.startsWith(`${caminho}/`)) selecionado.value = null
  }

  /** O que é dos visitantes pode trocar de nome e sair; o que é da página, não. A pasta de todos fica: só dá para esvaziar. */
  function mexivel(item: ItemDaArvore, para: 'renomear' | 'excluir'): boolean {
    if (item.tipo === 'arquivo') return item.origem === 'salvo'
    if (item.caminho === PASTA_DOS_ARQUIVOS) return para === 'excluir' && Boolean(item.filhos?.length)
    return recusaDaPasta(item.caminho) === null && achatar(item.filhos ?? []).every(({ item: filho }) => filho.tipo === 'pasta' || filho.origem === 'salvo')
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

  function expandirTodas(): void {
    abertas.value = new Set(todos.value.filter(({ tipo }) => tipo === 'pasta').map(({ caminho }) => caminho))
  }

  const recusa = (nome: string) =>
    recusaDoNome(nome, ((destino.value ? naArvore(destino.value)?.filhos : arvore.value) ?? []).map((item) => item.nome)) ??
    recusaDaPasta(juntar(destino.value, nome.trim()))

  function criarPasta(nome: string): { ok: boolean; motivo?: string } {
    const motivo = recusa(nome)
    if (motivo) return { ok: false, motivo }
    const caminho = juntar(destino.value, nome.trim())
    pastas.value.push({ caminho, nome: nome.trim(), tipo: 'pasta' })
    revelar(caminho)
    return { ok: true }
  }

  return {
    arvore, todos, abertas, selecionado, destino, alteracoes, porEnviar, achar, abrirArquivo, conteudo, textoLocal, definirConteudo, pendente,
    pastaPara, trazer, novoRascunho, descartar, mover, tirarPasta, mexivel, criarPasta, recusa, alternar, abrirPasta, recolherTodas, expandirTodas, revelar
  }
})
