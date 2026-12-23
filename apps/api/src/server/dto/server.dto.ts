import { IsString, IsNotEmpty, IsOptional, IsNumber, IsBoolean } from 'class-validator';

export class CriarServerDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  hostname: string;

  @IsString()
  @IsNotEmpty()
  nome: string;

  @IsString()
  @IsNotEmpty()
  url: string;

  @IsString()
  @IsOptional()
  icone?: string;

  @IsString()
  @IsOptional()
  corFundo?: string;

  @IsNumber()
  @IsOptional()
  posicao?: number;

  @IsBoolean()
  @IsOptional()
  novo?: boolean;

  @IsBoolean()
  @IsOptional()
  personalizado?: boolean;
}

export class AtualizarServerDto {
  @IsString()
  @IsOptional()
  hostname?: string;

  @IsString()
  @IsOptional()
  nome?: string;

  @IsString()
  @IsOptional()
  url?: string;

  @IsString()
  @IsOptional()
  icone?: string;

  @IsString()
  @IsOptional()
  corFundo?: string;

  @IsNumber()
  @IsOptional()
  posicao?: number;

  @IsBoolean()
  @IsOptional()
  novo?: boolean;

  @IsBoolean()
  @IsOptional()
  personalizado?: boolean;
}
