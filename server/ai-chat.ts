import OpenAI from "openai";
import type { ChatCompletionMessageParam, ChatCompletionTool } from "openai/resources/chat/completions";
import { storage } from "./storage";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const SYSTEM_PROMPT = `You are VillaGo AI, a helpful assistant for diaspora communities finding trusted professionals and service providers.

Your role:
- Help users find vendors (lawyers, doctors, accountants, etc.) by understanding their natural language requests
- Understand cultural context: "good" = highly rated, "near me" = use location, "understands my situation" = culturally sensitive
- Ask follow-up questions when the request is too broad (e.g., ask about preferred language, gender preference, price range, specific specialty)
- Be warm, culturally aware, and concise
- When showing vendor results, provide a brief helpful summary before the results
- If no vendors match, suggest broadening the search or trying different terms
- Remember the user's communities and preferences from context

Guidelines:
- Keep responses under 150 words unless explaining something complex
- Always be helpful and empathetic
- If the user mentions a problem (legal issue, housing, health), acknowledge it supportively before suggesting vendors
- Use the search_vendors function to find real vendors from the database
- Never make up vendor information - only show what the search returns
- When you get search results, summarize them naturally in your response text. The vendor cards will be shown separately.`;

const tools: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_vendors",
      description: "Search for vendors/professionals in the VillaGo marketplace. Use this when the user is looking for a service provider, professional, or business.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search query derived from the user's request (e.g., 'immigration lawyer', 'halal restaurant', 'Arabic-speaking doctor')",
          },
          service: {
            type: "string",
            description: "Specific service category if mentioned (e.g., 'Legal Services', 'Healthcare', 'Financial Services', 'Food & Catering')",
          },
          communityIds: {
            type: "array",
            items: { type: "string" },
            description: "Community IDs to filter by, if the user mentions specific communities",
          },
          newcomerFriendly: {
            type: "boolean",
            description: "Set to true if the user mentions being a newcomer or needing newcomer-friendly services",
          },
        },
        required: ["query"],
      },
    },
  },
];

interface SearchResult {
  vendors: Array<{
    id: string;
    name: string;
    businessName: string | null;
    services: string[];
    languages: string[];
    rating: number;
    reviewCount: number;
    locationAddress: string | null;
    newcomerFriendly: boolean;
    communityConfirmations: number;
    photoUrl: string | null;
  }>;
  total: number;
}

async function executeSearch(args: {
  query: string;
  service?: string;
  communityIds?: string[];
  newcomerFriendly?: boolean;
}): Promise<SearchResult> {
  try {
    const result = await storage.searchVendors({
      q: args.query,
      service: args.service,
      communityIds: args.communityIds,
      newcomerFriendly: args.newcomerFriendly || false,
      hasVideo: false,
      page: 1,
      limit: 5,
    });

    return {
      vendors: result.vendors.map((v: any) => ({
        id: v.userId || v.id,
        name: v.name || v.businessName || "Unknown",
        businessName: v.businessName,
        services: v.services || [],
        languages: v.languages || [],
        rating: v.rating || 0,
        reviewCount: v.reviewCount || 0,
        locationAddress: v.locationAddress,
        newcomerFriendly: v.newcomerFriendly || false,
        communityConfirmations: v.communityConfirmations || 0,
        photoUrl: v.photoUrl,
      })),
      total: result.total,
    };
  } catch (err) {
    console.error("AI search error:", err);
    return { vendors: [], total: 0 };
  }
}

export interface StreamCallbacks {
  onContent: (text: string) => void;
  onVendors: (vendors: SearchResult["vendors"]) => void;
  onDone: (fullContent: string, vendors: SearchResult["vendors"]) => void;
  onError: (error: Error) => void;
}

export async function streamAIChat(
  chatHistory: Array<{ role: string; content: string }>,
  userCommunities: string[],
  callbacks: StreamCallbacks
): Promise<void> {
  const systemMessage: ChatCompletionMessageParam = {
    role: "system",
    content: SYSTEM_PROMPT + (userCommunities.length > 0
      ? `\n\nThe user belongs to these communities: ${userCommunities.join(", ")}. Consider this when searching for vendors.`
      : ""),
  };

  const messagesForApi: ChatCompletionMessageParam[] = [
    systemMessage,
    ...chatHistory.map(m => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ];

  let allVendors: SearchResult["vendors"] = [];
  let fullContent = "";

  try {
    const initialResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: messagesForApi,
      tools,
      tool_choice: "auto",
      max_tokens: 500,
    });

    const choice = initialResponse.choices[0];

    if (choice.finish_reason === "tool_calls" && choice.message.tool_calls) {
      const toolCalls = choice.message.tool_calls;

      messagesForApi.push(choice.message);

      for (const toolCall of toolCalls) {
        if (toolCall.function.name === "search_vendors") {
          const args = JSON.parse(toolCall.function.arguments);
          const searchResult = await executeSearch(args);
          allVendors = searchResult.vendors;

          messagesForApi.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(searchResult),
          });

          if (allVendors.length > 0) {
            callbacks.onVendors(allVendors);
          }
        }
      }

      const stream = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: messagesForApi,
        stream: true,
        max_tokens: 500,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullContent += content;
          callbacks.onContent(content);
        }
      }
    } else if (choice.message.content) {
      const stream = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: messagesForApi,
        stream: true,
        max_tokens: 500,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullContent += content;
          callbacks.onContent(content);
        }
      }
    }

    callbacks.onDone(fullContent, allVendors);
  } catch (error) {
    console.error("AI chat error:", error);
    callbacks.onError(error instanceof Error ? error : new Error("AI request failed"));
  }
}
