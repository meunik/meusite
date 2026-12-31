import type { Familia, Resposta } from '@/tipos/cerebro'
import type { ChamadaInterna, Parametros } from '../tipos'
import type { Nivel } from './memoria'
import { DADOS } from '@/dados'
import { REGISTROS, registrosDoItem } from '../conhecimento/aparelhos'
import { CV } from '../conhecimento/dados'
import { nomeCurto } from '../conhecimento/empresas'
import { nomesDaFamilia } from '../conhecimento/familias'
import { abreviado } from '../conhecimento/habilidades'
import { unicos } from '../texto/listas'
import { OUTRAS_LINGUAS } from '../vocabulario/assuntos'
import { empregosDaChamada } from './deEmprego'

/** O que uma resposta tratou, com nomes que existem nos dados. */
export interface Assunto {
  familia: Familia
  /** Aquilo de que a resposta é. Vazio: falou da família, mas do que os dados não têm. */
  entidades: string[]
  /** O que apareceu na tela, na ordem: é a lista do "segundo". */
  mostrado: string[]
  dito?: Nivel[]
}

/** O que só se sabe depois de executar. */
export interface Feito {
  resposta: Pick<Resposta, 'fala' | 'acoes'>
  /** O tema de antes da resposta, para "volta pro de antes". */
  tema: string
  fundo: string
}

const de = (familia: Familia, entidades: string[], mostrado = entidades): Assunto => ({ familia, entidades, mostrado })

const LISTAS = new Map<string, () => Assunto>([
  ['formacao', () => de('formacao', nomesDaFamilia('formacao'))],
  ['idiomas', () => de('idioma', nomesDaFamilia('idioma'))],
  ['projetos', () => de('projeto', nomesDaFamilia('projeto'))]
])

function daTecnologia(termo: string): Assunto | null {
  const nome = abreviado(termo)
  if (OUTRAS_LINGUAS.includes(nome)) return null // quem fica é a lista de idiomas, que vem junto
  return de('tecnologia', nomesDaFamilia('tecnologia').includes(nome) ? [nome] : [])
}

function doSetup({ itens = [], aparelhos = [] }: Parametros): Assunto {
  if (aparelhos.length) return de('setup', aparelhos)
  const registros = itens.includes('tudo') ? REGISTROS : itens.flatMap(registrosDoItem)
  return de('setup', unicos(registros.map((r) => r.nome)))
}

/** Janelas e tema mudam pelas ações, e não pela chamada: "ativa" só vira nome depois de executar. */
function dasAcoes({ resposta, tema, fundo }: Feito): Assunto[] {
  return resposta.acoes.flatMap((acao) => {
    if (acao.tipo === 'tema') return [de('tema', [acao.id], [tema])]
    if (acao.tipo === 'fundo') return [de('tema', [acao.id], [fundo])]
    if (acao.tipo === 'abrir') return [de('janela', [acao.app])]
    return 'alvo' in acao && acao.alvo !== 'todas' ? [de('janela', [acao.alvo])] : []
  })
}

/** Ferramenta que este arquivo não conhece: vale a empresa que a fala cita com o nome inteiro, que só pode ter vindo dos dados. */
function daFala({ resposta }: Feito): Assunto[] {
  const dito = JSON.stringify(resposta.fala)
  const nomes = CV.experiencia.filter((e) => dito.includes(e.empresa)).map(nomeCurto)
  return nomes.length ? [de('emprego', nomes)] : []
}

const SEM_ASSUNTO = [
  'saudar',
  'ajuda',
  'sobre_assistente',
  'sem_informacao',
  'nao_entendi',
  'comando_desconhecido',
  'pedir_esclarecimento',
  'nada_mais',
  'listar_repositorios',
  'agradecer',
  'app_inexistente',
  'explicar_site',
  'listar_modelos',
  'consultar_trabalho',
  'consultar_pessoal'
]

export function assuntosDe({ ferramenta, parametros: p }: ChamadaInterna, feito: Feito): Assunto[] {
  const so = (assunto: Assunto | null | undefined) => (assunto ? [assunto] : [])
  switch (ferramenta) {
    case 'consultar_curriculo':
      return so(empregosDaChamada(p) ?? LISTAS.get(p.topico ?? '')?.())
    case 'verificar_habilidade':
      return so(daTecnologia(p.termo ?? ''))
    case 'verificar_no_emprego': {
      // só a tecnologia foi dita: do emprego ainda falta falar tudo
      const emprego = empregosDaChamada({ topico: 'experiencia', ordem: p.ordem })
      return [...so(emprego && { ...emprego, mostrado: emprego.entidades, dito: [] }), ...so(daTecnologia(p.termo ?? ''))]
    }
    case 'sem_preferencia':
      return so(empregosDaChamada(p) ?? LISTAS.get(p.topico ?? '')?.())
    case 'consultar_setup':
      return [doSetup(p)]
    case 'mostrar_setup':
      return [...dasAcoes(feito), doSetup({ itens: ['cpu', 'placa_mae', 'memoria', 'gpu', 'monitores'] })]
    case 'comparar_setup':
      return [doSetup({ itens: [p.categoria ?? 'monitores'] })]
    case 'consultar_projeto':
      return [de('projeto', p.projetos?.length ? p.projetos : nomesDaFamilia('projeto'))]
    case 'buscar_no_texto':
      return p.empresas?.length ? [de('emprego', p.empresas)] : []
    case 'listar_aplicacoes':
      return [de('aplicacao', p.aplicacao ? [p.aplicacao] : nomesDaFamilia('aplicacao'))]
    case 'imprimir_curriculo':
      return [...dasAcoes(feito), de('impressao', [p.layout ?? DADOS.layoutPadrao])]
    case 'mostrar_curriculo':
    case 'abrir_app':
    case 'controlar_janela':
    case 'trocar_tema':
    case 'trocar_fundo':
      return dasAcoes(feito)
    default:
      return SEM_ASSUNTO.includes(ferramenta) ? [] : daFala(feito)
  }
}
