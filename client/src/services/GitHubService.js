// GitHubService.js - Service to handle GitHub API interactions
class GitHubService {
  constructor() {
    this.accessToken = null;
    this.apiEndpoint = 'https://api.github.com';
  }

  setAccessToken(token) {
    this.accessToken = token;
    localStorage.setItem('github_token', token);
  }

  getAccessToken() {
    if (!this.accessToken) {
      this.accessToken = localStorage.getItem('github_token');
    }
    return this.accessToken;
  }

  isAuthenticated() {
    return !!this.getAccessToken();
  }

  async authenticate(code) {
    try {
      // Exchange the code for an access token with your backend
      const response = await fetch('/api/github/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
      });

      if (response.ok) {
        const { access_token } = await response.json();
        this.setAccessToken(access_token);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Authentication error:', error);
      return false;
    }
  }

  async getUser() {
    if (!this.isAuthenticated()) {
      throw new Error('Not authenticated with GitHub');
    }

    const response = await fetch(`${this.apiEndpoint}/user`, {
      headers: {
        'Authorization': `Bearer ${this.getAccessToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch user data');
    }

    return response.json();
  }

  async getRepositories() {
    if (!this.isAuthenticated()) {
      throw new Error('Not authenticated with GitHub');
    }

    const response = await fetch(`${this.apiEndpoint}/user/repos?sort=updated&per_page=100`, {
      headers: {
        'Authorization': `Bearer ${this.getAccessToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch repositories');
    }

    return response.json();
  }

  async createRepository(name, description = '', isPrivate = false) {
    if (!this.isAuthenticated()) {
      throw new Error('Not authenticated with GitHub');
    }

    const response = await fetch(`${this.apiEndpoint}/user/repos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getAccessToken()}`,
      },
      body: JSON.stringify({
        name,
        description,
        private: isPrivate,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to create repository');
    }

    return response.json();
  }

  async commitFiles(repoOwner, repoName, branch, files, commitMessage) {
    if (!this.isAuthenticated()) {
      throw new Error('Not authenticated with GitHub');
    }

    try {
      // First get the current commit SHA
      const branchResponse = await fetch(`${this.apiEndpoint}/repos/${repoOwner}/${repoName}/branches/${branch}`, {
        headers: {
          'Authorization': `Bearer ${this.getAccessToken()}`,
        },
      });

      if (!branchResponse.ok) {
        throw new Error('Failed to get branch info');
      }

      const branchData = await branchResponse.json();
      const currentCommitSha = branchData.commit.sha;

      // Get the current tree SHA
      const commitResponse = await fetch(`${this.apiEndpoint}/repos/${repoOwner}/${repoName}/git/commits/${currentCommitSha}`, {
        headers: {
          'Authorization': `Bearer ${this.getAccessToken()}`,
        },
      });

      if (!commitResponse.ok) {
        throw new Error('Failed to get commit info');
      }

      const commitData = await commitResponse.json();
      const baseTreeSha = commitData.tree.sha;

      // Process files to create tree entries
      const treeData = [];
      for (const file of files) {
        // Create a blob for the file content
        const blobResponse = await fetch(`${this.apiEndpoint}/repos/${repoOwner}/${repoName}/git/blobs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.getAccessToken()}`,
          },
          body: JSON.stringify({
            content: file.content,
          }),
        });

        if (!blobResponse.ok) {
          throw new Error(`Failed to create blob for ${file.path}`);
        }

        const blobData = await blobResponse.json();

        treeData.push({
          path: file.path,
          mode: '100644',
          type: 'blob',
          sha: blobData.sha,
        });
      }

      // Create a new tree with the updated files
      const treeResponse = await fetch(`${this.apiEndpoint}/repos/${repoOwner}/${repoName}/git/trees`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getAccessToken()}`,
        },
        body: JSON.stringify({
          base_tree: baseTreeSha,
          tree: treeData,
        }),
      });

      if (!treeResponse.ok) {
        throw new Error('Failed to create tree');
      }

      const treeResult = await treeResponse.json();

      // Create commit
      const commitResponse = await fetch(`${this.apiEndpoint}/repos/${repoOwner}/${repoName}/git/commits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getAccessToken()}`,
        },
        body: JSON.stringify({
          message: commitMessage,
          tree: treeResult.sha,
          parents: [currentCommitSha],
        }),
      });

      if (!commitResponse.ok) {
        throw new Error('Failed to create commit');
      }

      const commitResult = await commitResponse.json();

      // Update reference
      const updateResponse = await fetch(`${this.apiEndpoint}/repos/${repoOwner}/${repoName}/git/refs/heads/${branch}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getAccessToken()}`,
        },
        body: JSON.stringify({
          sha: commitResult.sha,
        }),
      });

      if (!updateResponse.ok) {
        throw new Error('Failed to update branch');
      }

      return commitResult;
    } catch (error) {
      console.error('Commit error:', error);
      throw error;
    }
  }

  async getGitHubAuthUrl() {
    const clientId = process.env.REACT_APP_GITHUB_CLIENT_ID || 'YOUR_GITHUB_CLIENT_ID';
    const redirectUri = encodeURIComponent(`${window.location.origin}/github/callback`);
    return `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=repo,user`;
  }
}

export default new GitHubService();