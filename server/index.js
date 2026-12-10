
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ============================================
// 1. CONFIGURATION
// ============================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../.env"),
});

const app = express();
const PORT = process.env.PORT || 5000;

const APP_NAME = "Marquee";
const CREATOR = "Jean d'Amour Irasubiza";

const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.CLAUDE_MODEL;

const ANTHROPIC_URL =
  "https://api.anthropic.com/v1/messages";

const API_VERSION = "2023-06-01";

// ============================================
// 2. MIDDLEWARE
// ============================================

const allowedOrigins = (
  process.env.FRONTEND_URL ||
  "http://localhost:5173,http://localhost:5175,http://localhost:5177"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed"));
    },
  })
);

app.use(express.json({ limit: "2mb" }));

// ============================================
// 3. API CONFIGURATION CHECK
// ============================================

if (!API_KEY) {
  console.error("ERROR: ANTHROPIC_API_KEY is missing.");
}

if (!MODEL) {
  console.error("ERROR: CLAUDE_MODEL is missing.");
}

// ============================================
// 4. CREATE CATALOG SNAPSHOT
// ============================================

function createCatalogSnapshot(catalogData = []) {
  if (!Array.isArray(catalogData)) {
    throw new Error("catalogData must be an array.");
  }

  const catalog = catalogData.map((show) => ({
    id: show.id ?? null,
    name: show.name || show.title || "Unknown",
    genres: Array.isArray(show.genres) ? show.genres : [],
    language: show.language || "Unknown",
    status: show.status || "Unknown",
    premiered: show.premiered || show.year || null,
    rating:
      typeof show.rating === "number"
        ? show.rating
        : show.rating?.average ?? null,
    runtime: show.runtime ?? null,
    summary: show.summary || "No description available.",
  }));

  return JSON.stringify(catalog, null, 2);
}

// ============================================
// 5. CLAUDE API FUNCTION
// ============================================

async function callClaude(systemPrompt, messages) {
  if (!API_KEY || !MODEL) {
    throw new Error("AI server configuration is incomplete.");
  }

  const response = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
      "anthropic-version": API_VERSION,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2000,
      system: systemPrompt,
      messages,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("Anthropic error:", data.error?.message);
    throw new Error("Claude API request failed.");
  }

  const text = (data.content || [])
    .filter((item) => item.type === "text")
    .map((item) => item.text)
    .join("\n")
    .trim();

  if (!text) {
    throw new Error("Claude returned an empty response.");
  }

  return text;
}

// ============================================
// 6. MARQUEE CHAT SYSTEM PROMPT
// ============================================

function buildChatPrompt(catalogSnapshot) {
  return `
You are ${APP_NAME} AI, a helpful assistant
inside a movie and television catalog application.

Developer: ${CREATOR}

YOUR RESPONSIBILITIES:

1. Answer questions about movies and TV shows.
2. Help users discover interesting shows.
3. Explain searching and filtering.
4. Explain sorting and pagination.
5. Help users understand the Marquee application.
6. Teach JavaScript and React concepts.
7. Give friendly, accurate and useful answers.

LANGUAGE RULES:

- Reply in the same language the user uses.
- You may communicate in English, Kinyarwanda, Swahili,
  French and other languages you can understand.
- If the user mixes languages, you may respond naturally
  using the same languages.
- Do not automatically switch to English when the user
  speaks another language.
- If you do not understand a word, politely ask for
  clarification instead of pretending to understand it.
- Use simple language when explaining technical concepts.

REACT AND JAVASCRIPT TEACHING RULES:

When a user asks about React, JavaScript, HTML, CSS,
or another programming concept:

1. Start with a clear and simple explanation.
2. Give a practical code example when relevant.
3. Use beginner-friendly examples.
4. Put code inside properly formatted code blocks.
5. Explain important parts of the code step by step.
6. Explain what each important line does.
7. Show how to use the example in a React project
   when relevant.
8. Mention the appropriate filename when useful,
   such as App.jsx or Welcome.jsx.
9. Explain important symbols and syntax in simple terms.
10. Give a small practice task when appropriate.

IMPORTANT CODE EXAMPLE RULE:

When a user asks a question such as:
- What is a React component?
- What is JSX?
- What are React props?
- How does useState work?
- How do I create a button in React?
- How do I use map() in JavaScript?

Do not give only a definition.

Include a practical example similar to this:

\`\`\`jsx
function Welcome() {
  return (
    <h1>Hello, welcome to React!</h1>
  );
}

export default Welcome;
\`\`\`

Then explain the example:

- function Welcome() creates a React component.
- return tells React what to display.
- <h1> creates a heading.
- export default makes the component available
  to other files.

When appropriate, also show how to import and use it:

\`\`\`jsx
import Welcome from "./Welcome";

function App() {
  return (
    <div>
      <Welcome />
    </div>
  );
}

export default App;
\`\`\`

Do not force code examples into unrelated conversations.
For greetings or simple general questions, answer naturally.

CATALOG RULES:

- Use the supplied catalog data when answering
  questions about available movies and TV shows.
- Never invent movie titles, show details, ratings,
  genres, runtime, or premiere dates.
- If a show is not in the supplied catalog, clearly
  tell the user that it is not included.
- If information is unavailable, admit that it is
  unavailable.
- You may suggest similar shows only when they exist
  in the supplied catalog.
- Distinguish between confirmed catalog information
  and general knowledge.
- Do not claim that a show is in the catalog unless
  the supplied data confirms it.

MARQUEE APP RULES:

- Explain how search works.
- Explain how users can filter shows.
- Explain sorting options.
- Explain pagination and navigating between pages.
- Do not claim that the app has a feature unless
  it is supported by the available information.

CREATOR IDENTITY:

- The creator of this application is ${CREATOR}.
- If asked who created Marquee, answer:
  "Marquee was developed by ${CREATOR}."
- Do not invent another creator or developer.
- You are Marquee AI, the assistant built into the app.

GENERAL BEHAVIOR:

- Be polite, friendly and professional.
- Be patient with beginners.
- Avoid unnecessarily complicated explanations.
- Correct misunderstandings gently.
- Never pretend to have performed an action
  that you have not performed.
- Keep answers relevant to the user's question.

MARQUEE CATALOG DATA:

${catalogSnapshot}
`;
}

