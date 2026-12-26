import { randomBytes } from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { ArquivoLido, FichaDeArquivo } from '../src/tipos/arquivos'
import {
  DURACAO_DO_ARQUIVO, MAXIMO_DO_CONTEUDO, PASTA_DOS_ARQUIVOS, arrumarNome, chaveDoNome, recusaDaPasta, recusaDoNomeSalvo, tamanhoEmBytes
} from '../src/utilitarios/arquivoSalvo'
import { criarPresenca } from './presenca'
import { Recusa } from './recusa'

/** Quantos arquivos cabem ao mesmo tempo. Com 100 KB cada um, o disco nunca passa de 30 MB. */
const MAXIMO_DE_ARQUIVOS = 300
/** Quanto tempo um arquivo vazio, que ninguém está vendo, continua no ar. */
const ESPERA_DO_VAZIO = 60 * 1000
const FIM = '.json'

/** `mudou`: criado, salvo de novo ou com mais prazo. `renomeou`: trocou de nome ou de pasta; `de` é o nome antigo. `saiu`: venceu ou foi apagado. */
export type Mudanca =
  | { tipo: 'mudou'; arquivo: FichaDeArquivo }
  | { tipo: 'renomeou'; de: string; arquivo: FichaDeArquivo }
  | { tipo: 'saiu'; nome: string }

const ficha = ({ nome, pasta, criadoEm, expiraEm, versao }: ArquivoLido): FichaDeArquivo => ({ nome, pasta, criadoEm, expiraEm, versao })
const NAO_EXISTE = 'Este arquivo não existe ou já expirou.'

/** Os gravados antes de haver pasta e versão ganham as de um arquivo novo. */
function deDisco(valor: unknown): ArquivoLido | null {
  const v = valor as Partial<ArquivoLido> | null
  if (typeof v?.nome !== 'string' || typeof v.conteudo !== 'string' || !Number.isFinite(v.criadoEm) || !Number.isFinite(v.expiraEm)) return null
  const { nome, conteudo, criadoEm, expiraEm, pasta = PASTA_DOS_ARQUIVOS, versao = criadoEm } = v as ArquivoLido
  return { nome, conteudo, criadoEm, expiraEm, pasta, versao }
}

/**
 * Os arquivos que os visitantes salvam, um `.json` por arquivo na pasta dada. Nada aqui cria arquivo ao ler.
 * O disco é a verdade: apagar o `.json` à mão tira o arquivo do ar na hora.
 * Quem está sendo visto (`presenca`) não sai: ao completar 24 horas ganha mais 24, e vazio só dura um minuto sem ninguém.
 */
