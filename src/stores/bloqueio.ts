import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useAmbiente } from '@/composables/useAmbiente'
import { registrarErro } from '@/sistema/diagnostico'
import type { EstadoDoBloqueio } from '@/tipos/sistema'

/** Relógio de segurança: a passagem termina mesmo se o `transitionend` não vier (aba escondida, por exemplo). */
const FOLGA = 180

export const useBloqueioStore = defineStore('bloqueio', () => {
  const estado = ref<EstadoDoBloqueio>('bloqueada')
  const { duracao } = useAmbiente()
  /** Pixels da tela de bloqueio que o dedo já trouxe para baixo; nulo quando ninguém a puxa. */
  const descida = ref<number | null>(null)
  let subindo: ReturnType<typeof setTimeout> | undefined
  let espera: (() => void)[] = []

  /** Volta a tela de bloqueio por cima de tudo; as janelas continuam como estão. */
  function bloquear(): void {
    if (estado.value === 'livre') estado.value = 'bloqueada'
  }

  function puxar(pixels: number): void {
    clearTimeout(subindo)
    descida.value = Math.max(0, pixels)
  }

  /** Solta depois de um bom pedaço, a tela desce até o fim e bloqueia; senão, sobe de volta e só então some. */
  function soltarPuxada(bastou: boolean): void {
    if (bastou) {
      descida.value = null
      return bloquear()
    }
    descida.value = 0
    subindo = setTimeout(() => { descida.value = null }, duracao('--duracao-bloqueio'))
  }

  /** Começa a passagem. Fora de `bloqueada` não faz nada: tecla repetida não a reinicia. */
  function destravar(): void {
    if (estado.value !== 'bloqueada') return
    estado.value = 'destravando'
    const passagem = duracao('--duracao-bloqueio')
    if (passagem) setTimeout(concluir, passagem + FOLGA)
    else concluir()
  }

  /** Fim da passagem; direto de `bloqueada`, é o `?bloqueio=0`. */
  function concluir(): void {
    if (estado.value === 'livre') return
    estado.value = 'livre'
    const prontos = espera
    espera = []
    for (const fn of prontos) {
      try { fn() } catch (erro) { registrarErro(erro, 'aoDestravar') }
    }
  }

  /** Chama `fn` quando a passagem acabar; se já está livre, chama na hora. */
  function aoDestravar(fn: () => void): void {
    if (estado.value === 'livre') fn()
    else espera.push(fn)
  }

  watch(estado, (valor) => {
    if (typeof document !== 'undefined') document.documentElement.dataset.bloqueio = valor
  }, { immediate: true, flush: 'sync' })

  return { estado, descida, puxar, soltarPuxada, bloquear, destravar, concluir, aoDestravar }
})
