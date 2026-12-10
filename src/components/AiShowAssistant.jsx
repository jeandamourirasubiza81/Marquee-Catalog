
import { useState } from "react";
import { askClaudeAboutShow } from "../services/claudeService";

export function AiShowAssistant({ show }) {
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState("");
  const [error, setError] = useState(null);

  async function handleFetchInsight() {
    if (!show) return;

    setLoading(true);
    setError(null);
    setInsight("");

    try {
      const prompt = `Provide two short points about "${show.title || show.name}":
1. Target audience.
2. A key reason to watch.

Summary: ${show.summary || "No summary available."}`;

      const res = await askClaudeAboutShow(show, prompt);

      setInsight(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel" style={{ marginTop: "16px" }}>
      <h2>Claude AI Assistant</h2>

      <button
        type="button"
        className="primary"
        onClick={handleFetchInsight}
        disabled={loading}
      >
        {loading ? "Analyzing show..." : "Analyze Show with AI"}
      </button>

      {error && (
        <div className="error" style={{ color: "red", marginTop: "8px" }}>
          {error}
        </div>
      )}

      {insight && (
        <div
          style={{
            marginTop: "12px",
            whiteSpace: "pre-line",
            lineHeight: "1.5",
          }}
        >
          {insight}
        </div>
      )}
    </div>
  );
}
