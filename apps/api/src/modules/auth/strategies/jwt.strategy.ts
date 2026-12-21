import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { AuthUser } from '../../../common/decorators/current-user.decorator';
import { User } from '../../users/entities/user.entity';

interface JwtPayload {
  sub: string;
  email: string | null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('jwt.accessSecret'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.usersRepo.findOne({
      where: { id: payload.sub, isActive: true },
      relations: {
        userRoles: {
          role: {
            rolePermissions: {
              permission: true,
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found or inactive');
    }

    const roles = user.userRoles?.map((ur) => ur.role.code) ?? [];
    const permissions = Array.from(
      new Set(
        user.userRoles?.flatMap(
          (ur) =>
            ur.role.rolePermissions?.map((rp) => rp.permission.code) ?? [],
        ) ?? [],
      ),
    );

    return {
      id: user.id,
      email: user.email,
      roles,
      permissions,
    };
  }
}
