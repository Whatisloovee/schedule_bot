import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DutyService } from './bot/duty.service';
import { InjectBot } from 'nestjs-telegraf';
import { Telegraf } from 'telegraf';
import { Context } from 'telegraf';

@Injectable()
export class AppService {
  constructor(
    private readonly dutyService: DutyService,
    @InjectBot() private readonly bot: Telegraf<Context>,
  ) {}

  @Cron('0 25 20 * * *')  // Каждый день в 9:00 утра (измените по нужде)
  async handleCron() {
    await this.dutyService.sendDailyReminders(this.bot);
  }
}