// aiClient.ts

// 1. The Request is now just "Data" (String + ID)
// No more complex discriminated unions or mode switching here.
export type AiClientRequest = {
  prompt: string;       // The final string (built by your Factory or Builder)
  cacheId?: string;     // Optional: If present, enables Zero-Bandwidth at the API level
  signal?: AbortSignal; // For cancelling requests
};

export type AiClientResponse = {
  text: string;
};

// 2. The Client Function
// It sends prompts to the server route so API keys stay server-side.
export async function* aiClientStream({
  prompt,
  cacheId,
  signal,
}: AiClientRequest) {
  const response = await fetch("/Editor/API/ai", {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      "Accept": "text/event-stream" // Tell proxies and the browser not to buffer
    },
    body: JSON.stringify({
      prompt,
      cacheId,
      stream: true, // Explicitly request a stream from the server
    }),
    signal,
  });

  if (!response.ok) throw new Error("Request Failed");

  const reader = response.body?.getReader();
  if (!reader) throw new Error("Stream body is empty");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();

    if (value) {
      buffer += decoder.decode(value, { stream: true });
    }

    if (done) {
      // Flush the decoder to catch any remaining trailing bytes
      buffer += decoder.decode(); 
    }

    const lines = buffer.split("\n");
    
    // Only pop the last line if we aren't done. 
    // If we are done, process everything left in the buffer.
    buffer = done ? "" : (lines.pop() ?? "");

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) continue;

      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;

      try {
        const json = JSON.parse(payload);
        const text = json.candidates?.[0]?.content?.parts
          ?.map((part: { text?: string }) => part.text ?? "")
          .join("");
        if (text) yield text;
      } catch {
        // Ignore partial or malformed SSE chunks and continue streaming.
      }
    }

    if (done) break;
  }
}