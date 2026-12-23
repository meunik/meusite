import { abrirSecao } from './registro'

const grupo = abrirSecao('setup')

export const SETUP_GERAL = grupo('setup|pc|computador|maquina|hardware|pecas|equipamento|equipamentos|desktop dele')

export const SETUP_ITENS: Record<string, string[]> = {
  cpu: grupo('processador|cpu|ryzen'),
  placa_mae: grupo('placamae|motherboard|mobo|soquete|socket'),
  memoria: grupo('ram|memoria|memorias'),
  gpu: grupo('placa de video|placas de video|placa video|gpu|vga|placa grafica|rtx|gtx|geforce|nvidia'),
  monitores: grupo('monitor|monitores|tela|telas|ultrawide'),
  armazenamento: grupo('armazenamento|ssd|ssds|hd|hds|disco|discos|nvme|terabytes|storage'),
  perifericos: grupo('periferico|perifericos'),
  teclado: grupo('teclado|teclados'),
  mouse: grupo('mouse|mouses'),
  audio: grupo('fone|fones|headphone|headset|caixa de som|caixas de som|audio|monitor de audio|som'),
  microfone: grupo('microfone|microfones|mic'),
  cadeira: grupo('cadeira|cadeiras'),
  outros: grupo('notebook|laptop|tablet|outros dispositivos')
}
