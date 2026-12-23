import { nextTick } from 'vue'
import type { Ref } from 'vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { surgir as surgirTexto } from './surgir'
import type { TextoSurgindo } from './surgir'
import type { TelaDaConversa } from './useConversa'

/** Respiro acima do turno, e a que distância do fim a conversa volta a ser acompanhada. */
const RESPIRO = 12
const PERTO_DO_FIM = 24

/** A área que rola: acompanha a resposta sem puxar de volta quem rolou por conta própria. */
export function useTela(recipiente: Readonly<Ref<HTMLElement | null>>): TelaDaConversa & { aoRolar(): void } {
  const { movimento } = useAmbiente()
  let acompanhando = true
  /** Onde a última rolagem daqui parou; posição diferente dessa é rolagem do visitante. */
  let posicao = 0
  let emCurso: TextoSurgindo | null = null

  const acharTurno = (id: number) => recipiente.value?.querySelector<HTMLElement>(`[data-turno="${id}"]`)
  const fimDe = (area: HTMLElement) => area.scrollHeight - area.clientHeight

  function aoRolar(): void {
    const area = recipiente.value
    if (!area || Math.abs(area.scrollTop - posicao) < 1) return
    const subiu = area.scrollTop < posicao
    acompanhando = fimDe(area) - area.scrollTop < (subiu ? 1 : PERTO_DO_FIM)
    posicao = area.scrollTop
  }

  function rolarPara(area: HTMLElement, topo: number): void {
    area.scrollTop = topo
    posicao = area.scrollTop
  }

  /** Mostra o fim da conversa, sem empurrar para fora da tela o começo da resposta. */
  function rolarAte(id: number): void {
    aoRolar()
    const area = recipiente.value
    const turno = acharTurno(id)
    if (!area || !turno || !acompanhando) return
    const topo = turno.getBoundingClientRect().top - area.getBoundingClientRect().top + area.scrollTop - RESPIRO
    const alvo = Math.min(fimDe(area), topo)
    if (alvo > area.scrollTop) rolarPara(area, alvo)
  }

  async function acompanhar(id: number): Promise<void> {
    await nextTick()
    rolarAte(id)
  }

  async function irPara(id: number): Promise<void> {
    await nextTick()
    aoRolar()
    acompanhando = true
    rolarAte(id)
  }

  async function irParaOComeco(): Promise<void> {
    await nextTick()
    acompanhando = true
    if (recipiente.value) rolarPara(recipiente.value, 0)
  }

  async function surgir(id: number): Promise<void> {
    await nextTick()
    const fala = acharTurno(id)?.querySelector<HTMLElement>('[data-fala]')
    if (!fala || movimento.value !== 'normal' || document.hidden) return rolarAte(id)
    emCurso = surgirTexto(fala, () => rolarAte(id))
    await emCurso.pronto
    emCurso = null
  }

  return { aoRolar, acompanhar, irPara, irParaOComeco, surgir, completarTexto: () => emCurso?.terminar() }
}
