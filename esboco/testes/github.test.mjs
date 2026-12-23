/* github.test.mjs: a lista guardada de repositórios só vale quando confere por inteiro (T-002, achado C-03).
   Uso: node esboco/testes/github.test.mjs */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const ler = (nome) => fs.readFileSync(path.resolve(aqui, `../js/${nome}.js`), 'utf8');

let falhas = 0;
let total = 0;
async function caso(nome, verificar) {
  total++;
  try {
    await verificar();
    console.log(`ok ${nome}`);
  } catch (erro) {
    falhas++;
    console.log(`FALHOU ${nome}\n  ${erro.message}`);
  }
}

const CHAVE = 'esboco.github';
const DA_API = [{ name: 'verdadeiro', html_url: 'https://github.com/meunik/verdadeiro', language: 'Vue', stargazers_count: 1, forks_count: 0, updated_at: '2026-01-02T03:04:05Z' }];

/* Uma visita nova: página com window.name e localStorage dados; localStorage null = bloqueado pelo navegador. */
function visita({ nome = '', guardado = {}, rede = true } = {}) {
  const pagina = { name: nome, location: { search: '' }, console, setTimeout, clearTimeout, URLSearchParams, AbortController, pedidos: 0 };
  pagina.window = pagina;
  const dados = new Map(Object.entries(guardado || {}));
  Object.defineProperty(pagina, 'localStorage', {
    get() {
      if (!guardado) throw new Error('bloqueado');
      return { getItem: (k) => (dados.has(k) ? dados.get(k) : null), setItem: (k, v) => dados.set(k, v), removeItem: (k) => dados.delete(k) };
    }
  });
  pagina.fetch = async () => {
    pagina.pedidos++;
    if (!rede) throw new Error('sem rede');
    return { ok: true, json: async () => DA_API };
  };
  /* Como o Util.armazenar: sem a chave no localStorage, lê window.name. O github.js não pode cair nele. */
  pagina.Util = {
    armazenar: {
      ler(chave, padrao) {
        let json = null;
        try { json = pagina.localStorage.getItem(`esboco.${chave}`); } catch { /* bloqueado */ }
        try { return JSON.parse(json ?? JSON.parse(pagina.name)[`esboco.${chave}`]); } catch { return padrao; }
      },
      gravar(chave, valor) {
        const json = JSON.stringify(valor);
        try { pagina.localStorage.setItem(`esboco.${chave}`, json); } catch { pagina.name = JSON.stringify({ [`esboco.${chave}`]: json }); }
      }
    }
  };
  vm.createContext(pagina);
  for (const arquivo of ['dados', 'github']) vm.runInContext(ler(arquivo), pagina, { filename: `${arquivo}.js` });
  return { pagina, dados, buscar: async () => JSON.parse(JSON.stringify(await pagina.GitHub.buscarRepositorios())) };
}

const bom = (extra) => ({
  nome: 'guardado', descricao: 'um texto', linguagem: 'PHP', extensao: 'php', nomeArquivo: 'guardado.php', url: 'https://github.com/meunik/guardado',
  estrelas: 2, forks: 0, atualizadoEm: '2026-01-02T03:04:05Z', arquivado: false, fork: false, ...extra
});
const guarda = (itens, em = Date.now()) => JSON.stringify({ em, itens });
const nomes = (estado) => estado.itens.map((r) => r.nome);

await caso('guarda boa é usada, sem ir à rede', async () => {
  const v = visita({ guardado: { [CHAVE]: guarda([bom()]) } });
  assert.deepEqual(nomes(await v.buscar()), ['guardado']);
  assert.equal(v.pagina.pedidos, 0);
});
await caso('o que a busca grava é aceito na visita seguinte', async () => {
  const primeira = visita();
  assert.deepEqual(nomes(await primeira.buscar()), ['verdadeiro']);
  const segunda = visita({ guardado: Object.fromEntries(primeira.dados) });
  assert.deepEqual(nomes(await segunda.buscar()), ['verdadeiro']);
  assert.equal(segunda.pagina.pedidos, 0);
});
await caso('window.name plantado por outra página é ignorado', async () => {
  const nome = JSON.stringify({ [CHAVE]: guarda([bom({ nome: 'falso', nomeArquivo: 'falso.php', url: 'https://example.com/falso' })]) });
  const valida = JSON.stringify({ [CHAVE]: guarda([bom()]) });
  for (const plantado of [nome, valida]) {
    for (const guardado of [{}, null]) {
      const v = visita({ nome: plantado, guardado });
      assert.deepEqual(nomes(await v.buscar()), ['verdadeiro']);
      assert.equal(v.pagina.name, plantado, 'não escreve em window.name');
    }
    const semRede = await visita({ nome: plantado, rede: false }).buscar();
    assert.equal(semRede.estado, 'erro');
    assert.deepEqual(semRede.itens, []);
  }
});
await caso('sem localStorage, a lista vale na memória da visita e não vai para window.name', async () => {
  const v = visita({ guardado: null });
  await v.buscar();
  await v.buscar();
  assert.equal(v.pagina.pedidos, 1);
  assert.equal(v.pagina.name, '');
});

