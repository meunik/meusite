/**
 * Runner não-interativo dos smoke tests de integração.
 *
 * Requer a API DE PÉ (padrão localhost:9101) e um admin criado (npm run seed).
 * Uso: node smoke/run-all.js   (ou: npm run smoke  /  npm test)
 * Exit code 0 se tudo passou, 1 se alguma verificação falhou.
 *
 * Para explorar testes individualmente de forma interativa: node smoke/menu.js
 */
const suites = {
  auth: require('./auth.test'),
  curriculo: require('./curriculo.test'),
  server: require('./server.test'),
  setup: require('./setup.test'),
};

(async () => {
  const totais = { total: 0, sucesso: 0, falha: 0 };

  for (const [nome, suite] of Object.entries(suites)) {
    console.log(`\n===== SUÍTE: ${nome} =====`);
    try {
      const r = (await suite.executarTodosOsTestes()) || {};
      totais.total += r.total || 0;
      totais.sucesso += r.sucesso || 0;
      totais.falha += r.falha || 0;
    } catch (err) {
      console.error(`Suíte "${nome}" lançou erro:`, err.message);
      totais.falha += 1;
    }
  }

  console.log('\n========================================');
  console.log(`TOTAL: ${totais.total} | sucesso: ${totais.sucesso} | falha: ${totais.falha}`);
  console.log('========================================');

  process.exit(totais.falha > 0 ? 1 : 0);
})();
