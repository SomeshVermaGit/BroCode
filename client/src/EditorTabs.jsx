import React from 'react';
import './EditorTabs.css';

const EditorTabs = ({ activeFile, documents, onFileSelect, onCloseTab, unsavedFiles }) => {
  const documentFiles = Array.from(documents.keys());

  const handleCloseTab = (filePath, e) => {
    e.stopPropagation();
    if (onCloseTab) {
      onCloseTab(filePath);
    }
  };

  return (
    <div className="editor-tabs">
      {documentFiles.map((filePath) => (
        <div
          key={filePath}
          className={`tab ${activeFile === filePath ? 'active' : ''}`}
          onClick={() => onFileSelect(filePath)}
        >
          <span className="tab-filename">{filePath.split('/').pop()}</span>
          {unsavedFiles && unsavedFiles.has && unsavedFiles.has(filePath) && (
            <span className="unsaved-dot" title="Unsaved changes">●</span>
          )}
          <button 
            className="tab-close-btn" 
            onClick={(e) => handleCloseTab(filePath, e)}
            title="Close tab"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
};

export default EditorTabs;