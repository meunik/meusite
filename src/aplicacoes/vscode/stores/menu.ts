import { ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { excluirArquivo, excluirPasta, renomearArquivo, renomearPasta } from '@/servicos/arquivos'
import { useAvisosStore } from '@/stores/avisos'
import { useJanelasStore } from '@/stores/janelas'
import { recusaDaPasta, recusaDoNomeSalvo } from '@/utilitarios/arquivoSalvo'
import { copiar } from '@/utilitarios/copiar'
import { achatar, juntar, paiDe } from '../arquivos/arvore'
import { recusaDoNome } from '../arquivos/nomes'
import { abaDoArquivo } from '../editor/abas'
import { focarNoTexto } from '../editor/foco'
import { linkDoArquivo, type AcaoDoMenu } from '../menu/opcoes'
import type { ItemDaArvore } from '../tipos'
import { useArquivosStore } from './arquivos'
import { useEditorStore } from './editor'
import { useSalvamentoStore } from './salvamento'
import { useSincroniaStore } from './sincronia'

export interface MenuAberto { caminho: string; ancora: HTMLElement; ponto: { x: number; y: number } | null }
export interface Dialogo { tipo: 'renomear' | 'excluir' | 'compartilhar'; caminho: string }

/** O menu do botão direito nos arquivos e nas pastas, e o que cada opção faz. */
export const useMenuStore = defineStore('vscode-menu', () => {
  const arquivos = useArquivosStore()
  const editor = useEditorStore()
  const salvamento = useSalvamentoStore()
  const sincronia = useSincroniaStore()
  const avisos = useAvisosStore()
  const aberto = shallowRef<MenuAberto | null>(null)
  const dialogo = ref<Dialogo | null>(null)

  /** Só arquivos e pastas têm menu: numa aba de site, vale o do navegador. */
  function abrir(caminho: string, evento: MouseEvent): void {
    // Já impedido: é o toque longo de quem está arrastando a aba.
    if (evento.defaultPrevented || !arquivos.achar(caminho)) return
    evento.preventDefault()
    const ancora = evento.currentTarget as HTMLElement
    // Pelo teclado (Shift + F10) não há ponteiro: o menu nasce ao lado do item.
    aberto.value = { caminho, ancora, ponto: evento.detail || evento.button === 2 || evento.clientX ? { x: evento.clientX, y: evento.clientY } : null }
  }

  const linkDe = (item: ItemDaArvore) => linkDoArquivo(item, location.origin)

  async function copiarTexto(texto: string, feito: string): Promise<void> {
    const deu = await copiar(texto)
    avisos.avisar(deu ? feito : 'O navegador não deixou copiar.', deu ? 'sucesso' : 'erro')
  }

  /** Entrega o texto do arquivo, ou avisa que ele não chegou. */
  async function comTexto(item: ItemDaArvore, fazer: (texto: string) => unknown): Promise<void> {
    try {
      await fazer(await arquivos.conteudo(item.caminho))
    } catch {
      avisos.avisar(`Não foi possível carregar "${item.nome}".`, 'erro')
    }
  }

  const ACOES: Record<AcaoDoMenu, (item: ItemDaArvore) => void> = {
    'ao-lado': (item) => {
      editor.abrirAoLado(abaDoArquivo(item))
      if (item.editavel) void focarNoTexto(item.caminho, editor.lado === item.caminho)
    },
    'no-chat': (item) => void comTexto(item, (texto) => useJanelasStore().abrir('marcos-code', { anexos: [{ nome: item.nome, texto }] })),
    compartilhar: ({ caminho }) => { dialogo.value = { tipo: 'compartilhar', caminho } },
    copiar: (item) => void comTexto(item, (texto) => copiarTexto(texto, 'Texto copiado.')),
    'copiar-caminho': (item) => void copiarTexto(linkDe(item), 'Link copiado.'),
    'copiar-nome': ({ nome }) => void copiarTexto(nome, 'Nome copiado.'),
    'novo-arquivo': ({ caminho }) => {
      arquivos.abrirPasta(caminho)
      arquivos.selecionado = caminho
      salvamento.criarRascunho()
    },
    renomear: ({ caminho }) => { dialogo.value = { tipo: 'renomear', caminho } },
    excluir: ({ caminho }) => { dialogo.value = { tipo: 'excluir', caminho } }
  }
  function fazer(acao: AcaoDoMenu, caminho: string): void {
    const item = arquivos.achar(caminho)
    if (item) ACOES[acao](item)
  }

  /** Os arquivos do servidor que estão neste item: ele mesmo, ou tudo o que há na pasta e nas de dentro. */
  const salvosDe = (item: ItemDaArvore): string[] =>
    (item.tipo === 'arquivo' ? [item] : achatar(item.filhos ?? []).map(({ item: filho }) => filho)).filter(({ origem }) => origem === 'salvo').map(({ nome }) => nome)

  /** Por que este nome não serve para o item, ou `null` se serve. */
  function recusaDoNovoNome(item: ItemDaArvore, bruto: string): string | null {
    if (item.tipo === 'arquivo') return recusaDoNomeSalvo(bruto)
    const pai = paiDe(item.caminho)
    const irmaos = ((pai ? arquivos.achar(pai)?.filhos : arquivos.arvore) ?? []).filter(({ caminho }) => caminho !== item.caminho)
    return recusaDoNome(bruto, irmaos.map(({ nome }) => nome)) ?? recusaDaPasta(juntar(pai, bruto.trim()))
  }

  async function renomearNoServidor(item: ItemDaArvore, nome: string): Promise<void> {
    if (item.tipo === 'arquivo') return sincronia.aoRenomear(item.nome, (await renomearArquivo(item.nome, nome)).arquivo)
    const novo = juntar(paiDe(item.caminho), nome)
    if (salvosDe(item).length) (await renomearPasta(item.caminho, novo)).arquivos.forEach((ficha) => sincronia.aoRenomear(ficha.nome, ficha))
    arquivos.mover(item.caminho, novo)
  }

  /** Devolve o motivo da recusa, ou `null` se deu certo. */
  async function renomear(caminho: string, bruto: string): Promise<string | null> {
    const item = arquivos.achar(caminho)
    const recusa = item ? recusaDoNovoNome(item, bruto) : 'Este item não existe mais.'
    if (!item || recusa) return recusa
    try {
      if (bruto.trim() !== item.nome) await renomearNoServidor(item, bruto.trim())
      return null
    } catch (erro) {
      return (erro as Error).message
    }
  }

  /** Apaga do servidor, para todos. Numa pasta, tudo o que há dentro. Devolve o motivo da recusa, ou `null` se deu certo. */
  async function excluir(caminho: string): Promise<string | null> {
    const item = arquivos.achar(caminho)
    if (!item) return null
    try {
      if (item.origem === 'rascunho') {
        editor.fechar(item.caminho)
        arquivos.descartar(item.caminho)
        return null
      }
      const nomes = salvosDe(item)
      if (nomes.length) await sincronia.excluir(nomes, () => (item.tipo === 'pasta' ? excluirPasta(item.caminho) : excluirArquivo(item.nome)))
      if (item.tipo === 'pasta') arquivos.tirarPasta(item.caminho)
      return null
    } catch (erro) {
      return (erro as Error).message
    }
  }

  return { aberto, dialogo, abrir, fazer, linkDe, copiarTexto, salvosDe, recusaDoNovoNome, renomear, excluir }
})
