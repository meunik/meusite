import type { ChamadaInterna, Clausula } from '../tipos'
import { DADOS } from '@/dados'
import { idDaAplicacao } from '../conhecimento/aplicacoes'
import { ehAtual, nomeCurto } from '../conhecimento/empresas'
import { INSTITUICOES, NOMES_PROJETOS } from '../conhecimento/formacao'
import { trabalhosCitados } from '../conhecimento/trabalhos'
import { trechosCom } from '../fala/trechos'
import { LIMITE_CHAMADAS, chamada, curriculo, semInfo, verificar } from './chamadas'
import { empresasCitadas } from './empresas'
import { SISTEMAS, lugarDeTrabalho, pecasDoSistema } from './lugares'
import { lerOrdem } from './ordem'
import { lerPessoal } from './pessoal'
import { assuntoSemDados } from './semDados'
import { atributosCitados, categoriasCitadas, itensDoSetup } from './setup/citados'
import { lerSetup } from './setup/setup'
import { comDesconhecidas, tecnologiasCitadas, termosDepois } from './tecnologias'
import { tem } from '../texto/clausulas'
import { unicos } from '../texto/listas'
import { contem, normalizar } from '../texto/normalizar'
import { APELIDOS } from '../vocabulario/aplicacoes'
import {
  APLICACOES,
  ASSUNTO_AMPLO,
  COMO_TRABALHA,
  ESTUDOS_AUSENTES,
  IDIOMAS,
  OUTRAS_LINGUAS,
  QUEM,
  REPOS,
  TOPICOS
} from '../vocabulario/assuntos'
import { TEMPO, TRABALHO } from '../vocabulario/empregos'
import { AJUDA, ASSISTENTE, FORA, MANOBRA } from '../vocabulario/perguntas'
import { PROJETOS_DE_TRABALHO } from '../vocabulario/projetos'
import { SETUP_GERAL } from '../vocabulario/setup'

