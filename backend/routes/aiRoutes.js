const express = require('express');
const router = express.Router();
const { Groq } = require('groq-sdk');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Chat = require('../models/Chat');
const { ESTAZOLAM_SYSTEM_PROMPT } = require('../config/systemPrompt');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// 1. ส่งข้อความ
router.post('/chat', async (req, res) => {
  try {
    const { provider = 'groq', message, sessionId } = req.body;

    if (!message || !sessionId) {
      return res.status(400).json({ error: 'กรุณาส่ง message และ sessionId มาด้วย' });
    }

    // ดึงประวัติทั้งหมดใน sessionId นี้
    const history = await Chat.find({ sessionId }).sort({ createdAt: 1 });

    // เซฟข้อความ user ลง DB
    await Chat.create({ sessionId, role: 'user', content: message, provider });

    let reply = '';
    let modelName = '';

    if (provider === 'groq') {
      modelName = 'Llama 3.1 (Groq)';
      const formattedMessages = [
        { role: 'system', content: ESTAZOLAM_SYSTEM_PROMPT },
        ...history.map(h => ({
          role: h.role === 'model' ? 'assistant' : 'user',
          content: h.content
        })),
        { role: 'user', content: message }
      ];

      const completion = await groq.chat.completions.create({
        messages: formattedMessages,
        model: 'llama-3.1-8b-instant',
      });

      reply = completion.choices[0]?.message?.content || 'ไม่มีคำตอบจาก Groq';

    } else if (provider === 'gemini') {
      modelName = 'Gemini 3.6 Flash';
      const model = genAI.getGenerativeModel({
        model: 'gemini-3.6-flash',
        systemInstruction: ESTAZOLAM_SYSTEM_PROMPT
      });

      // กรองประวัติไม่ให้บทบาทซ้ำติดกัน เพื่อป้องกัน Gemini Error 500
      let formattedHistory = [];
      history.forEach(h => {
        const role = h.role === 'model' ? 'model' : 'user';
        if (formattedHistory.length === 0 && role === 'model') return;
        if (formattedHistory.length > 0 && formattedHistory[formattedHistory.length - 1].role === role) return;
        
        formattedHistory.push({
          role,
          parts: [{ text: h.content }]
        });
      });

      const chat = model.startChat({ history: formattedHistory });
      const result = await chat.sendMessage(message);
      reply = result.response.text();

    } else {
      return res.status(400).json({ error: 'ไม่พบ Provider ที่ระบุ' });
    }

    // เซฟคำตอบ AI ลง DB
    await Chat.create({ sessionId, role: 'model', content: reply, provider });

    res.json({ provider, model: modelName, reply });

  } catch (error) {
    console.error('AI Route Error:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์', details: error.message });
  }
});

// 2. ดึงรายการ Session ทั้งหมด
router.get('/sessions', async (req, res) => {
  try {
    const sessions = await Chat.aggregate([
      { $sort: { createdAt: 1 } },
      {
        $group: {
          _id: '$sessionId',
          firstMessage: { $first: '$content' },
          lastUpdated: { $last: '$createdAt' }
        }
      },
      { $sort: { lastUpdated: -1 } }
    ]);
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ error: 'ดึงรายชื่อ Session ไม่สำเร็จ' });
  }
});

// 3. ดึงประวัติแชต (ดักแก้ 404 กรณี Frontend เรียก /history หรือ /history/:sessionId)
router.get('/history', async (req, res) => {
  try {
    const { sessionId = 'default_session' } = req.query;
    const history = await Chat.find({ sessionId }).sort({ createdAt: 1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'ดึงประวัติการคุยไม่สำเร็จ' });
  }
});

router.get('/history/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const history = await Chat.find({ sessionId }).sort({ createdAt: 1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'ดึงประวัติการคุยไม่สำเร็จ' });
  }
});

// 4. ลบแชตเฉพาะ Session
router.delete('/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    await Chat.deleteMany({ sessionId });
    res.json({ message: 'ลบประวัติห้องนี้เรียบร้อยแล้ว' });
  } catch (error) {
    res.status(500).json({ error: 'ลบประวัติไม่สำเร็จ' });
  }
});

module.exports = router;