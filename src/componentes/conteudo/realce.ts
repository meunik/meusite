import { shallowRef } from 'vue'
import { ocupar } from '@/sistema/diagnostico'
import type { LinguagemColorida } from './motorDeRealce'

type Motor = typeof import('./motorDeRealce')

/** Acima disto o código aparece sem cor. O highlight.js é quadrático em texto feito para pesar: 40.000 `[` levaram 1,8 s. */
const MAXIMO_COLORIDO = 20_000

/** Nome da linguagem, extensão do arquivo ou o que vem depois de ``` no markdown. */
const APELIDOS = new Map<string, LinguagemColorida>([
  ...(['bash', 'css', 'javascript', 'json', 'markdown', 'php', 'python', 'sql', 'typescript', 'xml', 'yaml'] as const).map((nome) => [nome, nome] as const),
  ['js', 'javascript'], ['jsx', 'javascript'], ['mjs', 'javascript'], ['cjs', 'javascript'], ['ts', 'typescript'], ['tsx', 'typescript'],
  ['vue', 'xml'], ['html', 'xml'], ['htm', 'xml'], ['svg', 'xml'], ['scss', 'css'], ['py', 'python'], ['yml', 'yaml'], ['md', 'markdown'],
  ['jsonc', 'json'], ['sh', 'bash'], ['shell', 'bash'], ['zsh', 'bash'], ['console', 'bash']
])

const motor = shallowRef<Motor | null>(null)
let carregando = false

/** Uma vez por visita. Se falhar (rede caiu), o código fica sem cor e o próximo pedido tenta de novo. */
export async function carregarMotor() {
  if (motor.value || carregando) return
  carregando = true
  const liberar = ocupar()
  try {
    motor.value = await import('./motorDeRealce')
  } catch {
    // Sem cor o código continua legível.
  } finally {
    carregando = false
    liberar()
  }
}

/** HTML colorido, ou null enquanto não dá: linguagem desconhecida, código enorme ou motor a caminho. */
export function realcar(codigo: string, linguagem: string): string | null {
  const nome = APELIDOS.get(linguagem.trim().toLowerCase())
  if (!nome || codigo.length > MAXIMO_COLORIDO) return null
  if (!motor.value) void carregarMotor()
  return motor.value?.colorir(codigo, nome) ?? null
}
