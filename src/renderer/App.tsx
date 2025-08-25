import React from 'react';
import { ElementTree } from './components/ElementTree/ElementTree';
import { Canvas } from './components/Canvas/Canvas';
import { Inspector } from './components/Inspector/Inspector';
import { CodePreview } from './components/CodePreview/CodePreview';
import { useStore } from './state/store';

declare global {
  interface SaveResult { ok?: boolean; canceled?: boolean; path?: string; error?: string }
  interface LoadResult extends SaveResult { content?: string }
  interface Window { tdapi?: { saveProject(data: string): Promise<SaveResult>; loadProject(): Promise<LoadResult>; exportLua(lua: string): Promise<SaveResult>; } }
}

export const App: React.FC = () => {
  const model = useStore(s => s.model);
  const code = useStore(s => s.code);
  const update = useStore(s => s.update);

  async function save() {
    await window.tdapi?.saveProject(JSON.stringify(model, null, 2));
  }
  async function load() {
    const res = await window.tdapi?.loadProject();
    if (res?.ok && res.content) {
      try {
        const parsed = JSON.parse(res.content);
        update(d => { Object.assign(d, parsed); });
      } catch { /* ignore parse error */ }
    }
  }
  async function exportLua() {
    await window.tdapi?.exportLua(code);
  }

  return (
    <div style={{display:'grid', gridTemplateRows:'40px 1fr', height:'100vh'}}>
      <div style={{display:'flex', alignItems:'center', gap:8, background:'#1b1b1b', padding:'0 12px', borderBottom:'1px solid #333', fontSize:13}}>
        <strong>Teardown UI Builder</strong>
        <button onClick={load}>Load</button>
        <button onClick={save}>Save</button>
        <button onClick={exportLua}>Export Lua</button>
        <span style={{marginLeft:'auto', opacity:0.6}}>Elements: {model.elements.length}</span>
      </div>
      <div style={{display:'grid', gridTemplateColumns:'260px 1fr 380px'}}>
        <aside style={{borderRight:'1px solid #333', overflow:'auto'}}>
          <ElementTree />
        </aside>
        <main style={{position:'relative'}}>
          <Canvas />
        </main>
        <aside style={{borderLeft:'1px solid #333', display:'flex', flexDirection:'column'}}>
          <Inspector />
          <div style={{flex:'1 1 auto', minHeight:0}}>
            <CodePreview />
          </div>
        </aside>
      </div>
    </div>
  );
};
