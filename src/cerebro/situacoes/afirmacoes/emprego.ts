import type { Experiencia } from '@/tipos/dominio'
import type { Campo } from './campos'
import { CV } from '../../conhecimento/dados'
import { ehAtual, nomeCurto, resumoDe } from '../../conhecimento/empresas'
import { cargoDe } from '../../conhecimento/nomes'
import { contem } from '../../texto/normalizar'
import { ausente } from '../../texto/presenca'
import { em } from '../../texto/porExtenso'
import { comEmpresa } from './campos'

const onde = (e: Experiencia) => em(nomeCurto(e)).replace(/ (.+)$/, ' **$1**')

/** Cargos que não se confundem com desenvolver. Os que poderiam ("líder técnico", "analista") ficam de fora. */
const CARGOS =
  'ceo|cto|cio|coo|cfo|dono|socio|fundador|cofundador|proprietario|presidente|vice presidente|diretor|gerente|supervisor|chefe|patrao|designer|estagiario|recepcionista|vendedor|professor|medico|enfermeiro|advogado|contador|motorista'

const ELE = '((o )?marcos( paulo)?|ele|voce)?'
const EMP = '(da |do |de |na |no |a |o )?(\\d+ )?EMP'

const DIZ_CARGO = [
  new RegExp(`^${ELE} ?(ja )?(e|foi|era|virou|trabalhou como|trabalhava como|trabalha como|atuou como) (o |um )?(${CARGOS}) (la )?${EMP}$`),
  new RegExp(`^(o )?cargo (dele |do marcos )?(na|no) (\\d+ )?EMP (e|era|foi) (de |o )?(${CARGOS})$`)
]

export const cargoNaEmpresa: Campo = (c) => {
  const lido = comEmpresa(c)
  const dito = lido && DIZ_CARGO.map((padrao) => lido.frase.match(padrao)).find(Boolean)
  const cargo = dito && CARGOS.split('|').find((nome) => contem(dito[0], nome))
  if (!lido || !cargo || !ausente(cargo, [cargoDe(lido.empresa.exp)])) return null
  return `o cargo registrado ${onde(lido.empresa.exp)} é **${lido.empresa.exp.cargo}**.`
}

const MES = 'janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro'
const DIZ_SAIDA = new RegExp(`^${ELE} ?(ja )?(saiu|deixou) (da|do|de|a|o) (\\d+ )?EMP( em ((${MES}) de )?((19|20)\\d\\d))?$`)

export const saidaDaEmpresa: Campo = (c) => {
  const lido = comEmpresa(c)
  const dito = lido?.frase.match(DIZ_SAIDA)
  if (!lido || !dito) return null
  const { exp } = lido.empresa
  if (ehAtual(exp)) return `o período registrado ${onde(exp)} é ${exp.periodo}.`
  const ano = Number(dito.at(-2))
  const fim = Number(exp.periodo.match(/- \d{2}\/(\d{4})/)?.[1])
  // período com trecho a mais ("+ ...") pode ter ido além da data: só o ano anterior a ela é desmentido
  const fechado = /- \d{2}\/\d{4}$/.test(exp.periodo)
  if (!ano || !fim || ano === fim || (ano > fim && !fechado)) return null
  return `o período registrado ${onde(exp)} é ${exp.periodo}.`
}

const HOJE = '(hoje em dia|hoje|atualmente|agora|ainda)'
const DIZ_ATUAL = [
  new RegExp(`^${ELE} ?${HOJE} (trabalha|esta trabalhando|esta|atua) (na|no|pra|para a) (\\d+ )?EMP( ${HOJE})?$`),
  new RegExp(`^${ELE} ?(trabalha|esta trabalhando|esta|atua) (na|no) (\\d+ )?EMP ${HOJE}$`),
  new RegExp(`^${ELE} ?(trabalha|esta trabalhando|esta|atua) ${HOJE} (na|no) (\\d+ )?EMP$`),
  new RegExp(`^${HOJE} ${ELE} ?(trabalha|esta trabalhando|esta|atua) (na|no) (\\d+ )?EMP$`),
  new RegExp(`^(o |a )?(emprego|trabalho|empresa) atual (dele |do marcos )?(${HOJE} )?(e|continua sendo) (na |no |a |o )?(\\d+ )?EMP$`),
  new RegExp(`^(a |o )?(\\d+ )?EMP (${HOJE} )?e (o |a )?(emprego|trabalho|empresa) atual( dele| do marcos)?$`)
]

export const empregoAtual: Campo = (c, leitura) => {
  const lido = comEmpresa(c)
  // quando a ordem já nega ("Não. Pelo currículo, ..."), uma vez basta
  if (!lido || leitura.ordem.some((ch) => ch.parametros.premissa) || !DIZ_ATUAL.some((padrao) => padrao.test(lido.frase))) return null
  const atuais = CV.experiencia.filter(ehAtual)
  if (!atuais.length || !/- \d{2}\/\d{4}$/.test(lido.empresa.exp.periodo)) return null
  return `o emprego atual registrado é ${atuais.map(resumoDe).join(' e ')}.`
}
