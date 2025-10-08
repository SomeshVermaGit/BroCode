const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

// --- New Data Structures for Multi-File Sessions ---

// In-memory store for active sessions
const sessions = new Map();
const users = new Map();

// Default file structure for new sessions
const defaultFileTree = {
  'README.md': '# Welcome to your new project!',
  'src': {
    'index.js': 'console.log("Hello, World!");',
    'styles.css': 'body {
  font-family: sans-serif;
}'
  }
};

// Represents a single file's state
class Document {
  constructor(content = '') {
    this.content = content;
    this.version = 0;
    this.operations = [];
  }

  applyOperation(operation) {
    this.operations.push(operation);
    this.version++;
    return operation;
  }
}

// Represents a collaborative session
class Session {
  constructor(id) {
    this.id = id;
    this.users = new Set();
    this.files = new Map();
    this.fileTree = {}; // Will store the file structure
    this.initializeDefaultFiles(defaultFileTree, '');
  }

  // Recursively create documents from the default structure
  initializeDefaultFiles(tree, parentPath) {
    for (const [name, content] of Object.entries(tree)) {
      const path = parentPath ? `${parentPath}/${name}` : name;
      if (typeof content === 'string') {
        this.files.set(path, new Document(content));
      } else {
        this.initializeDefaultFiles(content, path);
      }
    }
  }

  // Generate a serializable file tree structure for the client
  getSerializableFileTree() {
    const tree = {};
    for (const path of this.files.keys()) {
      let currentLevel = tree;
      const parts = path.split('/');
      parts.forEach((part, index) => {
        if (index === parts.length - 1) {
          currentLevel[part] = 'file';
        } else {
          if (!currentLevel[part]) {
            currentLevel[part] = {};
          }
          currentLevel = currentLevel[part];
        }
      });
    }
    return tree;
  }
}

// GitHub OAuth token exchange endpoint
app.post('/api/github/token', async (req, res) => {
  const { code } = req.body;
  
  if (!code) {
    return res.status(400).json({ error: 'Authorization code is required' });
  }

  try {
    const clientId = process.env.GITHUB_CLIENT_ID || 'YOUR_GITHUB_CLIENT_ID';
    const clientSecret = process.env.GITHUB_CLIENT_SECRET || 'YOUR_GITHUB_CLIENT_SECRET';
    
    const response = await axios.post('https://github.com/login/oauth/access_token', {
      client_id: clientId,
      client_secret: clientSecret,
      code: code,
    }, {
      headers: {
        Accept: 'application/json',
      }
    });

    if (response.data.error) {
      return res.status(400).json({ error: response.data.error_description });
    }

    res.json({ access_token: response.data.access_token });
  } catch (error) {
    console.error('Error exchanging code for token:', error);
    res.status(500).json({ error: 'Failed to exchange code for token' });
  }
});


// --- Operational Transform Logic (largely unchanged) ---
class OTServer {
    static transform(op1, op2) {
        if (op1.type === 'insert' && op2.type === 'insert') {
            if (op1.position < op2.position) {
                return { ...op2, position: op2.position + op1.text.length };
            } else if (op1.position > op2.position) {
                return { ...op1, position: op1.position + op2.text.length };
            } else {
                if (op1.clientId < op2.clientId) {
                    return { ...op2, position: op2.position + op1.text.length };
                } else {
                    return { ...op1, position: op1.position + op2.text.length };
                }
            }
        } else if (op1.type === 'delete' && op2.type === 'delete') {
            if (op1.position < op2.position) {
                return { ...op2, position: op2.position - op1.length };
            } else if (op1.position > op2.position) {
                return { ...op1, position: op1.position - op2.length };
            }
        } else if (op1.type === 'insert' && op2.type === 'delete') {
            if (op1.position <= op2.position) {
                return { ...op2, position: op2.position + op1.text.length };
            }
        } else if (op1.type === 'delete' && op2.type === 'insert') {
            if (op2.position <= op1.position) {
                return { ...op1, position: op1.position + op2.text.length };
            }
        }
        return op2;
    }

    static applyOperation(content, operation) {
        if (operation.type === 'insert') {
            return content.slice(0, operation.position) +
                operation.text +
                content.slice(operation.position);
        } else if (operation.type === 'delete') {
            return content.slice(0, operation.position) +
                content.slice(operation.position + operation.length);
        }
        return content;
    }
}

// --- Socket.IO Event Handlers ---
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Join or create a session
  socket.on('join-session', ({ sessionId, username }) => {
    let session = sessions.get(sessionId);
    if (!session) {
      session = new Session(sessionId);
      sessions.set(sessionId, session);
    }

    socket.join(sessionId);
    session.users.add(socket.id);

    const user = {
      id: socket.id,
      username: username || `User_${socket.id.slice(0, 4)}`,
      color: `#${Math.floor(Math.random()*16777215).toString(16)}`,
      cursor: { line: 0, column: 0 }
    };
    users.set(socket.id, user);

    // Send file tree and initial file content
    const fileTree = session.getSerializableFileTree();
    const initialFile = 'README.md';
    const initialDocument = session.files.get(initialFile);

    socket.emit('session-joined', {
      fileTree,
      activeFile: initialFile,
      document: {
        content: initialDocument.content,
        version: initialDocument.version,
      },
      users: Array.from(session.users).map(uid => users.get(uid))
    });

    // Notify others
    socket.to(sessionId).emit('user-joined', user);
    console.log(`User ${user.username} joined session ${sessionId}`);
  });

  // Handle request to open a file
  socket.on('open-file', ({ sessionId, filePath }) => {
    const session = sessions.get(sessionId);
    const doc = session?.files.get(filePath);

    if (doc) {
      socket.emit('file-opened', {
        filePath,
        content: doc.content,
        version: doc.version
      });
    }
  });

  // Handle operations on a specific file
  socket.on('operation', ({ sessionId, filePath, operation }) => {
    const session = sessions.get(sessionId);
    const doc = session?.files.get(filePath);
    if (!doc) return;

    let transformedOp = operation;
    const concurrentOps = doc.operations.filter(op => op.version >= operation.baseVersion);

    for (const concurrentOp of concurrentOps) {
      transformedOp = OTServer.transform(concurrentOp, transformedOp);
    }

    doc.content = OTServer.applyOperation(doc.content, transformedOp);
    transformedOp.version = doc.version;
    doc.applyOperation(transformedOp);

    socket.to(sessionId).emit('operation', {
      filePath,
      operation: transformedOp,
      userId: socket.id
    });
  });

  // Cursor position updates
  socket.on('cursor-move', ({ sessionId, filePath, cursor }) => {
    const user = users.get(socket.id);
    if (user) {
      user.cursor = cursor;
      socket.to(sessionId).emit('cursor-update', {
        userId: socket.id,
        filePath,
        cursor,
        username: user.username,
        color: user.color
      });
    }
  });

  // Disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    const userId = socket.id;

    sessions.forEach((session, sessionId) => {
      if (session.users.has(userId)) {
        session.users.delete(userId);
        io.to(sessionId).emit('user-left', { userId });

        if (session.users.size === 0) {
          sessions.delete(sessionId);
          console.log(`Session ${sessionId} closed.`);
        }
      }
    });
    users.delete(userId);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});