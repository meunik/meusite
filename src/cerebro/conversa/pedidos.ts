import type { Operacao } from '../tipos'
import type { Regra } from './continuacao'
import { nomeNaTela } from '../conhecimento/familias'
import { chamada } from '../leitura/chamadas'
import { tem, tirar } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { PEDIDO } from '../vocabulario/pedidos'
import { resolvida, semAntecedente } from './continuacao'
import { folha } from './folha'
import { emFoco } from './memoria'

const PRONOMES = emPalavras('isso ele ela esse essa este esta la ai pra mim me agora o a de novo janela tela aba quero pode')
const OPERACOES: Operacao[] = ['maximizar', 'minimizar', 'fechar', 'restaurar']
const DE_ANTES = /^(volta|voltar|volte|desfaz|desfazer|desfaca|muda|troca|coloca|deixa|bota|quero)( (pro|pra|para|para o|para a|ao|o|a|como))?( (que )?(tema|era|estava|tava|de antes|antes|anterior|outro|original))*$/

/** "volta pro de antes": o tema que estava antes do pedido. */
const voltarTema: Regra = ({ c, memoria }) => {
  if (!DE_ANTES.test(c.frase) || !tem(c, ['volta', 'voltar', 'volte', 'desfaz', 'desfazer', 'desfaca', 'anterior', 'antes', 'outro', 'original'])) return null
  const anterior = memoria.foco === 'tema' || tem(c, ['tema']) ? memoria.porFamilia.tema?.mostrado[0] : null
  if (anterior) return resolvida(`Muda pro tema ${anterior}`, chamada('trocar_tema', { tema: anterior }))
  return tem(c, ['antes', 'anterior']) && c.palavras.length > 2 ? semAntecedente('tema') : null
}

/** "agora fecha", "maximiza": a janela de que se acabou de falar, se ela ainda está aberta. */
const mexerNaJanela: Regra = ({ c, memoria, contexto }) => {
  const operacao = OPERACOES.find((o) => tem(c, PEDIDO[o]) && !tirar(c.palavras, PEDIDO[o].concat(PRONOMES)).length)
  const alvo = emFoco(memoria, 'janela')?.entidades[0]
  if (!operacao || !alvo || !contexto.janelas.some((j) => j.app === alvo)) return null
  return resolvida(`${operacao} ${nomeNaTela('janela', alvo)}`, chamada('controlar_janela', { operacao, alvo }))
}

const DE_ABRIR = emPalavras('abre abrir abra abri open')

/** "abre": o que se acabou de citar. O que não se abre aqui vira link; sem antecedente, pergunta. */
const abrirIsso: Regra = ({ c, memoria }) => {
  const { foco } = memoria
  const pedido = foco === 'projeto' ? DE_ABRIR.concat(['link', 'qual', 'cade']) : DE_ABRIR
  if (!tem(c, foco === 'projeto' ? DE_ABRIR.concat(['link']) : DE_ABRIR) || tirar(c.palavras, pedido.concat(PRONOMES)).length) return null
  const { entidades = [] } = (foco && memoria.porFamilia[foco]) || {}
  const [nome] = entidades
  if (foco === 'projeto') {
    if (entidades.length !== 1) return semAntecedente('projeto')
    return resolvida(`Qual o link do projeto ${nome}?`, chamada('consultar_projeto', { projetos: [nome], pediu_link: true }))
  }
  if (foco === 'setup') return resolvida('Abre o setup', chamada('mostrar_setup'))
  if (foco === 'impressao') return resolvida('Abre a impressão do currículo', { ...chamada('imprimir_curriculo'), parametros: { ...memoria.porFamilia.impressao?.chamada.parametros } })
  if ((foco === 'aplicacao' || foco === 'janela') && entidades.length === 1) return resolvida(`Abre o ${nomeNaTela(foco, nome)}`)
  return semAntecedente(foco === 'aplicacao' ? 'aplicacao' : 'janela')
}

export const pedidos: Regra = (f) => folha(f) ?? voltarTema(f) ?? mexerNaJanela(f) ?? abrirIsso(f)
