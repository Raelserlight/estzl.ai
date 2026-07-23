const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema(
  {
    
    userId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    sessionId: { type: String, default: 'default_session' },
    role: { type: String, required: true }, 
    content: { type: String, required: true },
    provider: { type: String, required: true } 
  },
  { timestamps: true }
);

module.exports = mongoose.model('Chat', chatSchema);