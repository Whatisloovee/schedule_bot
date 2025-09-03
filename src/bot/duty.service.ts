import { Injectable } from '@nestjs/common';
import { Telegraf } from 'telegraf';
import * as XLSX from 'xlsx';
import * as docxTables from 'docx-tables';
import axios from 'axios';
import * as fs from 'fs/promises';
import * as path from 'path';

interface Duty {
  block: string;
  fio: string;
  date: string;  // Формат '09.09'
}

@Injectable()
export class DutyService {
  private duties: Duty[] = [];  // Хранилище данных (in-memory для простоты)
  private chatId: number | null = null;  // ID группы для отправки

  setChatId(chatId: number) {
    this.chatId = chatId;
  }

  async parseAndStoreFile(fileId: string, fileName: string, bot: Telegraf<any>) {
    // Получаем URL файла из Telegram
    const fileLink = await bot.telegram.getFileLink(fileId);
    
    // Скачиваем файл
    const response = await axios.get(fileLink.toString(), { responseType: 'arraybuffer' });
    const buffer = Buffer.from(response.data);
    const tempPath = path.join(__dirname, 'temp_file');
    await fs.writeFile(tempPath, buffer);

    // Парсим в зависимости от расширения
    let data: Duty[] = [];
    if (fileName.endsWith('.xlsx')) {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      
      // Предполагаем, что первая строка — заголовки, ищем столбцы 'Блок', 'ФИО', 'Дата'
      const headers = rows[0];
      console.log(rows);
      const blockIdx = headers.indexOf('Блок');
      const fioIdx = headers.indexOf('ФИО');
      const dateIdx = headers.indexOf('Дата');
      
      if (blockIdx === -1 || fioIdx === -1 || dateIdx === -1) {
        throw new Error('Не найдены нужные столбцы');
      }
      
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        data.push({
          block: row[blockIdx]?.toString() || '',
          fio: row[fioIdx]?.toString() || '',
          date: this.formatDate(row[dateIdx]),  // Приводим к 'DD.MM'
        });
      }
    } else {
      throw new Error('Неподдерживаемый формат файла');
    }

    // Удаляем временный файл
    await fs.unlink(tempPath);

    this.duties = data;  // Сохраняем данные
    return 'Файл успешно обработан!';
  }

  private formatDate(rawDate: any): string {
    // Приводим дату к 'DD.MM'. Если это Excel-date (число), конвертируем
    if (typeof rawDate === 'number') {
      const date = XLSX.SSF.parse_date_code(rawDate);
      return `${date.d.toString().padStart(2, '0')}.${date.m.toString().padStart(2, '0')}`;
    }
    // Если строка, парсим (предполагаем формат DD.MM или DD.MM.YYYY)
    const match = rawDate?.match(/(\d{2})\.(\d{2})(?:\.\d{4})?/);
    return match ? `${match[1]}.${match[2]}` : '';
  }

  async sendDailyReminders(bot: Telegraf<any>) {
    if (!this.chatId || this.duties.length === 0) return;

    const today = new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });  // 'DD.MM'
    
    const todaysDuties = this.duties.filter(d => d.date === today);
    for (const duty of todaysDuties) {
      const message = `❗НАПОМИНАЮ❗ \nСЕГОДНЯ НА КУХНЕ ДЕЖУРИТ: \n${duty.fio}, блок ${duty.block}.`;
      await bot.telegram.sendMessage(this.chatId, message);
    }
  }
}