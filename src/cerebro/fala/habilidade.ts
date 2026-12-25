import type { Empresa } from '../tipos'
import type { Bloco } from '@/tipos/cerebro'
import type { Experiencia, Projeto } from '@/tipos/dominio'
import { CV } from '../conhecimento/dados'
import { nomeCurto } from '../conhecimento/empresas'
import { trabalhosSobre } from '../conhecimento/trabalhos'
import { NOMES_DE_PECAS, NOMES_DE_TECNOLOGIAS, tecnologiasDe, tecnologiasDoProjeto, textoDe } from '../conhecimento/nomes'
import { HABILIDADES, abreviado, habilidadeExata } from '../conhecimento/habilidades'
import { lista, texto } from './blocos'
import { falaDoTexto, mostrarTermo, temSinonimo, trechosCom, trechosSobre } from './trechos'
import { juntarLista, unicos } from '../texto/listas'
import { contem, normalizar, tabela } from '../texto/normalizar'
import { ausente, casaTudo, presenca } from '../texto/presenca'

const SEM_NIVEL = 'O currículo não informa nível de domínio.'

/** O que a frase pediu e os dados não têm, por tipo de ressalva. */
export const FECHO = tabela({
  neutra: SEM_NIVEL,
  nivel: SEM_NIVEL,
  tempo: 'Os dados não informam há quanto tempo.',
  sistema: 'Os dados não informam qual é o sistema operacional do PC nem dos outros aparelhos.',
  outro: 'Sobre o resto da pergunta, não achei a resposta nos dados.'
})

const comPeriodo = (experiencias: Experiencia[]) => lista(experiencias.map((e) => `**${e.empresa}** (${e.periodo})`))
const emNegrito = (nomes: string[]) => juntarLista(nomes.map((nome) => `**${nome}**`))

/** "Em quais empresas ele usou X?" */
function falaOnde(formas: string[]): Bloco[] {
  const usadas = CV.experiencia.filter((e) => usaNaExperiencia(e, formas))
  if (usadas.length) return [texto('Aparece nestas experiências:'), comPeriodo(usadas)]
  const proximas = CV.experiencia.filter((e) => temParecida(formas, e))
  if (!proximas.length) return [texto('Não aparece em nenhuma experiência do currículo.')]
  return [texto('O nome mais parecido nas experiências:'), lista(proximas.map((e) => `**${e.empresa}** (${e.periodo}): ${falaParecida(formas, e)}`))]
}

/** O que consta naquela experiência com nome parecido, para dizer sem "Sim" nem "Não". */
function falaParecida(formas: string[], exp: Experiencia): string {
  const nomes = unicos(formas.flatMap((f) => presenca(f, tecnologiasDe(exp)).nomes))
  return nomes.length ? `${emNegrito(nomes)}, nas tecnologias.` : `**${mostrarTermo(formas[0])}**, dentro de outro nome no texto.`
}

const temParecida = (formas: string[], exp: Experiencia) => formas.some((f) => !ausente(f, tecnologiasDe(exp), [textoDe(exp)]))

/** 'nas tecnologias', 'no texto' ou '' */
function usaNaExperiencia(exp: Experiencia, formas: string[]): string {
  if (formas.some((f) => presenca(f, tecnologiasDe(exp)).situacao === 'consta')) return 'nas tecnologias'
  // nome mais longo que contém o pedido é outra tecnologia: "css" dentro de "tailwind css" não conta
  const outras = HABILIDADES.flatMap((h) => h.apelidos).filter((a) => !formas.includes(a) && formas.some((f) => contem(a, f)))
  const conteudo = outras.reduce(
    (dito, outra) => ` ${dito} `.replaceAll(` ${outra} `, '  ').trim(),
    normalizar(textoDe(exp))
  )
  return formas.some((f) => contem(conteudo, f) || contem(conteudo, `${f}s`)) ? 'no texto' : ''
}

/** "em 2020", "todo dia": não é o nome de nada, e dizer que "não consta" negaria o que não foi perguntado. */
const SEM_NOME = /^((19|20)\d\d|tod[oa]s? .*|sempre|muito|bastante|diariamente|onde|quando|quem)$/

/** O nome como está nos dados, quando consta; senão, o que o visitante escreveu. */
function nomeNosDados(termo: string): string {
  const { situacao, nomes } = presenca(abreviado(termo), NOMES_DE_TECNOLOGIAS)
  return situacao === 'consta' ? nomes[0] : mostrarTermo(termo)
}

/** Fala das palavras, e não do Marcos: ele pode saber disso com outro nome. */
function naoEncontrei(nome: string, proximos: string[]): Bloco[] {
  const fala = [texto(`Não encontrei "${nome}" com essas palavras no currículo.`)]
  return proximos.length ? fala.concat(texto('O mais próximo que achei:'), lista(proximos)) : fala
}

/** O nome como está nos projetos: "sqlite" vira "SQLite". */
const daTecnologia = (termo: string, projetos: Projeto[]) =>
  presenca(termo, projetos.flatMap(tecnologiasDoProjeto)).nomes[0]

