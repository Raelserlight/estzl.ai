const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema(
  {
    sessionId: { type: String, default: 'default_session' },
    role: { type: String, required: true }, // 'user' หรือ 'model'
    content: { type: String, required: true },
    provider: { type: String, required: true } // 'groq' หรือ 'gemini'
  },
  { timestamps: true }
);

module.exports = mongoose.model('Chat', chatSchema);