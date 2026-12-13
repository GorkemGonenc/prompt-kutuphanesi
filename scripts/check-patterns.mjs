// Yasaklı kalıp taraması: ham HTML ve dinamik kod çalıştırma src/ içinde kullanılamaz.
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
]

const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(ts|tsx|js|jsx)$/.test(name) && !/\.test\./.test(name)) files.push(p)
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
