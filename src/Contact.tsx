import { useState, type FormEvent } from 'react'
import { services } from './content'
import { Icon } from './ui'

const email = import.meta.env.VITE_CONTACT_EMAIL?.trim()

export function Contact() {
  const [status, setStatus] = useState('')

  function prepareMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const subject = 'Zapytanie o projekt wnętrza — Cichy Atelier'
    const body = [
      `Imię i nazwisko: ${form.get('name')}`,
      `E-mail: ${form.get('email')}`,
      `Zakres: ${form.get('service') || 'Do ustalenia'}`,
      '',
      String(form.get('message')).trim(),
    ].join('\r\n')

    if (email) {
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
      setStatus('Sprawdź wiadomość w swojej aplikacji pocztowej przed wysłaniem.')
      return
    }

    const file = new Blob([
      'Subject: Zapytanie o projekt - Cichy Atelier\r\n',
      'MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n',
      'Content-Transfer-Encoding: 8bit\r\n\r\n',
      body,
    ], { type: 'message/rfc822' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = 'zapytanie-cichy-atelier.eml'
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus('Zapisano wiadomość. Uzupełnij adres odbiorcy przed wysłaniem.')
  }

  return (
    <section className="contact wrap" id="kontakt" aria-labelledby="contact-heading" tabIndex={-1}>
      <div className="contact-intro" data-reveal>
        <p className="micro">Kontakt</p>
        <h2 id="contact-heading">Porozmawiajmy<br /><em>o przestrzeni.</em></h2>
        <p>Opowiedz nam, czego potrzebujesz. Jeśli znasz metraż, lokalizację i planowany termin, uwzględnij je w wiadomości.</p>
        {email && <a className="contact-email" href={`mailto:${email}`}>{email}</a>}
      </div>
      <form className="contact-form" onSubmit={prepareMessage}>
        <div className="form-grid">
          <label>Imię i nazwisko<input name="name" autoComplete="name" maxLength={100} required /></label>
          <label>Adres e-mail<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        </div>
        <label>Zakres współpracy
          <select name="service" defaultValue="">
            <option value="">Do ustalenia</option>
            {services.map(({ title }) => <option key={title}>{title}</option>)}
          </select>
        </label>
        <label>Opowiedz o projekcie<textarea name="message" rows={3} minLength={5} maxLength={3000} required placeholder="Gdzie znajduje się wnętrze? Jak ma Ci służyć?" /></label>
        <button className="send-button" type="submit">Wyślij wiadomość<Icon name="send" /></button>
        {!email && <p className="form-hint">Wiadomość możesz uzupełnić przed wysłaniem.</p>}
        <p role="status" className="form-status">{status}</p>
      </form>
    </section>
  )
}
