import { Module } from '@nestjs/common';
import { BotUpdate } from './bot.update';
import { DutyService } from './duty.service';
import { ConfigModule } from '@nestjs/config'; // Добавляем ConfigModule

@Module({
  imports: [ConfigModule], // Импортируем для доступа к .env
  providers: [BotUpdate, DutyService],
  exports: [DutyService],
})
export class BotModule {}