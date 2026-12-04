import { useEffect, useRef } from 'react';
import MonacoEditor from '@monaco-editor/react';

const defineTheme = (monaco) => {
  monaco.editor.defineTheme('coda', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment',   foreground: '404058', fontStyle: 'italic' },
      { token: 'keyword',   foreground: 'b57dff' },
      { token: 'string',    foreground: '9ecfb0' },
      { token: 'number',    foreground: 'f4a26b' },
      { token: 'type',      foreground: '7dcfff' },
      { token: 'function',  foreground: '82aaff' },
      { token: 'variable',  foreground: 'd0d0e8' },
      { token: 'delimiter', foreground: '5a5a78' },
    ],
    colors: {
      'editor.background':                    '#0d0d12',
      'editor.foreground':                    '#d0d0e8',
      'editor.lineHighlightBackground':       '#18181f',
      'editor.selectionBackground':           '#7c3aed35',
      'editor.inactiveSelectionBackground':   '#7c3aed18',
      'editorCursor.foreground':              '#a78bfa',
      'editorLineNumber.foreground':          '#30304a',
      'editorLineNumber.activeForeground':    '#60608a',
      'editorWhitespace.foreground':          '#1e1e2c',
      'editorIndentGuide.background1':        '#1e1e2c',
      'editorIndentGuide.activeBackground1':  '#36364a',
      'editorBracketMatch.background':        '#7c3aed25',
      'editorBracketMatch.border':            '#7c3aed80',
      'editorWidget.background':              '#12121a',
      'editorWidget.border':                  '#28283c',
      'editorSuggestWidget.background':       '#12121a',
      'editorSuggestWidget.border':           '#28283c',
      'editorSuggestWidget.selectedBackground': '#7c3aed25',
      'editorHoverWidget.background':         '#12121a',
      'editorHoverWidget.border':             '#28283c',
      'scrollbarSlider.background':           '#28283c60',
      'scrollbarSlider.hoverBackground':      '#36364a80',
      'scrollbarSlider.activeBackground':     '#7c3aed60',
      'minimap.background':                   '#0d0d12',
    },
  });
};

