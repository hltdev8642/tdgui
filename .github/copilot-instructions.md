<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# Copilot Instructions

This project is an Electron + Vite + React + TypeScript application that builds a visual editor and deterministic Lua code generator for Teardown UI scripts.

Guidelines for code generation:
1. Keep Lua codegen deterministic: stable ordering, no random values, consistent whitespace.
2. When editing existing Lua export files, preserve custom regions delimited by:
   -- BEGIN CUSTOM:<id>
   -- END CUSTOM:<id>
3. Prefer functional React components with hooks; state management via Zustand.
4. Avoid introducing non-determinism (Date.now, Math.random) in codegen path.
5. Use strict TypeScript types; do not use 'any' unless absolutely necessary.
6. Keep code modular: model (domain), serializer, codegen, UI components, state store.
7. For codegen hashing, use SHA1 over canonical JSON (sorted keys) excluding volatile fields.
8. Keep components presentational; business logic in core/ or state/ directories.
9. Ensure undo/redo operations are pure and patch-based (immer or manual diffs).
10. Avoid large external dependencies unless justified.
