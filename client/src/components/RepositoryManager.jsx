// RepositoryManager.jsx - Component for managing GitHub repositories
import React, { useState, useEffect } from 'react';
import GitHubService from '../services/GitHubService';
import './RepositoryManager.css';

const RepositoryManager = () => {
  const [repositories, setRepositories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newRepoName, setNewRepoName] = useState('');
  const [newRepoDescription, setNewRepoDescription] = useState('');
  const [newRepoPrivate, setNewRepoPrivate] = useState(false);

  useEffect(() => {
    if (GitHubService.isAuthenticated()) {
      loadRepositories();
    }
  }, []);

  const loadRepositories = async () => {
    setLoading(true);
    try {
      const repos = await GitHubService.getRepositories();
      setRepositories(repos);
    } catch (error) {
      console.error('Error loading repositories:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRepo = async (e) => {
    e.preventDefault();
    
    if (!newRepoName.trim()) {
      alert('Please enter a repository name');
      return;
    }

    try {
      const repo = await GitHubService.createRepository(
        newRepoName,
        newRepoDescription,
        newRepoPrivate
      );
      
      setRepositories([repo, ...repositories]);
      setNewRepoName('');
      setNewRepoDescription('');
      setNewRepoPrivate(false);
    } catch (error) {
      console.error('Error creating repository:', error);
      alert('Failed to create repository: ' + error.message);
    }
  };

  return (
    <div className="repository-manager">
      <div className="repo-header">
        <h3>GitHub Repositories</h3>
      </div>
      
      <form className="create-repo-form" onSubmit={handleCreateRepo}>
        <div className="form-group">
          <input
            type="text"
            placeholder="Repository name"
            value={newRepoName}
            onChange={(e) => setNewRepoName(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <input
            type="text"
            placeholder="Description (optional)"
            value={newRepoDescription}
            onChange={(e) => setNewRepoDescription(e.target.value)}
          />
        </div>
        <div className="form-group checkbox-group">
          <label>
            <input
              type="checkbox"
              checked={newRepoPrivate}
              onChange={(e) => setNewRepoPrivate(e.target.checked)}
            />
            Private repository
          </label>
        </div>
        <button type="submit" className="create-repo-btn">
          Create Repository
        </button>
      </form>
      
      {loading ? (
        <div className="loading">Loading repositories...</div>
      ) : (
        <div className="repositories-list">
          <h4>My Repositories ({repositories.length})</h4>
          {repositories.length > 0 ? (
            <ul>
              {repositories.map(repo => (
                <li key={repo.id} className="repo-item">
                  <div className="repo-info">
                    <span className="repo-icon">📁</span>
                    <div className="repo-details">
                      <a 
                        href={repo.html_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="repo-name"
                      >
                        {repo.name}
                      </a>
                      <div className="repo-description">{repo.description}</div>
                    </div>
                  </div>
                  <div className="repo-stats">
                    <span className={`repo-visibility ${repo.private ? 'private' : 'public'}`}>
                      {repo.private ? 'Private' : 'Public'}
                    </span>
                    <span className="repo-language">{repo.language || 'No language'}</span>
                    <span className="repo-stars">★ {repo.stargazers_count}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="no-repos">No repositories found. Create one above.</div>
          )}
        </div>
      )}
    </div>
  );
};

export default RepositoryManager;