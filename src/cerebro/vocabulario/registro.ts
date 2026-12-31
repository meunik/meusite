/**
 * As palavras que o cérebro conhece. A correção de digitação fica com a PRIMEIRA palavra parecida, então a
 * ordem aqui faz parte do comportamento: trocar duas seções de lugar muda respostas. Por isso a ordem é
 * esta lista, e não a ordem em que os arquivos são importados. Seção nova entra no fim; `conversa` e
 * `situacoes` já estão reservadas para a T-216 e a T-217, e enquanto ninguém as abre não têm palavra.
 */
const SECOES = [
  'pedidos',
  'semDados',
  'empregos',
  'perguntas',
  'assuntos',
  'setup',
  'aplicacoes',
  'tecnologias',
  'habilidades',
  'empresas',
  'formacao',
  'marcas',
  'aparelhos',
  'atributos',
  'comuns',
  'frases',
  'conversa',
  'situacoes',
  'fundos',
  'projetos',
  'pessoal'
] as const
type Secao = (typeof SECOES)[number]

const palavrasPorSecao = new Map<Secao, string[]>()
const todas = new Set<string>()

/** Devolve o `grupo` da seção: separa as expressões por "|" e guarda cada palavra delas no vocabulário. */
export function abrirSecao(secao: Secao): (texto: string) => string[] {
  const daSecao = palavrasPorSecao.get(secao) ?? []
  palavrasPorSecao.set(secao, daSecao)
  return function grupo(texto) {
    const itens = texto.split('|')
    for (const palavra of itens.flatMap((item) => item.split(' '))) {
      daSecao.push(palavra)
      todas.add(palavra)
    }
    return itens
  }
}

export function noVocabulario(palavra: string): boolean {
  return todas.has(palavra)
}

/** Todas as palavras, sem repetição, na ordem das seções. */
export function listarVocabulario(): string[] {
  return [...new Set(SECOES.flatMap((secao) => palavrasPorSecao.get(secao) ?? []))]
}
