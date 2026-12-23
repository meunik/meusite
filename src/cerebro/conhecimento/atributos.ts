import type { Registro } from '../tipos'
import { abrirSecao } from '../vocabulario/registro'
import { tabela } from '../texto/normalizar'

const grupo = abrirSecao('atributos')

/** Atributo de um item: rótulo com artigo e as palavras que o pedem. As peças também servem de atributo
 * ("o processador do <notebook>"). O que o registro não informa é dito como não informado. */
export const ATRIBUTOS = tabela<[rotulo: string, palavras: string]>({
  cpu: ['o processador', 'chip chipset'],
  placa_mae: ['a placa-mãe', ''],
  memoria: ['a memória RAM', 'vram'],
  gpu: ['a placa de vídeo', ''],
  monitores: ['a tela', 'display'],
  armazenamento: ['o armazenamento', ''],
  perifericos: ['os periféricos', ''],
  teclado: ['o teclado', ''],
  mouse: ['o mouse', ''],
  audio: ['o áudio', ''],
  microfone: ['o microfone', ''],
  cadeira: ['a cadeira', ''],
  cor: ['a cor', 'cor cores azul preto preta branco branca vermelho vermelha verde cinza prata rosa amarelo amarela roxo'],
  tamanho: ['o tamanho', 'tamanho tamanhos polegada polegadas'],
  resolucao: ['a resolução', 'resolucao resolucoes 4k 2k fullhd 1080p 1440p'],
  taxa: ['a taxa de atualização', 'taxa hz hertz'],
  painel: ['o tipo de painel', 'painel ips oled led'],
  capacidade: ['a capacidade', 'capacidade gb tb giga gigas gigabytes tera teras terabytes espaco'],
  velocidade: ['a velocidade', 'velocidade frequencia clock mhz ghz rpm'],
  nucleos: ['o número de núcleos', 'nucleo nucleos threads'],
  conexao: ['o tipo de conexão', 'conexao wireless bluetooth cabo usb wifi'],
  potencia: ['a potência', 'potencia watts rms'],
  bateria: ['a bateria', 'bateria autonomia'],
  sistema: ['o sistema operacional', ''],
  ano: ['o ano', 'ano lancamento'],
  camera: ['a câmera', 'camera'],
  tempo: ['', ''],
  outro: ['', '']
})

export const PALAVRAS_ATRIBUTO = tabela<string[]>({})

Object.keys(ATRIBUTOS).forEach((id) => {
  PALAVRAS_ATRIBUTO[id] = ATRIBUTOS[id][1] ? ATRIBUTOS[id][1].split(' ') : []
})

PALAVRAS_ATRIBUTO.resolucao.push('full hd', 'quad hd')

PALAVRAS_ATRIBUTO.conexao.push('sem fio', 'com fio')

PALAVRAS_ATRIBUTO.sistema.push('sistema operacional')

grupo('resolucao|polegadas|capacidade|frequencia|velocidade|bateria|potencia|atualizacao|tamanho')

/** Onde o atributo aparece nos detalhes de um registro que não tem campo próprio para ele. */
const NOS_DETALHES = tabela({
  cpu: /silicon|intel|ryzen|snapdragon|exynos|processador/i,
  memoria: /\bram\b|mem[óo]ria/i,
  capacidade: /\d+ ?(gb|tb)\b/i,
  armazenamento: /\b(ssd|hd|nvme)\b|armazenamento/i,
  monitores: /tela|polegadas/i,
  tamanho: /polegadas|\d"/i,
  resolucao: /\d{3,4}x\d{3,4}/i,
  taxa: /\d ?hz\b/i,
  gpu: /\bgpu\b|v[íi]deo/i,
  velocidade: /\d ?[mg]hz\b/i,
  conexao: /bluetooth|wireless|sem fio|wi-?fi|usb/i,
  potencia: /\d ?w\b/i,
  bateria: /bateria|mah\b/i
})

/** Valor do atributo no próprio registro, ou ''. */
export function valorDe(reg: Registro, atributo: string): string {
  const proprio = reg.dados[atributo]
  if (proprio) return proprio
  if (!NOS_DETALHES[atributo]) return ''
  // nas peças do PC, o nome da peça não responde por outra ("AMD" no nome da placa não é o processador)
  if (reg.item !== 'outros' && ['cpu', 'memoria', 'gpu', 'armazenamento', 'monitores'].includes(atributo)) return ''
  return [reg.nome]
    .concat(reg.detalhes.split(', '))
    .filter((p) => NOS_DETALHES[atributo].test(p))
    .join(', ')
}
