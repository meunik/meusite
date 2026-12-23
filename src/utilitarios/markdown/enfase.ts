import type { NoEmLinha } from './tipos'

interface Marca { sinal: string; quantas: number; original: number; dupla: boolean; indice: number }

/** Mais marcas abertas ao mesmo tempo que isto viram texto: a árvore não pode ficar funda demais. */
const MAXIMO_ABERTAS = 20

function unirTextos(nos: NoEmLinha[]): NoEmLinha[] {
  const saida: NoEmLinha[] = []
  for (const no of nos) {
    const ultimo = saida.at(-1)
    if (no.tipo === 'texto' && ultimo?.tipo === 'texto') ultimo.texto += no.texto
    else if (no.tipo !== 'texto' || no.texto) saida.push(no)
  }
  return saida
}

/**
 * Junta os pedaços de uma linha e resolve `*`, `_` e `~~` com uma pilha, na ordem em que aparecem.
 * Marca que não fecha continua na saída como o texto que era.
 */
export function criarMontagem() {
  const saida: NoEmLinha[] = []
  let abertas: Marca[] = []

  function texto(valor: string) {
    const ultimo = saida.at(-1)
    if (ultimo?.tipo === 'texto' && abertas.at(-1)?.indice !== saida.length - 1) ultimo.texto += valor
    else saida.push({ tipo: 'texto', texto: valor })
  }

  /** Regra do CommonMark: em `**a*b**` o `*` do meio não casa com o par do fim. */
  function casa(marca: Marca, sinal: string, original: number, dupla: boolean) {
    if (marca.sinal !== sinal) return false
    const soma = marca.original + original
    return !((marca.dupla || dupla) && soma % 3 === 0 && original % 3 !== 0)
  }

  function fechar(marca: Marca, uso: number) {
    const filhos = unirTextos(saida.splice(marca.indice + 1))
    marca.quantas -= uso
    if (marca.quantas) {
      saida[marca.indice] = { tipo: 'texto', texto: marca.sinal.repeat(marca.quantas) }
      abertas.push(marca)
    } else saida.pop()
    saida.push({ tipo: marca.sinal === '~' ? 'riscado' : uso === 2 ? 'forte' : 'enfase', filhos })
  }

  function marcar(sinal: string, original: number, abre: boolean, fecha: boolean) {
    const valida = sinal === '~' ? original === 2 : original <= 3
    if (!valida) return texto(sinal.repeat(original))
    let quantas = original
    while (fecha && quantas) {
      const posicao = abertas.findLastIndex((marca) => casa(marca, sinal, original, abre))
      if (posicao < 0) break
      const marca = abertas[posicao]
      abertas = abertas.slice(0, posicao)
      const uso = Math.min(quantas, marca.quantas, 2)
      fechar(marca, uso)
      quantas -= uso
    }
    if (!quantas) return
    if (!abre || abertas.length >= MAXIMO_ABERTAS) return texto(sinal.repeat(quantas))
    saida.push({ tipo: 'texto', texto: sinal.repeat(quantas) })
    abertas.push({ sinal, quantas, original, dupla: fecha, indice: saida.length - 1 })
  }

  return { texto, marcar, no: (no: NoEmLinha) => { saida.push(no) }, terminar: () => unirTextos(saida) }
}
