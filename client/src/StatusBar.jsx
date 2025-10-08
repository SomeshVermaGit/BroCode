import React from 'react';
import GitHubService from './services/GitHubService';
import './StatusBar.css';

const StatusBar = ({ documents, activeFile }) => {
  const getGitStatus = () => {
    // In a real implementation, this would check the actual Git status
    // For now, we'll show a simple indicator based on whether there are unsaved changes
    if (!GitHubService.isAuthenticated()) {
      return { text: 'Sign in to GitHub', type: 'disconnected' };
    }
    
    // Count modified files
    let modifiedCount = 0;
    documents.forEach((doc, path) => {
      // In a real implementation, we would compare current content with the last saved version
      modifiedCount++; // For now, consider all files as modified
    });
    
    if (modifiedCount > 0) {
      return { text: `$(git) ${modifiedCount} $(cloud-upload)`, type: 'modified' };
    }
    
    return { text: '$(git) master', type: 'clean' };
  };
  
  const gitStatus = getGitStatus();

  return (
    <div className="status-bar">
      <div className="status-bar-left">
        <span className="status-item">main*</span>
        <span className="status-item">UTF-8</span>
        <span className="status-item">JavaScript</span>
      </div>
      <div className="status-bar-right">
        <span className="status-item">Ln 1, Col 1</span>
        <span className="status-item">Spaces: 2</span>
        <span className={`status-item git-status git-status-${gitStatus.type}`}>
          {gitStatus.text}
        </span>
      </div>
    </div>
  );
};

export default StatusBar;