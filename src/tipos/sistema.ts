import type { IdFundo, IdMaterial } from '@/sistema/fundos'
import type { IdTema } from '@/sistema/temas'
import type { IdPapel } from '@/sistema/papeis'

/** Os ids saem das listas de `sistema/`: tema, fundo ou papel novo não mexe neste arquivo. */
export type { IdTema, IdFundo, IdMaterial, IdPapel }

export type Pele = 'windows' | 'macos' | 'linux' | 'android' | 'ios'
export type PreferenciaDePele = 'auto' | Pele
/** `auto`: o fundo que combina com a pele em uso. */
export type PreferenciaDeFundo = 'auto' | IdFundo
export type TipoDeTema = 'escuro' | 'claro'
export type TipoDeAviso = 'info' | 'sucesso' | 'aviso' | 'erro'
export type Movimento = 'normal' | 'reduzido' | 'nenhum'

export interface Geometria { x: number; y: number; largura: number; altura: number }
export interface Area { largura: number; altura: number }
export type Direcao = 'n' | 's' | 'l' | 'o' | 'ne' | 'no' | 'se' | 'so'

export type FaseDaJanela = 'abrindo' | 'parada' | 'fechando'
export type EstadoDaJanela = 'normal' | 'minimizada' | 'maximizada'
export type ArgsApp = Record<string, unknown>

export interface Janela {
  id: string
  /** Id do registro de aplicações. */
  app: string
  titulo: string
  /** Tamanho e posição "normais"; maximizar não mexe nela. */
  geometria: Geometria
  minimizada: boolean
  /** Independente: minimizada que estava maximizada volta maximizada. */
  maximizada: boolean
  fase: FaseDaJanela
  z: number
  /** Troca de objeto a cada `abrir()`; a aplicação observa. */
  args: ArgsApp
  /** Aplicação à mostra dentro desta janela (`dentroDe`, no registro): Meu Setup, em Configurações. */
  parte?: string
}

export interface RetratoDeJanela {
  id: string
  app: string
  titulo: string
  estado: EstadoDaJanela
  ativa: boolean
  parte?: string
}

export interface AvisoNaTela { id: number; texto: string; tipo: TipoDeAviso }

/** O que `sistema/acoes.ts` devolve; `detalhe` é texto pronto para mostrar. */
export interface ResultadoDeAcao { ok: boolean; detalhe: string }

export type EstadoDoBloqueio = 'bloqueada' | 'destravando' | 'livre'

/** O que os links diretos pedem (`arranque/linksDiretos.ts`). */
export interface ParametrosDaPagina {
  abrir: string[]
  args: Record<string, ArgsApp>
  comandos: string[]
  tema?: IdTema
  fundo?: IdFundo
  papel?: IdPapel
  so?: Pele
  maximizar: boolean
  semChat: boolean
  rapido: boolean
  semBloqueio: boolean
  githubFalha: boolean
}

/** `cartao`: nome ao lado do visto. `etiqueta`: nome embaixo, que acende. `visto`: nome embaixo e visto sobre a imagem. */
export type FormatoDeOpcao = 'cartao' | 'etiqueta' | 'visto'

export type BotaoDeJanela = 'minimizar' | 'maximizar' | 'fechar'

/** Tudo o que é estrutura numa pele; número e cor ficam no `.css` dela. */
export interface DefinicaoDePele {
  id: Pele
  nome: string
  barraSuperior: boolean
  barra: {
    lado: 'baixo' | 'esquerda'
    formato: 'inteira' | 'flutuante'
    indicador: 'traco' | 'ponto' | 'lateral'
    bandeja: boolean
  }
  menu: 'painel' | 'grade' | 'tela-cheia'
  janela: {
    ladoDosControles: 'esquerda' | 'direita'
    ordem: BotaoDeJanela[]
    formato: 'retangular' | 'circulo-colorido' | 'circulo-discreto'
    titulo: 'esquerda' | 'centro'
    comIcone: boolean
  }
  bloqueio: {
    arranjo: 'embaixo' | 'centro'
    relogio: 'grande-embaixo' | 'grande-topo' | 'discreto-topo' | 'pequeno-topo' | 'data-antes'
    saida: 'subir' | 'esmaecer' | 'subir-inteira'
  }
  /** O que a barra superior mostra; sem efeito quando `barraSuperior` é falso. */
  superior: { inicio: 'aplicacao-ativa' | 'atividades'; relogio: 'centro' | 'direita' }
  /** Botão que abre o menu de aplicativos. */
  botaoDeMenu: { icone: string; posicao: 'inicio' | 'fim' }
  /** Na barra, cada aplicativo fica sobre uma peça com fundo próprio. */
  itensComPeca: boolean
  /** Canto por onde começam os ícones da área de trabalho. */
  icones: 'esquerda' | 'direita'
  avisos: 'embaixo-direita' | 'topo-direita' | 'topo-centro'
  /** O fundo de quem não escolheu nenhum. */
  fundo: IdFundo
  /** A janela de Configurações copia a do sistema. */
  ajustes: {
    lateral: {
      /** O nome da janela no alto da coluna, em vez de na barra de título. */
      comTitulo: boolean
      perfil: 'antes-da-busca' | 'depois-da-busca' | null
      icones: 'soltos' | 'em-quadrados'
      /** A coluna tem um fundo diferente do resto da janela. */
      destacada: boolean
      emUso: 'traco' | 'cheio' | 'suave' | 'nenhum'
    }
    /** `na-barra`: na altura dos botões da janela, à esquerda ou ao centro. */
    titulo: 'grande' | 'na-barra-esquerda' | 'na-barra-centro'
    /** O nome do grupo fica dentro do painel, com ícone, ou em cima dele. */
    grupo: 'titulo-dentro' | 'titulo-fora'
    opcao: FormatoDeOpcao
    /** Mostra a tela como está no alto das páginas de aparência. */
    comTelaAtual: boolean
  }
  /** Nulo nas de computador. Com ele não há barra nem moldura de janela: tela inicial e um aplicativo por vez. */
  celular: DefinicaoDeCelular | null
}

export interface DefinicaoDeCelular {
  dockComFundo: boolean
  /** Entre as telas e a dock: só as bolinhas ou o botão de busca, que vira bolinhas enquanto a tela anda. */
  indicador: 'bolinhas' | 'busca'
  /** Todos os aplicativos: grade puxada de baixo ou uma última tela, com eles em grupos. */
  lista: 'gaveta' | 'biblioteca'
  /** Puxar a tela inicial para baixo bloqueia; com `busca`, só da metade de cima: da outra, procura. */
  puxarParaBaixo: 'bloqueio' | 'bloqueio-ou-busca'
  /** Os aplicativos abertos: cartões separados, com "Fechar tudo", ou um por cima do outro. */
  abertos: 'lado-a-lado' | 'empilhados'
  fotos: { colunas: number; porAno: boolean }
  /** Dentro do aplicativo. `titulo-grande` encolhe ao rolar. */
  cabecalho: 'seta' | 'titulo-grande'
}
