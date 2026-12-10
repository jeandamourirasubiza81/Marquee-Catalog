
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { askClaudeChat } from "../services/claudeService";

function FilmClapperIcon() {
  return (
    <span
      style={{
        fontSize: "26px",
        lineHeight: 1,
      }}
      aria-hidden="true"
    >
      ✨
    </span>
  );
}

// ============================================
// 1. FORMATTED TEXT WITH MARKDOWN
// ============================================

function FormattedText({ text }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ children }) => (
          <p
            style={{
              margin: "0 0 10px",
              lineHeight: 1.6,
            }}
          >
            {children}
          </p>
        ),

        h1: ({ children }) => (
          <h3 style={{ fontSize: "18px", margin: "12px 0 8px" }}>
            {children}
          </h3>
        ),

        h2: ({ children }) => (
          <h3 style={{ fontSize: "16px", margin: "12px 0 8px" }}>
            {children}
          </h3>
        ),

        h3: ({ children }) => (
          <h4 style={{ fontSize: "14px", margin: "10px 0 6px" }}>
            {children}
          </h4>
        ),

        strong: ({ children }) => (
          <strong style={{ fontWeight: 700 }}>
            {children}
          </strong>
        ),

        em: ({ children }) => <em>{children}</em>,

        ul: ({ children }) => (
          <ul style={{ paddingLeft: "20px", margin: "8px 0" }}>
            {children}
          </ul>
        ),

        ol: ({ children }) => (
          <ol style={{ paddingLeft: "20px", margin: "8px 0" }}>
            {children}
          </ol>
        ),

        li: ({ children }) => (
          <li style={{ marginBottom: "5px" }}>
            {children}
          </li>
        ),

        table: ({ children }) => (
          <div
            style={{
              width: "100%",
              overflowX: "auto",
              margin: "12px 0",
            }}
          >
            <table
              style={{
                width: "100%",
                minWidth: "280px",
                borderCollapse: "collapse",
                fontSize: "12px",
                textAlign: "left",
              }}
            >
              {children}
            </table>
          </div>
        ),

        thead: ({ children }) => (
          <thead style={{ backgroundColor: "#1b4d3e" }}>
            {children}
          </thead>
        ),

        th: ({ children }) => (
          <th
            style={{
              padding: "9px",
              color: "#faf7f0",
              border: "1px solid #cfc5b2",
              fontWeight: 700,
            }}
          >
            {children}
          </th>
        ),

        td: ({ children }) => (
          <td
            style={{
              padding: "9px",
              border: "1px solid #ded6c6",
              verticalAlign: "top",
            }}
          >
            {children}
          </td>
        ),

        tr: ({ children }) => (
          <tr style={{ backgroundColor: "#faf7f0" }}>
            {children}
          </tr>
        ),

        blockquote: ({ children }) => (
          <blockquote
            style={{
              margin: "10px 0",
              paddingLeft: "12px",
              borderLeft: "3px solid #1b4d3e",
              color: "#5c574e",
            }}
          >
            {children}
          </blockquote>
        ),

        a: ({ children, href }) => (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            style={{
              color: "#1b4d3e",
              textDecoration: "underline",
            }}
          >
            {children}
          </a>
        ),

        hr: () => (
          <hr
            style={{
              border: 0,
              borderTop: "1px solid #ded6c6",
              margin: "12px 0",
            }}
          />
        ),

        code: ({ children }) => (
          <code
            style={{
              backgroundColor: "#e5dfd2",
              padding: "2px 5px",
              borderRadius: "4px",
              fontSize: "12px",
              overflowWrap: "anywhere",
            }}
          >
            {children}
          </code>
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

// ============================================
// 2. CODE BLOCK WITH COPY BUTTON
// ============================================

function CodeBlockMessage({ code, language }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Could not copy code:", error);
      setCopied(false);
    }
  }

  return (
    <div
      style={{
        width: "100%",
        minWidth: 0,
        margin: "12px 0",
        borderRadius: "10px",
        overflow: "hidden",
        backgroundColor: "#17221e",
        border: "1px solid #34483e",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "9px 12px",
          backgroundColor: "#26382f",
          color: "#faf7f0",
          borderBottom: "1px solid #405347",
        }}
      >
        <span
          style={{
            fontSize: "11px",
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          {language || "CODE"}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            padding: "5px 9px",
            borderRadius: "6px",
            border: "1px solid #607468",
            backgroundColor: "transparent",
            color: "#faf7f0",
            fontSize: "11px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {copied ? "✓ Copied!" : "Copy code"}
        </button>
      </div>

      <pre
        style={{
          margin: 0,
          padding: "14px",
          overflowX: "auto",
          color: "#e5eee8",
          fontSize: "12px",
          lineHeight: 1.7,
          fontFamily: "monospace",
          whiteSpace: "pre",
          tabSize: 2,
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

// ============================================
// 3. MESSAGE FORMATTER
// ============================================

function FormattedMessageText({ text }) {
  const codePattern =
    /```([a-zA-Z0-9_+-]*)[ \t]*\r?\n([\s\S]*?)```/g;

  const parts = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = codePattern.exec(text)) !== null) {
    const normalText = text.slice(lastIndex, match.index);

    if (normalText) {
      parts.push(
        <div key={key++}>
          <FormattedText text={normalText} />
        </div>
      );
    }

    parts.push(
      <CodeBlockMessage
        key={key++}
        language={match[1] || "code"}
        code={match[2].replace(/\n$/, "")}
      />
    );

    lastIndex = codePattern.lastIndex;
  }

  const remainingText = text.slice(lastIndex);

  if (remainingText) {
    parts.push(
      <div key={key++}>
        <FormattedText text={remainingText} />
      </div>
    );
  }

  return <>{parts}</>;
}

// ============================================
// 4. FLOATING AI WIDGET
// ============================================

export function FloatingAiWidget({
  shows = [],
  sortBy = "",
  onChangeSort,
  onOpenShow,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Welcome to the screening room! I'm Marquee AI, created by Jean d'Amour Irasubiza. Ask me how the catalog works, discover shows, or get help using the application.",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
      });
    }
  }, [messages, loading, isOpen]);

  async function handleSend(e) {
    e.preventDefault();

    if (!input.trim() || loading) return;

    const nextMessages = [
      ...messages,
      {
        role: "user",
        content: input.trim(),
      },
    ];

    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const apiMessages = nextMessages.map(({ role, content }) => ({
        role,
        content,
      }));

      const reply = await askClaudeChat(apiMessages, {
        shows: shows,
        sortBy: sortBy,
      });

      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: reply,
        },
      ]);
    } catch (err) {
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: err.message,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        bottom: "22px",
        right: "22px",
        zIndex: 1000,
        fontFamily: "inherit",
      }}
    >
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Marquee AI Assistant"
          title="Ask Marquee AI"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "10px",
            padding: "11px 16px",
            borderRadius: "999px",
            backgroundColor: "#1b4d3e",
            color: "#faf7f0",
            border: "1px solid #143b2f",
            boxShadow: "0 10px 24px rgba(27, 77, 62, 0.28)",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: "14px",
            letterSpacing: "0.01em",
          }}
        >
          <span
            style={{
              display: "grid",
              placeItems: "center",
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              backgroundColor: "rgba(250, 247, 240, 0.14)",
            }}
          >
            <FilmClapperIcon />
          </span>

          <span>Ask Marquee AI</span>
        </button>
      ) : (
        <div
          style={{
            width: "360px",
            height: "480px",
            backgroundColor: "#faf7f0",
            color: "#1c1b18",
            borderRadius: "18px",
            border: "1px solid #ded6c6",
            boxShadow: "0 16px 38px rgba(28, 27, 24, 0.18)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "14px 16px",
              backgroundColor: "#1b4d3e",
              color: "#faf7f0",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <FilmClapperIcon />

              <div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: "14px",
                    lineHeight: 1.2,
                  }}
                >
                  Marquee AI Concierge
                </div>

                <div style={{ fontSize: "11px", opacity: 0.82 }}>
                  Catalog &amp; Show Guide
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              style={{
                background: "rgba(250, 247, 240, 0.14)",
                border: "none",
                color: "#faf7f0",
                borderRadius: "8px",
                width: "28px",
                height: "28px",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              ✕
            </button>
          </div>

          <div
            style={{
              flex: 1,
              padding: "14px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              fontSize: "13.5px",
            }}
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";

              return (
                <div
                  key={idx}
                  style={{
                    alignSelf: isUser ? "flex-end" : "flex-start",
                    maxWidth: "86%",
                    minWidth: 0,
                    padding: "10px 13px",
                    borderRadius: isUser
                      ? "14px 14px 4px 14px"
                      : "14px 14px 14px 4px",
                    backgroundColor: isUser ? "#1b4d3e" : "#efe9dc",
                    color: isUser ? "#faf7f0" : "#1c1b18",
                    border: isUser ? "none" : "1px solid #e0d8c8",
                    lineHeight: 1.5,
                    overflowWrap: "anywhere",
                    boxSizing: "border-box",
                  }}
                >
                  <FormattedMessageText text={msg.content} />
                </div>
              );
            })}

            {loading && (
              <div
                style={{
                  alignSelf: "flex-start",
                  padding: "8px 12px",
                  borderRadius: "12px",
                  backgroundColor: "#efe9dc",
                  color: "#5c574e",
                  fontSize: "12.5px",
                }}
              >
                Thinking...
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSend}
            style={{
              display: "flex",
              gap: "8px",
              padding: "10px 12px",
              backgroundColor: "#f3eee3",
              borderTop: "1px solid #ded6c6",
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Marquee AI about movies, TV shows, or the catalog..."
              style={{
                flex: 1,
                minWidth: 0,
                padding: "9px 12px",
                borderRadius: "999px",
                border: "1px solid #cfc5b2",
                backgroundColor: "#ffffff",
                color: "#1c1b18",
                fontSize: "13px",
                outline: "none",
              }}
            />

            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "9px 14px",
                borderRadius: "999px",
                border: "none",
                backgroundColor: "#1b4d3e",
                color: "#faf7f0",
                fontWeight: 600,
                fontSize: "13px",
                cursor: loading ? "not-allowed" : "pointer",
              }}
            >
              Ask Marquee
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
