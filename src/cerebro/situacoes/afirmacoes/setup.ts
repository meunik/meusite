import type { Clausula, Registro } from '../../tipos'
import type { Campo } from './campos'
import { APARELHOS } from '../../conhecimento/aparelhos'
import { valorDe } from '../../conhecimento/atributos'
import { PC } from '../../conhecimento/dados'
import { aparelhosCitados, citaPC } from '../../leitura/setup/citados'
import { tem } from '../../texto/clausulas'
import { emPalavras } from '../../texto/listas'
import { normalizar } from '../../texto/normalizar'
import { ausente } from '../../texto/presenca'
import { sobraPalavra } from './campos'

const DO_PC = emPalavras('pc computador desktop maquina setup usa roda vem esta')

const pedacos = (texto: string) => normalizar(texto).split(' ')

/** Só fala do PC quando nenhum outro aparelho entra na frase. */
const soDoPC = (c: Clausula, alheio: boolean) => !alheio && !aparelhosCitados(c).length

/** O que foi dito da peça e os dados não trazem. [] quando tudo bate ou quando a frase tem palavra desconhecida. */
function divergentes(c: Clausula, ehDaPeca: RegExp, nomes: string[], dados: string[]): string[] {
  const ditas = c.palavras.map((p) => p.n).filter((n) => ehDaPeca.test(n) || dados.includes(n))
  if (sobraPalavra(c, [...DO_PC, ...nomes, ...ditas])) return []
  // "core 7" é o jeito de dizer "core i7"
  const nomesDaPeca = dados.map((d) => ({ nome: d, apelidos: /^i\d$/.test(d) ? [d.slice(1)] : [] }))
  return ditas.filter((n) => ausente(n, nomesDaPeca))
}

const GPU = /^(rtx|gtx|rx|geforce|nvidia|quadro|arc|ti|xtx|super|\d{3,4}(ti|xt|xtx)?)$/

export const placaDeVideo: Campo = (c, leitura) => {
  const nomes = emPalavras('placa video gpu vga placas')
  const citaGPU = tem(c, ['placa de video', 'gpu', 'vga', 'rtx', 'gtx', 'rx', 'geforce', 'nvidia', 'quadro'])
  if (!PC.video.gpu.nome || !citaGPU || !soDoPC(c, leitura.aparelhoAlheio)) return null
  const { nome, fabricante } = PC.video.gpu
  const dados = pedacos(`${nome} ${fabricante}`)
  // "6750xt", escrito junto, é o mesmo modelo
  const juntos = dados.map((d, i) => d + (dados[i + 1] ?? ''))
  return divergentes(c, GPU, nomes, [...dados, ...juntos]).length ? `a placa de vídeo do PC é **${nome}** (${fabricante}).` : null
}

const CPU = /^(amd|ryzen|threadripper|xeon|celeron|pentium|athlon|i[3579]|\d{4,5}[a-z]{0,2}|[3579])$/

export const processador: Campo = (c, leitura) => {
  const nomes = emPalavras('processador cpu geracao')
  const citaCPU = tem(c, nomes) || c.palavras.some((p) => /^(ryzen|threadripper|xeon|celeron|pentium|athlon|i[3579])$/.test(p.n))
  if (!PC.cpu.nome || !citaCPU || !soDoPC(c, leitura.aparelhoAlheio)) return null
  return divergentes(c, CPU, nomes, pedacos(PC.cpu.nome)).length ? `o processador do PC é **${PC.cpu.nome}**.` : null
}

const NOMES_DA_MEMORIA = emPalavras('ram memoria gb giga gigas')

/** Os gigas ditos: "32gb", "32 gb" ou "32 gigas". null sem um número só. */
function gigasDitos(c: Clausula, nomes: string[]): number | null {
  const ditos = c.palavras.map((p) => p.n.match(/^(\d+)(gb|g)?$/)).filter((m) => m !== null)
  if (ditos.length !== 1 || !tem(c, ['ram', 'memoria']) || sobraPalavra(c, [...DO_PC, ...NOMES_DA_MEMORIA, ...nomes, ditos[0][0]])) return null
  return ditos[0][2] || tem(c, ['gb', 'giga', 'gigas']) ? Number(ditos[0][1]) : null
}

const gigas = (valor: string) => Number(valor.match(/(\d+) ?gb/i)?.[1])
const memoriaDe = (r: Registro) => valorDe(r, 'memoria')

export const memoriaDoPC: Campo = (c, leitura) => {
  const { quantidade, detalhes } = PC.memoriaRam
  const dito = gigasDitos(c, [])
  if (!dito || !gigas(quantidade) || dito === gigas(quantidade) || !soDoPC(c, leitura.aparelhoAlheio)) return null
  // sem dizer de qual aparelho, o valor pode ser o de outro
  if (!citaPC(c) && APARELHOS.some((r) => gigas(memoriaDe(r)) === dito)) return null
  return `a memória RAM do PC é **${quantidade}** (${detalhes}).`
}

export const memoriaDoAparelho: Campo = (c) => {
  const [aparelho, ...outros] = aparelhosCitados(c)
  if (!aparelho || outros.length || citaPC(c)) return null
  const dito = gigasDitos(c, ['mac', 'notebook', 'laptop', 'note', 'tablet', ...pedacos(`${aparelho.nome} ${aparelho.tipo}`)])
  const certo = gigas(memoriaDe(aparelho))
  return dito && certo && dito !== certo ? `o **${aparelho.nome}** dele consta com ${memoriaDe(aparelho)}.` : null
}
