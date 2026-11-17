import { formatHexOffset } from '@/lib/format'
import type { HexDump } from '@/types'

const hex = (b: number) => b.toString(16).toUpperCase().padStart(2, '0')
const ascii = (b: number) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '·')

/** Volcado clásico: desplazamiento, 16 bytes en hexadecimal y su lectura como texto. */
export function HexViewer({ dump }: { dump: HexDump }) {
  const rows: number[][] = []
  for (let i = 0; i < dump.bytes.length; i += 16) rows.push(dump.bytes.slice(i, i + 16))

  return (
    <div className="overflow-x-auto rounded-md border border-border bg-surface-sunken p-2.5" data-selectable dir="ltr">
      <table className="font-mono text-2xs leading-[1.35rem] whitespace-pre">
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              <td className="pe-3 text-subtle">{formatHexOffset(dump.offset + r * 16)}</td>
              <td className="pe-3 text-muted">
                {row.slice(0, 8).map(hex).join(' ')}
                {'  '}
                {row.slice(8).map(hex).join(' ')}
              </td>
              <td className="text-text">{row.map(ascii).join('')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
