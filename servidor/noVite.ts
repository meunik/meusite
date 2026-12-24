import type { Plugin } from 'vite'
import { montarTratador } from './tratador'

/** O mesmo `/api/` da produção, dentro do `npm run dev` e do `npm run preview`. Só nasce no primeiro pedido. */
export function pluginServidor(): Plugin {
  let tratar: ReturnType<typeof montarTratador> | undefined
  const ligar: Plugin['configurePreviewServer'] & Plugin['configureServer'] = (servidor: { middlewares: { use: Function } }) => {
    servidor.middlewares.use(async (pedido: never, resposta: never, seguir: () => void) => {
      if (!(pedido as { url?: string }).url?.startsWith('/api/')) return seguir()
      tratar ??= montarTratador()
      await tratar(pedido, resposta)
    })
  }
  return { name: 'servidor-do-site', configureServer: ligar, configurePreviewServer: ligar }
}
