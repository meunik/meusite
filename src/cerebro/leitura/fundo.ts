import type { Clausula, ContextoCompleto, FundoDoChat } from '../tipos'
import { semVazias, tem, tirar } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { contem, normalizar } from '../texto/normalizar'
import { BARRA, CHEIO, DO_FUNDO, TIRAR_FUNDO, TRANSPARENTE, VIDRO } from '../vocabulario/fundos'
import { PEDIDO, PERGUNTA } from '../vocabulario/pedidos'

export function fundoDoContexto(contexto: ContextoCompleto, texto: string): FundoDoChat | null {
  const n = normalizar(texto)
  return contexto.fundos.find((f) => normalizar(f.id) === n || normalizar(f.nome) === n) ?? null
}

/** O id do fundo pedido, ou null quando a frase não é sobre isso. */
export function lerFundo(c: Clausula, { fundos }: ContextoCompleto): string | null {
  if (tem(c, ['ele', 'dele', 'marcos'])) return null
  const id = (vidro: boolean) => fundos.find((f) => f.vidro === vidro)?.id ?? null
  const chamado = (nome: string) => fundos.find((f) => f.id === nome)?.id
  const lugar = tem(c, DO_FUNDO)
  const retirar = tem(c, TIRAR_FUNDO)
  // só o nome do vidro ("liquid glass") é inconfundível; "sólido" pode ser qualquer coisa. Com dois na frase, vale o mais longo.
  const citado = fundos
    .filter((f) => f.vidro && contem(c.frase, normalizar(f.nome)))
    .sort((a, b) => b.nome.length - a.nome.length)[0]
  // "tira o liquid glass da barra": a barra fica normal e as janelas continuam de vidro
  if (retirar && tem(c, BARRA) && (citado || tem(c, VIDRO))) return chamado('janelasDeVidro') ?? id(false)
  if (citado) {
    const nome = emPalavras(normalizar(citado.nome))
    const soONome = !tem(c, PERGUNTA) && !semVazias(tirar(c.palavras, nome.concat(PEDIDO.mudar))).length
    if (retirar) return id(false)
    // nome de uma palavra só também é adjetivo ("quero alguém transparente")
    return soONome || lugar || (nome.length > 1 && tem(c, PEDIDO.mudar)) ? citado.id : null
  }
  if (tem(c, VIDRO)) {
    if (retirar) return id(false)
    if (!tem(c, PEDIDO.mudar) || !lugar) return null
    return (tem(c, TRANSPARENTE) && chamado('transparente')) || id(true)
  }
  return lugar && tem(c, CHEIO) && tem(c, PEDIDO.mudar) ? id(false) : null
}
