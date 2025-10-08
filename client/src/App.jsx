import { useState, useEffect, useRef } from 'react';
<<<<<<< HEAD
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
=======
import Editor from '@monaco-editor/react';
import { io } from 'socket.io-client';
import { v4 as uuidv4 } from 'uuid';
import './App.css';

function App() {
  const [socket, setSocket] = useState(null);
  const [documentId, setDocumentId] = useState('default-doc');
  const [username, setUsername] = useState('');
  const [joined, setJoined] = useState(false);
  const [content, setContent] = useState('// Welcome to Collaborative Code Editor\n// Start typing...\n');
  const [users, setUsers] = useState([]);
  const [cursors, setCursors] = useState({});
  const [version, setVersion] = useState(0);
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef([]);
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
  const isRemoteChange = useRef(false);

  // Initialize socket connection
  useEffect(() => {
    const newSocket = io('http://localhost:3001');
    setSocket(newSocket);
<<<<<<< HEAD
=======

>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
    return () => newSocket.close();
  }, []);

  // Set up socket listeners
  useEffect(() => {
    if (!socket) return;

<<<<<<< HEAD
    socket.on('session-joined', ({ fileTree, activeFile, document, users }) => {
      setFileTree(fileTree);
      setActiveFile(activeFile);
      setDocuments(new Map([[activeFile, document]]));
      setVersion(document.version);
=======
    socket.on('document-loaded', ({ content, version, users }) => {
      setContent(content);
      setVersion(version);
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
      setUsers(users);
      setJoined(true);
    });

<<<<<<< HEAD
    socket.on('file-opened', ({ filePath, content, version }) => {
      setDocuments(prev => new Map(prev).set(filePath, { content, version }));
      setActiveFile(filePath);
    });

    socket.on('user-joined', (user) => {
      setUsers(prev => [...prev, user]);
=======
    socket.on('user-joined', (user) => {
      setUsers(prev => [...prev, user]);
      console.log(`${user.username} joined`);
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
    });

    socket.on('user-left', ({ userId }) => {
      setUsers(prev => prev.filter(u => u.id !== userId));
<<<<<<< HEAD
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
=======
      setCursors(prev => {
        const newCursors = { ...prev };
        delete newCursors[userId];
        return newCursors;
      });
    });

    socket.on('operation', ({ operation, userId }) => {
      isRemoteChange.current = true;
      applyRemoteOperation(operation);
    });

    socket.on('cursor-update', ({ userId, cursor, username, color }) => {
      setCursors(prev => ({
        ...prev,
        [userId]: { cursor, username, color }
      }));
    });

    return () => {
      socket.off('document-loaded');
      socket.off('user-joined');
      socket.off('user-left');
      socket.off('operation');
      socket.off('cursor-update');
    };
  }, [socket]);

  // Render remote cursors
  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return;

    const editor = editorRef.current;
    const monaco = monacoRef.current;

    // Clear previous decorations
    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, []);

    // Create new decorations for each cursor
    const newDecorations = Object.entries(cursors).map(([userId, data]) => ({
      range: new monaco.Range(
        data.cursor.line + 1,
        data.cursor.column + 1,
        data.cursor.line + 1,
        data.cursor.column + 1
      ),
      options: {
        className: 'remote-cursor',
        beforeContentClassName: 'remote-cursor-label',
        glyphMarginClassName: 'remote-cursor-glyph',
        stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
        beforeContentText: `${data.username}`,
        hoverMessage: { value: `${data.username}` }
      }
    }));

    decorationsRef.current = editor.deltaDecorations([], newDecorations);
  }, [cursors]);

  const joinDocument = () => {
    if (!socket || !username) return;
    socket.emit('join-document', { documentId, username });
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
  };

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
<<<<<<< HEAD
  };

  const handleEditorChange = (value, event) => {
=======

    // Track cursor movements
    editor.onDidChangeCursorPosition((e) => {
      if (socket && joined) {
        socket.emit('cursor-move', {
          documentId,
          cursor: {
            line: e.position.lineNumber - 1,
            column: e.position.column - 1
          }
        });
      }
    });
  };

  const handleEditorChange = (value, event) => {
    // Skip if this is a remote change
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
    if (isRemoteChange.current) {
      isRemoteChange.current = false;
      return;
    }

<<<<<<< HEAD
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
=======
    if (!event || !socket || !joined) return;

    // Convert Monaco change to operation
    event.changes.forEach(change => {
      const operation = {
        type: change.text ? 'insert' : 'delete',
        position: change.rangeOffset,
        text: change.text || '',
        length: change.rangeLength,
        baseVersion: version,
        clientId: socket.id
      };

      socket.emit('operation', { documentId, operation });
      setVersion(v => v + 1);
    });
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
  };

  const applyRemoteOperation = (operation) => {
    if (!editorRef.current) return;

    const editor = editorRef.current;
    const model = editor.getModel();

    if (operation.type === 'insert') {
      const position = model.getPositionAt(operation.position);
      model.applyEdits([{
<<<<<<< HEAD
        range: new monacoRef.current.Range(position.lineNumber, position.column, position.lineNumber, position.column),
=======
        range: new monacoRef.current.Range(
          position.lineNumber,
          position.column,
          position.lineNumber,
          position.column
        ),
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
        text: operation.text
      }]);
    } else if (operation.type === 'delete') {
      const startPos = model.getPositionAt(operation.position);
      const endPos = model.getPositionAt(operation.position + operation.length);
      model.applyEdits([{
<<<<<<< HEAD
        range: new monacoRef.current.Range(startPos.lineNumber, startPos.column, endPos.lineNumber, endPos.column),
=======
        range: new monacoRef.current.Range(
          startPos.lineNumber,
          startPos.column,
          endPos.lineNumber,
          endPos.column
        ),
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
        text: ''
      }]);
    }

<<<<<<< HEAD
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
=======
    setVersion(operation.version);
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
  };

  if (!joined) {
    return (
      <div className="join-screen">
        <div className="join-container">
<<<<<<< HEAD
          <h1>BroCode - Collaborative Code Editor</h1>
=======
          <h1>Collaborative Code Editor</h1>
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
          <input
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
<<<<<<< HEAD
            onKeyPress={(e) => e.key === 'Enter' && joinSession()}
          />
          <input
            type="text"
            placeholder="Session ID (optional)"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
          />
          <button onClick={joinSession} disabled={!username}>
=======
            onKeyPress={(e) => e.key === 'Enter' && joinDocument()}
          />
          <input
            type="text"
            placeholder="Document ID (optional)"
            value={documentId}
            onChange={(e) => setDocumentId(e.target.value)}
          />
          <button onClick={joinDocument} disabled={!username}>
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
            Join Session
          </button>
        </div>
      </div>
    );
  }

<<<<<<< HEAD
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
=======
  return (
    <div className="app">
      <div className="header">
        <h2>Collaborative Code Editor</h2>
        <div className="users">
          <span>Active Users: </span>
          {users.map(user => (
            <span
              key={user.id}
              className="user-badge"
              style={{ backgroundColor: user.color }}
            >
              {user.username}
            </span>
          ))}
        </div>
        <div className="document-info">
          Document: <strong>{documentId}</strong> | Version: {version}
        </div>
      </div>

      <div className="editor-container">
        <Editor
          height="100%"
          defaultLanguage="javascript"
          theme="vs-dark"
          value={content}
          onChange={handleEditorChange}
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: true },
            fontSize: 14,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
          }}
        />
      </div>
    </div>
  );
}

export default App;
>>>>>>> e6a7a0a30b733e9ea345640cb7eed95f70a62c8f
