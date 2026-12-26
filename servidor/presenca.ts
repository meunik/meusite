import { arrumarNome, chaveDoNome, recusaDoNomeSalvo } from '../src/utilitarios/arquivoSalvo'

const MAXIMO_POR_CANAL = 50

/**
 * Quem está com cada arquivo aberto agora, pelos canais ao vivo ligados. Uma pessoa com duas páginas abertas conta uma
 * vez: `pessoa` é um código sorteado que fica no navegador dela.
 */
export function criarPresenca() {
  const canais = new Map<string, { pessoa: string; arquivos: ReadonlySet<string> }>()

  /** Quantas pessoas em cada arquivo, por `chaveDoNome`. */
  function contar(): [string, number][] {
    const pessoas = new Map<string, Set<string>>()
    for (const { pessoa, arquivos } of canais.values()) {
      for (const chave of arquivos) pessoas.set(chave, (pessoas.get(chave) ?? new Set()).add(pessoa))
    }
    return [...pessoas].map(([chave, quem]) => [chave, quem.size])
  }

  return {
    contar,
    entrar(canal: string, pessoa: string): void { canais.set(canal, { pessoa, arquivos: new Set() }) },
    sair(canal: string): void { canais.delete(canal) },
    /** `false`: o canal não está ligado. */
    abrir(canal: unknown, nomes: unknown): boolean {
      const ligado = canais.get(String(canal))
      if (!ligado) return false
      const validos = (Array.isArray(nomes) ? nomes : []).filter((nome): nome is string => typeof nome === 'string' && !recusaDoNomeSalvo(nome))
      ligado.arquivos = new Set(validos.slice(0, MAXIMO_POR_CANAL).map((nome) => chaveDoNome(arrumarNome(nome))))
      return true
    },
    vendo: (chave: string): boolean => [...canais.values()].some(({ arquivos }) => arquivos.has(chave))
  }
}

export type Presenca = ReturnType<typeof criarPresenca>
