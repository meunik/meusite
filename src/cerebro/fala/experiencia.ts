import type { Bloco } from '@/tipos/cerebro'
import type { Experiencia } from '@/tipos/dominio'
import { nomeDaTecnologia } from '@/dados/tecnologias'
import { CV } from '../conhecimento/dados'
import { resumoDe } from '../conhecimento/empresas'
import { NOMES_DE_EMPRESAS } from '../conhecimento/nomes'
import { lista, texto, titulo } from './blocos'
import { mostrarTermo, trechosCom } from './trechos'
import { empresasCitadas } from '../leitura/empresas'
import { emPalavras } from '../texto/listas'
import { normalizar } from '../texto/normalizar'
import { presenca } from '../texto/presenca'

const cabecalho = (exp: Experiencia) => `${exp.cargo} · ${exp.empresa}`

function falaExperiencia(exp: Experiencia): Bloco[] {
  const blocos = [titulo(cabecalho(exp)), texto(`Período: ${exp.periodo}.`), texto(exp.descricao)]
  if (exp.realizacoes.length) blocos.push(lista(exp.realizacoes.slice()))
  if (exp.stacks.length) blocos.push(texto(`Tecnologias: ${exp.stacks.map(nomeDaTecnologia).join(', ')}.`))
  return blocos
}

/** A ficha da experiência ou, se ela já foi dita nesta resposta, só o nome: o cabeçalho nunca fica sem o seu emprego. */
export function fichaDe(exp: Experiencia, dito: Bloco[]): Bloco[] {
  const jaDita = dito.some((b) => b.tipo === 'titulo' && b.texto === cabecalho(exp))
  return jaDita ? [texto(`${resumoDe(exp)}: ${exp.cargo}. Os detalhes estão acima.`)] : falaExperiencia(exp)
}

const NAO_E_NOME = emPalavras(
  'ele ela dele dela que quem quando onde como ate desde durante antes depois hoje ontem ano anos mes meses tempo foi era estava trabalhou trabalhava trabalha comecou entrou saiu ficou cargo emprego trabalho empresa nao sequencia seguida exterior fora casa rua pais cidade estado area setor escritorio carteira pandemia sexto quinto proximo proxima seguinte'
)

/** Só se diz que uma empresa não consta quando o que o visitante escreveu é um nome, e mais nada. */
function ehSoUmNome(n: string): boolean {
  const partes = n.split(' ')
  return partes.length <= 4 && !partes.some((p) => NAO_E_NOME.includes(p) || /^(19|20)\d\d$/.test(p))
}

const asQueConstam = () => lista(CV.experiencia.map((e) => `**${e.empresa}** (${e.periodo})`))

export function falaPorEmpresa(pedida: string): Bloco[] {
  const n = normalizar(pedida)
  const achadas = empresasCitadas({ frase: n })
  if (achadas.length) return achadas.flatMap((e) => falaExperiencia(e.exp))
  // "na viva", "na sdpm": pedaço ou erro de digitação de um nome que consta
  const { situacao, nomes } = presenca(pedida, NOMES_DE_EMPRESAS)
  if (situacao !== 'ausente')
    return [texto('O nome mais parecido que consta no currículo:')].concat(CV.experiencia.filter((e) => nomes.includes(e.empresa)).flatMap(falaExperiencia))
  const nome = mostrarTermo(pedida)
  // o conjunto perguntado é o das empresas: estar no texto não faz do nome uma delas
  const trechos = trechosCom(n)
  if (trechos.length)
    return [texto(`**${nome}** não aparece como nome de empresa no currículo, mas está nestes trechos:`), lista(trechos)]
  return [
    texto(ehSoUmNome(n) ? `**${nome}** não consta entre as empresas do currículo. As que constam:` : 'As empresas que constam no currículo:'),
    asQueConstam()
  ]
}
