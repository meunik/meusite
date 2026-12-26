import type { OpcaoDoMenu } from '@/componentes/base/MenuDeContexto.vue'
import type { ItemDaArvore } from '../tipos'

export type AcaoDoMenu =
  | 'ao-lado' | 'no-chat' | 'compartilhar' | 'copiar' | 'copiar-caminho' | 'copiar-nome'
  | 'novo-arquivo' | 'renomear' | 'excluir'

/** `recebe`: a pasta aceita arquivo novo. */
export interface OQuePode { renomeavel: boolean; excluivel: boolean; recebe: boolean; temChat: boolean }

/** O botão direito num arquivo ou numa pasta. O que não vale para o item aparece apagado, como no VSCode. */
export function opcoesDoMenu({ tipo, origem }: ItemDaArvore, { renomeavel, excluivel, recebe, temChat }: OQuePode): OpcaoDoMenu<AcaoDoMenu>[] {
  const rascunho = origem === 'rascunho'
  if (tipo === 'pasta') {
    return [
      { id: 'novo-arquivo', titulo: 'Novo Arquivo', desativada: !recebe },
      { id: 'copiar-nome', titulo: 'Copiar nome da pasta', separa: true },
      { id: 'renomear', titulo: 'Renomear...', desativada: !renomeavel, separa: true },
      { id: 'excluir', titulo: 'Excluir', desativada: !excluivel }
    ]
  }
  return [
    { id: 'ao-lado', titulo: 'Abrir ao Lado' },
    { id: 'no-chat', titulo: 'Abrir no Chat', desativada: !temChat },
    { id: 'compartilhar', titulo: 'Compartilhar', desativada: rascunho, separa: true },
    { id: 'copiar', titulo: 'Copiar', separa: true },
    { id: 'copiar-caminho', titulo: 'Copiar o Caminho', desativada: rascunho },
    { id: 'copiar-nome', titulo: 'Copiar nome do arquivo' },
    { id: 'renomear', titulo: 'Renomear...', desativada: !renomeavel, separa: true },
    { id: 'excluir', titulo: 'Excluir', desativada: !excluivel && !rascunho }
  ]
}

/** O link que abre a página já com o VSCode neste arquivo. */
export const linkDoArquivo = ({ nome, caminho, origem }: ItemDaArvore, site: string): string =>
  (origem === 'salvo' ? `${site}/${encodeURIComponent(nome)}/` : `${site}/?abrir=vscode&vscode.arquivo=${encodeURIComponent(caminho)}`)

/** Onde dá para mandar o link. Cada um abre com a mensagem pronta, e quem envia é o visitante. */
export function destinosDoLink(nome: string, link: string): { id: string; titulo: string; icone: string; endereco: string }[] {
  const [assunto, endereco] = [encodeURIComponent(`Arquivo ${nome}`), encodeURIComponent(link)]
  return [
    { id: 'whatsapp', titulo: 'WhatsApp', icone: 'logos:whatsapp-icon', endereco: `https://wa.me/?text=${assunto}%3A%20${endereco}` },
    { id: 'telegram', titulo: 'Telegram', icone: 'logos:telegram', endereco: `https://t.me/share/url?url=${endereco}&text=${assunto}` },
    { id: 'mail', titulo: 'Mail', icone: 'lucide:mail', endereco: `mailto:?subject=${assunto}&body=${endereco}` }
  ]
}
