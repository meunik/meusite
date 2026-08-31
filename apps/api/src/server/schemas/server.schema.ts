import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Server extends Document {
  @Prop({ required: true, unique: true })
  id: string;

  @Prop({ required: true })
  hostname: string;

  @Prop({ required: true })
  nome: string;

  @Prop({ required: true })
  url: string;

  @Prop()
  icone: string;

  @Prop()
  corFundo: string;

  @Prop({ default: 0 })
  posicao: number;

  @Prop({ default: false })
  novo: boolean;

  @Prop({ default: false })
  personalizado: boolean;
}

export const ServerSchema = SchemaFactory.createForClass(Server);
