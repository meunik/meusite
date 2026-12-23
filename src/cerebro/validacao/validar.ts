import type { ChamadaInterna, Parametros } from '../tipos'
import type { Regra } from '../catalogo/esquema'
import { DADOS } from '@/dados'
import { FERRAMENTAS } from '../catalogo'
import { chamada } from '../leitura/chamadas'
import { acertarValor, valorDaLista } from './valores'

type Objeto = Record<string, unknown>

function ehObjeto(valor: unknown): valor is Objeto {
  return !!valor && typeof valor === 'object'
}

function valorValido(valor: unknown, regra: Regra): boolean {
  const { items } = regra
  if (regra.type === 'array') return Array.isArray(valor) && !!items && valor.every((v) => valorValido(v, items))
  if (typeof valor !== regra.type) return false
  return !regra.enum || (typeof valor === 'string' && regra.enum.includes(valor))
}

/** Só passa parâmetro que o catálogo descreve, com o tipo e os valores que ele aceita. */
function seguemAsRegras(recebidos: Objeto, regras: Record<string, Regra>): recebidos is Objeto & Parametros {
  return Object.keys(recebidos).every((campo) => Object.hasOwn(regras, campo) && valorValido(recebidos[campo], regras[campo]))
}

/** modelo_pedido e secoes_pedidas são para o que não existe: o nome de um modelo ou de uma seção que existe sai daqui. */
function acertarImpressao(parametros: Parametros): Parametros {
  const modelos = DADOS.layoutsImpressao.map((l) => l.id)
  const secoes = DADOS.secoesCurriculo.map((s) => s.id)
  const pedido = valorDaLista(parametros.modelo_pedido, modelos, 'layout')
  const modelo = modelos.find((id) => id === pedido)
  if (modelo) {
    if (!parametros.layout) parametros.layout = modelo
    delete parametros.modelo_pedido
  }
  if (parametros.secoes_pedidas) {
    parametros.secoes_pedidas = parametros.secoes_pedidas.filter((s) => !secoes.some((id) => id === valorDaLista(s, secoes, 'ocultar')))
    if (!parametros.secoes_pedidas.length) delete parametros.secoes_pedidas
  }
  return parametros
}

function comandoDesconhecido(comando: unknown): ChamadaInterna {
  const limpo = String(comando || '/').replace(/[^\p{L}\p{N}_/-]/gu, '')
  return chamada('comando_desconhecido', { comando: limpo.slice(0, 31) })
}

/** Chamada fora do catálogo vira nao_entendi: é a trava contra o que a LLM devolver de errado. */
export function validar(recebida: unknown): ChamadaInterna {
  const ch: Objeto = ehObjeto(recebida) ? recebida : {}
  const brutos: Objeto = ehObjeto(ch.parametros) ? ch.parametros : {}
  if (ch.ferramenta === 'comando_desconhecido') return comandoDesconhecido(brutos.comando)

  const ferramenta = FERRAMENTAS.find((f) => f.nome === ch.ferramenta)
  if (!ferramenta) return chamada('nao_entendi')
  const { properties: regras, required } = ferramenta.parametros
  const parametros: Objeto = {}
  for (const [campo, valor] of Object.entries(brutos)) {
    const certo = Object.hasOwn(regras, campo) ? acertarValor(valor, regras[campo], campo) : valor
    if (certo !== undefined) parametros[campo] = certo
  }
  if (!required.every((campo) => Object.hasOwn(parametros, campo)) || !seguemAsRegras(parametros, regras)) return chamada('nao_entendi')
  return chamada(ferramenta.nome, ferramenta.nome === 'imprimir_curriculo' ? acertarImpressao(parametros) : parametros)
}
