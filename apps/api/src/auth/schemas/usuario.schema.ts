import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as bcrypt from 'bcrypt';

@Schema({ timestamps: true })
export class Usuario extends Document {
  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  senha: string;

  @Prop({ required: true })
  nome: string;

  @Prop({ default: false })
  admin: boolean;

  @Prop({ default: true })
  ativo: boolean;

  async compararSenha(senhaFornecida: string): Promise<boolean> {
    return bcrypt.compare(senhaFornecida, this.senha);
  }
}

export const UsuarioSchema = SchemaFactory.createForClass(Usuario);

UsuarioSchema.pre('save', async function (next) {
  if (!this.isModified('senha')) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.senha = await bcrypt.hash(this.senha, salt);
  next();
});

UsuarioSchema.methods.compararSenha = async function (senhaFornecida: string): Promise<boolean> {
  return bcrypt.compare(senhaFornecida, this.senha);
};
