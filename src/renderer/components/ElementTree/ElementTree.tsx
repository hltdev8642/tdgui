import React from 'react';
import { useStore } from '../../state/store';
import type { UIElement } from '../../state/store';

function flatten(elements: UIElement[], depth = 0): Array<{el: UIElement; depth: number}> {
  const out: Array<{el: UIElement; depth:number}> = [];
  for (const el of elements) {
    out.push({ el, depth });
    if (el.children && el.children.length) out.push(...flatten(el.children, depth+1));
  }
  return out;
}

export const ElementTree: React.FC = () => {
  const root = useStore(s => s.model.elements);
  const list = flatten(root);
  const selectedId = useStore(s => s.selectedId);
  const select = useStore(s => s.select);
  const add = useStore(s => s.addElement);
  const remove = useStore(s => s.removeSelected);
  const toggleHandler = useStore(s => s.toggleButtonHandler);

  const labelFor = (el: UIElement): string => {
    if (el.type === 'text' || el.type === 'button') return el.props.text || el.id;
    if (el.type === 'slider') return `Slider(${el.props.varName})`;
    return el.id;
  };

  return (
    <div style={{padding:8, fontSize:13}}>
      <h3 style={{marginTop:0}}>Elements</h3>
      <div style={{display:'flex', flexWrap:'wrap', gap:4, marginBottom:8}}>
        <button onClick={() => add('text')}>+ Text</button>
        <button onClick={() => add('button')}>+ Button</button>
        <button onClick={() => add('slider')}>+ Slider</button>
        <button onClick={() => add('container')}>+ Container</button>
        <button onClick={() => remove()} disabled={!selectedId}>Remove</button>
      </div>
      <ul style={{listStyle:'none', padding:0, margin:0}}>
        {list.map(({el, depth}) => {
          const isSel = el.id === selectedId;
          return (
            <li key={el.id} style={{marginBottom:2}}>
              <div
                onClick={() => select(el.id)}
                style={{
                  cursor:'pointer',
                  padding:'4px 6px',
                  borderRadius:4,
                  background:isSel? '#2d4f8a':'#222',
                  color:isSel? '#fff':'#ccc',
                  display:'flex',
                  alignItems:'center',
                  gap:6,
                  paddingLeft: 6 + depth * 14
                }}
              >
                <span style={{opacity:0.7}}>{el.type}</span>
                <strong>{labelFor(el)}</strong>
                {el.type === 'button' && (
                  <button
                    style={{marginLeft:'auto'}}
                    title="Toggle handler"
                    onClick={(e)=>{ e.stopPropagation(); toggleHandler(el.id); }}
                  >⚙</button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
