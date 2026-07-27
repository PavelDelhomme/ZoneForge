import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: ConfigService) {}

  private getTransport(): Transporter | null {
    const user = this.config.get<string>('EMAIL_ACCOUNT_USERNAME');
    const pass = this.config.get<string>('EMAIL_ACCOUNT_PASSWORD');
    const host = this.config.get<string>('EMAIL_SMTP_HOST');
    if (!user || !pass || !host) return null;

    if (!this.transporter) {
      this.transporter = createTransport({
        host,
        port: Number(this.config.get('EMAIL_SMTP_PORT') ?? 465),
        secure: (this.config.get('EMAIL_SMTP_SECURE') ?? 'true') === 'true',
        auth: { user, pass },
      });
    }
    return this.transporter;
  }

  async send(input: { to?: string; subject: string; text: string; html?: string }) {
    const transport = this.getTransport();
    if (!transport) {
      this.logger.warn('SMTP non configuré — email ignoré');
      return { skipped: true };
    }
    const fromUser = this.config.get<string>('EMAIL_ACCOUNT_USERNAME')!;
    const fromName = this.config.get<string>('EMAIL_FROM_NAME') ?? 'ZoneForge';
    const to = input.to ?? this.config.get<string>('EMAIL_ACCOUNT_RECEIVER');
    if (!to) throw new Error('EMAIL_ACCOUNT_RECEIVER manquant');

    const info = await transport.sendMail({
      from: `"${fromName}" <${fromUser}>`,
      to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
    this.logger.log(`Email envoyé ${info.messageId} -> ${to}`);
    return { skipped: false, messageId: info.messageId };
  }
}
