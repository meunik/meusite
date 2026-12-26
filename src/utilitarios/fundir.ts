/** Contas sobre duas mudanças feitas no mesmo texto: é o que deixa duas pessoas escreverem no mesmo arquivo. */

/** O trecho `[inicio, fim)` do texto de antes virou `texto`. O resto, dos dois lados, ficou igual. */
interface Remendo { inicio: number; fim: number; texto: string }

function remendo(antes: string, depois: string): Remendo {
  const menor = Math.min(antes.length, depois.length)
  let inicio = 0
  while (inicio < menor && antes[inicio] === depois[inicio]) inicio++
  let igual = 0
  while (igual < menor - inicio && antes[antes.length - 1 - igual] === depois[depois.length - 1 - igual]) igual++
  return { inicio, fim: antes.length - igual, texto: depois.slice(inicio, depois.length - igual) }
}

/**
 * Junta a minha mudança com a do outro, as duas feitas em cima de `base`. Em lugares diferentes, ficam as duas.
 * No mesmo trecho, fica a minha: quem salva por último vale.
 */
export function fundir(base: string, meu: string, doOutro: string): string {
  if (meu === base || meu === doOutro) return doOutro
  if (doOutro === base) return meu
  const [m, o] = [remendo(base, meu), remendo(base, doOutro)]
  const [antes, depois] = m.fim <= o.inicio ? [m, o] : [o, m]
  if (antes.fim <= depois.inicio) {
    return base.slice(0, antes.inicio) + antes.texto + base.slice(antes.fim, depois.inicio) + depois.texto + base.slice(depois.fim)
  }
  const [de, ate] = [Math.min(m.inicio, o.inicio), Math.max(m.fim, o.fim)]
  return base.slice(0, de) + base.slice(de, m.inicio) + m.texto + base.slice(m.fim, ate) + base.slice(ate)
}

/** Onde fica o cursor que estava em `posicao` depois que o texto mudou: na mesma letra, e não no mesmo número. */
export function acompanhar(posicao: number, antes: string, depois: string): number {
  const { inicio, fim, texto } = remendo(antes, depois)
  if (posicao <= inicio) return posicao
  return posicao >= fim ? posicao + depois.length - antes.length : inicio + texto.length
}
