import type { DefinicaoDePele, Pele } from '@/tipos/sistema'

/**
 * Tudo o que é estrutura numa pele. Número e cor ficam em `estilos/peles/*.css`.
 * Só este arquivo conhece os sistemas pelo nome: componente que precisa variar lê um campo daqui.
 */

/** O que `detectarPele` precisa saber do navegador. */
export interface SinaisDoNavegador { userAgent: string; plataforma?: string; movel?: boolean; maxTouchPoints: number }

const computadores: Record<Exclude<Pele, 'android' | 'ios'>, DefinicaoDePele> = {
  windows: {
    id: 'windows', nome: 'Windows', barraSuperior: false, menu: 'painel',
    barra: { lado: 'baixo', formato: 'inteira', indicador: 'traco', bandeja: true },
    janela: { ladoDosControles: 'direita', ordem: ['minimizar', 'maximizar', 'fechar'], formato: 'retangular', titulo: 'esquerda', comIcone: true },
    bloqueio: { arranjo: 'embaixo', relogio: 'grande-embaixo', saida: 'subir' },
    superior: { inicio: 'aplicacao-ativa', relogio: 'direita' },
    botaoDeMenu: { icone: 'lucide:grip', posicao: 'inicio' },
    itensComPeca: false, icones: 'esquerda', avisos: 'embaixo-direita',
    fundo: 'fosco',
    ajustes: {
      lateral: { comTitulo: false, perfil: 'antes-da-busca', icones: 'soltos', destacada: false, emUso: 'traco' },
      titulo: 'grande', grupo: 'titulo-dentro', opcao: 'cartao', comTelaAtual: true
    },
    celular: null
  },
  macos: {
    id: 'macos', nome: 'macOS', barraSuperior: true, menu: 'grade',
    barra: { lado: 'baixo', formato: 'flutuante', indicador: 'ponto', bandeja: false },
    janela: { ladoDosControles: 'esquerda', ordem: ['fechar', 'minimizar', 'maximizar'], formato: 'circulo-colorido', titulo: 'centro', comIcone: false },
    bloqueio: { arranjo: 'embaixo', relogio: 'grande-topo', saida: 'esmaecer' },
    superior: { inicio: 'aplicacao-ativa', relogio: 'direita' },
    botaoDeMenu: { icone: 'lucide:layout-grid', posicao: 'inicio' },
    itensComPeca: true, icones: 'direita', avisos: 'topo-direita',
    fundo: 'liquidGlass',
    ajustes: {
      lateral: { comTitulo: false, perfil: 'depois-da-busca', icones: 'em-quadrados', destacada: true, emUso: 'cheio' },
      titulo: 'na-barra-esquerda', grupo: 'titulo-fora', opcao: 'etiqueta', comTelaAtual: true
    },
    celular: null
  },
  linux: {
    id: 'linux', nome: 'Linux', barraSuperior: true, menu: 'tela-cheia',
    barra: { lado: 'esquerda', formato: 'inteira', indicador: 'lateral', bandeja: false },
    janela: { ladoDosControles: 'direita', ordem: ['minimizar', 'maximizar', 'fechar'], formato: 'circulo-discreto', titulo: 'centro', comIcone: false },
    bloqueio: { arranjo: 'centro', relogio: 'discreto-topo', saida: 'subir-inteira' },
    superior: { inicio: 'atividades', relogio: 'centro' },
    botaoDeMenu: { icone: 'lucide:grip', posicao: 'fim' },
    itensComPeca: false, icones: 'esquerda', avisos: 'topo-centro',
    fundo: 'janelasDeVidro',
    ajustes: {
      lateral: { comTitulo: true, perfil: null, icones: 'soltos', destacada: true, emUso: 'suave' },
      titulo: 'na-barra-centro', grupo: 'titulo-fora', opcao: 'visto', comTelaAtual: false
    },
    celular: null
  }
}

/** As de celular partem da de computador mais parecida e dizem só o que muda. */
export const peles: Record<Pele, DefinicaoDePele> = {
  ...computadores,
  android: {
    ...computadores.linux,
    id: 'android', nome: 'Android', barraSuperior: false, avisos: 'topo-centro', fundo: 'fosco',
    bloqueio: { arranjo: 'embaixo', relogio: 'pequeno-topo', saida: 'subir-inteira' },
    ajustes: {
      lateral: { comTitulo: false, perfil: 'depois-da-busca', icones: 'soltos', destacada: false, emUso: 'nenhum' },
      titulo: 'grande', grupo: 'titulo-fora', opcao: 'visto', comTelaAtual: false
    },
    celular: {
      dockComFundo: false, indicador: 'bolinhas', lista: 'gaveta', puxarParaBaixo: 'bloqueio', abertos: 'lado-a-lado',
      fotos: { colunas: 4, porAno: true }, cabecalho: 'seta'
    }
  },
  ios: {
    ...computadores.macos,
    id: 'ios', nome: 'iOS', barraSuperior: false, avisos: 'topo-centro', fundo: 'liquidGlass',
    bloqueio: { arranjo: 'embaixo', relogio: 'data-antes', saida: 'subir-inteira' },
    ajustes: {
      lateral: { comTitulo: false, perfil: 'antes-da-busca', icones: 'em-quadrados', destacada: false, emUso: 'nenhum' },
      titulo: 'grande', grupo: 'titulo-fora', opcao: 'etiqueta', comTelaAtual: false
    },
    celular: {
      dockComFundo: true, indicador: 'busca', lista: 'biblioteca', puxarParaBaixo: 'bloqueio-ou-busca', abertos: 'empilhados',
      fotos: { colunas: 3, porAno: false }, cabecalho: 'titulo-grande'
    }
  }
}

export function ehPele(valor: unknown): valor is Pele {
  return typeof valor === 'string' && Object.hasOwn(peles, valor)
}

/** A ordem importa: Android também se diz Linux, e o iPhone também se diz Mac OS X. */
const PISTAS: readonly [RegExp, Pele][] = [
  [/android/i, 'android'],
  [/iphone|ipod|^ios$/i, 'ios'],
  [/ipad|macintosh|mac ?os/i, 'macos'],
  [/windows|^win/i, 'windows'],
  [/linux|cros|chrome ?os|chromium os|x11/i, 'linux']
]

/**
 * Pura, para se testar com user agents de verdade. O `userAgentData`, quando existe, é mais confiável que o
 * texto do user agent. Tablet fica com a pele de computador: o iPad se diz "Macintosh", e o Android de tablet
 * é o que não se diz "Mobile".
 */
export function detectarPele({ userAgent, plataforma, movel }: SinaisDoNavegador): Pele {
  const seDizMovel = /mobile/i.test(userAgent)
  for (const [texto, ehMovel] of [[plataforma, movel ?? seDizMovel], [userAgent, seDizMovel]] as const) {
    const achada = texto && PISTAS.find(([pista]) => pista.test(texto))
    if (achada) return achada[1] === 'android' && !ehMovel ? 'linux' : achada[1]
  }
  return 'windows'
}

export function lerSinaisDoNavegador(): SinaisDoNavegador {
  if (typeof navigator === 'undefined') return { userAgent: '', maxTouchPoints: 0 }
  const { userAgentData } = navigator as Navigator & { userAgentData?: { platform?: string; mobile?: boolean } }
  return {
    userAgent: navigator.userAgent, plataforma: userAgentData?.platform, movel: userAgentData?.mobile, maxTouchPoints: navigator.maxTouchPoints
  }
}
