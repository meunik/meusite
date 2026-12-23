import type { Ordem } from '../tipos'
import type { Bloco } from '@/tipos/cerebro'
import type { Experiencia } from '@/tipos/dominio'
import { cronologia, ehAtual, nomeCurto, resumoDe } from '../conhecimento/empresas'
import { vizinhanca } from '../conhecimento/vizinhos'
import { semInformacao } from '../executores/conversa'
import { lista, texto } from './blocos'
import { fichaDe } from './experiencia'
import { empresasCitadas } from '../leitura/empresas'
import { normalizar } from '../texto/normalizar'

function mesEm(data: RegExpMatchArray | null): number {
  return data ? Number(data[2]) * 12 + Number(data[1]) : NaN
}

/** O "Não" só sai quando as datas desmentem a afirmação. Período com trecho a mais ("+ ...") não tem fim certo. */
function negarPremissa(ordem: Ordem, premissa: string, referencia: Experiencia | null, ordenadas: Experiencia[]): Bloco[] {
  const dita = ordenadas.find((e) => normalizar(nomeCurto(e)) === normalizar(premissa))
  if (!dita) return []
  const inicio = (e: Experiencia) => mesEm(e.periodo.match(/(\d{2})\/(\d{4})/))
  const fim = mesEm(dita.periodo.match(/- (\d{2})\/(\d{4})$/))
  const ponta = ordem === 'primeira' ? ordenadas[0] : ordenadas[ordenadas.length - 1]
  if (ordem === 'primeira' && inicio(dita) > inicio(ponta))
    return [texto(`Não. Pelo currículo, a experiência mais antiga é ${resumoDe(ponta)}, e não ${resumoDe(dita)}.`)]
  if (ordem === 'mais_recente' && fim < inicio(ponta))
    return [texto(`Não. Pelo currículo, a experiência mais recente é ${resumoDe(ponta)}, e não ${resumoDe(dita)}.`)]
  if (!referencia) return []
  if (ordem === 'anterior' && inicio(dita) > inicio(referencia))
    return [texto(`Não. Pelo currículo, ${resumoDe(dita)} começou depois de ${resumoDe(referencia)}.`)]
  if (ordem === 'posterior' && fim < inicio(referencia))
    return [texto(`Não. Pelo currículo, ${resumoDe(dita)} terminou antes de ${resumoDe(referencia)} começar.`)]
  return []
}

export function falaPorOrdem(ordem: Ordem, empresa: string | undefined, premissa: string | undefined, dito: Bloco[]): Bloco[] {
  const ordenadas = cronologia()
  const citadas = empresa ? empresasCitadas({ frase: normalizar(empresa) }).map((e) => e.exp) : null
  if (!ordenadas || (citadas && !citadas.length)) return semInformacao({ assunto: 'outro' }).fala
  if (ordem === 'completa') {
    return [
      texto('As experiências do currículo, da mais antiga para a mais recente:'),
      lista(ordenadas.map((e) => `${resumoDe(e)}: ${e.cargo}.`))
    ]
  }
  if (ordem === 'primeira' || ordem === 'mais_recente') {
    const ponta = ordem === 'primeira' ? ordenadas[0] : ordenadas[ordenadas.length - 1]
    return negarPremissa(ordem, premissa || '', null, ordenadas).concat(
      texto(`A experiência mais ${ordem === 'primeira' ? 'antiga' : 'recente'} que consta no currículo:`),
      fichaDe(ponta, dito)
    )
  }

  const vizinhos = vizinhanca(ordem, citadas)
  if (!vizinhos) return semInformacao({ assunto: 'outro' }).fala
  const { referencia, vizinhas } = vizinhos
  const antes = ordem === 'anterior'
  const relacao = `${antes ? 'anterior ' : 'posterior '}${!citadas && ehAtual(referencia) ? 'ao atual, ' : 'a '}**${referencia.empresa}** (${referencia.periodo})`
  const negada = negarPremissa(ordem, premissa || '', referencia, ordenadas)
  if (!vizinhas.length)
    return negada.concat(texto(`O currículo não registra emprego ${relacao}. É o ${antes ? 'mais antigo' : 'mais recente'} que consta.`))
  const fala = negada.concat(texto(`Emprego imediatamente ${relacao}:`), fichaDe(vizinhas[0], dito))
  if (vizinhas.length === 1) return fala.concat(texto(`É o ${antes ? 'mais antigo' : 'mais recente'} que consta no currículo.`))
  return fala.concat(
    texto(antes ? 'Antes desse, constam:' : 'Depois desse, constam:'),
    lista(vizinhas.slice(1).map((e) => `**${e.empresa}** (${e.periodo}): ${e.cargo}.`))
  )
}