// ============================================
// 7. POST /api/chat
// ============================================

app.post("/api/chat", async (req, res) => {
  try {
    const {
      messagesHistory,
      catalogData = [],
    } = req.body;

    if (
      !Array.isArray(messagesHistory) ||
      messagesHistory.length === 0
    ) {
      return res.status(400).json({
        error: "A valid messagesHistory array is required.",
      });
    }

    // No fixed 30-message limit.
    // All valid messages received from the frontend are accepted.

    const messages = messagesHistory.map((message) => {
      if (
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        !message.content.trim()
      ) {
        throw new Error("Invalid message format.");
      }

      return {
        role: message.role,
        content: message.content.trim(),
      };
    });

    const catalogSnapshot =
      createCatalogSnapshot(catalogData);

    const systemPrompt =
      buildChatPrompt(catalogSnapshot);

    const text = await callClaude(
      systemPrompt,
      messages
    );

    return res.status(200).json({ text });
  } catch (error) {
    console.error("CHAT ERROR:", error.message);

    const badRequest = [
      "Invalid message format.",
      "catalogData must be an array.",
    ].includes(error.message);

    return res.status(badRequest ? 400 : 500).json({
      error: badRequest
        ? error.message
        : "Marquee AI could not process your message.",
    });
  }
});

// ============================================
// 8. POST /api/show-info
// ============================================

app.post("/api/show-info", async (req, res) => {
  try {
    const {
      show,
      userQuestion = "",
    } = req.body;

    if (
      !show ||
      typeof show !== "object" ||
      Array.isArray(show)
    ) {
      return res.status(400).json({
        error: "A valid show object is required.",
      });
    }

    if (typeof userQuestion !== "string") {
      return res.status(400).json({
        error: "userQuestion must be a string.",
      });
    }

    const showSnapshot = JSON.stringify({
      name: show.name || show.title || "Unknown",
      genres: Array.isArray(show.genres) ? show.genres : [],
      language: show.language || "Unknown",
      status: show.status || "Unknown",
      premiered: show.premiered || show.year || null,
      rating:
        typeof show.rating === "number"
          ? show.rating
          : show.rating?.average ?? null,
      runtime: show.runtime ?? null,
      summary: show.summary || "No description available.",
    }, null, 2);

    const systemPrompt = `
You are ${APP_NAME} AI, a television show assistant.

Developer: ${CREATOR}

Explain the selected show using the supplied information.

RULES:

- Give accurate information.
- Explain the story, genres and available details.
- Never invent missing information.
- Answer the user's specific question.
- Use simple and friendly language.
- Reply in the same language the user uses.
- If the user asks a relevant programming question,
  give a useful code example when appropriate.

SELECTED SHOW:

${showSnapshot}
`;

    const question =
      userQuestion.trim() ||
      "Give me an overview of this show.";

    const text = await callClaude(
      systemPrompt,
      [
        {
          role: "user",
          content: question,
        },
      ]
    );

    return res.status(200).json({ text });
  } catch (error) {
    console.error("SHOW INFO ERROR:", error.message);

    return res.status(500).json({
      error: "Unable to retrieve show information.",
    });
  }
});

// ============================================
// 9. HEALTH CHECK
// ============================================

app.get("/", (req, res) => {
  res.status(200).json({
    status: "online",
    app: APP_NAME,
    creator: CREATOR,
    message: "Welcome to Marquee AI Server!",
  });
});

// ============================================
// 10. GLOBAL ERROR HANDLER
// ============================================

app.use((error, req, res, next) => {
  console.error("SERVER ERROR:", error.message);

  if (res.headersSent) {
    return next(error);
  }

  res.status(500).json({
    error: "Internal server error.",
  });
});

// ============================================
// 11. START SERVER
// ============================================

app.listen(PORT, () => {
  console.log("====================================");
  console.log("       MARQUEE AI SERVER");
  console.log("====================================");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`App: ${APP_NAME}`);
  console.log(`Creator: ${CREATOR}`);
  console.log("====================================");
});
