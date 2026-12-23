import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

class Componente {
  @Prop()
  nome: string;

  @Prop()
  icone: string;

  @Prop()
  cor: string;
}

class Socket {
  @Prop()
  socket: string;
}

class Monitor {
  @Prop()
  nome: string;

  @Prop()
  tamanho: string;

  @Prop()
  tipo: string;

  @Prop()
  taxa: string;

  @Prop()
  resolucao: string;

  @Prop()
  icone: string;
}

class Video {
  @Prop({ type: Object })
  gpu: Componente;

  @Prop({ type: [Object] })
  monitores: Monitor[];
}

class Armazenamento {
  @Prop()
  tipo: string;

  @Prop()
  capacidade: string;

  @Prop()
  modelo: string;

  @Prop()
  icone: string;
}

class Periferico {
  @Prop()
  nome: string;

  @Prop()
  categoria: string;

  @Prop()
  cor: string;

  @Prop()
  detalhes: string;

  @Prop()
  icone: string;
}

class OutroDispositivo {
  @Prop()
  nome: string;

  @Prop()
  tipo: string;

  @Prop()
  detalhes: string;

  @Prop()
  icone: string;
}

@Schema({ timestamps: true })
export class Setup extends Document {
  @Prop({ type: Object })
  cpu: Componente;

  @Prop({ type: Object })
  placaMae: Componente & Socket;

  @Prop({ type: Object })
  memoriaRam: {
    quantidade: string;
    detalhes: string;
    icone: string;
    cor: string;
  };

  @Prop({ type: Object })
  video: Video;

  @Prop({ type: [Object] })
  armazenamento: Armazenamento[];

  @Prop({ type: [Object] })
  perifericos: Periferico[];

  @Prop({ type: [Object] })
  outrosDispositivos: OutroDispositivo[];
}

export const SetupSchema = SchemaFactory.createForClass(Setup);
