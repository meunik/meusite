import type { Clausula, Palavra, Registro } from '../../tipos'
import { OUTROS_APARELHOS, SINONIMOS_TIPO } from '../../conhecimento/aparelhos'
import { PALAVRAS_ATRIBUTO } from '../../conhecimento/atributos'
import { aparelhosCitados, atributosCitados, categoriasCitadas, citaPC, posicaoDaCategoria, registrosCitados } from './citados'
import { VAZIAS, posicao, semVazias, tem, tirar } from '../../texto/clausulas'
import { normalizar } from '../../texto/normalizar'
import { TEMPO } from '../../vocabulario/empregos'
import { CONHECER } from '../../vocabulario/frases'
import { LIGACAO } from '../../vocabulario/ligacao'
import { PEDIDO, PERGUNTA } from '../../vocabulario/pedidos'
import { noVocabulario } from '../../vocabulario'
import { SETUP_GERAL, SETUP_ITENS } from '../../vocabulario/setup'
import { emPalavras } from '../../texto/listas'

/** "a memória da placa de vídeo", "a placa-mãe suporta quanta ram": de duas peças, uma é o item e a outra, o atributo. */
export function donoEntrePecas(c: Clausula, categorias: string[]): string {
  if (categorias.length !== 2 || tem(c, ['soquete', 'socket'])) return ''
  const fim = (item: string) => posicaoDaCategoria(c, item)
  const meio = ` ${c.frase} `.slice(fim(categorias[0]) + 1, fim(categorias[1]) + 1)
  if (c.palavras.some((p, i) => i > 0 && (p.bruta === 'e' || p.bruta === 'ou' || p.virgula))) return ''
  if (/ (da|do|das|dos|na|no) (minha |sua )?$/.test(meio)) return categorias[1]
  if (!/ (tem|suporta|aceita|usa|vem|possui) /.test(meio)) return ''
  return /(^| )(quant|qual|que )/.test(c.frase.slice(0, fim(categorias[0]))) ? categorias[1] : categorias[0]
}

/** "o processador do <modelo de outro item>": o item vem do nome. "da <marca>" fica de fora: costuma ser o fabricante da peça. */
export function donoPeloNome(c: Clausula, categorias: string[]): Registro[] {
  if (!categorias.length || registrosCitados(c, categorias).length) return []
  const citados = registrosCitados(c, [])
  if (!citados.length) return []
  const em = c.palavras.findIndex((p) => citados[0].chaves.includes(p.n))
  const peca = posicaoDaCategoria(c, categorias[0])
  const antes = em > 0 ? c.palavras[em - 1].n : ''
  return antes === 'do' || antes === 'no' || posicao(c.frase, [c.palavras[em].n]) < peca ? citados : []
}

/** O que sobra depois de tirar tudo o que a leitura do setup entendeu. */
export function sobraDoSetup(c: Clausula, aparelhos: Registro[], temPedido: boolean): Palavra[] {
  const nomes = [
    'mac',
    ...aparelhos.flatMap((r) =>
      r.chaves.concat(
        normalizar(r.nome).split(' '),
        normalizar(r.detalhes).split(' '),
        normalizar(r.tipo),
        SINONIMOS_TIPO[normalizar(r.tipo)] || []
      )
    )
  ]
  const lidas = [...Object.values(SETUP_ITENS), ...Object.values(PALAVRAS_ATRIBUTO)].flat()
  const ligas = emPalavras(
    'tem ter possui foi ser sobre atualizacao marca modelo dura quanto quanta quantos quantas mesa aparelho dispositivo ha faz desde quando'
  )
  return semVazias(tirar(c.palavras, nomes.concat(lidas, SETUP_GERAL, TEMPO, CONHECER, LIGACAO, PERGUNTA, PEDIDO.abrir, ligas))).filter(
    (p) => !(temPedido && /\d/.test(p.n))
  )
}

/** Pede um dado de aparelho que não está nos dados: "o processador do ipad". */
export function pedeDeAparelhoAlheio(c: Clausula): boolean {
  return (
    !aparelhosCitados(c).length &&
    !citaPC(c) &&
    categoriasCitadas(c).length + atributosCitados(c).length > 0 &&
    (tem(c, OUTROS_APARELHOS) || aparelhoDesconhecido(c))
  )
}

/** "quanta ram tem o thinkpad dele?": aparelho que os dados não conhecem não recebe a memória do PC. */
function aparelhoDesconhecido(c: Clausula): boolean {
  const casou = c.frase.match(/(?:^| )(?:tem o|do|no) ([a-z]{4,}) (?:dele|do marcos)$/) || c.frase.match(/ tem o ([a-z]{4,})$/)
  return !!casou && !noVocabulario(casou[1]) && !VAZIAS.includes(casou[1])
}
