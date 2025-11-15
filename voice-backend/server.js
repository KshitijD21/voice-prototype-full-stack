const WebSocket = require('ws');
const readline = require('readline');

// Create WebSocket server on port 8000
const wss = new WebSocket.Server({ port: 8000 });

console.log('🚀 WebSocket server running on ws://localhost:8000');
console.log('👂 Waiting for frontend to connect...\n');

// Store connected clients
const clients = new Set();

// Setup readline for terminal input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// When a client connects
wss.on('connection', (ws) => {
  console.log('✅ Frontend connected!');
  clients.add(ws);

  // Send welcome message
  ws.send(JSON.stringify({
    type: 'connection',
    message: 'Backend connected successfully'
  }));

  // When we receive a message from frontend
  ws.on('message', (data) => {
    const message = JSON.parse(data.toString());

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📥 USER SAID:');
    console.log(`   "${message.text}"`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Prompt for response
    rl.question('💬 Type your response: ', (response) => {
      if (response.trim()) {
        console.log(`\n📤 Sending to frontend: "${response}"\n`);

        // Send response back to frontend
        ws.send(JSON.stringify({
          type: 'response',
          text: response.trim()
        }));
      }

      console.log('👂 Listening for next message...\n');
    });
  });

  // When client disconnects
  ws.on('close', () => {
    console.log('❌ Frontend disconnected');
    clients.delete(ws);
  });

  // Handle errors
  ws.on('error', (error) => {
    console.error('❌ WebSocket error:', error);
    clients.delete(ws);
  });
});

// Handle server errors
wss.on('error', (error) => {
  console.error('❌ Server error:', error);
});

console.log('Type responses in this terminal when messages arrive!\n');
