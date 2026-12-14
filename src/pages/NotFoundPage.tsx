import { Link } from 'react-router'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function NotFoundPage({ message = 'Aradığınız sayfa yok.' }: { message?: string }) {
  useDocumentTitle('Bulunamadı')
  return (
    <section className="mx-auto max-w-lg py-16 text-center">
      <h1 className="text-2xl font-bold">Bulunamadı</h1>
      <p className="mt-2 text-ink-soft">{message}</p>
      <Link to="/" className="btn-primary mt-6">
        Kütüphaneye dön
      </Link>
    </section>
  )
}
