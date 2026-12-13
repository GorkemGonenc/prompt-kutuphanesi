import { describe, expect, it } from 'vitest'
import { initialValues, MAX_VARIABLES, missingVariables, parseTemplate, renderTemplate } from './template'

describe('parseTemplate: temel sözdizimi', () => {
  it('değişkeni olmayan metni tek parça döndürür', () => {
    const r = parseTemplate('Merhaba dünya')
    expect(r.variables).toEqual([])
    expect(r.segments).toEqual([{ type: 'text', value: 'Merhaba dünya' }])
    expect(r.warnings).toEqual([])
  })

  it('basit değişkeni ve Türkçe karakterli adı tanır', () => {
    const r = parseTemplate('{{konu}} hakkında {{ölçüt şekli}}')
    expect(r.variables.map((v) => [v.name, v.kind])).toEqual([
      ['konu', 'text'],
      ['ölçüt şekli', 'text'],
    ])
  })

  it('adın etrafındaki ve içindeki fazla boşlukları sadeleştirir', () => {
    const r = parseTemplate('{{  hedef   kitle }}')
    expect(r.variables[0].name).toBe('hedef kitle')
  })

  it('varsayılan değeri okur', () => {
    const r = parseTemplate('{{dil=Türkçe}}')
    expect(r.variables[0]).toMatchObject({ name: 'dil', kind: 'text', defaultValue: 'Türkçe' })
  })

  it('varsayılan değer iki nokta içerebilir', () => {
    const r = parseTemplate('{{saat=10:30}}')
    expect(r.variables[0]).toMatchObject({ name: 'saat', defaultValue: '10:30' })
  })

  it('uzun metin alanını tanır', () => {
    const r = parseTemplate('{{kod:uzun}}')
    expect(r.variables[0]).toMatchObject({ name: 'kod', kind: 'long', defaultValue: '' })
  })

  it('seçim listesini tanır, tekrarları atar ve ilk seçeneği varsayılan yapar', () => {
    const r = parseTemplate('{{ton: resmi | samimi | resmi }}')
    expect(r.variables[0]).toMatchObject({
      name: 'ton',
      kind: 'select',
      options: ['resmi', 'samimi'],
      defaultValue: 'resmi',
    })
  })
})

describe('parseTemplate: tekrar eden değişkenler', () => {
  it('aynı değişkeni tek alan olarak sayar (büyük/küçük harf duyarsız, Türkçe kurallarıyla)', () => {
    const r = parseTemplate('{{İsim}} ve yine {{isim}}')
    expect(r.variables).toHaveLength(1)
    expect(r.variables[0]).toMatchObject({ name: 'İsim', occurrences: 2 })
    expect(r.segments.filter((s) => s.type === 'var')).toHaveLength(2)
  })

  it('çelişen tanımlarda ilkini tutar ve uyarır', () => {
    const r = parseTemplate('{{ton:a|b}} {{ton=c}}')
    expect(r.variables[0].kind).toBe('select')
    expect(r.warnings.some((w) => w.includes('ilk tanım'))).toBe(true)
  })

  it('sonradan gelen sade kullanım çelişki sayılmaz', () => {
    const r = parseTemplate('{{dil=Türkçe}} ... {{dil}}')
    expect(r.warnings).toEqual([])
  })
})

describe('parseTemplate: hatalı ve sınır girdiler', () => {
  it('boş metni kabul eder', () => {
    expect(parseTemplate('')).toEqual({ segments: [], variables: [], warnings: [] })
  })

  it('kapanmayan süslü parantezi metin olarak bırakır ve uyarır', () => {
    const r = parseTemplate('Merhaba {{isim')
    expect(r.variables).toEqual([])
    expect(renderTemplate(r, {})).toBe('Merhaba {{isim')
    expect(r.warnings).toHaveLength(1)
  })

  it('boş değişkeni yok sayar', () => {
    const r = parseTemplate('a {{ }} b')
    expect(r.variables).toEqual([])
    expect(renderTemplate(r, {})).toBe('a {{ }} b')
    expect(r.warnings[0]).toContain('Boş')
  })

  it('izin verilmeyen karakter içeren adı reddeder', () => {
    const r = parseTemplate('{{<script>}}')
    expect(r.variables).toEqual([])
    expect(renderTemplate(r, {})).toBe('{{<script>}}')
  })

  it('tek seçenekli listeyi reddeder', () => {
    const r = parseTemplate('{{ton:resmi}}')
    expect(r.variables).toEqual([])
    expect(r.warnings[0]).toContain('en az iki')
  })

  it('kaçış dizisini değişken saymaz', () => {
    const r = parseTemplate('JSX: \\{{ stil }} ve {{ad}}')
    expect(r.variables.map((v) => v.name)).toEqual(['ad'])
    expect(renderTemplate(r, { ad: 'X' })).toBe('JSX: {{ stil }} ve X')
  })

  it('satır sonu içeren parantezi değişken saymaz', () => {
    const r = parseTemplate('{{a\nb}}')
    expect(r.variables).toEqual([])
  })

  it(`en fazla ${MAX_VARIABLES} farklı değişken kabul eder`, () => {
    const src = Array.from({ length: MAX_VARIABLES + 2 }, (_, i) => `{{v${i}}}`).join(' ')
    const r = parseTemplate(src)
    expect(r.variables).toHaveLength(MAX_VARIABLES)
    expect(r.warnings.length).toBeGreaterThan(0)
  })

  it('çok uzun adı reddeder', () => {
    const r = parseTemplate(`{{${'a'.repeat(41)}}}`)
    expect(r.variables).toEqual([])
  })
})

describe('renderTemplate ve yardımcılar', () => {
  const parsed = parseTemplate('{{selam=Merhaba}} {{isim}}, {{ton:resmi|samimi}} bir dille yaz. {{isim}}!')

  it('değerleri yerleştirir, aynı değişkeni her yerde doldurur', () => {
    expect(renderTemplate(parsed, { selam: 'Selam', isim: 'Ada', ton: 'samimi' })).toBe(
      'Selam Ada, samimi bir dille yaz. Ada!',
    )
  })

  it('boş değerde varsayılanı, varsayılan yoksa yer tutucuyu kullanır', () => {
    expect(renderTemplate(parsed, { selam: '', isim: '' })).toBe('Merhaba {{isim}}, resmi bir dille yaz. {{isim}}!')
  })

  it('değerleri olduğu gibi (HTML yorumlamadan) yerleştirir', () => {
    expect(renderTemplate(parsed, { isim: '<b>x</b>' })).toContain('<b>x</b>')
  })

  it('başlangıç değerleri varsayılanlardan gelir', () => {
    expect(initialValues(parsed.variables)).toEqual({ selam: 'Merhaba', isim: '', ton: 'resmi' })
  })

  it('eksik değişkenleri listeler', () => {
    expect(missingVariables(parsed, { isim: '  ' })).toEqual(['isim'])
    expect(missingVariables(parsed, { isim: 'Ada' })).toEqual([])
  })
})
