const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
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

// Store active documents and sessions
const documents = new Map();
const sessions = new Map();
const users = new Map();

// Document structure
class Document {
  constructor(id) {
    this.id = id;
    this.content = '';
    this.version = 0;
    this.operations = [];
    this.users = new Set();
  }

  applyOperation(operation) {
    this.operations.push(operation);
    this.version++;
    return operation;
  }
}

// Operational Transform implementation
class OTServer {
  static transform(op1, op2) {
    // Simple character-level OT
    if (op1.type === 'insert' && op2.type === 'insert') {
      if (op1.position < op2.position) {
        return { ...op2, position: op2.position + op1.text.length };
      } else if (op1.position > op2.position) {
        return { ...op1, position: op1.position + op2.text.length };
      } else {
        // Same position - use client ID to determine order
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

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Join or create document session
  socket.on('join-document', ({ documentId, username }) => {
    let doc = documents.get(documentId);
    if (!doc) {
      doc = new Document(documentId);
      documents.set(documentId, doc);
    }

    socket.join(documentId);
    doc.users.add(socket.id);

    const user = {
      id: socket.id,
      username: username || `User_${socket.id.slice(0, 4)}`,
      color: `#${Math.floor(Math.random()*16777215).toString(16)}`,
      cursor: { line: 0, column: 0 }
    };
    users.set(socket.id, user);

    // Send current document state
    socket.emit('document-loaded', {
      content: doc.content,
      version: doc.version,
      users: Array.from(doc.users).map(uid => users.get(uid))
    });

    // Notify others
    socket.to(documentId).emit('user-joined', user);

    console.log(`User ${user.username} joined document ${documentId}`);
  });

  // Handle operations
  socket.on('operation', ({ documentId, operation }) => {
    const doc = documents.get(documentId);
    if (!doc) return;

    // Apply operation with OT
    let transformedOp = operation;

    // Transform against concurrent operations
    const concurrentOps = doc.operations.filter(op =>
      op.version >= operation.baseVersion
    );

    for (const concurrentOp of concurrentOps) {
      transformedOp = OTServer.transform(concurrentOp, transformedOp);
    }

    // Apply to document
    doc.content = OTServer.applyOperation(doc.content, transformedOp);
    transformedOp.version = doc.version;
    doc.applyOperation(transformedOp);

    // Broadcast to other clients
    socket.to(documentId).emit('operation', {
      operation: transformedOp,
      userId: socket.id
    });

    console.log(`Operation applied: ${transformedOp.type} at ${transformedOp.position}`);
  });

  // Cursor position updates
  socket.on('cursor-move', ({ documentId, cursor }) => {
    const user = users.get(socket.id);
    if (user) {
      user.cursor = cursor;
      socket.to(documentId).emit('cursor-update', {
        userId: socket.id,
        cursor,
        username: user.username,
        color: user.color
      });
    }
  });

  // Selection updates
  socket.on('selection-change', ({ documentId, selection }) => {
    const user = users.get(socket.id);
    if (user) {
      socket.to(documentId).emit('selection-update', {
        userId: socket.id,
        selection,
        username: user.username,
        color: user.color
      });
    }
  });

  // Disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);

    // Remove user from all documents
    documents.forEach((doc, docId) => {
      if (doc.users.has(socket.id)) {
        doc.users.delete(socket.id);
        io.to(docId).emit('user-left', { userId: socket.id });

        // Clean up empty documents
        if (doc.users.size === 0) {
          documents.delete(docId);
          console.log(`Document ${docId} deleted (no active users)`);
        }
      }
    });

    users.delete(socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
