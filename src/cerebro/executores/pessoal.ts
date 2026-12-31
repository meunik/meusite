import type { Parametros, RespostaDaFerramenta } from '../tipos'
import { DADOS } from '@/dados'
import { imagem, texto } from '../fala/blocos'
import { juntarLista } from '../texto/listas'

/** Quem pergunta de filhos fica sabendo também do gato. */
export function consultarPessoal({ assuntos = [], detalhe }: Parametros): RespostaDaFerramenta {
  const { estadoCivil, filhos, pets, foto } = DADOS.pessoal
  const fatos = [
    assuntos.includes('estado_civil') && estadoCivil,
    assuntos.includes('filhos') && filhos,
    (assuntos.includes('pets') || assuntos.includes('filhos')) && pets
  ].filter((fato) => fato !== false)
  const fala = [texto(`O Marcos ${juntarLista(fatos)}.`)]
  if (detalhe) fala.push(texto('Mais do que isso não está nos dados dele.'))
  return { fala: [...fala, imagem(foto)], sugestoes: ['Quem é o Marcos?', 'Abre as fotos', 'Me mostra o setup dele', 'Onde ele trabalha hoje?'] }
}
