import type { ContextoCompleto, Parametros, RespostaDaFerramenta } from '../tipos'
import { texto } from '../fala/blocos'
import { mostrarTermo } from '../fala/trechos'
import { fundoDoContexto } from '../leitura/fundo'
import { temaDoContexto } from '../leitura/tema'
import { juntarLista } from '../texto/listas'
import { normalizar } from '../texto/normalizar'
import { ausente } from '../texto/presenca'

/** O fundo muda como as janelas e a barra se comportam; as cores continuam as do tema em uso. */
export function trocarFundo(p: Parametros, contexto: ContextoCompleto): RespostaDaFerramenta {
  const { fundos } = contexto
  const outros = (id?: string) => fundos.filter((f) => f.id !== id).slice(0, 4).map((f) => `Muda pro fundo ${f.nome}`)
  const escolhido = fundoDoContexto(contexto, p.fundo ?? '')
  if (!escolhido) {
    const nomes = juntarLista(fundos.map((f) => `**${f.nome}**`))
    return { fala: [texto(`Os fundos disponíveis são ${nomes}. Eles funcionam com qualquer tema.`)], sugestoes: outros() }
  }
  const sugestoes = outros(escolhido.id)
  if (escolhido.id === contexto.fundo) return { fala: [texto(`O fundo **${escolhido.nome}** já está em uso.`)], sugestoes }
  return {
    fala: [texto(`Troquei o fundo das janelas para **${escolhido.nome}**.`)],
    acoes: [{ tipo: 'fundo', id: escolhido.id, rotulo: `Trocar fundo para ${escolhido.nome}` }],
    sugestoes
  }
}

export function trocarTema(p: Parametros, contexto: ContextoCompleto): RespostaDaFerramenta {
  const temas = contexto.temas
  const nomes = juntarLista(temas.map((t) => `**${t.nome}**`))
  const sugestoes = temas.slice(0, 4).map((t) => `Muda pro tema ${t.nome}`)
  const tema = p.tema ?? ''
  const pedido = normalizar(tema)
  if (!pedido) return { fala: [texto(`Os temas disponíveis são ${nomes}.`)], sugestoes }

  const atual = temas.find((t) => t.id === contexto.tema)
  let escolhido = temaDoContexto(contexto, tema)
  if (!escolhido && (pedido === 'claro' || pedido === 'escuro')) {
    escolhido = atual && atual.tipo === pedido ? atual : (temas.find((t) => t.tipo === pedido) ?? null)
  }
  if (!escolhido) {
    // "/tema liquid glass": é fundo, e não cor
    if (fundoDoContexto(contexto, tema)) return trocarFundo({ fundo: tema }, contexto)
    const semEle = ausente(tema, temas) ? `Não tenho o tema **${mostrarTermo(tema)}**. Os que` : 'Os temas que'
    return { fala: [texto(`${semEle} existem são ${nomes}.`)], sugestoes }
  }
  if (atual && escolhido.id === atual.id) return { fala: [texto(`O tema **${atual.nome}** já está em uso.`)], sugestoes }
  return {
    fala: [texto(`Troquei para o tema **${escolhido.nome}**.`)],
    acoes: [{ tipo: 'tema', id: escolhido.id, rotulo: `Trocar tema para ${escolhido.nome}` }],
    sugestoes: sugestoes.filter((s) => s !== `Muda pro tema ${escolhido.nome}`)
  }
}
