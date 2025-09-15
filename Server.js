const express = require('express');
const fetch = require('node-fetch');
const bodyParser = require('body-parser');
const multer = require('multer');
const Tesseract = require('tesseract.js');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '5mb' }));

const upload = multer({ storage: multer.memoryStorage() });

// IMPORTANT: Put your Murf API key in an environment variable for safety
// On Windows (CMD): set MURF_API_KEY=ap2_xxx
// On PowerShell: $env:MURF_API_KEY="ap2_xxx"
// On macOS/Linux: export MURF_API_KEY=ap2_xxx
const API_KEY = process.env.MURF_API_KEY || 'REPLACE_WITH_YOUR_MURF_KEY';

// Map UI voice IDs to Murf voices (adjust to real Murf voice IDs you have)
const VOICE_MAP = {
  'en-US-William': 'en-US-William',
  'en-UK-James': 'en-UK-James',
  'en-NG-Chinedu': 'en-NG-Chinedu',
  'en-US-Natalie': 'en-US-Natalie',
  'fr-FR-Claire': 'fr-FR-Claire',
  'zh-CN-Mei': 'zh-CN-Mei',
  // Avatars (example placeholders)
  'en-US-Charles': 'en-US-William',
  'en-US-Charlotte': 'en-US-Natalie',
  'en-US-Hazel': 'en-UK-James',
  'en-US-Harmony': 'fr-FR-Claire'
};

// Generate TTS and stream as audio
app.post('/api/speak', async (req, res) => {
  try {
    const { text, voice } = req.body;
    if (!text) return res.status(400).send('Missing text');
    const voiceId = VOICE_MAP[voice] || 'en-US-William';

    const response = await fetch('https://api.murf.ai/v1/speech/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text,
        voice: voiceId,
        format: 'mp3'
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(500).send(`Error generating speech: ${errText}`);
    }

    const audioBuffer = await response.buffer();
    res.set('Content-Type', 'audio/mpeg');
    res.send(audioBuffer);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Generate TTS and force download as file
app.post('/api/speak-file', async (req, res) => {
  try {
    const { text, voice, filename } = req.body;
    if (!text) return res.status(400).send('Missing text');
    const voiceId = VOICE_MAP[voice] || 'en-US-William';

    const response = await fetch('https://api.murf.ai/v1/speech/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text,
        voice: voiceId,
        format: 'mp3'
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(500).send(`Error generating speech: ${errText}`);
    }

    const audioBuffer = await response.buffer();
    const safeName = (filename && filename.replace(/[^\w.-]/g, '_')) || 'Sammy-TTS.mp3';
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': `attachment; filename="${safeName}"`
    });
    res.send(audioBuffer);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// OCR endpoint
app.post('/api/ocr', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });
    const result = await Tesseract.recognize(req.file.buffer, 'eng');
    res.json({ text: result.data.text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'OCR failed' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Sammy Studio API running at http://localhost:${PORT}`));
