// ==========================================
// L'ORÉAL PARIS BEAUTY ADVISOR
// SECURE CLOUDFLARE WORKER
// ==========================================

export default {
  async fetch(request, env) {
    // CORS configuration
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json",
    };

    // Helper for JSON responses
    function jsonResponse(data, status = 200) {
      return new Response(JSON.stringify(data), {
        status,
        headers: corsHeaders,
      });
    }

    // Handle browser preflight requests
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    // Only allow POST requests
    if (request.method !== "POST") {
      return jsonResponse(
        {
          error: "Method not allowed.",
        },
        405,
      );
    }

    try {
      // Retrieve securely stored API key
      const apiKey = env.OPENAI_API_KEY;

      if (!apiKey) {
        return jsonResponse(
          {
            error: "OpenAI API key is not configured.",
          },
          500,
        );
      }

      // Read incoming chatbot messages
      const userInput = await request.json();

      if (!Array.isArray(userInput.messages)) {
        return jsonResponse(
          {
            error: "Invalid message format.",
          },
          400,
        );
      }

      // Send request to OpenAI
      const response = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            model: "gpt-4o",
            messages: userInput.messages,
            max_completion_tokens: 500,
          }),
        },
      );

      // Read OpenAI response
      const data = await response.json();

      // Handle API errors
      if (!response.ok) {
        return jsonResponse(
          {
            error: data.error?.message || "Unable to connect to OpenAI.",
          },
          response.status,
        );
      }

      // Return chatbot response
      return jsonResponse(data);
    } catch (error) {
      return jsonResponse(
        {
          error: "Something went wrong. Please try again.",
        },
        500,
      );
    }
  },
};
