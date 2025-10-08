import React from 'react';
import Editor from '@monaco-editor/react';
import EditorTabs from './EditorTabs';
import './EditorArea.css';

const EditorArea = ({
  activeFile,
  documents,
  handleEditorChange,
  handleEditorDidMount,
  onFileSelect,
  onCloseTab,
  unsavedFiles,
  saveActiveFile,
  onCommit
}) => {
  const activeDocument = documents.get(activeFile);

  const handleCloseTab = (filePath) => {
    // In a real implementation, this would remove the file from the documents map
    // and potentially prompt to save changes if needed
    if (onCloseTab) {
      onCloseTab(filePath);
    }
  };

  return (
    <div className="editor-area">
      <EditorTabs 
        activeFile={activeFile} 
        documents={documents} 
        onFileSelect={onFileSelect} 
        onCloseTab={handleCloseTab} 
        unsavedFiles={unsavedFiles}
      />
      <div className="editor-container">
        {activeFile ? (
          <Editor
            height="100%"
            path={activeFile}
            defaultValue={activeDocument?.content}
            value={activeDocument?.content}
            onChange={handleEditorChange}
            onMount={(editor, monaco) => {
              // Add common keybindings: Ctrl+S to save, Ctrl+Enter to commit
              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
                if (saveActiveFile) saveActiveFile();
              });

              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
                if (onCommit) {
                  // Quick commit: prompt for repo name
                  const repo = prompt('Repository name to commit to:');
                  if (repo) onCommit(repo, 'Quick commit from editor (Ctrl+Enter)');
                }
              });

              if (handleEditorDidMount) handleEditorDidMount(editor, monaco);
            }}
            theme="vs-dark"
            options={{ 
              automaticLayout: true,
              minimap: { enabled: true },
              fontSize: 14,
              scrollBeyondLastLine: false,
              smoothScrolling: true,
              tabSize: 2,
              insertSpaces: true
            }}
          />
        ) : (
          <div className="empty-editor">
            <div className="welcome-message">
              <h2>Open a file to start coding</h2>
              <p>Select a file from the Explorer to begin editing</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EditorArea;