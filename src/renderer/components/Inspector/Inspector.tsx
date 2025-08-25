import React, { ChangeEvent, useState } from 'react';
import { useStore } from '../../state/store';
import type { TextElement, ButtonElement, SliderElement } from '../../state/store';

export const Inspector: React.FC = () => {
  const selectedId = useStore(s => s.selectedId);
  const element = useStore(s => s.selectedId ? s.model.elements.find(e => e.id === s.selectedId) : undefined);
  const mutate = useStore(s => s.mutateElement);
  const toggleHandler = useStore(s => s.toggleButtonHandler);
  const addVar = useStore(s => s.addVariable);
  const updVar = useStore(s => s.updateVariable);
  const delVar = useStore(s => s.deleteVariable);
  const variables = useStore(s => s.model.variables);
  const [varName,setVarName] = useState('newVar');
  const [varValue,setVarValue] = useState('0');

  const numberInput = (label: string, value: number | undefined, onChange: (v:number)=>void) => (
    <label style={{display:'flex', flexDirection:'column', gap:2}}>
      <span style={{fontSize:11, opacity:0.7}}>{label}</span>
      <input type="number" value={value ?? 0} onChange={e=>onChange(Number(e.target.value))} />
    </label>
  );

  if (!selectedId || !element) {
    return (
      <div style={{padding:8, borderBottom:'1px solid #333'}}>
        <h3 style={{marginTop:0}}>Inspector</h3>
        <p style={{opacity:0.7}}>Select an element</p>
        <VariablesPanel />
      </div>
    );
  }

  const setTransform = (key: 'tx'|'ty'|'rot'|'sx'|'sy', value: number) => mutate(element.id, el => {
    const p = el.props as { tx?: number; ty?: number; rot?: number; sx?: number; sy?: number };
    (p as Record<string, unknown>)[key] = value;
  });

  const onTextChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    mutate(element.id, el => { if (el.type === 'text' || el.type === 'button') (el as TextElement | ButtonElement).props.text = value; });
  };

  const onSliderChange = (field: 'min'|'max'|'varName', value: string) => {
    mutate(element.id, el => { if (el.type === 'slider') {
      const s = (el as SliderElement).props;
      if (field === 'varName') s.varName = value;
      else if (field === 'min') s.min = Number(value);
      else s.max = Number(value);
    }});
  };

  function VariablesPanel() {
    return (
      <div style={{marginTop:12}}>
        <h4 style={{margin:'8px 0 4px 0'}}>Variables</h4>
        <div style={{display:'flex', flexDirection:'column', gap:4}}>
          {Object.entries(variables).map(([k,v]) => (
            <div key={k} style={{display:'flex', gap:4, alignItems:'center'}}>
              <code style={{background:'#222', padding:'2px 4px', borderRadius:4, minWidth:70}}>{k}</code>
              <input style={{flex:1}} value={String(v)} onChange={e=>{
                const parsed = Number(e.target.value);
                updVar(k, isNaN(parsed)? e.target.value : parsed);
              }} />
              <button onClick={()=>delVar(k)}>✕</button>
            </div>
          ))}
          <div style={{display:'flex', gap:4}}>
            <input style={{flex:1}} placeholder="name" value={varName} onChange={e=>setVarName(e.target.value)} />
            <input style={{flex:1}} placeholder="value" value={varValue} onChange={e=>setVarValue(e.target.value)} />
            <button onClick={()=>{ if(varName) { const num = Number(varValue); addVar(varName, isNaN(num)? varValue : num); setVarName(''); }}}>Add</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{padding:8, borderBottom:'1px solid #333', display:'flex', flexDirection:'column', gap:8}}>
      <h3 style={{marginTop:0}}>Inspector</h3>
      <div>
        <label style={{display:'flex', flexDirection:'column', gap:4}}>
            <span style={{fontSize:12, opacity:0.8}}>ID</span>
            <input value={element.id} disabled />
        </label>
      </div>
      <div style={{display:'grid', gridTemplateColumns:'repeat(5, 1fr)', gap:4}}>
        {numberInput('tx', (element.props as {tx?:number}).tx, v=>setTransform('tx', v))}
        {numberInput('ty', (element.props as {ty?:number}).ty, v=>setTransform('ty', v))}
        {numberInput('rot', (element.props as {rot?:number}).rot, v=>setTransform('rot', v))}
        {numberInput('sx', (element.props as {sx?:number}).sx ?? 1, v=>setTransform('sx', v))}
        {numberInput('sy', (element.props as {sy?:number}).sy ?? 1, v=>setTransform('sy', v))}
      </div>
      {(element.type === 'text' || element.type === 'button') && (
        <div>
          <label style={{display:'flex', flexDirection:'column', gap:4}}>
            <span style={{fontSize:12, opacity:0.8}}>Text</span>
            <input value={((element as TextElement | ButtonElement).props.text)} onChange={onTextChange} />
          </label>
        </div>
      )}
      {element.type === 'button' && (
        <div style={{display:'flex', flexDirection:'column', gap:4}}>
          <span style={{fontSize:12, opacity:0.8}}>Handler</span>
          <div style={{display:'flex', gap:8, alignItems:'center'}}>
            <code style={{background:'#222', padding:'2px 4px', borderRadius:4}}>{((element as ButtonElement).props.handlerId) || '(none)'}</code>
            <button onClick={() => toggleHandler(element.id)}>{((element as ButtonElement).props.handlerId) ? 'Remove' : 'Add'} handler</button>
          </div>
        </div>
      )}
      {element.type === 'slider' && (
        <div style={{display:'flex', flexDirection:'column', gap:4}}>
          <label style={{display:'flex', flexDirection:'column', gap:4}}>
            <span style={{fontSize:12, opacity:0.8}}>Variable</span>
            <input value={(element as SliderElement).props.varName} onChange={e=>onSliderChange('varName', e.target.value)} />
          </label>
          <div style={{display:'flex', gap:4}}>
            <label style={{display:'flex', flex:1, flexDirection:'column', gap:2}}>
              <span style={{fontSize:11, opacity:0.7}}>Min</span>
              <input type="number" value={(element as SliderElement).props.min} onChange={e=>onSliderChange('min', e.target.value)} />
            </label>
            <label style={{display:'flex', flex:1, flexDirection:'column', gap:2}}>
              <span style={{fontSize:11, opacity:0.7}}>Max</span>
              <input type="number" value={(element as SliderElement).props.max} onChange={e=>onSliderChange('max', e.target.value)} />
            </label>
          </div>
        </div>
      )}
      <VariablesPanel />
    </div>
  );
};
