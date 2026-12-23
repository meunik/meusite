import type { ChamadaInterna, Leitura } from '../tipos'
import { LIMITE_CHAMADAS, semPremissa } from '../leitura/chamadas'
import { mesclar } from '../leitura/juntar'

/** "antes de <empresa>" que chega sem "ordem" viraria a experiência da própria empresa: vale a ordem lida na pergunta. */
export function corrigirOrdem(chamadas: ChamadaInterna[], leitura: Leitura | null): ChamadaInterna[] {
  // "premissa" abre a fala com "Não": só vale a que a pergunta original traz, e só com as travas de podeNegar
  chamadas = chamadas.map((ch) => {
    if (!ch.parametros.premissa || (leitura && leitura.ordem.some((l) => JSON.stringify(l) === JSON.stringify(ch)))) return ch
    return semPremissa(ch)
  })
  if (!leitura || !leitura.ordem.length) return chamadas
  const lidas = leitura.ordem.concat(leitura.lugares).map((ch) => JSON.stringify(ch))
  return mesclar(
    chamadas.flatMap((ch) => {
      const deEmprego =
        ch.ferramenta === 'consultar_curriculo' &&
        ['experiencia', 'emprego_atual', 'empregos_anteriores'].includes(ch.parametros.topico ?? '')
      return deEmprego && !lidas.includes(JSON.stringify(ch)) ? leitura.ordem : [ch]
    })
  ).slice(0, LIMITE_CHAMADAS)
}
