import React, { useEffect, useRef } from 'react';
import { useCodegen } from '../../state/store';
import * as monaco from 'monaco-editor';

export const CodePreview: React.FC = () => {
  const code = useCodegen();
  const divRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  useEffect(() => {
    if (!divRef.current || editorRef.current) return;
    editorRef.current = monaco.editor.create(divRef.current, {
      value: code,
      language: 'lua',
      readOnly: true,
      automaticLayout: true,
      minimap: { enabled: false },
      fontSize: 13,
      theme: 'vs-dark'
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    editorRef.current?.setValue(code);
    // Highlight custom regions
    const model = editorRef.current?.getModel();
    if (!model) return;
    const regex = /-- BEGIN CUSTOM:([A-Za-z0-9_]+)[\s\S]*?-- END CUSTOM:\1/g;
    const text = model.getValue();
    const decorations: monaco.editor.IModelDeltaDecoration[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text))) {
      const startOffset = match.index;
      const endOffset = regex.lastIndex;
      const startPos = model.getPositionAt(startOffset);
      const endPos = model.getPositionAt(endOffset);
      decorations.push({
        range: new monaco.Range(startPos.lineNumber, 1, endPos.lineNumber, 1),
        options: { isWholeLine: true, className: 'custom-region-line', linesDecorationsClassName: 'custom-region-gutter' }
      });
    }
    editorRef.current?.deltaDecorations([], decorations);
  }, [code]);

  return (
    <div style={{height:'100%', display:'flex', flexDirection:'column'}}>
      <h3 style={{margin: '8px 8px 0 8px'}}>Lua Code</h3>
      <div style={{flex:1, margin:8, border:'1px solid #333'}} ref={divRef} />
      <style>{`.custom-region-line { background: rgba(80,120,40,0.15); }
      .custom-region-gutter { border-left: 3px solid #6ab04c; }
      `}</style>
    </div>
  );
};