export default function Editor({
  yText,
  awareness,
  activeFile,
  language,
  onCursorPositionChange,
  onEditorReady,
  yComments,
  onGutterClick,
  onDirtyChange,
  onRemoteUpdate,
  onRemoteConflict,
  onRegisterActions,
}) {
  const editorRef         = useRef(null);
  const monacoRef         = useRef(null);
  const isDirtyRef        = useRef(false);
  const applyingRemoteRef = useRef(false);
  const commentDecoRef    = useRef([]);
  const peerLineDecoRef   = useRef([]);

  const applyModelValue = (val) => {
    const editor = editorRef.current;
    if (!editor) return;
    const model = editor.getModel();
    if (!model || model.getValue() === val) return;
    const pos = editor.getPosition();
    applyingRemoteRef.current = true;
    model.setValue(val);
    if (pos) editor.setPosition(pos);
    applyingRemoteRef.current = false;
  };

  // Expose Save & Apply actions to parent Room.jsx
  useEffect(() => {
    onRegisterActions?.({
      saveAndSync: () => {
        if (!editorRef.current || !yText) return false;
        const val = editorRef.current.getValue();
        const doc = yText.doc;
        const write = () => {
          yText.delete(0, yText.length);
          yText.insert(0, val);
        };
        if (doc) doc.transact(write, 'manual-save');
        else write();
        isDirtyRef.current = false;
        onDirtyChange?.(false);
        return true;
      },
      applyRemoteCode: () => {
        if (!yText) return;
        applyModelValue(yText.toString());
        isDirtyRef.current = false;
        onDirtyChange?.(false);
      },
    });
  }, [yText, onDirtyChange, onRegisterActions]);

  // Listen for remote saves on yText (only updates when someone saves!)
  useEffect(() => {
    if (!yText) return;

    const handleYText = (event) => {
      if (event.transaction?.local && event.transaction?.origin === 'manual-save') return;
      const remoteVal = yText.toString();
      const editor = editorRef.current;
      if (!editor) return;

      if (editor.getValue() === remoteVal) {
        isDirtyRef.current = false;
        onDirtyChange?.(false);
        return;
      }

      if (!isDirtyRef.current) {
        applyModelValue(remoteVal);
        onRemoteUpdate?.();
      } else {
        onRemoteConflict?.(remoteVal);
      }
    };

    yText.observe(handleYText);
    return () => yText.unobserve(handleYText);
  }, [yText, onDirtyChange, onRemoteUpdate, onRemoteConflict]);

  // Peer line indicators in editor gutter/lines via live awareness
  useEffect(() => {
    if (!awareness) return;

    const renderPeerLines = () => {
      const editor = editorRef.current;
      const monaco = monacoRef.current;
      if (!editor || !monaco) return;

      const decos = [];
      awareness.getStates().forEach((state, clientId) => {
        if (clientId === awareness.clientID) return;
        const c = state.cursor;
        const u = state.user;
        if (!c || !u || c.file !== activeFile || !c.line) return;
        decos.push({
          range: new monaco.Range(c.line, 1, c.line, 1),
          options: {
            isWholeLine: true,
            className: 'peer-active-line',
            linesDecorationsClassName: 'peer-line-bar',
            hoverMessage: { value: `**${u.name}** is working on Line ${c.line}` },
          },
        });
      });

      peerLineDecoRef.current = editor.deltaDecorations(peerLineDecoRef.current, decos);
    };

    renderPeerLines();
    awareness.on('change', renderPeerLines);
    return () => awareness.off('change', renderPeerLines);
  }, [awareness, activeFile]);

  // Comment gutter decorations
  useEffect(() => {
    if (!yComments || !editorRef.current || !monacoRef.current) return;

    const render = () => {
      const editor = editorRef.current;
      const monaco = monacoRef.current;
      if (!editor || !monaco) return;

      const comments = yComments.toArray();
      const byLine = new Map();
      comments.filter((c) => !c.resolved).forEach((c) => {
        byLine.set(c.line, (byLine.get(c.line) || []).concat(c));
      });

      const decorations = [];
      byLine.forEach((_, line) => {
        decorations.push({
          range: new monaco.Range(line, 1, line, 1),
          options: {
            glyphMarginClassName: 'comment-glyph',
            glyphMarginHoverMessage: { value: `${byLine.get(line).length} comment(s)` },
            isWholeLine: false,
          },
        });
      });

      commentDecoRef.current = editor.deltaDecorations(commentDecoRef.current, decorations);
    };

    render();
    yComments.observe(render);
    return () => yComments.unobserve(render);
  }, [yComments]);

  const handleMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    defineTheme(monaco);
    monaco.editor.setTheme('coda');

    // Load initial saved content from yText
    const initial = yText ? yText.toString() : '';
    applyingRemoteRef.current = true;
    editor.getModel()?.setValue(initial);
    applyingRemoteRef.current = false;
    isDirtyRef.current = false;
    onDirtyChange?.(false);

    // Track unsaved edits locally (do NOT auto-sync on every keystroke)
    editor.onDidChangeModelContent(() => {
      if (applyingRemoteRef.current) return;
      const dirty = yText ? editor.getValue() !== yText.toString() : false;
      isDirtyRef.current = dirty;
      onDirtyChange?.(dirty);
    });

    // Broadcast live cursor line via awareness
    const syncCursor = (pos) => {
      const line = pos.lineNumber;
      const column = pos.column;
      onCursorPositionChange?.({ line, column });
      awareness?.setLocalStateField('cursor', { file: activeFile, line, column });
    };

    syncCursor(editor.getPosition() || { lineNumber: 1, column: 1 });
    editor.onDidChangeCursorPosition((e) => syncCursor(e.position));

    editor.onMouseDown((e) => {
      const T = monaco.editor.MouseTargetType;
      if (
        e.target.type === T.GUTTER_GLYPH_MARGIN ||
        e.target.type === T.GUTTER_LINE_NUMBERS
      ) {
        const line = e.target.position?.lineNumber;
        if (line) onGutterClick?.(line);
      }
    });

    onEditorReady?.(editor, monaco);
    editor.focus();
  };

  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return;
    const model = editorRef.current.getModel();
    if (model) monacoRef.current.editor.setModelLanguage(model, language);
  }, [language]);

  return (
    <MonacoEditor
      height="100%"
      defaultLanguage="javascript"
      theme="coda"
      onMount={handleMount}
      options={{
        fontSize: 14,
        fontFamily: "'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace",
        fontLigatures: true,
        lineHeight: 22,
        glyphMargin: true,
        minimap: { enabled: true, scale: 1, renderCharacters: false },
        scrollBeyondLastLine: false,
        wordWrap: 'off',
        cursorBlinking: 'phase',
        cursorSmoothCaretAnimation: 'on',
        smoothScrolling: true,
        formatOnPaste: true,
        automaticLayout: true,
        tabSize: 2,
        renderLineHighlight: 'line',
        padding: { top: 12, bottom: 12 },
        scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: 'active' },
        overviewRulerLanes: 2,
      }}
    />
  );
}
