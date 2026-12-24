import type { ChamadaInterna, Clausula } from '../tipos'
import { chamada } from './chamadas'
import { posicao, tem } from '../texto/clausulas'
import { contem } from '../texto/normalizar'
import { APELIDOS } from '../vocabulario/aplicacoes'
import { REPOS } from '../vocabulario/assuntos'
import { PEDIDO } from '../vocabulario/pedidos'

/** "abre os projetos" é a tela; "mostra os projetos" e "que projetos ele tem?" pedem a lista. */
const DE_JANELA = ['abre', 'abrir', 'abra', 'abri', 'open', ...PEDIDO.fechar, ...PEDIDO.minimizar, ...PEDIDO.maximizar]

/** Apps citados, na ordem da frase. */
export function appsCitados(c: Clausula): string[] {
  const achados = Object.keys(APELIDOS)
    .map((id) => ({ id, em: posicao(c.frase, APELIDOS[id]) }))
    .filter((a) => a.em >= 0)
    .sort((a, b) => a.em - b.em)
    .map((a) => a.id)
  if (!achados.length && tem(c, ['projetos']) && tem(c, DE_JANELA) && !tem(c, REPOS)) return ['projetos']
  // "o aplicativo de QR Code" é o QR Code, não a tela de projetos
  const especifico = achados.some((id) => id !== 'projetos')
  return especifico ? achados.filter((id) => id !== 'projetos') : achados
}

function chamadaDeApp(id: string, arquivo?: string): ChamadaInterna {
  if (id === 'curriculo') return chamada('mostrar_curriculo')
  if (id === 'setup') return chamada('mostrar_setup')
  if (id === 'impressao') return chamada('imprimir_curriculo')
  return chamada('abrir_app', arquivo ? { app: id, arquivo } : { app: id })
}

export function chamadasDeApps(c: Clausula, apps: string[]): ChamadaInterna[] {
  const noEditor = /(no|dentro do|pelo|com o) vscode/.test(c.frase)
  if (contem(c.frase, 'readme')) return [chamadaDeApp('vscode', 'README.md')]
  if (noEditor && apps.includes('vscode')) {
    if (apps.includes('curriculo')) return [chamadaDeApp('vscode', 'Profissional/Curriculo.md')]
    if (apps.includes('setup')) return [chamadaDeApp('vscode', 'Setup.json')]
    if (tem(c, REPOS)) return [chamadaDeApp('vscode', 'Profissional/GitHub')]
  }
  return apps.map((id) => chamadaDeApp(id))
}
