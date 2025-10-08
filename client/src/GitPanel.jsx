import React, { useState, useEffect } from 'react';
import RepositoryManager from './components/RepositoryManager';
import GitHubService from './services/GitHubService';
import './GitPanel.css';

const GitPanel = ({ documents, activeFile, unsavedFiles, onCommit }) => {
  const [commitMessage, setCommitMessage] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(GitHubService.isAuthenticated());
  const [currentRepo, setCurrentRepo] = useState(null);
  const [changedFiles, setChangedFiles] = useState([]);

  useEffect(() => {
    setIsAuthenticated(GitHubService.isAuthenticated());
    
    // Use unsavedFiles if provided, otherwise fallback to activeFile
    if (unsavedFiles && unsavedFiles.size > 0) {
      setChangedFiles(Array.from(unsavedFiles).map(p => ({ path: p, status: 'modified' })));
    } else if (activeFile) {
      setChangedFiles([{ path: activeFile, status: 'modified' }]);
    } else {
      setChangedFiles([]);
    }
  }, [activeFile, documents]);

  const handleChange = (e) => {
    setCommitMessage(e.target.value);
  };

  const handleCommit = async () => {
    if (!commitMessage.trim()) {
      alert('Please enter a commit message');
      return;
    }

    if (onCommit) {
      // Let the App-level commit handler perform the GitHub API calls
      await onCommit(currentRepo ? currentRepo.name : '', commitMessage);
      setCommitMessage('');
    } else {
      alert('Commit handler not connected');
    }
  };

  return (
    <div className="git-panel">
      {!isAuthenticated ? (
        <div className="auth-prompt">
          <p>Please authenticate with GitHub to use Git features</p>
        </div>
      ) : (
        <>
          <div className="git-header">
            <h3>SOURCE CONTROL</h3>
            <button className="git-sync-btn">Sync Changes</button>
          </div>
          
          <div className="select-repo">
            <select 
              className="repo-select"
              value={currentRepo ? currentRepo.name : ''}
              onChange={(e) => {
                // Find the selected repository from user's repos
                // In a real app, this would come from the repository list
                setCurrentRepo({ name: e.target.value });
              }}
            >
              <option value="">Select a repository...</option>
              <option value="brocode-project">brocode-project</option>
              <option value="my-awesome-project">my-awesome-project</option>
            </select>
          </div>
          
          <div className="git-changes">
            <h4>CHANGES</h4>
            {changedFiles.length > 0 ? (
              changedFiles.map((file, index) => (
                <div key={index} className="changed-file">
                  <span className="file-status-indicator">
                    {file.status === 'modified' ? 'M' : 
                     file.status === 'added' ? 'A' : 
                     file.status === 'deleted' ? 'D' : '?'}
                  </span>
                  <span className="file-icon">📄</span>
                  <span className="file-name">{file.path}</span>
                </div>
              ))
            ) : (
              <div className="no-changes">No changes to commit</div>
            )}
          </div>
          
          <div className="commit-section">
            <textarea
              className="commit-message"
              placeholder="Message (Ctrl+Enter to commit)"
              value={commitMessage}
              onChange={handleChange}
            />
            <button 
              className="commit-btn" 
              onClick={handleCommit} 
              disabled={!commitMessage.trim() || !currentRepo || changedFiles.length === 0}
            >
              Commit & Sync
            </button>
          </div>
          
          <div className="repositories-section">
            <h4>REPOSITORIES</h4>
            <RepositoryManager />
          </div>
        </>
      )}
    </div>
  );
};

export default GitPanel;