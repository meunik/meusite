// A parte do deploy que roda no servidor: conferir a porta e trocar o container, com volta automática se o novo não responder.
// `rodar(comando)` executa no shell do servidor e devolve { code, stdout, stderr }, como o execCommand do node-ssh.

/** O container da segunda versão do site, que ocupava a mesma porta. Só é parado, nunca apagado. */
const CONTAINER_DA_V2 = 'vscode2-app'
const SEGUNDOS_DE_ESPERA = 20

/** Tira do docker-compose.yml a imagem, o nome do container, as portas e o volume, se houver. */
export function lerCompose(texto) {
  const imagem = /^\s*image:\s*["']?([\w./-]+:[\w.-]+)["']?\s*$/m.exec(texto)?.[1]
  const nome = /^\s*container_name:\s*["']?([\w.-]+)["']?\s*$/m.exec(texto)?.[1]
  const portas = /^\s*-\s*["']?(\d+):(\d+)["']?\s*$/m.exec(texto)
  const volume = /^\s*-\s*["']?([\w.-]+:\/[\w./-]+)["']?\s*$/m.exec(texto)?.[1]
  if (!imagem || !nome || !portas) {
    throw new Error('O docker-compose.yml precisa ter image (com tag), container_name e uma porta no formato "9001:80".')
  }
  return { imagem, nome, porta: Number(portas[1]), portaInterna: Number(portas[2]), volume }
}

async function exigir(rodar, comando) {
  const { code, stdout, stderr } = await rodar(comando)
  if (code !== 0) throw new Error(stderr.trim() || `falhou no servidor: ${comando}`)
  return stdout.trim()
}

/** Quem está na porta agora. Se for um container de outro projeto, para antes de mexer em qualquer coisa. */
export async function conferirPorta(rodar, { nome, porta }) {
  const saida = await exigir(rodar, `docker ps --filter publish=${porta} --format '{{.Names}}'`)
  const ocupantes = saida.split('\n').filter(Boolean)
  const estranho = ocupantes.find((ocupante) => ocupante !== nome && ocupante !== CONTAINER_DA_V2)
  if (estranho) throw new Error(`a porta ${porta} do servidor está com o container "${estranho}", que não é deste site.`)
  return ocupantes
}

async function esperarResposta(rodar, { porta }) {
  const tentativa = `curl -fs -o /dev/null --max-time 2 http://127.0.0.1:${porta}/ && exit 0; sleep 1`
  const { code } = await rodar(`for i in $(seq ${SEGUNDOS_DE_ESPERA}); do ${tentativa}; done; exit 1`)
  if (code !== 0) throw new Error(`o container novo não respondeu na porta ${porta}.`)
}

/** Põe a imagem nova no ar e devolve o comando que volta à versão anterior (vazio se não havia nenhuma). */
export async function trocarContainer(rodar, alvo, pacote) {
  const { imagem, nome, porta, portaInterna, volume } = alvo
  const comVolume = volume ? ` -v ${volume}` : ''
  const anterior = `${nome}-anterior`
  await exigir(rodar, `docker load -i ${pacote}`)

  const noAr = await conferirPorta(rodar, alvo)
  const existe = (await rodar(`docker container inspect ${nome}`)).code === 0
  const imagemVelha = (await rodar(`docker container inspect -f '{{.Image}}' ${anterior}`)).stdout.trim()

  if (noAr.length) await exigir(rodar, `docker stop ${noAr.join(' ')}`)
  if (existe) {
    await rodar(`docker rm -f ${anterior}`)
    await exigir(rodar, `docker rename ${nome} ${anterior}`)
  }

  try {
    await exigir(rodar, `docker run -d --name ${nome} -p ${porta}:${portaInterna}${comVolume} --restart unless-stopped ${imagem}`)
    await esperarResposta(rodar, alvo)
  } catch (erro) {
    await rodar(`docker rm -f ${nome}`)
    if (existe) await rodar(`docker rename ${anterior} ${nome}`)
    if (noAr.length) await exigir(rodar, `docker start ${noAr.join(' ')}`)
    throw new Error(`${erro.message}${noAr.length ? ' A versão anterior voltou ao ar.' : ''}`)
  }

  // Sem -f: o Docker recusa apagar uma imagem que ainda está em uso.
  if (existe && imagemVelha) await rodar(`docker rmi ${imagemVelha}`)
  if (noAr.includes(CONTAINER_DA_V2)) return `docker stop ${nome} && docker start ${CONTAINER_DA_V2}`
  return existe ? `docker rm -f ${nome} && docker rename ${anterior} ${nome} && docker start ${nome}` : ''
}
