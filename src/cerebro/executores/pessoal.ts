import type { AssuntoPessoal } from '../catalogo/pessoal'
import type { Parametros, RespostaDaFerramenta } from '../tipos'
import { DADOS } from '@/dados'
import { imagem, texto } from '../fala/blocos'

/** Os textos que respondem aos assuntos. O de filhos e o da família já falam do gato. */
function textosDe(assuntos: AssuntoPessoal[]): string[] {
  const { casamento, filhos, pets, familia } = DADOS.pessoal
  const [casado, deFilhos, dePets] = (['estado_civil', 'filhos', 'pets'] as const).map((assunto) => assuntos.includes(assunto))
  if (deFilhos) return [casado ? familia : filhos]
  return [...(casado ? [casamento] : []), ...(dePets ? [pets] : [])]
}

export function consultarPessoal({ assuntos = [], detalhe }: Parametros): RespostaDaFerramenta {
  const fala = textosDe(assuntos).map(texto)
  if (detalhe) fala.push(texto('Mais do que isso não está nos dados dele.'))
  return { fala: [...fala, imagem(DADOS.pessoal.foto)], sugestoes: ['Quem é o Marcos?', 'Abre as fotos', 'Me mostra o setup dele', 'Onde ele trabalha hoje?'] }
}
