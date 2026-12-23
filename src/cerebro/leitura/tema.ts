import type { ChamadaInterna, Clausula, ContextoCompleto, Parametros, TemaDoChat } from '../tipos'
import { chamada } from './chamadas'
import { lerFundo } from './fundo'
import { NOMES_PROJETOS } from '../conhecimento/formacao'
import { semVazias, tem, tirar } from '../texto/clausulas'
import { contem, normalizar } from '../texto/normalizar'
import { TEMAS_CONHECIDOS } from '../vocabulario/frases'
import { PEDIDO, PERGUNTA } from '../vocabulario/pedidos'

export function temaDoContexto(contexto: ContextoCompleto, texto: string): TemaDoChat | null {
  const n = normalizar(texto || '')
  return contexto.temas.find((t) => normalizar(t.id) === n || normalizar(t.nome) === n) || null
}

export function lerTema(c: Clausula, contexto: ContextoCompleto): Parametros {
  // O que foi dito por inteiro ganha: em "solarized light" o tema é o Solarized, e não o Light.
  const [citado] = contexto.temas
    .filter((t) => contem(c.frase, normalizar(t.nome)) || contem(c.frase, normalizar(t.id)))
    .sort((a, b) => b.nome.length - a.nome.length)
  if (citado) return { tema: citado.id }
  if (tem(c, ['claro', 'clara', 'light', 'branco', 'diurno'])) return { tema: 'claro' }
  if (tem(c, ['escuro', 'escura', 'dark', 'preto', 'noturno'])) return { tema: 'escuro' }
  const sobra = semVazias(
    tirar(
      c.palavras,
      PEDIDO.mudar.concat(PEDIDO.abrir, PERGUNTA, [
        'tema',
        'temas',
        'modo',
        'cor',
        'cores',
        'existe',
        'existem',
        'tem',
        'outro',
        'disponiveis',
        'site',
        'pagina',
        'tela'
      ])
    )
  )
  return sobra.length
    ? {
        tema: sobra
          .map((p) => p.bruta)
          .join(' ')
          .slice(0, 40)
      }
    : {}
}

/** Cor, fundo ou os dois: "coloca o dracula com liquid glass". */
export function lerAparencia(c: Clausula, contexto: ContextoCompleto): ChamadaInterna[] {
  const fundo = lerFundo(c, contexto)
  const tema = lerTema(c, contexto)
  if (!fundo) return [chamada('trocar_tema', tema)]
  const cor = tema.tema ?? ''
  const existe = ['claro', 'escuro'].includes(cor) || temaDoContexto(contexto, cor)
  return [...(existe ? [chamada('trocar_tema', tema)] : []), chamada('trocar_fundo', { fundo })]
}

export function ehTema(c: Clausula, contexto: ContextoCompleto): boolean {
  if (lerFundo(c, contexto)) return true
  const mudar = tem(c, PEDIDO.mudar)
  const claridade = tem(c, ['claro', 'escuro', 'dark', 'light', 'noturno', 'diurno', 'escura', 'clara'])
  if (tem(c, ['modo']) && claridade) return true
  if (tem(c, ['tema', 'temas'])) {
    if (/(ele|marcos) (usa|usar)/.test(c.frase)) return false
    if (
      tem(
        c,
        PEDIDO.mudar.filter((v) => !['usa', 'por', 'quero'].includes(v))
      )
    )
      return true
    if (tem(c, ['vscode', 'projeto', 'fez', 'criou', 'extensao']) || tem(c, NOMES_PROJETOS)) return false
    return !tem(c, ['ele', 'dele', 'marcos']) || claridade
  }
  if (!mudar) return false
  if (tem(c, TEMAS_CONHECIDOS)) return true
  return (
    contexto.temas.some((t) => contem(c.frase, normalizar(t.id)) || contem(c.frase, normalizar(t.nome))) ||
    (claridade && semVazias(tirar(c.palavras, PEDIDO.mudar)).length <= 2)
  )
}
