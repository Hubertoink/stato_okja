import * as nodemailer from 'nodemailer';
import { EmailService } from './email.service';

describe('invitation transport errors', () => {
  it('reports missing SMTP configuration as a specific service-unavailable error', async () => {
    const previousHost = process.env.SMTP_HOST;
    delete process.env.SMTP_HOST;
    try {
      await expect(new EmailService().sendInviteEmail('person@example.org', 'Person', 'https://example.org/accept-invite?token=test'))
        .rejects.toMatchObject({ status: 503, response: { code: 'SMTP_NOT_CONFIGURED' } });
    } finally {
      if (previousHost === undefined) delete process.env.SMTP_HOST;
      else process.env.SMTP_HOST = previousHost;
    }
  });
});

describe('invitation contents', () => {
  const sendMail = jest.fn();
  const previousHost = process.env.SMTP_HOST;
  beforeEach(() => {
    process.env.SMTP_HOST = 'smtp.example.org';
    jest.spyOn(nodemailer, 'createTransport').mockReturnValue({ sendMail } as unknown as nodemailer.Transporter);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    sendMail.mockClear();
    if (previousHost === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = previousHost;
  });

  it('includes multiline plain text and escapes personal content in HTML', async () => {
    const link = 'https://example.org/accept-invite?token=test';
    const message = 'Hallo & willkommen!\r\n<em>Unser Team</em>';
    await new EmailService().sendInviteEmail('person@example.org', '<b>Mara</b>', link, message);
    const { html, text } = sendMail.mock.calls[0][0];
    expect(text).toContain(message);
    expect(html).toContain('Hallo &amp; willkommen!<br>&lt;em&gt;Unser Team&lt;/em&gt;');
    expect(html).toContain('&lt;b&gt;Mara&lt;/b&gt;');
    expect(text).toContain(link);
    expect(html).toContain(link);
  });

  it('omits the personal section for an empty message', async () => {
    await new EmailService().sendInviteEmail('person@example.org', 'Mara', 'https://example.org', '  ');
    const { html, text } = sendMail.mock.calls[0][0];
    expect(html).not.toContain('Persönliche Nachricht');
    expect(text).not.toContain('Persönliche Nachricht');
  });
});
