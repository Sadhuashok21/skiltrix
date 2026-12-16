import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const syntaxFilePath = path.resolve(
  __dirname,
  "../node_modules/@abaplint/core/build/src/abap/5_syntax/syntax.js"
)

if (!fs.existsSync(syntaxFilePath)) {
  console.log("[patch-abaplint] @abaplint/core syntax.js not found, skipping patch.")
  process.exit(0)
}

let content = fs.readFileSync(syntaxFilePath, "utf8")

const originalThrowPattern = /if\s*\(map\[handler\.constructor\.name\]\s*!==\s*undefined\)\s*\{\s*throw new assert_error_1\.AssertError\("syntax\.ts duplicate statement syntax handler"\);\s*\}\s*map\[handler\.constructor\.name\]\s*=\s*handler;/

const replacementCode = `const key = handler && handler.constructor ? handler.constructor.name : "";
    if (key && key !== "Object" && key !== "Function") {
        map[key] = handler;
    }`

if (originalThrowPattern.test(content)) {
  content = content.replace(originalThrowPattern, replacementCode)
  fs.writeFileSync(syntaxFilePath, content, "utf8")
  console.log("[patch-abaplint] Successfully patched @abaplint/core syntax.js addToMap handler collision.")
} else if (content.includes('key !== "Object" && key !== "Function"')) {
  console.log("[patch-abaplint] @abaplint/core syntax.js is already patched.")
} else {
  // Fallback replacement for slightly different formatting
  const funcPattern = /function addToMap\(handler\)\s*\{[\s\S]*?map\[handler\.constructor\.name\] = handler;\s*\}/
  if (funcPattern.test(content)) {
    content = content.replace(funcPattern, `function addToMap(handler) {
    const key = handler && handler.constructor ? handler.constructor.name : "";
    if (key && key !== "Object" && key !== "Function") {
        map[key] = handler;
    }
}`)
    fs.writeFileSync(syntaxFilePath, content, "utf8")
    console.log("[patch-abaplint] Successfully patched @abaplint/core addToMap via fallback pattern.")
  } else {
    console.warn("[patch-abaplint] Warning: Could not locate addToMap in syntax.js to patch.")
  }
}
