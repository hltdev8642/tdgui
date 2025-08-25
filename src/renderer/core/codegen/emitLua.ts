import type { ProjectModel, UIElement, TextElement, ButtonElement, SliderElement } from '../../state/store';

interface EmitOptions { hash: string; previousLua?: string }

// Extract custom regions from previous generated Lua
function extractCustomRegions(lua?: string): Record<string,string> {
  if (!lua) return {};
  const map: Record<string,string> = {};
  const re = /-- BEGIN CUSTOM:([A-Za-z0-9_]+)\n([\s\S]*?)-- END CUSTOM:\1/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(lua)) !== null) {
    map[m[1]] = m[2].replace(/\n?$/, ''); // preserve body without trailing extra newline
  }
  return map;
}

// Deterministic Lua emitter (MVP). Extend with scopes, events, custom regions.
export function emitLua(model: ProjectModel, opts: EmitOptions): string {
  const lines: string[] = [];
  const regions = extractCustomRegions(opts.previousLua);
  lines.push('-- AUTO-GENERATED FILE. DO NOT EDIT MANUALLY.');
  lines.push(`-- model-hash: ${opts.hash}`);
  lines.push('');
  lines.push('local UIModel = {}');
  lines.push('UIModel.version = ' + model.version);
  const varKeys = Object.keys(model.variables);
  lines.push('UIModel.vars = {}');
  if (varKeys.length) {
    for (const k of varKeys.sort()) doVar(lines, k, model.variables[k]);
  }
  const handlerIds = Array.from(gatherHandlerIds(model)).sort();
  if (handlerIds.length) {
    lines.push('');
    lines.push('-- Handlers (customizable regions)');
    for (const id of handlerIds) {
      lines.push(`-- BEGIN CUSTOM:${id}`);
      if (regions[id]) {
        lines.push(regions[id].trimEnd());
      } else {
        lines.push(`function ${id}()`);
        lines.push('  -- TODO: implement handler');
        lines.push('end');
      }
      lines.push(`-- END CUSTOM:${id}`);
      lines.push('');
    }
  }
  // Primitive drawer (text/button/slider)
  lines.push('local function drawPrimitive(el)');
  lines.push('  if el.type == "text" then');
  lines.push('    UiText(el.props.text or "")');
  lines.push('  elseif el.type == "button" then');
  lines.push('    if UiTextButton(el.props.text or "Button") then');
  lines.push('      if el.props.handlerId then');
  lines.push('        local f = _G[el.props.handlerId]');
  lines.push('        if f then f() end');
  lines.push('      end');
  lines.push('    end');
  lines.push('  elseif el.type == "slider" then');
  lines.push('    -- NOTE: Placeholder slider (needs proper thumb image path)');
  lines.push('    local current = UIModel.vars[el.props.varName] or el.props.min');
  lines.push('    local newVal = UiSlider("", "x", current, el.props.min, el.props.max)');
  lines.push('    if newVal ~= current then UIModel.vars[el.props.varName] = newVal end');
  lines.push('  end');
  lines.push('end');
  lines.push('');
  lines.push('local function applyTransforms(p)');
  lines.push('  if p.tx and p.ty then UiTranslate(p.tx, p.ty) end');
  lines.push('  if p.rot and p.rot ~= 0 then UiRotate(p.rot) end');
  lines.push('  if p.sx and p.sy then');
  lines.push('    if p.sx ~= 1 or p.sy ~= 1 then UiScale(p.sx, p.sy) end');
  lines.push('  elseif p.sx and p.sx ~= 1 then UiScale(p.sx) end');
  lines.push('end');
  lines.push('');
  lines.push('local function render(el)');
  lines.push('  local pushed = false');
  lines.push('  if (el.props.tx or el.props.ty or el.props.rot or el.props.sx or el.props.sy) then');
  lines.push('    UiPush()');
  lines.push('    pushed = true');
  lines.push('    applyTransforms(el.props)');
  lines.push('  end');
  lines.push('  if el.type == "container" then');
  lines.push('    UiPush()');
  lines.push('    -- container children');
  lines.push('    if el.children then');
  lines.push('      for i=1,#el.children do render(el.children[i]) end');
  lines.push('    end');
  lines.push('    UiPop()');
  lines.push('  else');
  lines.push('    drawPrimitive(el)');
  lines.push('  end');
  lines.push('  if pushed then UiPop() end');
  lines.push('end');
  lines.push('');
  lines.push('function draw()');
  const ordered = [...model.elements];
  ordered.sort((a,b) => a.id.localeCompare(b.id));
  for (const el of ordered) emitElement(el, lines, '  ');
  lines.push('end');
  lines.push('');
  lines.push('return UIModel');
  return lines.join('\n');
}

function gatherHandlerIds(model: ProjectModel): Set<string> {
  const ids = new Set<string>();
  const visit = (el: UIElement) => {
    if (el.type === 'button' && el.props.handlerId) ids.add(el.props.handlerId);
    if (el.children) el.children.forEach(visit);
  };
  model.elements.forEach(visit);
  return ids;
}

function doVar(lines: string[], k: string, v: unknown) {
  lines.push(`UIModel.vars.${k} = ${serializeValue(v)}`);
}

function emitElement(el: UIElement, lines: string[], indent: string) {
  lines.push(indent + `-- [id:${el.id}] type=${el.type}`);
  lines.push(indent + 'render({');
  lines.push(indent + `  type = "${el.type}",`);
  const p = el.props as { tx?: number; ty?: number; rot?: number; sx?: number; sy?: number };
  lines.push(indent + '  props = {');
  if (p.tx !== undefined) lines.push(indent + `    tx = ${serializeValue(p.tx)},`);
  if (p.ty !== undefined) lines.push(indent + `    ty = ${serializeValue(p.ty)},`);
  if (p.rot !== undefined) lines.push(indent + `    rot = ${serializeValue(p.rot)},`);
  if (p.sx !== undefined) lines.push(indent + `    sx = ${serializeValue(p.sx)},`);
  if (p.sy !== undefined) lines.push(indent + `    sy = ${serializeValue(p.sy)},`);
  switch (el.type) {
    case 'text': {
      const t = (el as TextElement).props;
      lines.push(indent + `    text = ${serializeValue(t.text)},`);
      break; }
    case 'button': {
      const b = (el as ButtonElement).props;
      lines.push(indent + `    text = ${serializeValue(b.text)},`);
      if (b.handlerId) lines.push(indent + `    handlerId = ${serializeValue(b.handlerId)},`);
      break; }
    case 'slider': {
      const s = (el as SliderElement).props;
      lines.push(indent + `    min = ${serializeValue(s.min)},`);
      lines.push(indent + `    max = ${serializeValue(s.max)},`);
      lines.push(indent + `    varName = ${serializeValue(s.varName)},`);
      break; }
    case 'container':
      break;
  }
  lines.push(indent + '  },');
  if (el.children && el.children.length) {
    lines.push(indent + '  children = {');
    for (const c of el.children) emitElement(c, lines, indent + '    ');
    lines.push(indent + '  },');
  }
  lines.push(indent + '})');
}

function serializeValue(v: unknown): string {
  switch (typeof v) {
    case 'string': return luaString(v);
    case 'number': return Number.isFinite(v) ? v.toString() : '0';
    case 'boolean': return v ? 'true' : 'false';
    default: return 'nil';
  }
}

function luaString(s: string): string {
  return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
}
