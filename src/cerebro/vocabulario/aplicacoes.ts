import { abrirSecao } from './registro'
import { DADOS } from '@/dados'
import { idDaAplicacao } from '../conhecimento/aplicacoes'
import { normalizar, tabela } from '../texto/normalizar'
import { TELA_DE_PROJETOS } from './projetos'
import { SETUP_GERAL } from './setup'

const grupo = abrirSecao('aplicacoes')

/** Nomes de app como o visitante diz. */
export const APELIDOS: Record<string, string[]> = {
  'marcos-code': grupo('marcos code|chat|terminal'),
  vscode: grupo('vscode|readme'),
  curriculo: grupo('curriculo|curriculos|curriculum|cv'),
  impressao: grupo('impressao|imprimir curriculo|tela de impressao'),
  setup: SETUP_GERAL,
  fotos: grupo('foto|fotos|galeria|imagens|fotografias|album'),
  projetos: grupo('aplicacao|aplicacoes|aplicativos|apps').concat(TELA_DE_PROJETOS),
  configuracoes: grupo('configuracao|configuracoes|config|papel de parede|wallpaper|plano de fundo|preferencias')
}

const APELIDOS_APLICACOES: Record<string, string> = {
  fileshare: 'compartilhar arquivo|compartilhar arquivos|compartilhador de arquivos|transferir arquivos',
  yd: 'youtube|baixar video|baixar videos',
  qr: 'qrcode|qr|gerador de qr'
}

export const TITULOS = tabela({
  'marcos-code': 'Marcos Code',
  vscode: 'VSCode',
  curriculo: 'Currículo',
  impressao: 'Imprimir currículo',
  setup: 'Meu Setup',
  fotos: 'Fotos',
  projetos: 'Projetos',
  configuracoes: 'Configurações'
})

DADOS.aplicacoes.forEach((item) => {
  const id = idDaAplicacao(item)
  TITULOS[id] = item.nome
  APELIDOS[id] = grupo([normalizar(item.nome), id].concat(APELIDOS_APLICACOES[id] || []).join('|'))
})
