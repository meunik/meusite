import type { IdFundo } from '@/sistema/fundos'
import type { IdTema } from '@/sistema/temas'
import type { IdPapel } from '@/sistema/papeis'

/** Os ids saem das listas de `sistema/`: tema, fundo ou papel novo não mexe neste arquivo. */
export type { IdTema, IdFundo, IdPapel }

export type Pele = 'windows' | 'macos' | 'linux'
export type PreferenciaDePele = 'auto' | Pele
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
}

export interface RetratoDeJanela {
  id: string
  app: string
  titulo: string
  estado: EstadoDaJanela
  ativa: boolean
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
    relogio: 'grande-embaixo' | 'grande-topo' | 'discreto-topo'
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
}
