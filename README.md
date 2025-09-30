# Collaborative Code Editor

A real-time collaborative code editor built with React, Node.js, WebSockets, and Monaco Editor. Multiple users can edit the same document simultaneously with conflict resolution using Operational Transformation (OT).

## Features

- **Real-time Collaboration**: Multiple users can edit simultaneously
- **Operational Transform**: Advanced conflict resolution for concurrent edits
- **Live Cursors**: See where other users are typing in real-time
- **User Presence**: Track who's currently in the session
- **Monaco Editor**: Full-featured code editor with syntax highlighting
- **Multi-Language Support**: JavaScript, TypeScript, Python, and more
- **Session Management**: Create or join document sessions with custom IDs

## Tech Stack

### Backend
- Node.js + Express
- Socket.IO for WebSocket communication
- Custom OT (Operational Transform) implementation

### Frontend
- React 19
- Monaco Editor (VS Code's editor)
- Socket.IO Client
- Vite for build tooling

## Architecture

### Operational Transform
The editor uses a character-level OT algorithm to resolve conflicts when multiple users edit the same document simultaneously. Operations are transformed against concurrent operations to maintain consistency.

### WebSocket Communication
Real-time updates are pushed using Socket.IO:
- Document operations (insert/delete)
- Cursor positions
- User join/leave events
- Session synchronization

## Installation

### Prerequisites
- Node.js 16+
- npm or yarn

### Setup

1. Clone the repository:
```bash
cd collaborative-code-editor
```

2. Install dependencies for both server and client:
```bash
npm install
cd client && npm install && cd ..
```

## Running the Application

### Development Mode

Run both server and client concurrently:
```bash
npm run dev
```

Or run them separately:

**Terminal 1 - Server:**
```bash
npm run server
```

**Terminal 2 - Client:**
```bash
npm run client
```

The server runs on `http://localhost:3001`
The client runs on `http://localhost:5173`

## Usage

1. Open `http://localhost:5173` in your browser
2. Enter a username
3. Optionally specify a document ID (or use default)
4. Click "Join Session"
5. Share the document ID with collaborators
6. Start coding together!

## Project Structure

```
collaborative-code-editor/
├── server/
│   └── index.js           # WebSocket server & OT implementation
├── client/
│   ├── src/
│   │   ├── App.jsx        # Main React component
│   │   └── App.css        # Styles
│   └── package.json
├── package.json
└── README.md
```

## Key Components

### Server (server/index.js)
- **OTServer**: Operational transform implementation
- **Document**: Document state management
- **Socket.IO handlers**: Real-time event handling

### Client (client/src/App.jsx)
- **Monaco Editor integration**: Code editing interface
- **Socket.IO client**: Real-time communication
- **Cursor tracking**: Remote user cursor visualization
- **Operation handling**: Local and remote change management

## How It Works

1. **User joins**: Client connects via WebSocket and joins a document session
2. **Local edits**: User types → generates operation → sends to server
3. **Server receives**: Operation is transformed against concurrent operations
4. **Broadcast**: Transformed operation is sent to all other clients
5. **Apply changes**: Each client applies the operation to their editor
6. **Cursor sync**: Cursor positions are broadcasted in real-time

## Operational Transform Example

When two users edit simultaneously:
```
User A: Insert "X" at position 5
User B: Insert "Y" at position 5

OT Transform:
- Determines insertion order based on client ID
- Adjusts positions to maintain consistency
- Both users end up with same final state
```

## Future Enhancements

- [ ] Persistent storage (MongoDB/PostgreSQL)
- [ ] Authentication & authorization
- [ ] Version history & time travel
- [ ] Code execution (sandbox)
- [ ] Rich presence (user avatars, status)
- [ ] File tree for multi-file editing
- [ ] Syntax error highlighting
- [ ] Chat/comments system
- [ ] Export/download documents
- [ ] CRDT implementation (alternative to OT)

## Challenges & Solutions

### Challenge 1: Conflict Resolution
**Problem**: Multiple users editing the same position simultaneously
**Solution**: Operational Transform algorithm with version tracking

### Challenge 2: Cursor Synchronization
**Problem**: Showing accurate cursor positions for all users
**Solution**: Monaco decorations API with real-time position updates

### Challenge 3: State Consistency
**Problem**: Ensuring all clients have identical document state
**Solution**: Operation versioning and transformation pipeline

## Contributing

Contributions are welcome! Areas for improvement:
- Performance optimization for large documents
- Enhanced OT algorithm
- Mobile responsiveness
- Accessibility features

## License

MIT

## Acknowledgments

- Monaco Editor by Microsoft
- Socket.IO for real-time communication
- Operational Transform research papers
