import { IsObject, IsArray, IsOptional } from 'class-validator';

export class AtualizarSetupDto {
  @IsOptional()
  @IsObject()
  cpu?: any;

  @IsOptional()
  @IsObject()
  placaMae?: any;

  @IsOptional()
  @IsObject()
  memoriaRam?: any;

  @IsOptional()
  @IsObject()
  video?: any;

  @IsOptional()
  @IsArray()
  armazenamento?: any[];

  @IsOptional()
  @IsArray()
  perifericos?: any[];

  @IsOptional()
  @IsArray()
  outrosDispositivos?: any[];
}
