import { computed, reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { ErroDosArquivos, avisarAbertos, ouvirArquivos } from '@/servicos/arquivos'
import { useAvisosStore } from '@/stores/avisos'
import type { FichaDeArquivo, RespostaDaLista } from '@/tipos/arquivos'
import { gravar, ler } from '@/utilitarios/armazenar'
import { chaveDoNome } from '@/utilitarios/arquivoSalvo'
import { sortearCodigo } from '@/utilitarios/codigo'
import { juntar } from '../arquivos/arvore'
import { abaDoArquivo } from '../editor/abas'
import { guardarCursor } from '../editor/foco'
import { useArquivosStore } from './arquivos'
import { useEditorStore } from './editor'
import { useSalvosStore } from './salvos'

/** De quanto em quanto tempo o que se escreve vai para o servidor. */
const ESPERA = 250
const ESPERA_DEPOIS_DO_ERRO = 5000
/** Quantas vezes seguidas o texto pode ter mudado no servidor entre buscar e salvar. */
const TENTATIVAS = 6

/** Um 404 pode ser só o nome antigo de um arquivo que acabou de mudar: o aviso do nome novo tem este tempo para chegar. */
const ESPERA_DO_NOME_NOVO = 1500
/** Entre uma e outra pergunta ao servidor sobre um arquivo aberto que completou 24 horas. */
const ESPERA_DO_PRAZO = 2000

const CHAVE_DA_PESSOA = 'vscode.pessoa'
const ehCodigo = (valor: unknown): valor is string => typeof valor === 'string' && /^[a-z0-9]{32}$/.test(valor)
/** Um código sorteado que fica neste navegador, para duas páginas da mesma pessoa contarem como uma. Não diz quem ela é. */
function codigoDaPessoa(): string {
  const codigo = ler(CHAVE_DA_PESSOA, ehCodigo, '') || sortearCodigo()
  gravar(CHAVE_DA_PESSOA, codigo)
  return codigo
}

/** Quando adianta tentar de novo o mesmo texto: sem resposta, pedidos demais ou erro do servidor. */
const passa = ({ status }: ErroDosArquivos) => status === 0 || status === 429 || status >= 500

/**
 * Mantém os arquivos do servidor iguais em todos os computadores: o que se escreve aqui sobe sozinho, e o que muda lá
 * aparece aqui na hora. Um vaivém por vez para cada arquivo, sempre a partir da última versão.
 */
export const useSincroniaStore = defineStore('vscode-sincronia', () => {
  const arquivos = useArquivosStore()
  const editor = useEditorStore()
  const salvos = useSalvosStore()
  const avisos = useAvisosStore()
  /** Por que o texto de um arquivo não está subindo, por nome. */
  const falhas = reactive(new Map<string, string>())
  const agendados = new Map<string, ReturnType<typeof setTimeout>>()
  const emAndamento = new Map<string, Promise<void>>()

  /** Os que este visitante mandou excluir: saem da tela, em vez de virar um arquivo por salvar. */
  const excluindo = new Set<string>()
  const conferindo = new Set<string>()
  const vendo = ref(new Map<string, number>())
  /** O canal com o servidor, quando está de pé. */
  const canal = ref<string | null>(null)

  /** Quantas pessoas estão com o arquivo aberto agora, contando esta. 0: não se sabe. */
  const pessoas = (nome: string) => vendo.value.get(chaveDoNome(nome)) ?? 0
  const falha = (nome: string) => falhas.get(chaveDoNome(nome)) ?? null
  const temPorEnviar = (nome: string) => arquivos.porEnviar.some((outro) => chaveDoNome(outro) === chaveDoNome(nome))
  const aberto = (nome: string) => editor.abas.some(({ caminho }) => caminho === arquivos.achar(nome)?.caminho)
  /** Alguém aqui está vendo ou mudando este texto. O dos outros só é buscado quando abrirem. */
  const interessa = (nome: string) => temPorEnviar(nome) || (salvos.textoDe(nome) !== null && aberto(nome))

  /** O arquivo saiu do ar: se está aberto, o texto continua na tela, como um arquivo novo que ainda não foi salvo. */
  function soltar(nome: string): void {
    const [item, ficha] = [arquivos.achar(nome), salvos.achar(nome)]
    if (item?.origem !== 'salvo' || !ficha) return
    const texto = arquivos.textoLocal(item)
    const estavaAberto = aberto(nome) && !excluindo.has(chaveDoNome(nome))
    if (estavaAberto && texto !== null) editor.trocar(item.caminho, abaDoArquivo(arquivos.novoRascunho(item.nome, texto, item.pasta)))
    else editor.fechar(item.caminho)
    arquivos.descartar(item.caminho)
    salvos.esquecer(item.nome)
    falhas.delete(chaveDoNome(nome))
    if (!estavaAberto) return
    const venceu = ficha.expiraEm <= salvos.agora + 1000
    avisos.avisar(`O arquivo "${ficha.nome}" ${venceu ? 'completou 24 horas e expirou' : 'não está mais no servidor'}. O texto continua aqui, sem salvar.`, 'aviso', 8000)
  }

  async function enviar(nome: string): Promise<void> {
    for (let vez = 1; ; vez++) {
      if (!salvos.emDia(nome)) await arquivos.trazer(nome)
      const item = arquivos.achar(nome)
      if (item?.origem !== 'salvo' || !arquivos.pendente(item.caminho)) return
      try {
        await salvos.salvar(nome, arquivos.textoLocal(item)!)
        // Continua por enviar só o que foi escrito durante a espera.
        return arquivos.definirConteudo(item.caminho, arquivos.textoLocal(item)!)
      } catch (erro) {
        if ((erro as ErroDosArquivos).status !== 409 || vez === TENTATIVAS) throw erro
        await arquivos.trazer(nome)
      }
    }
  }

  async function tentar(nome: string): Promise<void> {
    const chave = chaveDoNome(nome)
    let espera = ESPERA
    try {
      await enviar(nome)
      falhas.delete(chave)
    } catch (motivo) {
      const erro = motivo instanceof ErroDosArquivos ? motivo : new ErroDosArquivos(500, String(motivo))
      if (erro.status === 404) return void setTimeout(() => soltar(nome), ESPERA_DO_NOME_NOVO)
      if (!falhas.has(chave)) avisos.avisar(`"${nome}": ${erro.message}`, 'erro', 6000)
      falhas.set(chave, erro.message)
      espera = passa(erro) ? ESPERA_DEPOIS_DO_ERRO : Infinity
    } finally {
      emAndamento.delete(chave)
    }
    if (espera < Infinity && interessa(nome) && (temPorEnviar(nome) || !salvos.emDia(nome))) agendar(nome, espera)
  }

  /** Deixa o texto daqui e o do servidor iguais, já. */
  function sincronizar(nome: string): Promise<void> {
    const chave = chaveDoNome(nome)
    clearTimeout(agendados.get(chave))
    agendados.delete(chave)
    const andamento = emAndamento.get(chave) ?? tentar(nome)
    emAndamento.set(chave, andamento)
    return andamento
  }

  function agendar(nome: string, espera = ESPERA): void {
    const chave = chaveDoNome(nome)
    if (agendados.has(chave) || emAndamento.has(chave)) return
    agendados.set(chave, setTimeout(() => void sincronizar(nome), espera))
  }
  watch(() => arquivos.porEnviar, (nomes) => nomes.forEach((nome) => agendar(nome)))

  function aoMudar(ficha: FichaDeArquivo): void {
    const conhecida = salvos.achar(ficha.nome)
    // Mesmo nome, outro arquivo: o que estava aberto aqui venceu.
    if (conhecida && conhecida.criadoEm < ficha.criadoEm) soltar(ficha.nome)
    salvos.receber(ficha)
    if (interessa(ficha.nome) && !salvos.emDia(ficha.nome)) void sincronizar(ficha.nome)
  }

  /** Trocou de nome ou de pasta: a aba, o que se escreveu e o cursor continuam onde estavam. */
  function aoRenomear(de: string, ficha: FichaDeArquivo): void {
    const antigo = salvos.achar(de)
    if (!antigo) return aoMudar(ficha)
    const [caminho, novo] = [juntar(antigo.pasta, antigo.nome), juntar(ficha.pasta, ficha.nome)]
    if (caminho === novo) return aoMudar(ficha)
    const devolverCursor = guardarCursor(caminho)
    salvos.renomear(de, ficha)
    arquivos.mover(caminho, novo)
    falhas.delete(chaveDoNome(de))
    editor.trocar(caminho, abaDoArquivo(arquivos.achar(novo)!))
    devolverCursor(novo)
    if (interessa(ficha.nome) && !salvos.emDia(ficha.nome)) void sincronizar(ficha.nome)
  }

  /**
   * Completou 24 horas aqui. Quem está com ele aberto pergunta ao servidor, que dá mais 24 enquanto alguém estiver vendo;
   * sem resposta, o arquivo espera na tela.
   */
  async function aoVencer(nome: string): Promise<void> {
    const chave = chaveDoNome(nome)
    if (conferindo.has(chave)) return
    if (!aberto(nome)) return soltar(nome)
    conferindo.add(chave)
    try {
      await arquivos.trazer(nome)
    } catch (erro) {
      if ((erro as ErroDosArquivos).status === 404) soltar(nome)
    } finally {
      setTimeout(() => conferindo.delete(chave), ESPERA_DO_PRAZO)
    }
  }

  /** Enquanto `fazer` apaga arquivos no servidor, os daqui saem da tela sem virar rascunho. Rejeita se ele recusou. */
  async function excluir(nomes: readonly string[], fazer: () => Promise<unknown>): Promise<void> {
    const chaves = nomes.map(chaveDoNome)
    chaves.forEach((chave) => excluindo.add(chave))
    try {
      await fazer()
      nomes.forEach(soltar)
    } finally {
      chaves.forEach((chave) => excluindo.delete(chave))
    }
  }

  const abertosDoServidor = computed(() => editor.abas.flatMap(({ caminho }) => {
    const item = arquivos.achar(caminho)
    return item?.origem === 'salvo' ? [item.nome] : []
  }).join('/'))
  /** O servidor só sabe quem está vendo o quê porque cada página conta. Sem resposta, tenta de novo. */
  async function contarAbertos(): Promise<void> {
    const [destino, nomes] = [canal.value, abertosDoServidor.value]
    if (!destino) return
    try {
      await avisarAbertos(destino, nomes.split('/').filter(Boolean))
    } catch {
      setTimeout(() => { if (canal.value === destino && abertosDoServidor.value === nomes) void contarAbertos() }, ESPERA_DEPOIS_DO_ERRO)
    }
  }
  watch(abertosDoServidor, () => void contarAbertos())

  /** Chega a cada conexão: acerta o que mudou enquanto ela esteve caída. */
  function aoListar({ arquivos: noAr, agora }: RespostaDaLista): void {
    const existem = new Set(noAr.map(({ nome }) => chaveDoNome(nome)))
    // Um criado agora mesmo pode não estar na lista, que saiu do servidor antes dele.
    salvos.lista.filter(({ nome, criadoEm }) => !existem.has(chaveDoNome(nome)) && criadoEm < agora).forEach(({ nome }) => soltar(nome))
    noAr.forEach(aoMudar)
    arquivos.porEnviar.forEach((nome) => void sincronizar(nome))
  }

  const enviarTudo = () => arquivos.porEnviar.forEach((nome) => void sincronizar(nome))
  const aoEsconder = () => { if (document.visibilityState === 'hidden') enviarTudo() }

  /** Liga o canal ao vivo. Devolve como desligar; o que falta enviar vai antes. */
  function ligar(): () => void {
    const daPagina = sortearCodigo()
    const parar = ouvirArquivos(daPagina, codigoDaPessoa(), {
      lista: (dados) => {
        salvos.acertarRelogio(dados.agora)
        aoListar(dados)
        canal.value = daPagina
        void contarAbertos()
      },
      renomeou: ({ de, arquivo, agora }) => { salvos.acertarRelogio(agora); aoRenomear(de, arquivo) },
      vendo: (dados) => { vendo.value = new Map(dados.pessoas) },
      mudou: ({ arquivo, agora }) => { salvos.acertarRelogio(agora); aoMudar(arquivo) },
      saiu: ({ nome, agora }) => { salvos.acertarRelogio(agora); soltar(nome) }
    })
    document.addEventListener('visibilitychange', aoEsconder)
    return () => {
      parar()
      canal.value = null
      vendo.value = new Map()
      document.removeEventListener('visibilitychange', aoEsconder)
      enviarTudo()
    }
  }

  return { falha, pessoas, sincronizar, soltar, excluir, aoMudar, aoRenomear, aoVencer, aoListar, ligar }
})
