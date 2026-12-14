// Yasaklı kalıp taraması: ham HTML, dinamik kod çalıştırma ve odak göstergesini kapatan sınıf src/ içinde kullanılamaz.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const FORBIDDEN = [
  /dangerouslySetInnerHTML/,
  /\.innerHTML\s*=/,
  /\.outerHTML\s*=/,
  /insertAdjacentHTML/,
  /document\.write/,
  /\beval\s*\(/,
  /new\s+Function\s*\(/,
  /setTimeout\(\s*['"`]/,
  /setInterval\(\s*['"`]/,
  // Erişilebilirlik: klavye odağı her zaman görünür kalmalı (WCAG 2.4.7).
  /\boutline-none\b/,
]

const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(ts|tsx|js|jsx|css)$/.test(name) && !/\.test\./.test(name)) files.push(p)
  }
}
walk('src')

let failed = false
for (const file of files) {
  readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    for (const re of FORBIDDEN) {
      if (re.test(line)) {
        console.error(`${file}:${i + 1}  yasaklı kalıp: ${re}`)
        failed = true
      }
    }
  })
}
if (failed) process.exit(1)
console.log(`Yasaklı kalıp yok (${files.length} dosya tarandı).`)
