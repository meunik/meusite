import { enderecoSeguro } from '@/utilitarios/endereco'
import { criarMontagem } from './enfase'
import { decodificarEntidades, lerEntidade } from './entidades'
import { acharPares, lerDestino, repeticoes } from './pares'
import { QUEBRA, type NoEmLinha } from './tipos'

export interface OpcoesEmLinha {
  /**
   * Falso (textos do currículo e do chat): só `**`, `*`, crase, link e imagem; o resto é texto, como no esboço.
   * Verdadeiro (documento): também `_`, `~~`, escapes, entidades, `<https://...>`, referências e links relativos.
   */
  completo?: boolean
  referencias?: ReadonlyMap<string, string>
  /** Pasta dos links relativos. Sem ela, link relativo vira só o rótulo. */
  base?: string
}

const ESPACO = /^[\s\u0001]?$/
const PONTUACAO = /[\p{P}\p{S}]/u
const ESCAPAVEL = /[!-/:-@[-`{-~]/
const AUTOLINK = /^<((?:https?:\/\/|mailto:)[^\s<>]{1,2000})>/i

export const nomeDaReferencia = (nome: string) => nome.trim().replace(/\s+/g, ' ').toLowerCase()

export function textoDosNos(nos: NoEmLinha[]): string {
  return nos.map((no) => ('filhos' in no ? textoDosNos(no.filhos) : 'texto' in no ? no.texto : ' ')).join('')
}

function resolver(destino: string, { completo, base }: OpcoesEmLinha): string {
  if (!completo) return enderecoSeguro(destino)
  const alvo = decodificarEntidades(destino.replace(/\\([()])/g, '$1')).trim()
  if (/^(?:$|#|\/\/)/.test(alvo)) return ''
  if (/^[a-z][a-z0-9+.-]*:/i.test(alvo)) return enderecoSeguro(alvo)
  return base ? enderecoSeguro(`${base.replace(/\/$/, '')}/${alvo.replace(/^\.?\//, '')}`) : ''
}

export function analisarEmLinha(entrada: string, opcoes: OpcoesEmLinha = {}): NoEmLinha[] {
  const { completo = false, referencias } = opcoes
  const texto = entrada.replaceAll('\u0000', '')
  const { codigos, colchetes } = acharPares(texto, completo)

  /** O que vem depois do `]`: `(destino)`, `[nome]` ou, com o nome igual ao rótulo, nada. */
  function lerAlvo(abre: number, fecha: number) {
    const direto = lerDestino(texto, fecha + 1)
    if (direto || !completo || !referencias?.size || fecha - abre > 200) return direto
    const fimDoNome = texto[fecha + 1] === '[' ? colchetes.get(fecha + 1) : undefined
    const nome = (fimDoNome && texto.slice(fecha + 2, fimDoNome)) || texto.slice(abre + 1, fecha)
    const destino = referencias.get(nomeDaReferencia(nome))
    return destino === undefined ? null : { destino, fim: (fimDoNome ?? fecha) + 1 }
  }

  function marcar(montagem: ReturnType<typeof criarMontagem>, i: number): number {
    const quantas = repeticoes(texto, i)
    const [antes, depois] = [texto[i - 1] ?? '', texto[i + quantas] ?? '']
    let abre = !ESPACO.test(depois)
    let fecha = !ESPACO.test(antes)
    if (completo) {
      const [pontoAntes, pontoDepois] = [PONTUACAO.test(antes), PONTUACAO.test(depois)]
      const [esquerda, direita] = [abre, fecha]
      abre = esquerda && (!pontoDepois || !direita || pontoAntes)
      fecha = direita && (!pontoAntes || !esquerda || pontoDepois)
      if (texto[i] === '_' && abre && fecha) [abre, fecha] = [pontoAntes, pontoDepois] // nome_com_traço não é ênfase
    }
    montagem.marcar(texto[i], quantas, abre, fecha)
    return i + quantas
  }

  function trecho(de: number, ate: number, dentroDeLink: boolean): NoEmLinha[] {
    const montagem = criarMontagem()
    const saltos = new Map<number, number>() // `]` cujo destino já foi lido → onde continuar

    /** Trata o que começa em `i` e devolve onde continuar, ou null se ali é texto comum. */
    function ler(i: number): number | null {
      const sinal = texto[i]
      const fimDoCodigo = codigos.get(i)
      if (fimDoCodigo !== undefined && fimDoCodigo < ate) {
        const crases = repeticoes(texto, i)
        const codigo = texto.slice(i + crases, fimDoCodigo)
        montagem.no({ tipo: 'codigo', texto: crases > 1 ? codigo.trim() : codigo })
        return fimDoCodigo + crases
      }
      if (sinal === '*' || (completo && (sinal === '_' || sinal === '~'))) return marcar(montagem, i)
      if (sinal === '[' || (sinal === '!' && texto[i + 1] === '[')) return lerColchetes(sinal === '[' ? i : i + 1, sinal === '!')
      if (sinal === ']') return saltos.get(i) ?? null
      if (!completo) return null
      if (sinal === QUEBRA || (sinal === '\\' && texto[i + 1] === '\n')) {
        montagem.no({ tipo: 'quebra' })
        return i + (sinal === QUEBRA ? 1 : 2)
      }
      if (sinal === '\\' && ESCAPAVEL.test(texto[i + 1] ?? '')) {
        montagem.texto(texto[i + 1])
        return i + 2
      }
      const entidade = sinal === '&' ? lerEntidade(texto, i) : null
      if (entidade) montagem.texto(entidade.valor)
      if (entidade || sinal !== '<') return entidade?.fim ?? null
      const autolink = AUTOLINK.exec(texto.slice(i, i + 2010))
      const endereco = autolink && enderecoSeguro(autolink[1])
      if (!endereco) return null
      montagem.no(dentroDeLink ? { tipo: 'texto', texto: endereco } : { tipo: 'link', endereco, filhos: [{ tipo: 'texto', texto: endereco }] })
      return i + endereco.length + 2
    }

    function lerColchetes(abre: number, imagem: boolean): number | null {
      const fecha = colchetes.get(abre)
      const alvo = fecha === undefined ? null : lerAlvo(abre, fecha)
      if (fecha === undefined || !alvo) return null
      const endereco = imagem ? '' : resolver(alvo.destino, opcoes)
      if (!imagem && !completo && (!endereco || fecha === abre + 1)) return null
      if (!endereco || dentroDeLink) {
        saltos.set(fecha, alvo.fim) // imagem, link recusado ou link dentro de link: fica só o texto
        return abre + 1
      }
      const filhos = trecho(abre + 1, fecha, true)
      if (textoDosNos(filhos).trim()) montagem.no({ tipo: 'link', endereco, filhos })
      return alvo.fim
    }

    for (let i = de; i < ate;) {
      const proximo = ler(i)
      if (proximo === null) montagem.texto(texto[i])
      i = proximo ?? i + 1
    }
    return montagem.terminar()
  }

  return trecho(0, texto.length, false)
}
