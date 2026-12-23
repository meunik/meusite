import type { Clausula, Frase, Palavra } from '../tipos'
import { contem } from './normalizar'
import { emPalavras } from './listas'

export function fraseDe(lista: Palavra[]): string {
  return lista.map((p) => p.n).join(' ')
}

export function tem(c: Frase, itens: string[]): boolean {
  return itens.some((item) => contem(c.frase, item))
}

export function clausula(lista: Palavra[]): Clausula {
  return { palavras: lista, frase: fraseDe(lista) }
}

export function tirar(lista: Palavra[], itens: string[]): Palavra[] {
  const frase = ` ${fraseDe(lista)} `
  const marcadas: (Palavra | null)[] = lista.slice()
  itens.forEach((item) => {
    const partes = item.split(' ')
    if (!frase.includes(` ${item} `)) return
    for (let i = 0; i + partes.length <= marcadas.length; i++) {
      if (partes.every((parte, k) => marcadas[i + k]?.n === parte)) {
        for (let k = 0; k < partes.length; k++) marcadas[i + k] = null
      }
    }
  })
  return marcadas.filter((p) => p !== null)
}

export function posicao(frase: string, itens: string[]): number {
  let menor = -1
  itens.forEach((item) => {
    const em = ` ${frase} `.indexOf(` ${item} `)
    if (em >= 0 && (menor < 0 || em < menor)) menor = em
  })
  return menor
}

export function partirEm(lista: Palavra[], conectivos: string[]): Palavra[][] {
  const partes: Palavra[][] = [[]]
  lista.forEach((p) => {
    if (p.virgula && partes[partes.length - 1].length) partes.push([])
    if (conectivos.includes(p.bruta)) partes.push([])
    else partes[partes.length - 1].push(p)
  })
  return partes
}

export const VAZIAS = emPalavras(
  'o a os as um uma uns umas de do da dos das no na nos nas em pra pro para por com que e me mim eu ai aqui la agora ja so dele dela marcos ele esse essa este esta isso isto meu minha seu sua favor quero queria gostaria preciso pode poderia posso consegue consigo da ver la entao tambem ainda bem muito pouco mais algo alguma algum coisa hoje mesmo ne hein certo voce sabe'
)

export function semVazias(lista: Palavra[]): Palavra[] {
  return lista.filter((p) => !VAZIAS.includes(p.n))
}

export function semE(lista: Palavra[]): Palavra[] {
  return lista.filter((p) => p.bruta !== 'é')
}
