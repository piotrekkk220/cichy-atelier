import { demo, t } from '../lang';
import { useState, type FormEvent } from 'react';
import { services } from '../content';
import { Icon } from '../components/ui';

const email = demo
  ? 'studio@example.com'
  : import.meta.env.VITE_CONTACT_EMAIL?.trim() || 'studio@example.test';

export function Contact() {
  const [status, setStatus] = useState('');

  const [busy, setBusy] = useState(false);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (demo) {
      setStatus(
        t(
          'To wersja demonstracyjna. Wiadomość nie została wysłana.',
          'This is a demo. Your message was not sent.',
        ),
      );
      return;
    }
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setStatus(t('Wysyłanie…', 'Sending…'));
    try {
      const response = await fetch('/wp-json/atelier/v1/contact', {
        method: 'POST',
        body: new FormData(form),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok || !(await response.json()).sent) throw new Error();
      setStatus(t('Dziękujemy za wiadomość.', 'Thank you for your message.'));
      form.reset();
    } catch {
      setStatus(
        t('Nie udało się potwierdzić wysyłki. Napisz na ', 'Delivery could not be confirmed. Email ') + email,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="contact wrap" id="kontakt" aria-labelledby="contact-heading" tabIndex={-1}>
      <div className="contact-intro" data-reveal>
        <p className="micro">{t('Kontakt', 'Contact')}</p>
        <h2 id="contact-heading">
          {t('Stwórzmy', 'Let’s create')}
          <br />
          <em>{t('coś razem.', 'together.')}</em>
        </h2>
        <p>
          {t(
            'Opowiedz nam, czego potrzebujesz. Jeśli znasz metraż, lokalizację i planowany termin, uwzględnij je w wiadomości.',
            'Tell us what you need. Include the floor area, location and target date if you know them.',
          )}
        </p>
        <a className="contact-email" href={demo ? '#kontakt' : `mailto:${email}`}>
          {email}
        </a>
      </div>
      <form className="contact-form" onSubmit={send}>
        <input hidden name="website" tabIndex={-1} autoComplete="off" />
        <div className="form-grid">
          <label>
            {t('Imię i nazwisko', 'Full name')}
            <input name="name" autoComplete="name" maxLength={100} required />
          </label>
          <label>
            {t('Adres e-mail', 'Email address')}
            <input name="email" type="email" autoComplete="email" maxLength={254} required />
          </label>
        </div>
        <label>
          {t('Zakres współpracy', 'Service')}
          <select name="service" defaultValue="">
            <option value="">{t('Do ustalenia', 'To be discussed')}</option>
            {services.map(({ title }) => (
              <option key={title}>{title}</option>
            ))}
          </select>
        </label>
        <label>
          {t('Opowiedz o projekcie', 'About your project')}
          <textarea
            name="message"
            rows={3}
            minLength={5}
            maxLength={3000}
            required
            placeholder={t(
              'Gdzie znajduje się wnętrze? Jak ma Ci służyć?',
              'Where is the space? How will you use it?',
            )}
          />
        </label>
        <button className="send-button" type="submit" disabled={busy}>
          {t('Wyślij wiadomość', 'Send message')}
          <Icon name="send" />
        </button>
        <p role="status" className="form-status">
          {status ||
            (demo
              ? t('Demo. Formularz nie wysyła wiadomości.', 'Demo. Messages are not sent.')
              : t('Formularz obsługuje Zevori Studio.', 'Enquiries are handled by Zevori Studio.'))}
        </p>
      </form>
    </section>
  );
}