/** A ressalva vem de ressalvaDoTermo: vazia só quando a mensagem inteira era "ele conhece X?" e o "Sim" vale. */
function falaHabilidade(termoPedido: string, ressalva: string): Bloco[] {
  const n = abreviado(termoPedido)
  const fecho = ressalva && !['neutra', 'onde'].includes(ressalva) ? [texto(FECHO[ressalva])] : []
  const exata = habilidadeExata(n)
  if (exata) {
    const onde = `nas habilidades do currículo, em ${exata.categoria}. ${FECHO[ressalva] || SEM_NIVEL}`
    const dita = [texto(ressalva ? `Nos dados dele consta: **${exata.nome}**, ${onde}` : `Sim, **${exata.nome}** consta ${onde}`)]
    return ressalva === 'onde' ? dita.concat(falaOnde(exata.apelidos)) : dita
  }
  const categoria = CV.habilidades.find((cat) => normalizar(cat.categoria) === n)
  if (categoria) {
    return [
      texto(
        `**${categoria.categoria}** é uma das categorias de habilidades do currículo: ${juntarLista(categoria.itens.map((i) => i.nome))}. ${SEM_NIVEL}`
      )
    ]
  }
  const idioma = CV.idiomas.find((i) => normalizar(i.idioma) === n)
  if (idioma) return [texto(`**${idioma.idioma}**: nível ${idioma.nivel}, segundo o currículo.`)]

  const parciais = HABILIDADES.filter((h) => n.length > 1 && contem(normalizar(h.nome), n.replace(/js$/, '')))
  if (parciais.length) {
    return [
      texto(
        `O que consta nas habilidades do currículo é ${juntarLista(parciais.map((h) => `**${h.nome}** (${h.categoria})`))}. ${FECHO[ressalva] || SEM_NIVEL}`
      )
    ]
  }
  if (temSinonimo(n)) return falaDoTexto(trechosSobre(n).trechos)
  const conhecida = presenca(n, NOMES_DE_TECNOLOGIAS)
  const nome = nomeNosDados(termoPedido)
  const usadas = CV.experiencia.filter((e) => presenca(n, tecnologiasDe(e)).situacao === 'consta')
  if (usadas.length) return [texto(`**${nome}** aparece entre as tecnologias destas experiências:`), comPeriodo(usadas)].concat(fecho)
  const projetos = CV.projetos.filter((p) => tecnologiasDoProjeto(p).some((t) => presenca(n, [t]).situacao === 'consta'))
  if (projetos.length) {
    const itens = projetos.map((p) => `**${p.nome}**: ${p.descricao}`)
    return [texto(`**${daTecnologia(n, projetos) ?? nome}** aparece entre as tecnologias destes projetos:`), lista(itens)].concat(fecho)
  }
  const trechos = trechosCom(n)
  if (trechos.length) return [texto(`**${nome}** aparece no currículo:`), lista(trechos)].concat(fecho)
  if (conhecida.situacao !== 'ausente') return [texto(`O que consta nas tecnologias do currículo é ${emNegrito(conhecida.nomes)}. ${FECHO[ressalva] || SEM_NIVEL}`)]
  const doTexto = trechosSobre(n)
  if (doTexto.inteiro) return falaDoTexto(doTexto.trechos)
  // "digital" sozinho não faz de "marketing digital" um disco: a peça tem de casar com tudo o que foi dito
  const pecas = presenca(n, NOMES_DE_PECAS.filter((p) => casaTudo(n, p)))
  if (pecas.situacao !== 'ausente') return [texto(`**${nome}** não consta entre as tecnologias do currículo. No setup dele consta ${emNegrito(pecas.nomes)}.`)].concat(fecho)
  const doTrabalho = SEM_NOME.test(n) ? [] : trabalhosSobre(n)
  if (doTrabalho.length)
    return [texto(`**${nome}** aparece nestes projetos de trabalho:`), lista(doTrabalho.map((t) => `**${t.nome}** (${t.empresa}): ${t.descricao}`))].concat(fecho)
  if (SEM_NOME.test(n)) return [texto('Não reconheci uma tecnologia na pergunta.')].concat(fecho)
  return naoEncontrei(nome, doTexto.trechos)
}

/** "X na empresa Y": confere as tecnologias e o texto daquela experiência, e só dela. */
function falaHabilidadeNaEmpresa(termoPedido: string, exp: Experiencia, ressalva: string): Bloco[] {
  const n = abreviado(termoPedido)
  const exata = habilidadeExata(n)
  const formas = exata ? exata.apelidos : [n]
  const nome = nomeNosDados(termoPedido)
  const achado = usaNaExperiencia(exp, formas)
  const experiencia = `**${nomeCurto(exp)}** (${exp.periodo})`
  if (achado) {
    const onde = `${achado} da experiência ${experiencia}.`
    if (!ressalva) return [texto(`Sim, **${nome}** aparece ${onde}`)]
    return [texto(`Nos dados dele consta: **${nome}**, ${onde} ${FECHO[ressalva] || SEM_NIVEL}`)]
  }
  if (temParecida(formas, exp)) {
    const parecida = [texto(`O que consta na experiência ${experiencia} é ${falaParecida(formas, exp)}`)]
    return exata ? parecida.concat(falaHabilidade(termoPedido, ressalva || 'neutra')) : parecida
  }
  const doTexto = trechosSobre(n, [exp])
  if (doTexto.inteiro) return falaDoTexto(doTexto.trechos)
  return [texto(`**${nome}** não aparece na experiência ${experiencia}, nem nas tecnologias nem no texto.`)].concat(
    falaHabilidade(termoPedido, ressalva || 'neutra')
  )
}

export function falaDoTermo(termo: string, ressalva: string, empresas: Empresa[] | null): Bloco[] {
  if (!empresas) return falaHabilidade(termo, ressalva)
  if (!empresas.length) return falaHabilidade(termo, ressalva || 'neutra')
  return empresas.flatMap((e) => falaHabilidadeNaEmpresa(termo, e.exp, ressalva))
}
