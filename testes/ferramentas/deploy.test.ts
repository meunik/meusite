import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
// @ts-expect-error a ferramenta é JavaScript puro, sem tipos
import { conferirPorta, lerCompose, trocarContainer } from '../../ferramentas/deploy/container.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const ALVO = { imagem: 'meusite:3.0.0', nome: 'meusite', porta: 9001, portaInterna: 80, volume: 'meusite-dados:/dados' }

/** Um servidor de mentira: guarda os comandos e responde pelo começo de cada um. */
function servidor(respostas: Record<string, { code?: number; stdout?: string; stderr?: string }>) {
  const comandos: string[] = []
  const rodar = async (comando: string) => {
    comandos.push(comando)
    const chave = Object.keys(respostas).find((inicio) => comando.startsWith(inicio))
    return { code: 0, stdout: '', stderr: '', ...(chave ? respostas[chave] : {}) }
  }
  return { comandos, rodar }
}

const SEM_CONTAINER = { 'docker container inspect': { code: 1 } }

describe('deploy', () => {
  it('lê imagem, nome e portas do docker-compose.yml do projeto, com a versão do package.json', () => {
    const { version } = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8'))
    expect(lerCompose(fs.readFileSync(path.join(RAIZ, 'docker-compose.yml'), 'utf8'))).toEqual({ ...ALVO, imagem: `meusite:${version}` })
  })

  it('recusa um docker-compose.yml sem porta', () => {
    expect(() => lerCompose('image: a:1\ncontainer_name: a')).toThrow(/docker-compose/)
  })

  it('para antes de mexer quando a porta é de outro projeto', async () => {
    const { comandos, rodar } = servidor({ 'docker ps': { stdout: 'outro-site\n' } })
    await expect(conferirPorta(rodar, ALVO)).rejects.toThrow(/outro-site/)
    expect(comandos).toHaveLength(1)
  })

  it('para a v2 sem apagar e devolve o comando para voltar a ela', async () => {
    const { comandos, rodar } = servidor({ 'docker ps': { stdout: 'vscode2-app\n' }, ...SEM_CONTAINER })
    expect(await trocarContainer(rodar, ALVO, '/tmp/x.tar')).toBe('docker stop meusite && docker start vscode2-app')
    expect(comandos).toContain('docker stop vscode2-app')
    expect(comandos).toContain('docker run -d --name meusite -p 9001:80 -v meusite-dados:/dados --restart unless-stopped meusite:3.0.0')
    expect(comandos.filter((comando) => /docker (rm|rmi|rename)\b/.test(comando))).toEqual([])
  })

  it('devolve o que estava no ar quando o container novo não responde', async () => {
    const { comandos, rodar } = servidor({ 'docker ps': { stdout: 'vscode2-app\n' }, ...SEM_CONTAINER, 'for i in': { code: 1 } })
    await expect(trocarContainer(rodar, ALVO, '/tmp/x.tar')).rejects.toThrow(/voltou ao ar/)
    expect(comandos.slice(-2)).toEqual(['docker rm -f meusite', 'docker start vscode2-app'])
  })
})
