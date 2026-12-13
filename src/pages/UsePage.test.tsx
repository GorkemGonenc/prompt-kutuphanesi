import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { UsePage } from './UsePage'

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/prompt/:id" element={<UsePage />} />
      </Routes>
    </MemoryRouter>,
  )

describe('Doldur ve kopyala ekranı', () => {
  it('değişkenlerden form üretir ve önizlemeyi canlı günceller', async () => {
    renderAt('/prompt/ornek-ozet')
    expect(screen.getByRole('heading', { name: 'Metni madde madde özetle' })).toBeInTheDocument()

    const madde = screen.getByLabelText('madde sayısı')
    expect(madde).toHaveValue('5') // varsayılan değerle başlar
    expect(screen.getByText('1 boş alan: metin')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('metin'), '<img src=x onerror=alert(1)>')
    // Girdi HTML olarak yorumlanmaz, düz metin olarak görünür.
    expect(screen.getByText('<img src=x onerror=alert(1)>', { selector: 'mark' })).toBeInTheDocument()
    expect(document.querySelector('img')).toBeNull()
    expect(screen.getByText('Tüm alanlar dolu')).toBeInTheDocument()
  })

  it('pano erişimi yoksa metni elle kopyalamak için seçili gösterir', async () => {
    renderAt('/prompt/ornek-ozet')
    await userEvent.click(screen.getByRole('button', { name: 'Panoya kopyala' }))
    const manual = await screen.findByLabelText(/Ctrl\+C/)
    expect((manual as HTMLTextAreaElement).value).toContain('5 maddede özetle')
  })

  it('olmayan prompt için yol gösterir', () => {
    renderAt('/prompt/yok')
    expect(screen.getByRole('heading', { name: 'Bulunamadı' })).toBeInTheDocument()
  })
})