const ADULTERADAS = {
  'link externo': bom({ url: 'https://example.com/guardado' }), 'outro usuário': bom({ url: 'https://github.com/outro/guardado' }),
  'domínio parecido': bom({ url: 'https://github.com.example.com/meunik/guardado' }), 'usuário no endereço': bom({ url: 'https://github.com@example.com/meunik/guardado' }),
  'javascript:': bom({ url: 'javascript:alert(1)' }), 'http sem s': bom({ url: 'http://github.com/meunik/guardado' }), 'endereço de outro repositório': bom({ url: 'https://github.com/meunik/outro' }),
  'sobe de pasta': bom({ nome: '..', nomeArquivo: '...php', url: 'https://github.com/meunik/..' }), 'nome com marcação': bom({ nome: 'a](https://example.com)', nomeArquivo: 'a](https://example.com).php', url: 'https://github.com/meunik/a](https://example.com)' }),
  'nome que não é texto': bom({ nome: { a: 1 } }), 'nome enorme': bom({ nome: 'a'.repeat(101), nomeArquivo: `${'a'.repeat(101)}.php`, url: `https://github.com/meunik/${'a'.repeat(101)}` }),
  'descrição enorme': bom({ descricao: 'a'.repeat(2001) }), 'descrição que não é texto': bom({ descricao: ['x'] }), 'linguagem que não é texto': bom({ linguagem: 7 }),
  'extensão trocada': bom({ extensao: 'exe', nomeArquivo: 'guardado.exe' }), 'nome de arquivo trocado': bom({ nomeArquivo: 'outro.php' }),
  'estrelas em texto': bom({ estrelas: '9999' }), 'estrelas negativas': bom({ estrelas: -1 }), 'data inválida': bom({ atualizadoEm: 'ontem' }), 'fork em texto': bom({ fork: 'sim' }),
  'campo a mais': bom({ pagina: 'https://example.com' }), 'campo a menos': bom({ forks: undefined }), 'item nulo': null, 'item texto': 'guardado', 'item lista': []
};
for (const [motivo, ruim] of Object.entries(ADULTERADAS)) {
  await caso(`guarda adulterada cai inteira: ${motivo}`, async () => {
    const v = visita({ guardado: { [CHAVE]: guarda([bom(), ruim]) } });
    assert.deepEqual(nomes(await v.buscar()), ['verdadeiro']);
    assert.equal(v.pagina.pedidos, 1);
    assert.ok(!v.dados.get(CHAVE).includes('"guardado"'), 'a guarda ruim foi substituída');
  });
}
for (const [motivo, json] of Object.entries({
  'texto que não é JSON': '{', 'null': 'null', 'lista solta': '[]', 'sem data': JSON.stringify({ itens: [bom()] }), 'data em texto': guarda([bom()], String(Date.now())),
  'vencida': guarda([bom()], Date.now() - 11 * 60 * 1000), 'do futuro': guarda([bom()], Date.now() + 60000), 'itens que não são lista': JSON.stringify({ em: Date.now(), itens: { length: 1 } }),
  'itens demais': guarda(Array.from({ length: 101 }, () => bom())), 'texto enorme': `${' '.repeat(500001)}${guarda([bom()])}`
})) {
  await caso(`guarda sem forma válida: ${motivo}`, async () => {
    const v = visita({ guardado: { [CHAVE]: json } });
    assert.deepEqual(nomes(await v.buscar()), ['verdadeiro']);
  });
}

console.log(`\n${total - falhas} de ${total} passaram`);
process.exitCode = falhas ? 1 : 0;
