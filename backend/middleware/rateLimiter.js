const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 นาที
  max: 20, // จำกัด 20 Request ต่อนาที ต่อ IP
  message: {
    status: 429,
    error: 'ใจเย็นวัยรุ่น! ยิง API ถี่เกินไปละ คอมเครื่องนี้กด Rate Limit ไว้ รออีก 1 นาทีค่อยลองใหม่'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = apiLimiter;