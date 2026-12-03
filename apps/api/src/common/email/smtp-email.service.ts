import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { EmailService } from './email-service.interface';

/**
 * Gửi email qua SMTP; cấu hình SMTP_* trong env. Chưa cấu hình SMTP_HOST
 * (dev local) thì chỉ log nội dung email ra console thay vì gửi — luồng
 * nghiệp vụ không bao giờ chặn vì lỗi email.
 */
@Injectable()
export class SmtpEmailService implements EmailService {
  private readonly logger = new Logger(SmtpEmailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(private configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST') || '';
    const port = Number(this.configService.get<string>('SMTP_PORT')) || 587;
    const user = this.configService.get<string>('SMTP_USER') || '';
    const pass = this.configService.get<string>('SMTP_PASS') || '';
    this.from = this.configService.get<string>('SMTP_FROM') || 'noreply@educonnect.local';

    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: user ? { user, pass } : undefined,
      });
    } else {
      this.transporter = null;
      this.logger.warn('SMTP_HOST not configured — emails will only be logged, not sent');
    }
  }

  async sendMail(to: string, subject: string, body: string): Promise<void> {
    if (!this.transporter) {
      this.logger.log(`[EMAIL-DEV] To: ${to} | Subject: ${subject}\n${body}`);
      return;
    }

    try {
      await this.transporter.sendMail({ from: this.from, to, subject, html: body });
      this.logger.log(`Email sent to ${to}: ${subject}`);
    } catch (err) {
      // Lỗi SMTP không được làm hỏng luồng tạo user/reset mật khẩu.
      this.logger.error(`Failed to send email to ${to}: ${(err as Error).message}`);
    }
  }
}
