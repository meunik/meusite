import type { Foto } from '@/tipos/arquivos'

export interface GrupoDeFotos { nome: string; itens: { foto: Foto; indice: number }[] }

/** Junta as seguidas do mesmo ano, sem mudar a ordem. Sem `separar`, ou sem data, um grupo só e sem nome. */
export function porAno(fotos: readonly Foto[], separar: boolean): GrupoDeFotos[] {
  const grupos: GrupoDeFotos[] = []
  fotos.forEach((foto, indice) => {
    const nome = separar && foto.ano ? String(foto.ano) : ''
    if (!grupos.length || grupos.at(-1)!.nome !== nome) grupos.push({ nome, itens: [] })
    grupos.at(-1)!.itens.push({ foto, indice })
  })
  return grupos
}
