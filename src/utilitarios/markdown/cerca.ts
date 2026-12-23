/** Bloco de código cercado por ``` ou ~~~. */
export interface Cerca { sinal: string; tamanho: number; linguagem: string }

/** A linha chega sem recuo. */
export function abrirCerca(linha: string): Cerca | null {
  const achado = /^(`{3,}|~{3,})(.*)$/.exec(linha)
  if (!achado || (linha[0] === '`' && achado[2].includes('`'))) return null
  const linguagem = /^[\s{.]*([\w+#-]{1,30})/.exec(achado[2].slice(0, 60))?.[1] ?? ''
  return { sinal: linha[0], tamanho: achado[1].length, linguagem: linguagem.toLowerCase() }
}

export function fechaCerca(linha: string, { sinal, tamanho }: Cerca): boolean {
  const aparada = linha.trim()
  return aparada.length >= tamanho && aparada === sinal.repeat(aparada.length)
}
