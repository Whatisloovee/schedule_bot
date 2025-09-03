import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TelegrafModule } from 'nestjs-telegraf';
import { ScheduleModule } from '@nestjs/schedule';
import { BotModule } from './bot/bot.module';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot(), // Загружает .env
    TelegrafModule.forRootAsync({
      useFactory: () => {
        const token = process.env.TELEGRAM_BOT_TOKEN;
        if (!token) {
          throw new Error('TELEGRAM_BOT_TOKEN is not defined in .env file');
        }
        return {
          token, // Оставляем только token, polling работает по умолчанию
        };
      },
    }),
    ScheduleModule.forRoot(), // Включает планировщик
    BotModule, // Модуль с логикой бота
  ],
  providers: [AppService],
})
export class AppModule {}