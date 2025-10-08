// GitHubCallback.jsx - Handles GitHub OAuth callback
import React, { useEffect } from 'react';
import GitHubService from '../services/GitHubService';

const GitHubCallback = () => {
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const error = urlParams.get('error');

    if (error) {
      console.error('GitHub OAuth error:', error);
      alert(`GitHub authentication failed: ${error}`);
      window.location.href = '/';
      return;
    }

    if (code) {
      handleAuthentication(code);
    } else {
      console.error('No code found in callback');
      window.location.href = '/';
    }
  }, []);

  const handleAuthentication = async (code) => {
    try {
      const success = await GitHubService.authenticate(code);
      if (success) {
        console.log('Successfully authenticated with GitHub');
        // Redirect back to the main app
        window.location.href = '/';
      } else {
        throw new Error('Authentication failed');
      }
    } catch (error) {
      console.error('Authentication error:', error);
      alert('Authentication failed: ' + error.message);
      window.location.href = '/';
    }
  };

  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <h2>Authenticating with GitHub...</h2>
      <p>Please wait while we complete the authentication process.</p>
    </div>
  );
};

export default GitHubCallback;