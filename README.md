# Teardown UI Builder (Electron + React + Vite + TypeScript)

Visual editor and deterministic Lua code generator for Teardown UI scripts.

## Features (MVP)
- React/Electron desktop app
- Element tree (placeholder)
- Canvas preview (placeholder)
- Inspector (placeholder)
- Deterministic Lua code generation (text + button elements) with stable hash
- Automatic regeneration on model change

## Planned
- Full element palette (sliders, images, containers, clip/window, toggles)
- Event handlers & custom code regions
- Two-way bindings & variables panel
- Monaco editor with diff-safe custom regions
- Import existing Lua with custom region preservation

## Development

Install dependencies:
```
npm install
```

Start dev (renderer + Electron):
```
npm run dev
```
Renderer: http://localhost:5173 (loaded inside Electron window)

## Build
```
npm run build
```
Outputs compiled electron main/preload to `dist/` and Vite build to `dist/` (renderer assets).

## Codegen
Lua emitted via `emitLua.ts`. Deterministic rules:
- Stable ordering of variables (sorted keys)
- No random or time-based values
- model hash (SHA1 over canonical JSON) in header

Header example:
```lua
-- AUTO-GENERATED FILE. DO NOT EDIT MANUALLY.
-- model-hash: <sha1>
```

## License
MIT (add file if needed).
