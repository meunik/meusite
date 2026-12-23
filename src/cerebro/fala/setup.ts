import type { Parametros, Registro } from '../tipos'
import type { Bloco } from '@/tipos/cerebro'
import { REGISTROS, registrosDoItem } from '../conhecimento/aparelhos'
import { ATRIBUTOS, valorDe } from '../conhecimento/atributos'
import { maiuscula, pares, texto } from './blocos'
import { FECHO } from './habilidade'
import { ROTULOS_CATEGORIA, falaPecas } from './pecas'
import { juntarLista, unicos } from '../texto/listas'
import { tabela } from '../texto/normalizar'

const DO_ITEM = tabela({
  cpu: 'do processador ',
  placa_mae: 'da placa-mãe ',
  memoria: 'da memória RAM ',
  gpu: 'da placa de vídeo ',
  cadeira: 'da '
})

/** Pergunta sobre itens específicos ou sobre atributos: só lê os registros pedidos. */
export function falaSetup(p: Parametros): Bloco[] {
  const itens = p.itens || []
  const aparelhos = p.aparelhos || []
  const atributos = unicos(p.atributos || [])
  if (!aparelhos.length && !atributos.length) return falaPecas(itens)

  const comuns = atributos.filter((a) => ATRIBUTOS[a][0])
  const rotulos = (lista: string[], reg?: Registro) =>
    juntarLista(lista.map((a) => (a === 'memoria' && reg && reg.item !== 'outros' ? 'a memória' : ATRIBUTOS[a][0])))
  let fala: Bloco[] = []
  if (!aparelhos.length && itens.includes('tudo')) {
    if (comuns.length) fala.push(texto(`Os dados não informam ${rotulos(comuns)} do PC.`))
  } else {
    const registros = REGISTROS.filter((r) =>
      aparelhos.length ? aparelhos.includes(r.nome) : itens.some((i) => registrosDoItem(i).includes(r))
    )
    const linhas: [string, string][] = []
    const faltas: { quais: string; de: string[] }[] = []
    registros.forEach((r) => {
      const tem = comuns.filter((a) => valorDe(r, a))
      const falta = comuns.filter((a) => !valorDe(r, a))
      const valores = tem.map((a) => `${maiuscula(ATRIBUTOS[a][0].replace(/^(o|a|os) /, ''))}: ${valorDe(r, a)}`)
      // quando o valor é o próprio nome ("... bluetooth ..."), a linha do registro já responde
      const noNome = tem.every((a) => valorDe(r, a) === r.nome)
      linhas.push(
        tem.length && !noNome
          ? [r.nome, valores.join('; ')]
          : [ROTULOS_CATEGORIA[r.item] || r.tipo, [r.nome, r.detalhes].filter(Boolean).join(', ')]
      )
      if (falta.length) {
        const quais = rotulos(falta, r)
        const grupoFalta = faltas.find((f) => f.quais === quais)
        const de = `${DO_ITEM[r.item] || 'do '}**${r.nome}**`
        if (!grupoFalta) faltas.push({ quais, de: [de] })
        else if (!grupoFalta.de.includes(de)) grupoFalta.de.push(de)
      }
    })
    // sem nenhum valor pedido, primeiro o "não informam" e depois o que o registro traz
    const avisos = faltas.map((f) => texto(`Os dados não informam ${f.quais} ${juntarLista(f.de)}.`))
    const soFalta = comuns.length && !registros.some((r) => comuns.some((a) => valorDe(r, a)))
    fala = soFalta ? avisos.concat(pares(linhas)) : [pares(linhas)].concat(avisos)
  }
  if (atributos.includes('tempo')) fala.push(texto(FECHO.tempo))
  if (atributos.includes('outro')) fala.push(texto(FECHO.outro))
  return fala
}
