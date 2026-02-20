type WebSearchSource = {
  title?: string;
  url?: string;
  snippet?: string;
  text?: string;
  source?: string;
};

type WebSearchCall = {
  type?: string;
  action?: {
    sources?: WebSearchSource[];
  };
};

type OpenAIResponse = {
  output?: WebSearchCall[];
  error?: { message?: string };
};

function hostnameFromUrl(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).hostname;
  } catch {
    return undefined;
  }
}

function extractSources(payload: OpenAIResponse): WebSearchSource[] {
  const sources: WebSearchSource[] = [];
  for (const item of payload.output ?? []) {
    if (!item || typeof item !== "object") continue;
    if (!item.action || !Array.isArray(item.action.sources)) continue;
    sources.push(...item.action.sources);
  }
  return sources;
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "Missing OPENAI_API_KEY" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }

  const body = await request.json().catch(() => ({}));
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (!query) {
    return new Response(
      JSON.stringify({ error: "Query is required" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const model =
    process.env.OPENAI_REFERENCE_MODEL ??
    process.env.OPENAI_MODEL ??
    "gpt-4.1-mini";

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      input: `Find credible sources for: ${query}`,
      tools: [{ type: "web_search" }],
      tool_choice: { type: "web_search" },
      include: ["web_search_call.action.sources"],
      max_output_tokens: 128,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as OpenAIResponse;
  if (!response.ok) {
    return new Response(
      JSON.stringify({
        error: data?.error?.message ?? "Reference search failed",
      }),
      { status: response.status, headers: { "Content-Type": "application/json" } },
    );
  }

  const sources = extractSources(data)
    .filter((source) => source.url)
    .map((source) => ({
      title: source.title ?? source.url ?? "Untitled source",
      url: source.url as string,
      snippet: source.snippet ?? source.text ?? "",
      source: source.source ?? hostnameFromUrl(source.url),
    }))
    .slice(0, 6);

  return new Response(JSON.stringify({ results: sources }), {
    headers: { "Content-Type": "application/json" },
  });
}
