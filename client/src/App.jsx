import { useState, useEffect, useRef } from 'react';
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

    socket.on('document-loaded', ({ content, version, users }) => {
      setContent(content);
      setVersion(version);
      setUsers(users);
      setJoined(true);
    });

    socket.on('user-joined', (user) => {
      setUsers(prev => [...prev, user]);
      console.log(`${user.username} joined`);
    });

    socket.on('user-left', ({ userId }) => {
      setUsers(prev => prev.filter(u => u.id !== userId));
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
  };

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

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
    if (isRemoteChange.current) {
      isRemoteChange.current = false;
      return;
    }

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
  };

  const applyRemoteOperation = (operation) => {
    if (!editorRef.current) return;

    const editor = editorRef.current;
    const model = editor.getModel();

    if (operation.type === 'insert') {
      const position = model.getPositionAt(operation.position);
      model.applyEdits([{
        range: new monacoRef.current.Range(
          position.lineNumber,
          position.column,
          position.lineNumber,
          position.column
        ),
        text: operation.text
      }]);
    } else if (operation.type === 'delete') {
      const startPos = model.getPositionAt(operation.position);
      const endPos = model.getPositionAt(operation.position + operation.length);
      model.applyEdits([{
        range: new monacoRef.current.Range(
          startPos.lineNumber,
          startPos.column,
          endPos.lineNumber,
          endPos.column
        ),
        text: ''
      }]);
    }

    setVersion(operation.version);
  };

  if (!joined) {
    return (
      <div className="join-screen">
        <div className="join-container">
          <h1>Collaborative Code Editor</h1>
          <input
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && joinDocument()}
          />
          <input
            type="text"
            placeholder="Document ID (optional)"
            value={documentId}
            onChange={(e) => setDocumentId(e.target.value)}
          />
          <button onClick={joinDocument} disabled={!username}>
            Join Session
          </button>
        </div>
      </div>
    );
  }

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
