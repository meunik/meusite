/** Quem precisa esperar a abertura sair da frente (o foco e as mensagens do link) se anota aqui. */
let naFrente = false
let espera: (() => void)[] = []

export function abrirCortina(): void {
  naFrente = true
}

export function fecharCortina(): void {
  naFrente = false
  const prontos = espera
  espera = []
  for (const fn of prontos) fn()
}

/** Sem abertura na frente, chama na hora. */
export function aoSairDaAbertura(fn: () => void): void {
  if (naFrente) espera.push(fn)
  else fn()
}
