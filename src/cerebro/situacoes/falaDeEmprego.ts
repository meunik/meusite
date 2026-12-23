import type { ContextoCompleto, Ordem, Parametros, RespostaDaFerramenta } from '../tipos'
import type { Experiencia } from '@/tipos/dominio'
import { CV } from '../conhecimento/dados'
import { EMPRESAS, cronologia, ehAtual, resumoDe } from '../conhecimento/empresas'
import { mesmaTecnologia } from '../conhecimento/habilidades'
import { semInformacao } from '../executores/conversa'
import { lista, texto } from '../fala/blocos'
import { falaDoTermo } from '../fala/habilidade'
import { mostrarTermo, trechosCom } from '../fala/trechos'
import { separarClausulas } from '../leitura/mensagem'
import { contem, normalizar } from '../texto/normalizar'
import { AREAS, areaPerguntada } from './area'
import { tecnologiaNoEmprego } from './emprego'
import { semCortesia } from './frase'

const SUGESTOES = ['Quais foram os empregos dele?', 'Onde ele trabalha hoje?', 'Mostra o currículo']

const comCargo = (e: Experiencia) => `${resumoDe(e)}: ${e.cargo}.`

/** Os anos do período. O que vem depois da data ("+ Freelas") não tem fim certo e fica só dito no próprio período. */
function anosDe(e: Experiencia): [inicio: number, fim: number] {
  const [inicio, fim] = [...e.periodo.matchAll(/\d{2}\/(\d{4})/g)].map((data) => Number(data[1]))
  return [inicio, ehAtual(e) ? new Date().getFullYear() : (fim ?? inicio)]
}

export function consultarPeriodo(p: Parametros): RespostaDaFerramenta {
  const ano = Number(p.ano)
  const experiencias = cronologia()
  if (!/^(19|20)\d\d$/.test(p.ano ?? '') || !experiencias || ano > new Date().getFullYear()) return semInformacao({ assunto: 'outro' })
  const doAno = experiencias.filter((e) => anosDe(e)[0] <= ano && ano <= anosDe(e)[1])
  const formacao = CV.formacao.filter((f) => f.periodo.includes(String(ano))).map((f) => `**${f.curso}**: ${f.periodo}.`)
  const fala = doAno.length
    ? [texto(`O que o currículo registra em **${ano}**:`), lista(doAno.map(comCargo).concat(formacao))]
    : [
        texto(`O currículo não registra emprego em **${ano}**.`),
        ...(ano < anosDe(experiencias[0])[0] ? [texto(`A experiência mais antiga que consta é ${comCargo(experiencias[0])}`)] : [])
      ]
  return { fala, sugestoes: SUGESTOES }
}

/** A pergunta relida: só a mensagem de uma frase, que não pergunta mais nada, pode receber "Sim". */
function frasePerguntada(contexto: ContextoCompleto) {
  const clausulas = separarClausulas(contexto.pergunta)
  return clausulas.length === 1 ? semCortesia(clausulas[0]) : null
}

export function consultarArea(p: Parametros, contexto: ContextoCompleto): RespostaDaFerramenta {
  const area = p.area ?? ''
  const nome = AREAS[area]
  const cita = (e: Experiencia) => contem(normalizar([e.cargo, e.descricao, ...e.realizacoes].join(' ')), area)
  const experiencias = CV.experiencia.filter(cita)
  if (!nome || !experiencias.length) return semInformacao({ assunto: 'outro' })
  const frase = frasePerguntada(contexto)
  const sim = frase && areaPerguntada(frase) === area ? 'Consta, sim: ' : ''
  return {
    fala: [
      texto(`${sim}**${mostrarTermo(nome)}** aparece nesta parte da experiência dele:`),
      lista(experiencias.map((e) => `${resumoDe(e)}: ${e.descricao}`)),
      ...resumoSobre(area)
    ],
    sugestoes: SUGESTOES
  }
}

function resumoSobre(area: string) {
  const doResumo = trechosCom(area).filter((trecho) => trecho.startsWith('**Resumo**'))
  return doResumo.length ? [lista(doResumo)] : []
}

function empregoDa(ordem: Ordem | undefined): Experiencia | undefined {
  const ordenadas = cronologia() ?? []
  if (ordem === 'primeira') return ordenadas[0]
  return ordem === 'anterior' ? ordenadas.at(-2) : ordenadas.at(-1)
}

export function verificarNoEmprego(p: Parametros, contexto: ContextoCompleto): RespostaDaFerramenta {
  const emprego = empregoDa(p.ordem)
  const empresa = EMPRESAS.find((e) => e.exp === emprego)
  const termo = p.termo ?? ''
  if (!empresa) return semInformacao({ assunto: 'outro' })
  const frase = frasePerguntada(contexto)
  const pedido = frase && tecnologiaNoEmprego(frase)
  const confirma = pedido && pedido.ordem === p.ordem && mesmaTecnologia(pedido.termo, termo)
  return { fala: falaDoTermo(termo, confirma ? '' : 'neutra', [empresa]), sugestoes: SUGESTOES }
}
