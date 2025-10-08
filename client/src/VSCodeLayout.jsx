import React, { useState } from 'react';
import Sidebar from './Sidebar';
import EditorArea from './EditorArea';
import StatusBar from './StatusBar';
import './VSCodeLayout.css';

const VSCodeLayout = ({ 
  documents, 
  activeFile, 
  handleEditorChange, 
  handleEditorDidMount, 
  onFileSelect,
  fileTree,
  unsavedFiles,
  saveActiveFile,
  onCommit
}) => {
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [activeSidebarView, setActiveSidebarView] = useState('explorer'); // explorer, git, search, etc.

  return (
    <div className="vscode-workbench">
      {/* Activity Bar */}
      <div className="activity-bar">
        <button 
          className={`activity-bar-icon ${activeSidebarView === 'explorer' ? 'active' : ''}`}
          onClick={() => {
            setActiveSidebarView('explorer');
            setSidebarVisible(true);
          }}
          title="Explorer"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M22 11V3H2V11H8V13H10V11H14V13H16V11H22ZM16 15V13H14V15H12V17H14V19H16V17H18V15H16ZM12 15H10V13H8V15H6V17H8V19H10V17H12V15ZM20 19V21H4V19H20Z" fill="currentColor"/>
          </svg>
        </button>
        <button 
          className={`activity-bar-icon ${activeSidebarView === 'git' ? 'active' : ''}`}
          onClick={() => {
            setActiveSidebarView('git');
            setSidebarVisible(true);
          }}
          title="Git"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3C10.9 3 10 3.9 10 5S10.9 7 12 7 14 6.1 14 5 13.1 3 12 3M12 11C9.79 11 8 9.21 8 7H6C6 9.21 7.79 11 10 11S14 12.79 14 15 12.21 19 10 19V21C12.21 21 14 19.21 16 17S20 12.21 20 10 18.21 6 16 6 12 7.79 12 10V11Z" fill="currentColor"/>
          </svg>
        </button>
        <button 
          className={`activity-bar-icon ${activeSidebarView === 'search' ? 'active' : ''}`}
          onClick={() => {
            setActiveSidebarView('search');
            setSidebarVisible(true);
          }}
          title="Search"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M9.5 3A6.5 6.5 0 0 1 16 9.5c0 1.61-.59 3.09-1.56 4.23l.27.27h.79l5 5-1.5 1.5-5-5v-.79l-.27-.27A6.516 6.516 0 0 1 9.5 16 6.5 6.5 0 0 1 3 9.5 6.5 6.5 0 0 1 9.5 3m0 2C7 5 5 7 5 9.5S7 14 9.5 14 14 12 14 9.5 12 5 9.5 5z" fill="currentColor"/>
          </svg>
        </button>
        <button 
          className={`activity-bar-icon ${activeSidebarView === 'debug' ? 'active' : ''}`}
          onClick={() => {
            setActiveSidebarView('debug');
            setSidebarVisible(true);
          }}
          title="Debug"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M21 16V14L13 9V3.5A1.5 1.5 0 0 0 11.5 2A1.5 1.5 0 0 0 10 3.5V9L2 14V16L10 13.5V19L8 20.5V22L11.5 21L15 22V20.5L13 19V13.5L21 16Z" fill="currentColor"/>
          </svg>
        </button>
      </div>

      {/* Sidebar */}
      {sidebarVisible && (
        <Sidebar 
          activeView={activeSidebarView} 
          onClose={() => setSidebarVisible(false)} 
          documents={documents}
          activeFile={activeFile}
        />
      )}

      {/* Main Content Area */}
      <div className="main-content-area">
        <EditorArea 
          activeFile={activeFile}
          documents={documents}
          handleEditorChange={handleEditorChange}
          handleEditorDidMount={handleEditorDidMount}
          onFileSelect={onFileSelect}
          unsavedFiles={unsavedFiles}
          saveActiveFile={saveActiveFile}
          onCommit={onCommit}
        />
      </div>

      {/* Status Bar */}
      <StatusBar 
        documents={documents}
        activeFile={activeFile}
      />
    </div>
  );
};

export default VSCodeLayout;