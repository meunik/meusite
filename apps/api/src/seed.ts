/**
 * Seed do administrador inicial.
 *
 * Cria (ou promove) o primeiro usuário com `admin: true` a partir das variáveis
 * de ambiente `SEED_ADMIN_EMAIL`, `SEED_ADMIN_SENHA` e `SEED_ADMIN_NOME`.
 *
 * É necessário porque `POST /api/auth/registrar` passou a exigir um admin já
 * autenticado (AdminGuard + checagem no AuthService), então num banco vazio
 * não há como criar o primeiro usuário pela API.
 *
 * Uso: `npm run seed`
 * Idempotente: rodar duas vezes não duplica nem quebra.
 */
import { config } from 'dotenv';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AppModule } from './app.module';
import { Usuario } from './auth/schemas/usuario.schema';

async function seed() {
  // mesma precedência do ConfigModule (app.module.ts): .env.local antes de .env
  config({ path: '.env.local' });
  config({ path: '.env' });

  const email = process.env.SEED_ADMIN_EMAIL?.trim();
  const senha = process.env.SEED_ADMIN_SENHA;
  const nome = process.env.SEED_ADMIN_NOME?.trim() || 'Administrador';

  if (!email || !senha) {
    console.error(
      'Defina SEED_ADMIN_EMAIL e SEED_ADMIN_SENHA no .env antes de rodar o seed.',
    );
    process.exit(1);
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const usuarioModel = app.get<Model<Usuario>>(getModelToken(Usuario.name));

    const existente = await usuarioModel.findOne({ email });

    if (existente) {
      const ajustes: string[] = [];
      if (!existente.admin) {
        existente.admin = true;
        ajustes.push('admin: true');
      }
      if (!existente.ativo) {
        existente.ativo = true;
        ajustes.push('ativo: true');
      }

      if (ajustes.length > 0) {
        await existente.save();
        console.log(
          `Usuário ${email} já existia — ajustado (${ajustes.join(', ')}).`,
        );
      } else {
        console.log(`Admin ${email} já existe e está OK. Nada a fazer.`);
      }
      return;
    }

    // O hook pre('save') do UsuarioSchema hasheia a senha (bcrypt custo 10).
    const usuario = new usuarioModel({
      email,
      senha,
      nome,
      admin: true,
      ativo: true,
    });
    await usuario.save();

    console.log(`Admin inicial criado: ${email} (nome: "${nome}").`);
  } finally {
    await app.close();
  }
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro no seed:', err);
    process.exit(1);
  });
