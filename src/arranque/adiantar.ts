import { carregarMotor } from '@/componentes/conteudo/realce'
import { aplicacoes } from '@/sistema/registro'

const ESPERA_SEM_OCIOSO = 1000

const quandoOcioso = () => new Promise<void>((pronto) => {
  // O Safari não tem `requestIdleCallback`.
  if ('requestIdleCallback' in window) requestIdleCallback(() => pronto(), { timeout: 3000 })
  else setTimeout(pronto, ESPERA_SEM_OCIOSO)
})

function baixarImagem(endereco: string): void {
  new Image().src = endereco
}

/**
 * Baixa o que ainda falta com a página já de pé: abrir uma aplicação fica imediato e continua
 * funcionando se a rede cair. Falhou? Tudo bem: abrir a aplicação tenta de novo.
 */
export async function adiantarAplicacoes(): Promise<void> {
  await quandoOcioso()
  aplicacoes.filter(({ imagem }) => imagem).forEach(({ icone }) => baixarImagem(icone))
  await Promise.allSettled([...aplicacoes.map((app) => app.componente()), carregarMotor()])
}
