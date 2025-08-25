import { useEffect } from 'react';
import { create } from 'zustand';
import { produce } from 'immer';
import { emitLua } from '../core/codegen/emitLua';
import { hashModel } from '../core/codegen/hash';

export type ElementType = 'text' | 'button' | 'container' | 'slider';

export interface TransformProps { tx?: number; ty?: number; rot?: number; sx?: number; sy?: number }
export interface TextProps extends TransformProps { text: string }
export interface ButtonProps extends TransformProps { text: string; handlerId?: string }
export type ContainerProps = TransformProps;
export interface SliderProps extends TransformProps { min: number; max: number; varName: string }
export type ElementProps = TextProps | ButtonProps | ContainerProps | SliderProps;

export interface UIElementBase<T extends ElementType, P extends ElementProps> {
  id: string;
  type: T;
  props: P;
  children?: UIElement[];
}
export type TextElement = UIElementBase<'text', TextProps>;
export type ButtonElement = UIElementBase<'button', ButtonProps>;
export type ContainerElement = UIElementBase<'container', ContainerProps>;
export type SliderElement = UIElementBase<'slider', SliderProps>;
export type UIElement = TextElement | ButtonElement | ContainerElement | SliderElement;

export interface ProjectModel {
  version: number;
  nextId: number;
  elements: UIElement[]; // root elements
  variables: Record<string, number | string | boolean>;
}

interface StoreState {
  model: ProjectModel;
  selectedId?: string;
  update(fn: (draft: ProjectModel) => void): void;
  select(id?: string): void;
  addElement(type: ElementType): void;
  removeSelected: () => void;
  toggleButtonHandler(id: string): void;
  mutateElement(id: string, fn: (el: UIElement) => void): void;
  addVariable(name: string, value: number | string | boolean): void;
  updateVariable(name: string, value: number | string | boolean): void;
  deleteVariable(name: string): void;
  code: string;
  lastLua?: string;
  regenerate(): void;
}

const initial: ProjectModel = {
  version: 1,
  nextId: 1,
  elements: [
    { id: 'rootText', type: 'text', props: { text: 'Hello Teardown UI', tx: 0, ty: 0, rot: 0, sx: 1, sy: 1 } }
  ],
  variables: { sliderValue: 50 }
};

function createId(model: ProjectModel, prefix: string): string {
  const id = `${prefix}${model.nextId}`;
  model.nextId += 1;
  return id;
}

function findElement(root: UIElement[], id: string): UIElement | undefined {
  const stack = [...root];
  while (stack.length) {
    const el = stack.pop()!;
    if (el.id === id) return el;
    if (el.children) stack.push(...el.children);
  }
  return undefined;
}

function removeElement(root: UIElement[], id: string): boolean {
  for (let i = 0; i < root.length; i++) {
    if (root[i].id === id) { root.splice(i,1); return true; }
    if (root[i].children && removeElement(root[i].children!, id)) return true;
  }
  return false;
}

export const useStore = create<StoreState>()((set, get) => ({
  model: initial,
  selectedId: undefined,
  code: '',
  lastLua: undefined,
  update: (fn) => set(state => ({ model: produce(state.model, fn) })),
  select: (id) => set({ selectedId: id }),
  addElement: (type) => set(state => ({
    model: produce(state.model, draft => {
      const targetParent = state.selectedId ? findElement(draft.elements, state.selectedId) : undefined;
      const parentIsContainer = targetParent && targetParent.type === 'container';
      const collection = parentIsContainer ? (targetParent!.children = targetParent!.children || []) : draft.elements;
      const id = createId(draft, type.slice(0,3));
      if (type === 'text') collection.push({ id, type: 'text', props: { text: 'New Text', tx:0, ty:0, rot:0, sx:1, sy:1 } });
      else if (type === 'button') collection.push({ id, type: 'button', props: { text: 'Button', tx:0, ty:0, rot:0, sx:1, sy:1 } });
      else if (type === 'container') collection.push({ id, type: 'container', props: { tx:0, ty:0, rot:0, sx:1, sy:1 }, children: [] });
      else if (type === 'slider') collection.push({ id, type: 'slider', props: { min:0, max:100, varName: 'sliderValue', tx:0, ty:0, rot:0, sx:1, sy:1 } });
    })
  })),
  removeSelected: () => set(state => ({
    model: produce(state.model, draft => {
      const sel = (state as StoreState).selectedId;
      if (!sel) return;
      removeElement(draft.elements, sel);
    }),
    selectedId: undefined
  })),
  toggleButtonHandler: (id) => set(state => ({
    model: produce(state.model, draft => {
      const el = findElement(draft.elements, id);
      if (!el || el.type !== 'button') return;
      if (el.props.handlerId) delete el.props.handlerId; else el.props.handlerId = `onClick_${el.id}`;
    })
  })),
  mutateElement: (id, fn) => set(state => ({
    model: produce(state.model, draft => {
      const el = findElement(draft.elements, id);
      if (el) fn(el);
    })
  })),
  addVariable: (name, value) => set(state => ({
    model: produce(state.model, draft => { if (!(name in draft.variables)) draft.variables[name] = value; })
  })),
  updateVariable: (name, value) => set(state => ({
    model: produce(state.model, draft => { if (name in draft.variables) draft.variables[name] = value; })
  })),
  deleteVariable: (name) => set(state => ({
    model: produce(state.model, draft => { delete draft.variables[name]; })
  })),
  regenerate: () => {
    const m = get().model;
    const prev = get().lastLua;
    const code = emitLua(m, { hash: hashModel(m), previousLua: prev });
    set({ code, lastLua: code });
  }
}));

export function useCodegen() {
  const code = useStore((s) => s.code);
  const model = useStore((s) => s.model);
  const regen = useStore((s) => s.regenerate);
  useEffect(() => { regen(); }, [model, regen]);
  return code;
}
