import { DADOS } from '@/dados'
import { iconeDaAplicacao } from '@/icones/aplicacoes'
import { iconeDoArquivo } from '@/icones/arquivos'
import type { AplicacaoPublicada } from '@/tipos/dominio'
import type { Aba, ItemDaArvore, TipoDeEditor } from '../tipos'
import { extensaoDe } from './linguagens'

export const ABA_DE_BOAS_VINDAS: Aba = { caminho: 'boas-vindas', titulo: 'Bem-vindo', icone: 'app:vscode', editor: 'boas-vindas' }

export const ABA_DE_FOTOS: Aba = {
  caminho: 'extensao:fotos', titulo: DADOS.fotos.titulo, icone: 'lucide:camera', editor: 'galeria', endereco: DADOS.fotos.url
}

/** O id da aplicação é a primeira parte do `hostname`: 'fileshare', 'yd', 'qr'. */
export function abaDaAplicacao({ hostname, nome, icone, url }: AplicacaoPublicada): Aba {
  return {
    caminho: `extensao:${hostname.split('.')[0]}`, titulo: nome, ...iconeDaAplicacao({ icone }),
    editor: 'quadro', endereco: url
  }
}

const FIXAS = new Map([ABA_DE_BOAS_VINDAS, ABA_DE_FOTOS, ...DADOS.aplicacoes.map(abaDaAplicacao)].map((aba) => [aba.caminho, aba]))

/** As abas que não são arquivo da árvore. O endereço de um quadro sai sempre dos dados, nunca do que ficou guardado. */
export function abaFixa(caminho: string): Aba | null {
  return FIXAS.get(caminho) ?? null
}

/** Sem `editor` no item, vale a extensão: markdown que o visitante edita abre como código, para ele ver o que digita. */
function editorDoItem({ nome, editor, editavel }: ItemDaArvore): TipoDeEditor {
  if (editor) return editor
  const extensao = extensaoDe(nome)
  if (extensao === 'md' && !editavel) return 'markdown'
  return extensao === '' || extensao === 'txt' ? 'texto' : 'codigo'
}

export function abaDoArquivo(item: ItemDaArvore): Aba {
  return { caminho: item.caminho, titulo: item.nome, icone: iconeDoArquivo(item.nome), editor: editorDoItem(item) }
}

/** O que aparece com o mouse parado: o caminho, ou o endereço de um site. */
export const dicaDaAba = ({ endereco, caminho, titulo }: Aba) =>
  endereco ?? (caminho.startsWith('rascunho:') ? `${titulo} (não salvo)` : caminho)

/** Ligam a aba ao conteúdo dela, para leitores de tela. */
export const idDaAba = (caminho: string) => `vscode-aba-${encodeURIComponent(caminho)}`
/** `aoLado`: o mesmo arquivo pode estar também na área principal. */
export const idDoDocumento = (caminho: string, aoLado = false) => `vscode-documento-${aoLado ? 'ao-lado-' : ''}${encodeURIComponent(caminho)}`
