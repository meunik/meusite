import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { ArquivoLido, FichaDeArquivo } from '../src/tipos/arquivos'
import { DURACAO_DO_ARQUIVO, MAXIMO_DO_CONTEUDO, arrumarNome, chaveDoNome, recusaDoNomeSalvo, tamanhoEmBytes } from '../src/utilitarios/arquivoSalvo'
import { Recusa } from './recusa'

/** Quantos arquivos cabem ao mesmo tempo. Com 100 KB cada um, o disco nunca passa de 30 MB. */
const MAXIMO_DE_ARQUIVOS = 300
const FIM = '.json'

/** `selo`: o resumo da chave do dono. A chave em si nunca é gravada. */
interface Guardado extends ArquivoLido { selo: string }

const resumir = (chave: string) => createHash('sha256').update(chave).digest('hex')
const ficha = ({ nome, criadoEm, expiraEm }: Guardado): FichaDeArquivo => ({ nome, criadoEm, expiraEm })
const NAO_EXISTE = 'Este arquivo não existe ou já expirou.'

function ehGuardado(valor: unknown): valor is Guardado {
  const v = valor as Partial<Guardado> | null
  return typeof v?.nome === 'string' && typeof v.conteudo === 'string' && typeof v.selo === 'string' &&
    Number.isFinite(v.criadoEm) && Number.isFinite(v.expiraEm)
}

/**
 * Os arquivos que os visitantes salvam, um `.json` por arquivo na pasta dada. Nada aqui cria arquivo ao ler.
 * O disco é a verdade: apagar o `.json` à mão tira o arquivo do ar na hora.
 */
export function criarGuarda(pasta: string, relogio: () => number = Date.now) {
  const memoria = new Map<string, Guardado>()
  let vez: Promise<unknown> = Promise.resolve()

  const caminhoDe = (chave: string) => path.join(pasta, chave + FIM)

  async function gravar(chave: string, guardado: Guardado): Promise<void> {
    const provisorio = `${caminhoDe(chave)}.${randomBytes(4).toString('hex')}.tmp`
    await writeFile(provisorio, JSON.stringify(guardado))
    await rename(provisorio, caminhoDe(chave))
    memoria.set(chave, guardado)
  }

  /** Põe a memória de acordo com o disco e apaga o que venceu. */
  async function acertar(): Promise<void> {
    await mkdir(pasta, { recursive: true })
    const noDisco = new Set((await readdir(pasta)).filter((nome) => nome.endsWith(FIM)).map((nome) => nome.slice(0, -FIM.length)))
    for (const chave of memoria.keys()) if (!noDisco.has(chave)) memoria.delete(chave)
    for (const chave of noDisco) {
      if (!memoria.has(chave)) {
        const lido: unknown = await readFile(caminhoDe(chave), 'utf8').then(JSON.parse).catch(() => null)
        if (ehGuardado(lido)) memoria.set(chave, lido)
      }
      const guardado = memoria.get(chave)
      if (!guardado || guardado.expiraEm > relogio()) continue
      memoria.delete(chave)
      await rm(caminhoDe(chave), { force: true })
    }
  }

  /** Um pedido por vez: dois salvamentos com o mesmo nome não podem passar os dois pela conferência. */
  function naVez<T>(fazer: () => Promise<T>): Promise<T> {
    const feito = vez.then(acertar).then(fazer)
    vez = feito.catch(() => {})
    return feito
  }

  function conferirConteudo(conteudo: unknown): asserts conteudo is string {
    if (typeof conteudo !== 'string') throw new Recusa(400, 'Falta o conteúdo do arquivo.')
    if (tamanhoEmBytes(conteudo) > MAXIMO_DO_CONTEUDO) throw new Recusa(413, `O arquivo pode ter até ${MAXIMO_DO_CONTEUDO / 1000} KB.`)
  }

  function achar(nome: string): [string, Guardado] {
    const chave = chaveDoNome(arrumarNome(nome))
    const guardado = memoria.get(chave)
    if (!guardado) throw new Recusa(404, NAO_EXISTE)
    return [chave, guardado]
  }

  return {
    /** Do mais novo para o mais velho. */
    listar: () => naVez(async () => [...memoria.values()].map(ficha).sort((a, b) => b.criadoEm - a.criadoEm)),

    ler: (nome: string) => naVez(async (): Promise<ArquivoLido> => {
      const [, guardado] = achar(nome)
      return { ...ficha(guardado), conteudo: guardado.conteudo }
    }),

    criar: (bruto: unknown, conteudo: unknown) => naVez(async () => {
      const motivo = typeof bruto === 'string' ? recusaDoNomeSalvo(bruto) : 'Escreva um nome.'
      if (motivo) throw new Recusa(400, motivo)
      conferirConteudo(conteudo)
      const nome = arrumarNome(String(bruto))
      const indice = chaveDoNome(nome)
      if (memoria.has(indice)) throw new Recusa(409, `Já existe um arquivo chamado "${nome}". Escolha outro nome.`)
      if (memoria.size >= MAXIMO_DE_ARQUIVOS) throw new Recusa(507, 'Não cabem mais arquivos agora. Tente mais tarde.')
      const chave = randomBytes(24).toString('base64url')
      const criadoEm = relogio()
      const guardado = { nome, conteudo, criadoEm, expiraEm: criadoEm + DURACAO_DO_ARQUIVO, selo: resumir(chave) }
      await gravar(indice, guardado)
      return { arquivo: ficha(guardado), chave }
    }),

    /** Só com a chave do dono. O prazo continua o do primeiro salvamento. */
    salvar: (nome: string, conteudo: unknown, chave: unknown) => naVez(async () => {
      const [indice, guardado] = achar(nome)
      const confere = typeof chave === 'string' && timingSafeEqual(Buffer.from(resumir(chave)), Buffer.from(guardado.selo))
      if (!confere) throw new Recusa(403, 'Só quem criou o arquivo pode salvar por cima dele.')
      conferirConteudo(conteudo)
      const novo = { ...guardado, conteudo }
      await gravar(indice, novo)
      return ficha(novo)
    })
  }
}

export type Guarda = ReturnType<typeof criarGuarda>
