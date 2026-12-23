/**
 * Reseta a senha de um usuário existente (recuperação operacional).
 * Uso: node scripts/resetar-senha-admin.js [email] [novaSenha]
 * Sem argumentos, usa SEED_ADMIN_EMAIL / SEED_ADMIN_SENHA do .env.
 * Lê MONGODB_URI do .env (não guarda credencial no código).
 */
require('dotenv/config');
const { MongoClient } = require('mongodb');
const bcrypt = require('bcrypt');

const MONGODB_URI = process.env.MONGODB_URI;
const email = process.argv[2] || process.env.SEED_ADMIN_EMAIL;
const novaSenha = process.argv[3] || process.env.SEED_ADMIN_SENHA;

if (!MONGODB_URI) {
  console.error('Defina MONGODB_URI no .env');
  process.exit(1);
}
if (!email || !novaSenha) {
  console.error(
    'Informe email e senha (argumentos) ou defina SEED_ADMIN_EMAIL / SEED_ADMIN_SENHA no .env',
  );
  process.exit(1);
}

async function resetarSenha() {
  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();
    const db = client.db();

    console.log('\nRESETANDO SENHA');
    console.log('='.repeat(70));

    const senhaHash = await bcrypt.hash(novaSenha, 10);

    const result = await db.collection('usuarios').updateOne(
      { email },
      { $set: { senha: senhaHash, updatedAt: new Date() } },
    );

    if (result.matchedCount > 0) {
      console.log(`Senha de ${email} resetada com sucesso.`);
    } else {
      console.log(`Nenhum usuário encontrado com email ${email}.`);
    }
  } finally {
    await client.close();
  }
}

resetarSenha()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro:', err);
    process.exit(1);
  });
