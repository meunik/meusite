import type { Bloco } from '@/tipos/cerebro'
import type { Executor, Parametros, RespostaDaFerramenta } from '../tipos'
import { registrosDoItem } from '../conhecimento/aparelhos'
import { valorDe } from '../conhecimento/atributos'
import { CV } from '../conhecimento/dados'
import { SUGESTOES, texto } from '../fala/blocos'
import { FALAS_DE_EMPREGO, falaDoProjeto } from '../fala/contexto'
import { falaDoTrabalho, falaDosTrabalhos } from '../fala/trabalhos'
import { TRABALHOS } from '../conhecimento/trabalhos'
import { esclarecimento } from '../fala/esclarecer'
import { falaDoTexto, mostrarTermo, trechosSobre } from '../fala/trechos'
import { nomeCurto } from '../conhecimento/empresas'
import { semInformacao } from './conversa'
import { juntarLista, unicos } from '../texto/listas'

function pedirEsclarecimento(p: Parametros): RespostaDaFerramenta {
  const { pergunta, opcoes } = esclarecimento(p)
  return { fala: [texto(pergunta)], sugestoes: opcoes }
}

function nadaMais(p: Parametros): RespostaDaFerramenta {
  const nomes = (p.nomes ?? []).slice(0, 4).map((nome) => `**${mostrarTermo(nome)}**`)
  const sobre = nomes.length ? ` sobre ${juntarLista(nomes)}` : ''
  return { fala: [texto(`Não tenho mais detalhes${sobre} além do que já consta nos dados do Marcos.`)], sugestoes: SUGESTOES }
}

function consultarProjeto(p: Parametros): RespostaDaFerramenta {
  const pedidos = CV.projetos.filter((projeto) => !p.projetos?.length || p.projetos.includes(projeto.nome))
  return {
    fala: pedidos.flatMap((projeto) => falaDoProjeto(projeto, !!p.pediu_link)),
    sugestoes: ['Que projetos ele tem?', 'Quais aplicações ele tem no ar?', 'Quais repositórios ele tem?']
  }
}

function consultarTrabalho(p: Parametros): RespostaDaFerramenta {
  const pedidos = TRABALHOS.filter(({ nome }) => p.trabalhos?.includes(nome))
  return {
    fala: pedidos.length ? pedidos.flatMap(falaDoTrabalho) : falaDosTrabalhos(),
    sugestoes: ['Abre os projetos', 'Que projetos ele tem?', 'Onde ele trabalha hoje?']
  }
}

function buscarNoTexto(p: Parametros): RespostaDaFerramenta {
  const { empresas = [] } = p
  const exps = empresas.length ? CV.experiencia.filter((e) => empresas.includes(nomeCurto(e))) : undefined
  const { trechos, inteiro } = trechosSobre(p.procurado ?? '', exps, !!p.contando)
  return inteiro ? { fala: falaDoTexto(trechos), sugestoes: ['Quais foram os empregos dele?', 'Quais tecnologias ele usa?', 'Mostra o currículo'] } : semInformacao({})
}

const MEDIDAS = { monitores: { atributo: 'tamanho', nome: 'monitor' }, armazenamento: { atributo: 'capacidade', nome: 'disco' } }

/** Só compara quando todos os itens trazem a medida, e na mesma unidade. */
function compararSetup(p: Parametros): RespostaDaFerramenta {
  const { atributo, nome } = MEDIDAS[p.categoria ?? 'monitores']
  const itens = registrosDoItem(p.categoria ?? 'monitores').map((r) => ({ r, medida: valorDe(r, atributo) }))
  const unidades = unicos(itens.map(({ medida }) => medida.replace(/[\d.,\s]/g, '')))
  const sugestoes = ['Me mostra o setup dele', 'Quais tecnologias ele usa?']
  if (!itens.length || unidades.length !== 1 || itens.some(({ medida }) => !parseFloat(medida)))
    return { fala: [texto(`Os dados não trazem a medida de cada ${nome} para comparar.`)], sugestoes }
  const valores = itens.map(({ medida }) => parseFloat(medida))
  const alvo = p.criterio === 'menor' ? Math.min(...valores) : Math.max(...valores)
  const eleitos = unicos(itens.filter((_, i) => valores[i] === alvo).map(({ r, medida }) => `**${r.nome}** (${medida})`))
  const demais = unicos(itens.filter((_, i) => valores[i] !== alvo).map(({ r, medida }) => `${r.nome} (${medida})`))
  const criterio = p.criterio ?? 'maior'
  const fala = [texto(eleitos.length > 1 ? `Empatam como ${criterio} ${nome}: ${juntarLista(eleitos)}.` : `O ${criterio} ${nome} é o ${eleitos[0]}.`)]
  if (demais.length) fala.push(texto(`Os outros: ${juntarLista(demais)}.`.replace('Os outros', demais.length > 1 ? 'Os outros' : 'O outro')))
  return { fala, sugestoes }
}

export const EXECUTORES_DE_CONVERSA: Record<string, Executor> = {
  pedir_esclarecimento: pedirEsclarecimento,
  nada_mais: nadaMais,
  consultar_projeto: consultarProjeto,
  consultar_trabalho: consultarTrabalho,
  buscar_no_texto: buscarNoTexto,
  comparar_setup: compararSetup
}

/** A fala de cada um dos `topicosExtras` de `catalogo/conversa.ts`. */
export const FALAS_DE_TOPICOS: Record<string, (p: Parametros) => Bloco[]> = FALAS_DE_EMPREGO
