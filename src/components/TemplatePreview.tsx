import type { ParsedTemplate, VariableValues } from '../lib/template'

interface Props {
  parsed: ParsedTemplate
  /** Verilirse doldurulmuş hâli gösterir; verilmezse değişken adlarını boşluk olarak gösterir. */
  values?: VariableValues
  className?: string
}

/**
 * Şablonu düz metin olarak gösterir; değişkenler işaretli "boşluk" olarak çizilir.
 * Tüm içerik React metin düğümü olarak basılır, HTML yorumlanmaz.
 */
export function TemplatePreview({ parsed, values, className = '' }: Props) {
  const defaults = new Map(parsed.variables.map((v) => [v.name, v.defaultValue]))
  return (
    <div className={`whitespace-pre-wrap break-words font-doc text-[1.02rem] leading-7 ${className}`}>
      {parsed.segments.map((seg, i) => {
        if (seg.type === 'text') return <span key={i}>{seg.value}</span>
        const value = values ? values[seg.name] || defaults.get(seg.name) || '' : ''
        return value ? (
          <mark key={i} className="slot bg-transparent text-ink" title={seg.name}>
            {value}
          </mark>
        ) : (
          <span key={i} className="slot-empty font-sans text-sm">
            {seg.name}
          </span>
        )
      })}
    </div>
  )
}