/** Pergunta. Devolve chamadas ou null quando nada casou. */
export function lerPergunta(c: Clausula): ChamadaInterna[] | null {
  const trabalhos = trabalhosCitados(c.frase)
  if (trabalhos.length) return [chamada('consultar_trabalho', { trabalhos })]
  if (tem(c, PROJETOS_DE_TRABALHO) || /(^| )(projetos|sistemas) .*(no|do|pelo) trabalho( |$)/.test(c.frase)) return [chamada('consultar_trabalho')]

  const tecnologias = tecnologiasCitadas(c)

  if (tem(c, ['por que', 'porque', 'motivo', 'motivos']) && tem(c, ['contratar', 'contrato', 'contrataria'])) return [curriculo('resumo')]
  const pessoal = lerPessoal(c)
  if (pessoal) return pessoal
  const assunto = assuntoSemDados(c)
  if (assunto) return semInfo(assunto)
  if (tem(c, ['loja', 'lojas']) && tem(c, APLICACOES.concat(['publicou', 'publicado', 'publica']))) return verificar(['app store'])
  if (tem(c, MANOBRA)) return [chamada('sobre_assistente')]
  if (tem(c, FORA) && !tem(c, ['ele', 'dele', 'marcos'])) return [chamada('nao_entendi')]

  const daAplicacao = DADOS.aplicacoes.find((item) => tem(c, APELIDOS[idDaAplicacao(item)]))
  if (daAplicacao && contem(c.frase, 'como funciona')) return semInfo('outro').concat(chamada('listar_aplicacoes'))
  if (tem(c, AJUDA)) return [chamada('ajuda')]
  if (tem(c, ASSISTENTE) && !(tecnologias.length && /voce e (bom|boa|fera)/.test(c.frase))) return [chamada('sobre_assistente')]

  // "qual o site do cartório?": endereço de site alheio não está nos dados
  const site = c.frase.match(/^(?:qual|cade|me passa|me manda)(?: .*)? site (?:do|da) (\S+)/)
  if (site && !QUEM.includes(site[1])) return semInfo('outro')

  const empresas = empresasCitadas(c)
  const ordem = lerOrdem(c, empresas, tecnologias)
  if (ordem) return ordem
  if (empresas.length) {
    // "trabalha na <anterior> hoje?": o emprego atual vem primeiro
    const antiga =
      tem(c, ['hoje', 'atualmente', 'agora', 'ainda']) &&
      tem(c, ['trabalha', 'trabalhando', 'esta']) &&
      empresas.length === 1 &&
      !tecnologias.length &&
      !ehAtual(empresas[0].exp)
    const iguais = unicos(
      empresas.map((e) => {
        const comum = e.chaves.find((chave) => contem(c.frase, chave) && empresas.some((x) => x !== e && x.chaves.includes(chave)))
        return contem(c.frase, normalizar(nomeCurto(e.exp))) || empresas.length === 1 || !comum ? nomeCurto(e.exp) : comum
      })
    )
    return (antiga ? [curriculo('emprego_atual')] : []).concat(
      iguais.map((nome) => chamada('consultar_curriculo', { topico: 'experiencia', empresa: nome })),
      verificar(tecnologias)
    )
  }

  // "trabalhou na área da saúde?": os trechos do currículo que citam o assunto, quando há algum
  const area = termosDepois(c, /(^| )(trabalha|trabalhou|trabalhava|atua|atuou|experiencia) (.* )?area (de|da|do) /).filter(
    (termo) => trechosCom(normalizar(termo)).length
  )
  if (area.length && !tecnologias.length) return verificar(area)

  const lugar = lugarDeTrabalho(c)
  if (lugar) {
    const outras = tecnologias.filter((tec) => !contem(normalizar(lugar), tec))
    return [chamada('consultar_curriculo', { topico: 'experiencia', empresa: lugar })].concat(verificar(outras))
  }

  // item do setup nomeado ou atributo pedido; com tecnologia na frase ("php no macbook"), só se pedir um dado do aparelho
  const outrasTecs = tecnologias.filter((tec) => !(tec === 'macos' && contem(c.frase, 'mac')))
  if (!outrasTecs.length || (categoriasCitadas(c).length + atributosCitados(c).length && !tem(c, SISTEMAS))) {
    const doSetup = lerSetup(c)
    if (doSetup) return doSetup
  }

  const linguas = OUTRAS_LINGUAS.filter((l) => contem(c.frase, l))
  if (linguas.length) return verificar(linguas).concat(curriculo('idiomas'))
  if (tem(c, IDIOMAS)) return [curriculo('idiomas')]

  if (tem(c, TEMPO) && tem(c, TRABALHO)) {
    if (tecnologias.length) return semInfo('outro') // tempo por tecnologia não está nos dados
    return [curriculo(tem(c, ['cada', 'empresa', 'empresas', 'ficou']) ? 'experiencia' : 'resumo')]
  }

  if (daAplicacao) return [chamada('listar_aplicacoes', { aplicacao: idDaAplicacao(daAplicacao) })]
  if (tem(c, NOMES_PROJETOS)) return [curriculo('projetos')]
  if (tem(c, ['celular'])) return verificar(['mobile'])
  if (tem(c, REPOS)) return [chamada('listar_repositorios')]

  const ausentes = ESTUDOS_AUSENTES.filter((e) => contem(c.frase, e))
  if (ausentes.length)
    return verificar(ausentes.slice(0, 1).concat(contem(c.frase, 'em') ? tecnologias.slice(0, 1) : [])).concat(curriculo('formacao'))

  const ondeTrabalhou = termosDepois(
    c,
    /(^| )(trabalha|trabalhou|trabalhava|fez|fazia|atuou|atua|estagiou|passou|entrou|saiu) (.* )?(na|no|pela|pelo|pra|pro) /
  )
  if (ondeTrabalhou.length && !tecnologias.length)
    return [chamada('consultar_curriculo', { topico: 'experiencia', empresa: ondeTrabalhou[0] })]

  if (tecnologias.length) {
    return verificar(comDesconhecidas(c, tecnologias)).slice(0, LIMITE_CHAMADAS).concat(pecasDoSistema(c, tecnologias))
  }
  if (tem(c, ['agora', 'hoje', 'atual', 'no momento']) && tem(c, ['empresa', 'emprego', 'trabalho', 'cargo']))
    return [curriculo('emprego_atual')]
  if (tem(c, APLICACOES)) return [chamada('listar_aplicacoes')]

  const projetoDoEditor = tem(c, ['tema', 'extensao', 'extensoes', 'projeto', 'projetos'])
  if (tem(c, ['tema', 'temas']))
    return tem(c, ['vscode', 'fez', 'criou', 'projeto', 'extensao']) ? [curriculo('projetos')] : semInfo('outro')
  if (tem(c, COMO_TRABALHA) && !projetoDoEditor) return [curriculo('como_trabalha')]

  const pecas = itensDoSetup(c)
  if (pecas.length) return [chamada('consultar_setup', { itens: pecas })]
  if (tem(c, SETUP_GERAL)) return [chamada('consultar_setup', { itens: ['tudo'] })]

  const trabalhoCom = termosDepois(
    c,
    /(^| )(experiencia|vivencia|conhecimento|conhecimentos|familiaridade|trabalha|trabalhou|programa|mexe|mexeu|nivel|atua|atuou) (\S+ )?(com|em) /
  )
  if (trabalhoCom.some((termo) => /^\d+$/.test(termo))) return [curriculo('experiencia')] // "em 2018": as datas respondem
  if (trabalhoCom.length && !tem(c, ASSUNTO_AMPLO)) return verificar(trabalhoCom)

  if (tem(c, ASSUNTO_AMPLO)) return [curriculo('habilidades')]
  if (tem(c, INSTITUICOES)) return [curriculo('formacao')]
  const topico = TOPICOS.find((t) => tem(c, t[1]))
  if (topico && topico[0] === 'empregos_anteriores' && tem(c, ['empresas', 'onde']) && contem(c.frase, 'ja trabalhou'))
    return [curriculo('experiencia')]
  if (topico) return [curriculo(topico[0])]

  if (contem(c.frase, 'quem') && (tem(c, QUEM) || c.palavras.length <= 2)) return [curriculo('quem')]
  if (/^(o )?marcos( paulo)?$/.test(c.frase)) return [curriculo('quem')]

  if (tem(c, APELIDOS.curriculo)) return tem(c, ['que', 'qual', 'quais']) ? [curriculo('resumo')] : [chamada('mostrar_curriculo')]
  if (tem(c, APELIDOS.fotos)) return [chamada('ajuda')]

  const sabe = termosDepois(
    c,
    /(^| )(sabe|manja|conhece|domina|entende|usa|usou|utiliza|programa|bom|boa|fera|craque) ((muito|bem|algo|alguma coisa) )?((de|do|da|com|em|o|a|sobre|usar|programar em|mexer com|mexer em) )?/
  )
  if (sabe.length && !tem(c, ASSUNTO_AMPLO)) return verificar(sabe)
  if (tem(c, ['programar', 'codar'])) return [curriculo('quem')]
  // "o que é o <sigla>?": só quando a sigla aparece no currículo
  const oQueE = termosDepois(c, /(^| )que (e|sao|significa) /).filter((termo) => trechosCom(normalizar(termo)).length)
  if (oQueE.length) return verificar(oQueE)
  return null
}
