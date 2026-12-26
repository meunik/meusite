import { iniciarAbertura } from '@/abertura/abertura'
import { iniciarDiagnostico, registrarErro } from '@/sistema/diagnostico'

iniciarDiagnostico()
const abertura = iniciarAbertura()

/** O site vem num pedido à parte: a abertura, com o jogo, já responde enquanto ele baixa. */
import('@/arranque/montar').then(({ montar }) => montar()).then(abertura.pronta, (erro: unknown) => {
  registrarErro(erro, 'arranque')
  if (import.meta.env.DEV) console.error(erro)
  abertura.falhou()
})
