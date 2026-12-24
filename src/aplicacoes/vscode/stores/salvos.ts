import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { ErroDosArquivos, criarArquivo, pedirArquivo, pedirLista, salvarArquivo } from '@/servicos/arquivos'
import type { FichaDeArquivo } from '@/tipos/arquivos'
import { gravar, ler } from '@/utilitarios/armazenar'
import { chaveDoNome, recusaDoNomeSalvo } from '@/utilitarios/arquivoSalvo'

/** `chave`: só de quem criou o arquivo neste navegador; é ela que deixa salvar por cima. */
export interface Salvo extends FichaDeArquivo { chave: string | null }

const CHAVE = 'vscode.salvos'

function ehSalvo(valor: unknown): valor is Salvo {
  const v = valor as Partial<Salvo> | null
  return typeof v?.nome === 'string' && !recusaDoNomeSalvo(v.nome) && Number.isFinite(v.criadoEm) && Number.isFinite(v.expiraEm) &&
    (v.chave === null || typeof v.chave === 'string')
}
const ehLista = (valor: unknown): valor is Salvo[] => Array.isArray(valor) && valor.every(ehSalvo)

/**
 * Os arquivos de 24 horas que este navegador conhece: os que criou e os que abriu por endereço ou pelo chat.
 * O texto e o prazo são do servidor; aqui fica guardada a ficha de cada um, para voltarem na próxima visita.
 */
export const useSalvosStore = defineStore('vscode-salvos', () => {
  const lerGuardados = () => ler(CHAVE, ehLista, [], 100_000).filter(({ expiraEm }) => expiraEm > Date.now())
  const lista = ref<Salvo[]>(lerGuardados())
  /** O texto que está no servidor, por nome. */
  const textos = reactive(new Map<string, string>())
  /** Quanto o relógio do servidor está à frente do daqui. */
  let adiante = 0
  const agora = ref(Date.now())

  const achar = (nome: string) => lista.value.find((salvo) => chaveDoNome(salvo.nome) === chaveDoNome(nome)) ?? null
  const vencidos = computed(() => lista.value.filter(({ expiraEm }) => expiraEm <= agora.value))

  function acertarRelogio(doServidor = Date.now() + adiante): void {
    adiante = doServidor - Date.now()
    agora.value = doServidor
  }

  function anotar(ficha: FichaDeArquivo, chave: string | null, texto: string): void {
    // Outra aba do navegador pode ter guardado mais algum.
    const outros = [...lista.value, ...lerGuardados().filter(({ nome }) => !achar(nome))]
    lista.value = [...outros.filter(({ nome }) => chaveDoNome(nome) !== chaveDoNome(ficha.nome)), { ...ficha, chave }]
    textos.set(chaveDoNome(ficha.nome), texto)
    gravar(CHAVE, lista.value)
  }

  function esquecer(nome: string): void {
    lista.value = lista.value.filter((salvo) => chaveDoNome(salvo.nome) !== chaveDoNome(nome))
    textos.delete(chaveDoNome(nome))
    gravar(CHAVE, lista.value)
  }

  /** Vai ao servidor. Rejeita se o arquivo não existe (404) ou se não houve resposta. */
  async function buscar(nome: string): Promise<string> {
    const { arquivo: { conteudo, ...ficha }, agora: hora } = await pedirArquivo(nome)
    acertarRelogio(hora)
    const conhecido = achar(nome)
    // Mesmo nome, outro arquivo: o antigo venceu, e a chave dele não serve mais.
    anotar(ficha, conhecido?.criadoEm === ficha.criadoEm ? conhecido.chave : null, conteudo)
    return conteudo
  }

  async function criar(nome: string, texto: string): Promise<FichaDeArquivo> {
    const { arquivo, chave, agora: hora } = await criarArquivo(nome, texto)
    acertarRelogio(hora)
    anotar(arquivo, chave, texto)
    return arquivo
  }

  async function atualizar(nome: string, texto: string): Promise<void> {
    const chave = achar(nome)?.chave
    if (!chave) throw new ErroDosArquivos(403, 'Só quem criou o arquivo pode salvar por cima dele.')
    const { arquivo, agora: hora } = await salvarArquivo(nome, texto, chave)
    acertarRelogio(hora)
    anotar(arquivo, chave, texto)
  }

  /** Acerta o relógio e devolve os nomes que saíram do ar antes da hora. Sem resposta, não muda nada. */
  async function conferir(): Promise<string[]> {
    if (!lista.value.length) return []
    try {
      const { arquivos, agora: hora } = await pedirLista()
      acertarRelogio(hora)
      const noAr = new Map(arquivos.map(({ nome, criadoEm }) => [chaveDoNome(nome), criadoEm]))
      return lista.value.filter(({ nome, criadoEm }) => noAr.get(chaveDoNome(nome)) !== criadoEm).map(({ nome }) => nome)
    } catch {
      return []
    }
  }

  return { lista, textos, agora, vencidos, achar, acertarRelogio, buscar, criar, atualizar, esquecer, conferir }
})
