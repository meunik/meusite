import { IsObject, IsArray, IsOptional, IsString } from 'class-validator';

export class AtualizarCurriculoDto {
  @IsOptional()
  @IsString()
  readme?: string;

  @IsOptional()
  @IsObject()
  informacoesPessoais?: any;

  @IsOptional()
  @IsArray()
  links?: any[];

  @IsOptional()
  @IsArray()
  habilidades?: any[];

  @IsOptional()
  @IsArray()
  experiencia?: any[];

  @IsOptional()
  @IsArray()
  formacao?: any[];

  @IsOptional()
  @IsArray()
  projetos?: any[];

  @IsOptional()
  @IsArray()
  idiomas?: any[];

  @IsOptional()
  @IsObject()
  configuracoes?: any;
}
