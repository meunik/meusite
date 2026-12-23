import type { Clausula, ContextoCompleto, FundoDoChat } from '../tipos'
import { semVazias, tem, tirar } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { contem, normalizar } from '../texto/normalizar'
import { CHEIO, DO_FUNDO, TIRAR_FUNDO, VIDRO } from '../vocabulario/fundos'
import { PEDIDO, PERGUNTA } from '../vocabulario/pedidos'

export function fundoDoContexto(contexto: ContextoCompleto, texto: string): FundoDoChat | null {
  const n = normalizar(texto)
  return contexto.fundos.find((f) => normalizar(f.id) === n || normalizar(f.nome) === n) ?? null
}

/** O id do fundo pedido, ou null quando a frase não é sobre isso. */
export function lerFundo(c: Clausula, { fundos }: ContextoCompleto): string | null {
  if (tem(c, ['ele', 'dele', 'marcos'])) return null
  const id = (vidro: boolean) => fundos.find((f) => f.vidro === vidro)?.id ?? null
  const lugar = tem(c, DO_FUNDO)
  const retirar = tem(c, TIRAR_FUNDO)
  // só o nome do vidro ("liquid glass") é inconfundível; "sólido" pode ser qualquer coisa
  const citado = fundos.find((f) => f.vidro && contem(c.frase, normalizar(f.nome)))
  if (citado) {
    const soONome = !tem(c, PERGUNTA) && !semVazias(tirar(c.palavras, emPalavras(normalizar(citado.nome)))).length
    if (retirar) return id(false)
    return soONome || lugar || tem(c, PEDIDO.mudar) ? citado.id : null
  }
  if (tem(c, VIDRO)) {
    if (retirar) return id(false)
    return lugar && tem(c, PEDIDO.mudar) ? id(true) : null
  }
  return lugar && tem(c, CHEIO) && tem(c, PEDIDO.mudar) ? id(false) : null
}