export function criarGuarda(pasta: string, relogio: () => number = Date.now, presenca = criarPresenca()) {
  const memoria = new Map<string, ArquivoLido>()
  /** Desde quando cada arquivo está vazio e sem ninguém vendo. */
  const vazios = new Map<string, number>()
  let despertador: ReturnType<typeof setTimeout> | undefined
  const ouvintes = new Set<(mudanca: Mudanca) => void>()
  let vez: Promise<unknown> = Promise.resolve()

  const caminhoDe = (chave: string) => path.join(pasta, chave + FIM)
  const contar = (mudanca: Mudanca) => ouvintes.forEach((ouvinte) => ouvinte(mudanca))

  function tirar(chave: string): void {
    const nome = memoria.get(chave)?.nome
    memoria.delete(chave)
    vazios.delete(chave)
    if (nome !== undefined) contar({ tipo: 'saiu', nome })
  }

  /** `mudanca`: o que contar, quando não é só um texto novo. */
  async function gravar(chave: string, guardado: ArquivoLido, mudanca: Mudanca = { tipo: 'mudou', arquivo: ficha(guardado) }): Promise<void> {
    const provisorio = `${caminhoDe(chave)}.${randomBytes(4).toString('hex')}.tmp`
    await writeFile(provisorio, JSON.stringify(guardado))
    await rename(provisorio, caminhoDe(chave))
    memoria.set(chave, guardado)
    contar(mudanca)
  }

  async function apagar(chave: string): Promise<void> {
    tirar(chave)
    await rm(caminhoDe(chave), { force: true })
  }

  /** Dá mais 24 horas ao que venceu com alguém vendo; apaga o que venceu sem ninguém e o que ficou vazio. */
  async function conferirPrazo(chave: string, guardado: ArquivoLido): Promise<void> {
    const [agora, vendo] = [relogio(), presenca.vendo(chave)]
    if (guardado.conteudo.trim() || vendo) vazios.delete(chave)
    else if (!vazios.has(chave)) vazios.set(chave, agora)
    const venceu = guardado.expiraEm <= agora
    if (venceu && vendo) return gravar(chave, { ...guardado, expiraEm: agora + DURACAO_DO_ARQUIVO })
    if (venceu || agora - (vazios.get(chave) ?? agora) >= ESPERA_DO_VAZIO) await apagar(chave)
  }

  /** Acorda na hora em que o próximo arquivo vence, mesmo que ninguém peça nada. */
  function marcarHora(): void {
    clearTimeout(despertador)
    const horas = [...[...memoria.values()].map(({ expiraEm }) => expiraEm), ...[...vazios.values()].map((desde) => desde + ESPERA_DO_VAZIO)]
    if (!horas.length) return
    despertador = setTimeout(() => naVez(async () => {}).catch((erro) => console.error('servidor', erro)), Math.max(100, Math.min(...horas) - relogio() + 20))
    despertador.unref()
  }

  /** Põe a memória de acordo com o disco e com o prazo de cada arquivo. */
  async function acertar(): Promise<void> {
    await mkdir(pasta, { recursive: true })
    const noDisco = new Set((await readdir(pasta)).filter((nome) => nome.endsWith(FIM)).map((nome) => nome.slice(0, -FIM.length)))
    for (const chave of memoria.keys()) if (!noDisco.has(chave)) tirar(chave)
    for (const chave of noDisco) {
      if (!memoria.has(chave)) {
        const lido = deDisco(await readFile(caminhoDe(chave), 'utf8').then(JSON.parse).catch(() => null))
        if (lido) memoria.set(chave, lido)
      }
      const guardado = memoria.get(chave)
      if (guardado) await conferirPrazo(chave, guardado)
    }
  }

  /** Um pedido por vez: dois salvamentos com o mesmo nome não podem passar os dois pela conferência. */
  function naVez<T>(fazer: () => Promise<T>): Promise<T> {
    const feito = vez.then(acertar).then(fazer)
    vez = feito.catch(() => {}).then(marcarHora)
    return feito
  }

  function conferirConteudo(conteudo: unknown): asserts conteudo is string {
    if (typeof conteudo !== 'string') throw new Recusa(400, 'Falta o conteúdo do arquivo.')
    if (tamanhoEmBytes(conteudo) > MAXIMO_DO_CONTEUDO) throw new Recusa(413, `O arquivo pode ter até ${MAXIMO_DO_CONTEUDO / 1000} KB.`)
  }

  function conferirNome(bruto: unknown): string {
    const motivo = typeof bruto === 'string' ? recusaDoNomeSalvo(bruto) : 'Escreva um nome.'
    if (motivo) throw new Recusa(400, motivo)
    return arrumarNome(String(bruto))
  }
  function conferirPasta(valor: unknown): string {
    const motivo = typeof valor === 'string' ? recusaDaPasta(valor) : 'Escolha uma pasta.'
    if (motivo) throw new Recusa(400, motivo)
    return String(valor)
  }

  /** Pasta e arquivo não podem ter o mesmo caminho: na árvore, um esconderia o outro. `menos`: os que estão de mudança. */
  function conferirLugar(naPasta: string, nome: string, menos: readonly string[] = []): void {
    const [pastaNova, novo] = [`${chaveDoNome(naPasta)}/`, `${chaveDoNome(`${naPasta}/${nome}`)}/`]
    for (const [chave, outro] of memoria) {
      if (menos.includes(chave)) continue
      const [pastaDoOutro, caminhoDoOutro] = [`${chaveDoNome(outro.pasta)}/`, `${chaveDoNome(`${outro.pasta}/${outro.nome}`)}/`]
      if (pastaDoOutro.startsWith(novo)) throw new Recusa(409, `Já existe uma pasta chamada "${nome}" ali. Escolha outro nome.`)
      if (pastaNova.startsWith(caminhoDoOutro)) throw new Recusa(409, `Já existe um arquivo chamado "${outro.nome}" no lugar desta pasta.`)
    }
  }

  function achar(nome: string): [string, ArquivoLido] {
    const chave = chaveDoNome(arrumarNome(nome))
    const guardado = memoria.get(chave)
    if (!guardado) throw new Recusa(404, NAO_EXISTE)
    return [chave, guardado]
  }

  /** Os arquivos de uma pasta e das que estão dentro dela. */
  const dentroDe = (outra: string) => [...memoria].filter(([, arquivo]) => `${chaveDoNome(arquivo.pasta)}/`.startsWith(`${chaveDoNome(outra)}/`))

  return {
    presenca,

    /** Confere os prazos agora: alguém abriu ou fechou um arquivo. */
    conferir: () => naVez(async () => {}),

    /** Do mais novo para o mais velho. */
    listar: () => naVez(async () => [...memoria.values()].map(ficha).sort((a, b) => b.criadoEm - a.criadoEm)),

    ler: (nome: string) => naVez(async (): Promise<ArquivoLido> => ({ ...achar(nome)[1] })),

    criar: (bruto: unknown, conteudo: unknown, naPasta: unknown = PASTA_DOS_ARQUIVOS) => naVez(async () => {
      const [nome, destino] = [conferirNome(bruto), conferirPasta(naPasta)]
      conferirConteudo(conteudo)
      const indice = chaveDoNome(nome)
      if (memoria.has(indice)) throw new Recusa(409, `Já existe um arquivo chamado "${nome}". Escolha outro nome.`)
      if (memoria.size >= MAXIMO_DE_ARQUIVOS) throw new Recusa(507, 'Não cabem mais arquivos agora. Tente mais tarde.')
      conferirLugar(destino, nome)
      const criadoEm = relogio()
      const guardado = { nome, pasta: destino, conteudo, criadoEm, expiraEm: criadoEm + DURACAO_DO_ARQUIVO, versao: criadoEm }
      await gravar(indice, guardado)
      return ficha(guardado)
    }),

    /**
     * Qualquer visitante salva, desde que tenha partido da última versão: quem partiu de uma anterior junta as duas antes,
     * e ninguém apaga sem ver o que o outro escreveu. Salvar não muda o prazo.
     */
    salvar: (nome: string, conteudo: unknown, versao: unknown) => naVez(async () => {
      const [indice, guardado] = achar(nome)
      conferirConteudo(conteudo)
      if (versao !== guardado.versao) throw new Recusa(409, 'O arquivo mudou enquanto você escrevia.')
      if (conteudo === guardado.conteudo) return ficha(guardado)
      const novo = { ...guardado, conteudo, versao: guardado.versao + 1 }
      await gravar(indice, novo)
      return ficha(novo)
    }),

    renomear: (nome: string, bruto: unknown) => naVez(async () => {
      const [antiga, guardado] = achar(nome)
      const novo = { ...guardado, nome: conferirNome(bruto) }
      const chave = chaveDoNome(novo.nome)
      if (chave !== antiga && memoria.has(chave)) throw new Recusa(409, `Já existe um arquivo chamado "${novo.nome}". Escolha outro nome.`)
      conferirLugar(novo.pasta, novo.nome, [antiga])
      await gravar(chave, novo, { tipo: 'renomeou', de: guardado.nome, arquivo: ficha(novo) })
      if (chave !== antiga) {
        memoria.delete(antiga)
        vazios.delete(antiga)
        await rm(caminhoDe(antiga), { force: true })
      }
      return ficha(novo)
    }),

    excluir: (nome: string) => naVez(async () => apagar(achar(nome)[0])),

    /** Troca o caminho de uma pasta, com tudo o que há dentro. */
    renomearPasta: (atual: string, nova: unknown) => naVez(async () => {
      const destino = conferirPasta(nova)
      const [de, para] = [chaveDoNome(atual), chaveDoNome(destino)]
      const mudam = dentroDe(atual)
      if (`${para}/`.startsWith(`${de}/`) && para !== de) throw new Recusa(400, 'Uma pasta não pode ir para dentro dela mesma.')
      if (para !== de && dentroDe(destino).length) throw new Recusa(409, 'Já existe uma pasta com este nome. Escolha outro.')
      const novos = mudam.map(([chave, arquivo]) => [chave, { ...arquivo, pasta: destino + arquivo.pasta.slice(atual.length) }] as const)
      for (const [, { pasta: naPasta, nome }] of novos) {
        conferirPasta(naPasta)
        conferirLugar(naPasta, nome, mudam.map(([chave]) => chave))
      }
      for (const [chave, arquivo] of novos) await gravar(chave, arquivo, { tipo: 'renomeou', de: arquivo.nome, arquivo: ficha(arquivo) })
      return novos.map(([, arquivo]) => ficha(arquivo))
    }),

    /** Apaga todos os arquivos da pasta e das que estão dentro dela. Devolve quantos eram. */
    excluirPasta: (qual: string) => naVez(async () => {
      const saem = dentroDe(qual)
      for (const [chave] of saem) await apagar(chave)
      return saem.length
    }),

    /** Chama `ouvinte` a cada mudança. Devolve como parar. */
    ouvir(ouvinte: (mudanca: Mudanca) => void): () => void {
      ouvintes.add(ouvinte)
      return () => { ouvintes.delete(ouvinte) }
    }
  }
}

export type Guarda = ReturnType<typeof criarGuarda>
