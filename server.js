const express = require("express");
const cors = require("cors");

const app = express();
const path = require("path");
app.use(express.static(path.join(__dirname, "public")));
app.use(cors());
app.use(express.json());
const TEXT_TO_MORSE = {
  A: ".-",    B: "-...",  C: "-.-.",  D: "-..",   E: ".",
  F: "..-.",  G: "--.",   H: "....",  I: "..",    J: ".---",
  K: "-.-",   L: ".-..",  M: "--",    N: "-.",    O: "---",
  P: ".--.",  Q: "--.-",  R: ".-.",   S: "...",   T: "-",
  U: "..-",   V: "...-",  W: ".--",   X: "-..-",  Y: "-.--",
  Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-",
  "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.",
  ".": ".-.-.-", ",": "--..--", "?": "..--..", "'": ".----.",
  "!": "-.-.--", "/": "-..-.", "(": "-.--.", ")": "-.--.-",
  "&": ".-...", ":": "---...", ";": "-.-.-.", "=": "-...-",
  "+": ".-.-.", "-": "-....-", "_": "..--.-", "\"": ".-..-.",
  "$": "...-..-", "@": ".--.-."
};

// Reverse map
const MORSE_TO_TEXT = Object.fromEntries(
  Object.entries(TEXT_TO_MORSE).map(([k, v]) => [v, k])
);

// 2) Helpers
function isProbablyMorse(input) {
  return /^[.\-\/\s]+$/.test(input.trim());
}

function textToMorse(text, { strict = true } = {}) {
  const upper = text.toUpperCase();

  // Split by spaces to keep word boundaries
  // words -> letters -> morse, join letters with space, words with " / "
  const words = upper.split(/\s+/);
  const morseWords = [];

  for (const word of words) {
    const morseLetters = [];
    for (const ch of word) {
      if (TEXT_TO_MORSE[ch]) {
        morseLetters.push(TEXT_TO_MORSE[ch]);
      } else {
        if (strict) {
          throw new Error(`Unsupported character: "${ch}"`);
        } else {
          // skip unsupported chars in non-strict mode
          // or you can replace with "?" marker
        }
      }
    }
    morseWords.push(morseLetters.join(" "));
  }

  return morseWords.join(" / ");
}

function morseToText(morse, { strict = true } = {}) {
  const normalized = morse.trim().replace(/\s+/g, " ");
  const wordParts = normalized.split(" / ").flatMap(part => part.split("/").map(p => p.trim())).filter(Boolean);

  const words = [];

  for (const word of wordParts) {
    if (!word) continue;

    const symbols = word.split(" ").filter(Boolean);
    const letters = [];

    for (const sym of symbols) {
      if (MORSE_TO_TEXT[sym]) {
        letters.push(MORSE_TO_TEXT[sym]);
      } else {
        if (strict) {
          throw new Error(`Invalid Morse sequence: "${sym}"`);
        } else {
          letters.push("?"); // mark unknown
        }
      }
    }

    words.push(letters.join(""));
  }

  return words.join(" ");
}
app.post("/to-morse", (req, res) => {
  try {
    const { text, strict = true } = req.body || {};
    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "text is required and must be a non-empty string" });
    }
    const morse = textToMorse(text, { strict });
    return res.json({ inputType: "text", text, morse });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.post("/to-text", (req, res) => {
  try {
    const { morse, strict = true } = req.body || {};
    if (typeof morse !== "string" || !morse.trim()) {
      return res.status(400).json({ error: "morse is required and must be a non-empty string" });
    }
    if (!isProbablyMorse(morse)) {
      return res.status(400).json({ error: "Input does not look like Morse (allowed: . - space /)" });
    }
    const text = morseToText(morse, { strict });
    return res.json({ inputType: "morse", morse, text });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});
app.post("/convert", (req, res) => {
  try {
    const { input, strict = true } = req.body || {};
    if (typeof input !== "string" || !input.trim()) {
      return res.status(400).json({ error: "input is required and must be a non-empty string" });
    }

    if (isProbablyMorse(input)) {
      const text = morseToText(input, { strict });
      return res.json({ detected: "morse", input, output: text });
    } else {
      const morse = textToMorse(input, { strict });
      return res.json({ detected: "text", input, output: morse });
    }
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API running on port ${PORT}`));
