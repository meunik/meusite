import { createServer } from 'node:http'
import { montarTratador } from './tratador'

/** Em produção, o nginx do mesmo container entrega a página e repassa só o `/api/` para cá. */
const PORTA = 3001
const tratar = montarTratador()

createServer(async (pedido, resposta) => {
  if (await tratar(pedido, resposta)) return
  resposta.writeHead(404).end()
}).listen(PORTA, '127.0.0.1')
