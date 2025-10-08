import React from 'react';
import FileTree from './FileTree';
import GitPanel from './GitPanel';
import SearchPanel from './SearchPanel';
import './Sidebar.css';

const Sidebar = ({ activeView, onClose, documents, activeFile, unsavedFiles, onCommit }) => {
  const renderContent = () => {
    switch (activeView) {
      case 'explorer':
        return <FileTree />;
      case 'git':
        return <GitPanel documents={documents} activeFile={activeFile} unsavedFiles={unsavedFiles} onCommit={onCommit} />;
      case 'search':
        return <SearchPanel />;
      case 'debug':
        return <div>Debug Panel</div>;
      default:
        return <FileTree />;
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-title">
          {activeView === 'explorer' && 'Explorer'}
          {activeView === 'git' && 'Source Control'}
          {activeView === 'search' && 'Search'}
          {activeView === 'debug' && 'Debug'}
        </span>
        <button className="sidebar-close-btn" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="sidebar-content">
        {renderContent()}
      </div>
    </div>
  );
};

export default Sidebar;