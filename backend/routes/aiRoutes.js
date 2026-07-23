const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { Groq } = require('groq-sdk');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Chat = require('../models/Chat');
const { ESTAZOLAM_SYSTEM_PROMPT } = require('../config/systemPrompt');
const authMiddleware = require('../middleware/auth');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

router.post('/chat', authMiddleware, async (req, res) => {
  try {
    const { provider = 'groq', message, sessionId } = req.body;
    const userId = req.user.id;

    if (!message || !sessionId) {
      return res.status(400).json({ error: 'กรุณาส่ง message และ sessionId มาด้วย' });
    }

    const history = await Chat.find({ sessionId, userId }).sort({ createdAt: 1 });
    await Chat.create({ userId, sessionId, role: 'user', content: message, provider });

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
      const geminiModels = [
        'gemini-3.6-flash',
        'gemini-3.5-flash-lite',
        'gemini-3.5-flash',
        'gemini-3-flash-preview',
        'gemini-3.1-flash-lite',
        'gemini-flash-lite-latest'
      ];

      let formattedHistory = [];
      let nextExpectedRole = 'user';

      history.forEach(h => {
        const role = h.role === 'model' ? 'model' : 'user';
        if (role === nextExpectedRole) {
          formattedHistory.push({
            role: role,
            parts: [{ text: h.content || ' ' }]
          });
          nextExpectedRole = role === 'user' ? 'model' : 'user';
        }
      });

      if (formattedHistory.length > 0 && formattedHistory[formattedHistory.length - 1].role === 'user') {
        formattedHistory.pop();
      }

      for (const m of geminiModels) {
        try {
          console.log(`[Gemini] กำลังลองใช้โมเดล: ${m}...`);
          const model = genAI.getGenerativeModel({
            model: m,
            systemInstruction: ESTAZOLAM_SYSTEM_PROMPT
          });

          const chat = model.startChat({ history: formattedHistory });
          const result = await chat.sendMessage(message);
          reply = result.response.text();

          if (reply) {
            modelName = `Gemini (${m})`;
            break;
          }
        } catch (err) {
          console.warn(`Gemini โมเดล ${m} เกิดข้อผิดพลาด (${err.message}) -> กำลังสลับไปใช้โมเดลถัดไป...`);
        }
      }

    } else {
      return res.status(400).json({ error: 'ไม่พบ Provider ที่ระบุ' });
    }

    if (!reply) {
      return res.status(500).json({ error: 'โมเดลนี้ในระบบไม่สามารถตอบได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง' });
    }

    // เซฟคำตอบ AI ลง DB
    await Chat.create({ userId, sessionId, role: 'model', content: reply, provider });

    res.json({ provider, model: modelName, reply });

  } catch (error) {
    console.error('AI Route Error:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์', details: error.message });
  }
});

router.get('/sessions', authMiddleware, async (req, res) => {
  try {
    const sessions = await Chat.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(req.user.id) } },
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

router.get('/history', authMiddleware, async (req, res) => {
  try {
    const { sessionId = 'default_session' } = req.query;
    const history = await Chat.find({ sessionId, userId: req.user.id }).sort({ createdAt: 1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'ดึงประวัติไม่สำเร็จ' });
  }
});

router.get('/history/:sessionId', authMiddleware, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const history = await Chat.find({ sessionId, userId: req.user.id }).sort({ createdAt: 1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'ดึงประวัติไม่สำเร็จ' });
  }
});

router.delete('/session/:sessionId', authMiddleware, async (req, res) => {
  try {
    const { sessionId } = req.params;
    await Chat.deleteMany({ sessionId, userId: req.user.id });
    res.json({ message: 'ลบประวัติห้องนี้เรียบร้อยแล้ว' });
  } catch (error) {
    res.status(500).json({ error: 'ลบประวัติไม่สำเร็จ' });
  }
});

module.exports = router;