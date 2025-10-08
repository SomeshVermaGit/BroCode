import React, { useState } from 'react';
import GitHubAuth from './components/GitHubAuth';
import './FileTree.css';

const FileTree = ({ fileTree, onFileSelect }) => {
  const [expandedFolders, setExpandedFolders] = useState({});
  const [showGitHubAuth, setShowGitHubAuth] = useState(false);

  const toggleFolder = (folderPath) => {
    setExpandedFolders(prev => ({
      ...prev,
      [folderPath]: !prev[folderPath]
    }));
  };

  const renderTree = (tree, parentPath = '') => {
    return Object.entries(tree).map(([name, type]) => {
      const path = parentPath ? `${parentPath}/${name}` : name;
      
      if (typeof type === 'object' && type !== null) {
        const isExpanded = expandedFolders[path] || false;
        return (
          <div key={path} className="folder-item">
            <div 
              className="folder-header" 
              onClick={() => toggleFolder(path)}
            >
              <span className="folder-toggle">{isExpanded ? '▼' : '►'}</span>
              <span className="folder-icon">📁</span>
              <span className="folder-name">{name}</span>
            </div>
            {isExpanded && (
              <div className="folder-content">{renderTree(type, path)}</div>
            )}
          </div>
        );
      } else {
        return (
          <div key={path} className="file-item" onClick={() => onFileSelect(path)}>
            <span className="file-icon">📄</span>
            <span className="file-name">{name}</span>
          </div>
        );
      }
    });
  };

  return (
    <div className="file-tree">
      <div className="file-tree-header">
        <h3>EXPLORER</h3>
        <button 
          className="github-auth-toggle"
          onClick={() => setShowGitHubAuth(!showGitHubAuth)}
        >
          {showGitHubAuth ? '▼' : '▶'} GitHub
        </button>
      </div>
      
      {showGitHubAuth && <GitHubAuth />}
      
      <div className="file-tree-content">
        {renderTree(fileTree)}
      </div>
    </div>
  );
};

export default FileTree;
