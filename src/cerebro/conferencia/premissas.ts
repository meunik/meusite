import type { Bloco } from '@/tipos/cerebro'
import type { Leitura } from '../tipos'
import type { Campo } from '../situacoes/afirmacoes/campos'
import { texto } from '../fala/blocos'
import { afirmacaoUnica } from '../situacoes/afirmacoes/campos'
import { cargoNaEmpresa, empregoAtual, saidaDaEmpresa } from '../situacoes/afirmacoes/emprego'
import { cursoEInstituicao } from '../situacoes/afirmacoes/formacao'
import { memoriaDoAparelho, memoriaDoPC, placaDeVideo, processador } from '../situacoes/afirmacoes/setup'

/** A tabela fechada do que o chat desmente. Campo novo só entra se os dados o têm preenchido e se o valor dito pode ser
 * reconhecido sem dúvida: o que falta no currículo não prova que é falso. */
const CAMPOS: Campo[] = [
  cargoNaEmpresa,
  saidaDaEmpresa,
  empregoAtual,
  placaDeVideo,
  processador,
  memoriaDoPC,
  memoriaDoAparelho,
  cursoEInstituicao
]

/** "Não é o que consta nos dados: ...", dito antes da fala. Quem decide é a pergunta relida, e não o que veio nas
 * chamadas: a mensagem tem de ser uma afirmação só, inteira entendida, com um valor diferente do que os dados trazem. */
export function desmentir(_pergunta: string, leitura: Leitura | null): Bloco | null {
  const afirmacao = leitura && afirmacaoUnica(leitura)
  if (!afirmacao) return null
  for (const campo of CAMPOS) {
    const certo = campo(afirmacao, leitura)
    if (certo) return texto(`Não é o que consta nos dados: ${certo}`)
  }
  return null
}
