import React from 'react';
import { useStore } from '../../state/store';

export const Canvas: React.FC = () => {
  const elements = useStore(s => s.model.elements);
  const selectedId = useStore(s => s.selectedId);
  const select = useStore(s => s.select);

  return (
    <div style={{width:'100%', height:'100%', background:'#1e1e1e', color:'#ddd', fontFamily:'sans-serif', padding:16, boxSizing:'border-box', overflow:'auto'}}>
      <h4 style={{marginTop:0}}>Preview</h4>
      <div style={{display:'flex', flexDirection:'column', gap:8}}>
        {elements.map(el => (
          <div
            key={el.id}
            onClick={() => select(el.id)}
            style={{
              border:'1px solid ' + (el.id === selectedId ? '#4fa3ff' : '#333'),
              padding:8,
              background: el.id === selectedId ? '#27384a' : '#222',
              cursor:'pointer'
            }}
          >
            {el.type === 'text' && <span>{el.props.text}</span>}
            {el.type === 'button' && (
              <button style={{pointerEvents:'none'}}>{el.props.text}</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
