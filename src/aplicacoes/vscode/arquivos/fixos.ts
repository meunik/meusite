import { DADOS } from '@/dados'
import { PASTA_DOS_ARQUIVOS } from '@/utilitarios/arquivoSalvo'
import { PASTA_DO_GITHUB, type ItemDaArvore } from '../tipos'
import { nomeDe, pasta } from './arvore'
import { CENARIO } from './cenario'
import { gerarCurriculo } from './curriculo'
import { gerarReadme } from './readme'
import { gerarSetup } from './setup'

interface ArquivoFixo { item: ItemDaArvore; texto: () => string }

const arquivo = (caminho: string, texto: () => string, extra: Partial<ItemDaArvore>): ArquivoFixo => ({
  item: { caminho, nome: nomeDe(caminho), tipo: 'arquivo', ...extra },
  texto
})

/** Os que falam do Marcos saem dos dados e são só leitura; o cenário o visitante pode editar. */
const ARQUIVOS: ArquivoFixo[] = [
  arquivo('README.md', gerarReadme, { editor: 'markdown' }),
  arquivo('Setup.json', () => gerarSetup(DADOS.setup), { editor: 'codigo' }),
  arquivo('Profissional/Curriculo.md', () => gerarCurriculo(DADOS.curriculo), { editor: 'markdown' }),
  ...Object.entries(CENARIO).map(([caminho, texto]) => arquivo(caminho, () => texto, { editor: 'texto', editavel: true }))
]

export const ITENS_FIXOS: readonly ItemDaArvore[] = [pasta(PASTA_DO_GITHUB), pasta(PASTA_DOS_ARQUIVOS), ...ARQUIVOS.map(({ item }) => item)]
export const TEXTOS_FIXOS: ReadonlyMap<string, () => string> = new Map(ARQUIVOS.map(({ item, texto }) => [item.caminho, texto]))
