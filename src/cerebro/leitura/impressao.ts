import type { Clausula, Parametros } from '../tipos'
import { DADOS } from '@/dados'
import { fraseDe, partirEm, semVazias, tem, tirar } from '../texto/clausulas'
import { contem, normalizar } from '../texto/normalizar'
import { APELIDOS } from '../vocabulario/aplicacoes'
import { PERSONALIZADO } from '../vocabulario/empregos'
import { emPalavras } from '../texto/listas'

/** "no modelo gamer": o nome que veio depois de "modelo", quando não é um dos que existem. */
export const NAO_E_MODELO =
  'pdf a4 papel folha padrao normal sem so apenas somente tirando menos exceto outro outra outros qualquer melhor atual mesmo original tem existe disponivel disponiveis tipo impressao imprimir'
    .concat(' resumo habilidades experiencia formacao projetos idiomas secao secoes')
    .split(' ')

export function lerModeloPedido(c: Clausula): string {
  const em = c.palavras.findIndex((p) => ['modelo', 'layout', 'estilo', 'formato', 'template'].includes(p.n))
  if (em < 0) return ''
  const nome = semVazias(c.palavras.slice(em + 1)).find((p) => !APELIDOS.curriculo.includes(p.n) && !/mente$/.test(p.n))
  return nome && !NAO_E_MODELO.includes(nome.n) && !ehPersonalizado(nome.n) ? nome.bruta.slice(0, 40) : ''
}

export function ehPersonalizado(nome: string): boolean {
  return PERSONALIZADO.concat(['sob', 'jeito', 'gosto', 'medida']).includes(normalizar(nome))
}

/** "só com experiência e hobbies": o que foi pedido como seção e não é nenhuma das que existem. */
const NAO_E_SECAO = emPalavras(
  'pagina paginas folha folhas copia vez lado curriculo cv pdf modelo formato layout isso texto preto cor ver imprimir'
)

function secoesDesconhecidas(c: Clausula, secoesEm: (trecho: string) => string[]): string[] {
  const em = c.palavras.findIndex((p) => ['so', 'apenas', 'somente'].includes(p.n))
  if (em < 0) return []
  const proxima = c.palavras[em + 1]?.n
  const depoisDoCurriculo = /(^| )(curriculo|cv)( dele| do marcos)?$/.test(fraseDe(c.palavras.slice(0, em)))
  if (proxima !== 'com' && !depoisDoCurriculo) return []
  const trecho = c.palavras.slice(em + (proxima === 'com' ? 2 : 1))
  const fim = trecho.findIndex((p) => emPalavras('no na em sem pra pro para por modelo formato estilo layout que').includes(p.n))
  return partirEm(fim < 0 ? trecho : trecho.slice(0, fim), ['e', 'ou'])
    .map((lista) => {
      if (secoesEm(fraseDe(lista)).length) return ''
      const nome = semVazias(tirar(lista, ['secao', 'secoes', 'parte', 'partes']))
      if (!nome.length || nome.length > 3 || nome.some((p) => NAO_E_SECAO.includes(p.n))) return ''
      return nome
        .map((p) => p.bruta)
        .join(' ')
        .slice(0, 40)
    })
    .filter(Boolean)
    .slice(0, 3)
}

export const SINONIMOS_SECAO: Record<string, string> = {
  habilidades: 'habilidade|skills|tecnologias|competencias|conhecimentos',
  experiencia: 'experiencias|empregos|emprego|trabalhos',
  formacao: 'formacoes|estudos|escolaridade|graduacao|faculdade',
  projetos: 'projeto',
  idiomas: 'idioma|linguas',
  resumo: ''
}

export function lerImpressao(c: Clausula): Parametros {
  const parametros: Parametros = {}
  let layout = DADOS.layoutsImpressao.find((l) => contem(c.frase, normalizar(l.nome)) || contem(c.frase, normalizar(l.id)))
  if (!layout && /\b2 colunas\b/.test(c.frase)) layout = DADOS.layoutsImpressao.find((l) => l.id === 'duas-colunas')
  if (!layout && /\bmoderna\b/.test(c.frase)) layout = DADOS.layoutsImpressao.find((l) => l.id === 'moderno')
  if (layout) parametros.layout = layout.id
  else if (lerModeloPedido(c)) parametros.modelo_pedido = lerModeloPedido(c)

  function secoesEm(trecho: string): string[] {
    return DADOS.secoesCurriculo
      .filter((s) => [normalizar(s.nome)].concat((SINONIMOS_SECAO[s.id] || '').split('|')).some((n) => contem(trecho, n)))
      .map((s) => s.id)
  }
  let fora: string[] = []
  // cada "sem ..." vale até um "com", que volta a incluir
  c.frase.replace(
    /(?:^| )(?:sem|tirando|tira|tire|menos|exceto|oculta|ocultar|ocultando|esconde|remove|removendo) (.*?)(?= com | so | apenas |$)/g,
    (tudo, trecho) => {
      fora = fora.concat(secoesEm(trecho))
      return tudo
    }
  )
  const somente = c.frase.match(/(?:^| )(?:so|apenas|somente) (?:com )?(.*?)(?= sem |$)/)
  const dentro = somente ? secoesEm(somente[1]) : []
  if (dentro.length) {
    fora = fora.concat(DADOS.secoesCurriculo.map((s) => s.id).filter((id) => !dentro.includes(id)))
  }
  if (fora.length) {
    parametros.ocultar = DADOS.secoesCurriculo.map((s) => s.id).filter((id) => fora.includes(id))
  }
  const desconhecidas = secoesDesconhecidas(c, secoesEm)
  if (desconhecidas.length) parametros.secoes_pedidas = desconhecidas
  if (tem(c, PERSONALIZADO)) parametros.personalizado = true
  return parametros
}
