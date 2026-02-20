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
// It blindly sends whatever prompt you give it.
export async function* aiClientStream({ prompt, cacheId, signal }: any) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse&key=${process.env.NEXT_PUBLIC_GEMINI_API_KEY}`;
  
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      // Ensure the model doesn't truncate prematurely
      generationConfig: { maxOutputTokens: 1000, temperature: 0.4 },
    }),
    signal,
  });

  if (!response.ok) throw new Error("Stream Request Failed");

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  while (reader) {
    const { value, done } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    // SSE parsing: look for "data: " prefix
    const lines = chunk.split("\n");
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const json = JSON.parse(line.substring(6));
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) yield text;
      }
    }
  }
}