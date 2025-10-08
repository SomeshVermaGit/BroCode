import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { v4 as uuidv4 } from 'uuid';
import GitHubService from './services/GitHubService';
import './App.css';
import VSCodeLayout from './VSCodeLayout'; // Import the new VS Code layout
import GitHubCallback from './components/GitHubCallback'; // Import the GitHub callback component

// Check if we're on the GitHub callback route
const isGitHubCallback = window.location.pathname === '/github/callback';

function App() {
  // If this is the GitHub callback route, render the callback component
  if (isGitHubCallback) {
    return <GitHubCallback />;
  }

  // Session and User State
  const [socket, setSocket] = useState(null);
  const [sessionId, setSessionId] = useState('default-session');
  const [username, setUsername] = useState('');
  const [joined, setJoined] = useState(false);
  const [users, setUsers] = useState([]);

  // File and Editor State
  const [fileTree, setFileTree] = useState({});
  const [activeFile, setActiveFile] = useState('');
  const [documents, setDocuments] = useState(new Map());
  const [version, setVersion] = useState(0);
  const [unsavedFiles, setUnsavedFiles] = useState(new Set());

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const isRemoteChange = useRef(false);

  // Initialize socket connection
  useEffect(() => {
    const newSocket = io('http://localhost:3001');
    setSocket(newSocket);
    return () => newSocket.close();
  }, []);

  // Set up socket listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('session-joined', ({ fileTree, activeFile, document, users }) => {
      setFileTree(fileTree);
      setActiveFile(activeFile);
      setDocuments(new Map([[activeFile, document]]));
      setVersion(document.version);
      setUsers(users);
      setJoined(true);
    });

    socket.on('file-opened', ({ filePath, content, version }) => {
      setDocuments(prev => new Map(prev).set(filePath, { content, version }));
      setActiveFile(filePath);
    });

    socket.on('user-joined', (user) => {
      setUsers(prev => [...prev, user]);
    });

    socket.on('user-left', ({ userId }) => {
      setUsers(prev => prev.filter(u => u.id !== userId));
    });

    socket.on('operation', ({ filePath, operation }) => {
      if (filePath === activeFile) {
        isRemoteChange.current = true;
        applyRemoteOperation(operation);
      }
      // Update the document cache in the background
      setDocuments(prev => {
        const newDocs = new Map(prev);
        const doc = newDocs.get(filePath);
        if (doc) {
          // A more robust solution would apply the OT here as well
          // For now, we just update the version
          doc.version = operation.version;
        }
        return newDocs;
      });
    });

    return () => {
      socket.off('session-joined');
      socket.off('file-opened');
      socket.off('user-joined');
      socket.off('user-left');
      socket.off('operation');
    };
  }, [socket, activeFile]);

  const joinSession = () => {
    if (!socket || !username) return;
    socket.emit('join-session', { sessionId, username });
  };

  const handleFileSelect = (filePath) => {
    if (filePath === activeFile) return;

    if (documents.has(filePath)) {
      setActiveFile(filePath);
    } else {
      socket.emit('open-file', { sessionId, filePath });
    }
  };

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
  };

  const handleEditorChange = (value, event) => {
    if (isRemoteChange.current) {
      isRemoteChange.current = false;
      return;
    }

  if (!event || !socket || !joined) return;

    const currentDoc = documents.get(activeFile);

    if (currentDoc) {
      event.changes.forEach(change => {
        const operation = {
          type: change.text ? 'insert' : 'delete',
          position: change.rangeOffset,
          text: change.text || '',
          length: change.rangeLength,
          baseVersion: currentDoc.version,
          clientId: socket.id
        };

        socket.emit('operation', { sessionId, filePath: activeFile, operation });
        // Optimistically update local version
        currentDoc.version++;
      });
    }
    // Update the document content locally and mark as unsaved
    setDocuments(prev => {
      const newDocs = new Map(prev);
      const doc = newDocs.get(activeFile) || { content: '', version: 0 };
      newDocs.set(activeFile, { ...doc, content: value });
      return newDocs;
    });

    setUnsavedFiles(prev => {
      const s = new Set(prev);
      if (activeFile) s.add(activeFile);
      return s;
    });
  };

  const saveActiveFile = () => {
    if (!activeFile) return;
    // In a real app, persist to backend or disk. Here we just clear the unsaved flag.
    setUnsavedFiles(prev => {
      const s = new Set(prev);
      s.delete(activeFile);
      return s;
    });
  };

  const handleCommit = async (repoName, commitMessage) => {
    if (!repoName) {
      alert('Please select a repository to commit to');
      return;
    }

    const changed = Array.from(unsavedFiles);
    if (changed.length === 0) {
      alert('No changes to commit');
      return;
    }

    try {
      const user = await GitHubService.getUser();
      const filesToCommit = changed.map(path => {
        const doc = documents.get(path);
        return { path, content: doc ? doc.content : '' };
      });

      await GitHubService.commitFiles(
        user.login,
        repoName,
        'main',
        filesToCommit,
        commitMessage || 'Update from BroCode editor'
      );

      // Clear unsaved flags for files we committed
      setUnsavedFiles(prev => {
        const s = new Set(prev);
        changed.forEach(p => s.delete(p));
        return s;
      });

      alert('Committed changes to GitHub');
    } catch (error) {
      console.error('Commit failed:', error);
      alert('Failed to commit: ' + (error.message || error));
    }
  };

  const applyRemoteOperation = (operation) => {
    if (!editorRef.current) return;

    const editor = editorRef.current;
    const model = editor.getModel();

    if (operation.type === 'insert') {
      const position = model.getPositionAt(operation.position);
      model.applyEdits([{
        range: new monacoRef.current.Range(position.lineNumber, position.column, position.lineNumber, position.column),
        text: operation.text
      }]);
    } else if (operation.type === 'delete') {
      const startPos = model.getPositionAt(operation.position);
      const endPos = model.getPositionAt(operation.position + operation.length);
      model.applyEdits([{
        range: new monacoRef.current.Range(startPos.lineNumber, startPos.column, endPos.lineNumber, endPos.column),
        text: ''
      }]);
    }

    const currentDoc = documents.get(activeFile);
    if (currentDoc) {
      currentDoc.version = operation.version;
    }
  };

  const handleCloseTab = (filePath) => {
    // In a real implementation, we would check if the file has unsaved changes
    // and prompt the user before closing
    setDocuments(prev => {
      const newDocs = new Map(prev);
      newDocs.delete(filePath);
      return newDocs;
    });

    // If we're closing the active file, switch to another file if available
    if (filePath === activeFile) {
      const remainingFiles = Array.from(documents.keys()).filter(f => f !== filePath);
      if (remainingFiles.length > 0) {
        setActiveFile(remainingFiles[0]);
      } else {
        setActiveFile('');
      }
    }
  };

  if (!joined) {
    return (
      <div className="join-screen">
        <div className="join-container">
          <h1>BroCode - Collaborative Code Editor</h1>
          <input
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && joinSession()}
          />
          <input
            type="text"
            placeholder="Session ID (optional)"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
          />
          <button onClick={joinSession} disabled={!username}>
            Join Session
          </button>
        </div>
      </div>
    );
  }

  // Render the VS Code layout when joined
  return (
    <VSCodeLayout
      documents={documents}
      activeFile={activeFile}
      handleEditorChange={handleEditorChange}
      handleEditorDidMount={handleEditorDidMount}
      onFileSelect={handleFileSelect}
      onCloseTab={handleCloseTab}
      fileTree={fileTree}
    />
  );
}

export default App;