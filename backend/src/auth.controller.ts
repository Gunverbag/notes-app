import { BadRequestException, Body, Controller, Post, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import * as bcrypt from 'bcryptjs';
import { createToken } from './auth';
import { DbService } from './db.service';

@Controller('auth')
export class AuthController {
  constructor(private db: DbService) { }

  @Post('register')
  async register(@Body() body: { username: string; password: string }) {
    if (!body.username || !body.password) {
      throw new BadRequestException('Completează utilizatorul și parola');
    }
    if (body.password.length < 12) {
      throw new BadRequestException(
        'Parola trebuie să conțină cel puțin 12 caractere',
      );
    }
    const hashedPassword = await bcrypt.hash(body.password, 10);
    try {
      const result = await this.db.query(
        'INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id, username',
        [body.username, hashedPassword],
      );
      const user = result.rows[0];
      return { token: createToken(user), username: user.username };
    } catch {
      throw new BadRequestException('Utilizatorul există deja');
    }
  }

  @Post('login')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 3, ttl: 300000 } })
  async login(@Body() body: { username: string; password: string }) {
    const result = await this.db.query(
      'SELECT id, username, password FROM users WHERE username = $1',
      [body.username],
    );

    if (result.rows.length === 0) {
      throw new UnauthorizedException('Utilizator sau parolă greșită');
    }

    const user = result.rows[0];

    const passwordMatches = await bcrypt.compare(
      body.password,
      user.password,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Utilizator sau parolă greșită');
    }

    return { token: createToken(user), username: user.username };
  }
}