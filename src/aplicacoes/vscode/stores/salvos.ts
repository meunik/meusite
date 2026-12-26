import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { ErroDosArquivos, criarArquivo, pedirArquivo, salvarArquivo } from '@/servicos/arquivos'
import type { ArquivoLido, FichaDeArquivo } from '@/tipos/arquivos'
import { gravar, ler } from '@/utilitarios/armazenar'
import { chaveDoNome, recusaDaPasta, recusaDoNomeSalvo } from '@/utilitarios/arquivoSalvo'

const CHAVE = 'vscode.salvos'

function ehFicha(valor: unknown): valor is FichaDeArquivo {
  const v = valor as Partial<FichaDeArquivo> | null
  return typeof v?.nome === 'string' && !recusaDoNomeSalvo(v.nome) && typeof v.pasta === 'string' && !recusaDaPasta(v.pasta) &&
    [v.criadoEm, v.expiraEm, v.versao].every(Number.isFinite)
}
const ehLista = (valor: unknown): valor is FichaDeArquivo[] => Array.isArray(valor) && valor.every(ehFicha)

/**
 * Os arquivos de 24 horas, os mesmos para todos os visitantes. A verdade é do servidor, que conta cada mudança na hora
 * (`sincronia.ts`). A lista fica guardada no navegador só para as abas voltarem antes de ele responder.
 */
export const useSalvosStore = defineStore('vscode-salvos', () => {
  const lista = ref(ler(CHAVE, ehLista, [], 100_000).filter(({ expiraEm }) => expiraEm > Date.now()))
  /** O último texto do servidor que esta página viu, por nome. */
  const textos = reactive(new Map<string, { texto: string; versao: number }>())
  /** O texto que está indo para o servidor agora, por nome. */
  const enviando = new Map<string, string>()
  /** Quanto o relógio do servidor está à frente do daqui. */
  let adiante = 0
  const agora = ref(Date.now())

  const achar = (nome: string) => lista.value.find((salvo) => chaveDoNome(salvo.nome) === chaveDoNome(nome)) ?? null
  const vencidos = computed(() => lista.value.filter(({ expiraEm }) => expiraEm <= agora.value))
  const textoDe = (nome: string) => textos.get(chaveDoNome(nome))?.texto ?? null
  /** O texto daqui é o da versão mais nova de que se tem notícia. */
  const emDia = (nome: string) => (textos.get(chaveDoNome(nome))?.versao ?? -1) >= (achar(nome)?.versao ?? 0)

  function acertarRelogio(doServidor = Date.now() + adiante): void {
    adiante = doServidor - Date.now()
    agora.value = doServidor
  }

  function receber(ficha: FichaDeArquivo): void {
    const conhecida = achar(ficha.nome)
    // O prazo também cresce, sem mudar a versão: quem está com o arquivo aberto ganha mais 24 horas.
    if (conhecida && conhecida.versao >= ficha.versao && conhecida.expiraEm >= ficha.expiraEm) return
    lista.value = [...lista.value.filter((outra) => outra !== conhecida), ficha]
    if (conhecida?.criadoEm !== ficha.criadoEm || conhecida.expiraEm !== ficha.expiraEm) gravar(CHAVE, lista.value)
  }

  /** `false`: já havia um texto igual ou mais novo, e nada mudou. */
  function anotar(ficha: FichaDeArquivo, texto: string): boolean {
    receber(ficha)
    const chave = chaveDoNome(ficha.nome)
    if ((textos.get(chave)?.versao ?? -1) >= ficha.versao) return false
    textos.set(chave, { texto, versao: ficha.versao })
    return true
  }

  /** O mesmo arquivo com outro nome ou em outra pasta: o texto daqui continua valendo. */
  function renomear(de: string, ficha: FichaDeArquivo): void {
    const [antiga, nova] = [chaveDoNome(de), chaveDoNome(ficha.nome)]
    lista.value = lista.value.map((salvo) => (chaveDoNome(salvo.nome) === antiga ? ficha : salvo))
    gravar(CHAVE, lista.value)
    if (antiga === nova) return
    const [texto, indo] = [textos.get(antiga), enviando.get(antiga)]
    if (texto) textos.set(nova, texto)
    if (indo !== undefined) enviando.set(nova, indo)
    textos.delete(antiga)
    enviando.delete(antiga)
  }

  function esquecer(nome: string): void {
    lista.value = lista.value.filter((salvo) => chaveDoNome(salvo.nome) !== chaveDoNome(nome))
    textos.delete(chaveDoNome(nome))
    gravar(CHAVE, lista.value)
  }

  /** Vai ao servidor. Rejeita se o arquivo não existe (404) ou se não houve resposta. */
  async function pedir(nome: string): Promise<ArquivoLido> {
    const { arquivo, agora: hora } = await pedirArquivo(nome)
    acertarRelogio(hora)
    return arquivo
  }

  async function criar(nome: string, pasta: string, texto: string): Promise<FichaDeArquivo> {
    const { arquivo, agora: hora } = await criarArquivo(nome, pasta, texto)
    acertarRelogio(hora)
    anotar(arquivo, texto)
    return arquivo
  }

  /** Rejeita com 409 se o texto daqui não partiu da última versão. */
  async function salvar(nome: string, texto: string): Promise<void> {
    const chave = chaveDoNome(nome)
    enviando.set(chave, texto)
    try {
      const { arquivo, agora: hora } = await salvarArquivo(nome, texto, textos.get(chave)?.versao ?? 0)
      acertarRelogio(hora)
      // Durante a espera ele pode ter mudado de nome ou saído do ar: a resposta fala de um que não existe mais.
      if (!achar(nome)) throw new ErroDosArquivos(404, 'O arquivo mudou de nome.')
      anotar(arquivo, texto)
      enviando.delete(chave)
    } catch (erro) {
      // Sem resposta, pode ter chegado lá assim mesmo: o texto continua anotado, para ser reconhecido na volta.
      if ((erro as { status?: number }).status) enviando.delete(chave)
      throw erro
    }
  }

  const enviado = (nome: string) => enviando.get(chaveDoNome(nome)) ?? null

  return { lista, textos, agora, vencidos, achar, textoDe, emDia, enviado, acertarRelogio, receber, anotar, renomear, esquecer, pedir, criar, salvar }
})
