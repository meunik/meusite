import type { ChamadaInterna, Parametros } from './tipos'
import type { Comando } from '@/tipos/cerebro'
import { chamada } from './leitura/chamadas'
import { NAO_E_MODELO, lerImpressao } from './leitura/impressao'
import { VAZIAS, clausula } from './texto/clausulas'
import { lerVisitante } from './texto/correcao'
import { semAcento } from './texto/normalizar'
import { APELIDOS } from './vocabulario/aplicacoes'

/** `antigo`: o nome que o comando já teve, e que ainda vale. */
type Item = Comando & { antigo?: string; vira: [ferramenta: string, parametros?: Parametros] }

export const COMANDOS: Item[] = [
  { comando: '/ajuda', descricao: 'O que dá para perguntar e todos os comandos', exemplo: '/ajuda', vira: ['ajuda'] },
  { comando: '/curriculo', descricao: 'Mostra o currículo', exemplo: '/curriculo', vira: ['mostrar_curriculo'] },
  { comando: '/setup', descricao: 'Mostra as peças do PC e os periféricos', exemplo: '/setup', vira: ['mostrar_setup'] },
  { comando: '/fotos', descricao: 'Abre as fotos', exemplo: '/fotos', vira: ['abrir_app', { app: 'fotos' }] },
  { comando: '/vscode', descricao: 'Abre o VSCode', exemplo: '/vscode', vira: ['abrir_app', { app: 'vscode' }] },
  { comando: '/projetos', antigo: '/aplicacoes', descricao: 'Abre os projetos e as aplicações', exemplo: '/projetos', vira: ['abrir_app', { app: 'projetos' }] },
  { comando: '/imprimir', descricao: 'Imprime o currículo; aceita o modelo', exemplo: '/imprimir moderno', vira: ['imprimir_curriculo'] },
  { comando: '/repos', descricao: 'Lista os repositórios públicos do GitHub', exemplo: '/repos', vira: ['listar_repositorios'] },
  { comando: '/arquivos', descricao: 'Lista os arquivos salvos no VSCode', exemplo: '/arquivos', vira: ['listar_arquivos'] },
  {
    comando: '/contato',
    descricao: 'Mostra como falar com o Marcos',
    exemplo: '/contato',
    vira: ['consultar_curriculo', { topico: 'contato' }]
  },
  { comando: '/tema', descricao: 'Troca o tema; sem nome, lista os temas', exemplo: '/tema light', vira: ['trocar_tema'] },
  {
    comando: '/config',
    descricao: 'Abre as configurações de tema e papel de parede',
    exemplo: '/config',
    vira: ['abrir_app', { app: 'configuracoes' }]
  },
  { comando: '/sobre', descricao: 'Explica quem responde neste chat', exemplo: '/sobre', vira: ['sobre_assistente'] },
  { comando: '/limpar', descricao: 'Limpa a conversa', exemplo: '/limpar', vira: ['limpar_conversa'] }
]

export function lerComando(texto: string): ChamadaInterna {
  const partes = texto.split(/\s+/)
  const nome = semAcento(partes[0].toLowerCase())
  const resto = partes.slice(1).join(' ')
  const achado = COMANDOS.find((item) => item.comando === nome || item.antigo === nome)
  if (!achado) {
    // o texto volta para a tela dentro de `código`: só letras, números e hífen passam
    const limpo = partes[0].slice(1).replace(/[^\p{L}\p{N}_-]/gu, '')
    return chamada('comando_desconhecido', { comando: `/${limpo.slice(0, 30)}` })
  }
  let parametros: Parametros = { ...achado.vira[1] }
  if (achado.comando === '/imprimir' && resto) {
    const pedido = lerVisitante(resto)
    parametros = lerImpressao(clausula(pedido))
    // "/imprimir gamer": a primeira palavra é o modelo
    if (
      !parametros.layout &&
      !parametros.modelo_pedido &&
      !parametros.personalizado &&
      pedido.length &&
      !NAO_E_MODELO.concat(VAZIAS, APELIDOS.curriculo).includes(pedido[0].n)
    ) {
      parametros.modelo_pedido = pedido[0].bruta.slice(0, 40)
    }
  }
  if (achado.comando === '/tema' && resto) parametros = { tema: resto.slice(0, 40) }
  return chamada(achado.vira[0], parametros)
}

export function comandos(): Comando[] {
  return COMANDOS.map((item) => ({ comando: item.comando, descricao: item.descricao, exemplo: item.exemplo }))
}
