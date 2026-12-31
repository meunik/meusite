import type { Executor } from '../tipos'
import { tabela } from '../texto/normalizar'
import { abrirApp } from './acoes'
import { trocarFundo, trocarTema } from './aparencia'
import { EXECUTORES_DE_ARQUIVOS } from './arquivos'
import { EXECUTORES_DE_CONVERSA } from './contexto'
import { ajuda, comandoDesconhecido, limparConversa, naoEntendi, saudar, semInformacao, sobreAssistente } from './conversa'
import { consultarCurriculo, mostrarCurriculo, verificarHabilidade } from './curriculo'
import { imprimirCurriculo } from './impressao'
import { controlarJanela } from './janelas'
import { listarAplicacoes, listarRepositorios } from './listas'
import { consultarPessoal } from './pessoal'
import { consultarSetup, mostrarSetup } from './setup'
import { EXECUTORES_DE_SITUACOES } from './situacoes'

/** Quem monta a fala de cada ferramenta do catálogo. */
export const EXECUTORES = tabela<Executor>({
  saudar,
  ajuda,
  sobre_assistente: sobreAssistente,
  consultar_curriculo: consultarCurriculo,
  verificar_habilidade: verificarHabilidade,
  consultar_setup: consultarSetup,
  mostrar_curriculo: mostrarCurriculo,
  mostrar_setup: mostrarSetup,
  abrir_app: abrirApp,
  listar_aplicacoes: listarAplicacoes,
  listar_repositorios: listarRepositorios,
  imprimir_curriculo: imprimirCurriculo,
  trocar_tema: trocarTema,
  controlar_janela: controlarJanela,
  limpar_conversa: limparConversa,
  sem_informacao: semInformacao,
  nao_entendi: naoEntendi,
  comando_desconhecido: comandoDesconhecido,
  trocar_fundo: trocarFundo,
  consultar_pessoal: consultarPessoal,
  ...EXECUTORES_DE_CONVERSA,
  ...EXECUTORES_DE_SITUACOES,
  ...EXECUTORES_DE_ARQUIVOS
})
