import { config } from "../config.js";
import { fail } from "../errors.js";

// The rest of the server never names a vendor. Point LLM_BASE_URL at any
// OpenAI-compatible /chat/completions endpoint.
export async function complete(messages) {
  if (!config.llmApiKey) {
    throw fail(
      503,
      "LLM_UNAVAILABLE",
      "Set LLM_API_KEY in server/.env to use the assistant."
    );
  }

  let response;
  try {
    response = await fetch(`${config.llmBaseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.llmApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.llmModel,
        temperature: 0.4,
        messages,
      }),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw fail(502, "LLM_ERROR", "The assistant did not respond.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw fail(502, "LLM_ERROR", data.error?.message || "The assistant request failed.");
  }

  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw fail(502, "LLM_ERROR", "The assistant returned an empty response.");
  }
  return text;
}
