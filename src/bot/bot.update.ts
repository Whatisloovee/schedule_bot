import { Update, Start, On, Ctx, InjectBot } from 'nestjs-telegraf';
import { Context, Telegraf } from 'telegraf';
import { DutyService } from './duty.service';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
@Update()
export class BotUpdate {
  constructor(
    private readonly dutyService: DutyService,
    @InjectBot() private readonly bot: Telegraf<Context>,
    private readonly configService: ConfigService, // Внедряем ConfigService
  ) {}

  @Start()
  async start(@Ctx() ctx: Context) {
    await ctx.reply('Привет! Отправьте файл с именем "график" (.docx или .xlsx). Только пользователь с разрешённым ID может это сделать.');
  }

  @On('document')
  async onDocument(@Ctx() ctx: Context) {
    console.log('User ID:', ctx.from!.id);
    const document = ctx.message!['document'];
    const fileId = document.file_id;
    const fileName = document.file_name;
    const userId = ctx.from!.id;
    const allowedUserId = Number(this.configService.get<string>('ALLOWED_USER_ID'));

    // Проверка ID пользователя
    if (userId !== allowedUserId) {
      console.log(`Неавторизованный пользователь: ${userId}, ожидаемый: ${allowedUserId}`);
      await ctx.reply('Ошибка: У вас нет прав для отправки файлов.');
      return;
    }

    // Проверка имени файла
    if (!fileName.toLowerCase().startsWith('график') || !['.docx', '.xlsx'].some(ext => fileName.toLowerCase().endsWith(ext))) {
      console.log(`Недопустимое имя файла: ${fileName}`);
      await ctx.reply('Ошибка: Файл должен называться "график" и иметь расширение .docx или .xlsx (например, "график.docx").');
      return;
    }

    try {
      this.dutyService.setChatId(ctx.chat!.id); // Сохраняем chatId группы
      const reply = await this.dutyService.parseAndStoreFile(fileId, fileName, this.bot);
      console.log('Файл обработан:', fileName);
      await ctx.reply(reply);
    } catch (error) {
      console.error('Ошибка обработки файла:', error.message);
      await ctx.reply(`Ошибка: ${error.message}`);
    }
  }
}