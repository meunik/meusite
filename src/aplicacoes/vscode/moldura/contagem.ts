/** Milissegundos em `23:59:59`. Nunca fica negativa. */
export function contagem(falta: number): string {
  const segundos = Math.max(0, Math.ceil(falta / 1000))
  return [segundos / 3600, (segundos / 60) % 60, segundos % 60].map((parte) => String(Math.floor(parte)).padStart(2, '0')).join(':')
}
