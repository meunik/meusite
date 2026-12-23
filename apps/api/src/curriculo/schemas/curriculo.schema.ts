import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

class Link {
  @Prop()
  tipo: string;

  @Prop()
  titulo: string;

  @Prop()
  url: string;

  @Prop()
  icone: string;
}

class Habilidade {
  @Prop()
  nome: string;

  @Prop()
  icone: string;
}

class CategoriaHabilidade {
  @Prop()
  categoria: string;

  @Prop({ type: [Object] })
  itens: Habilidade[];
}

class Experiencia {
  @Prop()
  cargo: string;

  @Prop()
  empresa: string;

  @Prop()
  periodo: string;

  @Prop()
  descricao: string;

  @Prop({ type: [String] })
  realizacoes: string[];

  @Prop({ type: [String] })
  stacks: string[];
}

class Formacao {
  @Prop()
  curso: string;

  @Prop()
  instituicao: string;

  @Prop()
  periodo: string;

  @Prop()
  status: string;
}

class Projeto {
  @Prop()
  nome: string;

  @Prop()
  descricao: string;

  @Prop({ type: [String] })
  tecnologias: string[];

  @Prop()
  url: string;
}

class Idioma {
  @Prop()
  idioma: string;

  @Prop()
  nivel: string;
}

class InformacoesPessoais {
  @Prop()
  nome: string;

  @Prop()
  sobreNome: string;

  @Prop()
  arroba: string;

  @Prop()
  cargo: string;

  @Prop()
  email: string;

  @Prop()
  foto: string;

  @Prop()
  resumo: string;
}

class Configuracoes {
  @Prop()
  atualizacao: string;

  @Prop()
  mostrarFoto: boolean;

  @Prop()
  mostrarNivelHabilidades: boolean;
}

@Schema({ timestamps: true })
export class Curriculo extends Document {
  @Prop({ type: String, default: '' })
  readme: string;

  @Prop({ type: Object })
  informacoesPessoais: InformacoesPessoais;

  @Prop({ type: [Object] })
  links: Link[];

  @Prop({ type: [Object] })
  habilidades: CategoriaHabilidade[];

  @Prop({ type: [Object] })
  experiencia: Experiencia[];

  @Prop({ type: [Object] })
  formacao: Formacao[];

  @Prop({ type: [Object] })
  projetos: Projeto[];

  @Prop({ type: [Object] })
  idiomas: Idioma[];

  @Prop({ type: Object })
  configuracoes: Configuracoes;
}

export const CurriculoSchema = SchemaFactory.createForClass(Curriculo);
