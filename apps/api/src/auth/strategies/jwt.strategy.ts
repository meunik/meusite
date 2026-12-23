import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Usuario } from '../schemas/usuario.schema';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    @InjectModel(Usuario.name) private usuarioModel: Model<Usuario>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  async validate(payload: any) {
    if (!Types.ObjectId.isValid(payload.sub)) {
      throw new UnauthorizedException('Usuário não autorizado');
    }
    
    const usuario = await this.usuarioModel.findById(new Types.ObjectId(payload.sub)).select('-senha');
    
    if (!usuario || !usuario.ativo) {
      throw new UnauthorizedException('Usuário não autorizado');
    }

    return {
      id: payload.sub,
      email: payload.email,
      nome: usuario.nome,
      admin: usuario.admin,
    };
  }
}
