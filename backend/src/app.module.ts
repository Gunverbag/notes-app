import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { DbService } from './db.service';
import { HealthController } from './health.controller';
import { NotesController } from './notes.controller';
import { ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 300000,
        limit: 3,
      },
    ]),
  ],
  controllers: [HealthController, AuthController, NotesController],
  providers: [DbService],
})
export class AppModule { }
