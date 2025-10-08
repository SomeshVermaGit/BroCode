// GitHubAuth.jsx - Component for GitHub authentication
import React, { useState, useEffect } from 'react';
import GitHubService from '../services/GitHubService';
import './GitHubAuth.css';

const GitHubAuth = ({ onAuthSuccess }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(GitHubService.isAuthenticated());
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      loadUserInfo();
    }
  }, [isAuthenticated]);

  const loadUserInfo = async () => {
    try {
      const userData = await GitHubService.getUser();
      setUser(userData);
    } catch (error) {
      console.error('Error loading user info:', error);
      GitHubService.setAccessToken(null);
      setIsAuthenticated(false);
    }
  };

  const handleLogin = async () => {
    try {
      const authUrl = await GitHubService.getGitHubAuthUrl();
      window.location.href = authUrl;
    } catch (error) {
      console.error('Error getting auth URL:', error);
    }
  };

  const handleLogout = () => {
    GitHubService.setAccessToken(null);
    setIsAuthenticated(false);
    setUser(null);
    if (onAuthSuccess) onAuthSuccess(null);
  };

  if (isAuthenticated && user) {
    return (
      <div className="github-auth">
        <div className="user-info">
          <img src={user.avatar_url} alt={user.name} className="avatar" />
          <span className="username">{user.name || user.login}</span>
        </div>
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>
    );
  }

  return (
    <div className="github-auth">
      <p>Connect to GitHub to sync your code</p>
      <button className="login-btn" onClick={handleLogin}>
        Sign in with GitHub
      </button>
    </div>
  );
};

export default GitHubAuth;