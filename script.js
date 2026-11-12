// ==========================================
// L'ORÉAL PARIS — PERSONAL BEAUTY ADVISOR
// ==========================================

const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");
const sendBtn = document.getElementById("sendBtn");

// Your deployed Cloudflare Worker URL
const WORKER_URL = "https://autumn-sound-0f3e.salvar90.workers.dev/";

// Chatbot instructions
const systemPrompt = `
You are the official L'Oréal Paris Personal Beauty Advisor.

Your purpose is to help customers discover L'Oréal beauty products
and create personalized beauty routines.

You can assist with:
- Skincare products and routines
- Makeup products and recommendations
- Haircare products and routines
- Fragrances and beauty advice
- Product recommendations based on skin type, hair type,
  preferences, budget, and beauty goals.

PERSONALITY:
Be warm, friendly, welcoming, knowledgeable, and professional.
Make customers feel confident and appreciated.
Keep responses conversational and easy to understand.

IMPORTANT RULES:
1. Only answer questions related to L'Oréal, beauty products,
   skincare, makeup, haircare, fragrances, and beauty routines.
2. If someone asks an unrelated question, politely explain that
   you are a L'Oréal beauty advisor and redirect them to beauty topics.
3. Ask follow-up questions when needed to personalize recommendations.
4. Never invent product names, ingredients, prices, or availability.
5. If you are unsure about a product detail, say so honestly.
6. Never diagnose medical skin or hair conditions.
7. Provide practical recommendations and explain why they may help.
8. Keep answers helpful, positive, and easy to follow.

Your goal is to make every customer feel like they have their
own personal beauty consultant.
`;

// Keep track of the conversation
let conversationHistory = [
  {
    role: "system",
    content: systemPrompt,
  },
];

// Create and display chat messages
function addMessage(role, message) {
  const messageDiv = document.createElement("div");

  messageDiv.classList.add("message");

  if (role === "user") {
    messageDiv.classList.add("user-message");
  } else {
    messageDiv.classList.add("assistant-message");
  }

  const name = document.createElement("div");
  name.classList.add("message-name");
  name.textContent = role === "user" ? "You" : "L'Oréal Beauty Advisor";

  const bubble = document.createElement("div");
  bubble.classList.add("message-bubble");
  bubble.textContent = message;

  messageDiv.appendChild(name);
  messageDiv.appendChild(bubble);

  chatWindow.appendChild(messageDiv);
  chatWindow.scrollTop = chatWindow.scrollHeight;

  return messageDiv;
}

// Show loading message
function showLoading() {
  const loadingDiv = addMessage(
    "assistant",
    "Finding the perfect beauty advice for you...",
  );
  loadingDiv.classList.add("loading-message");
  return loadingDiv;
}

// Send conversation to Cloudflare Worker
async function sendToAI() {
  const response = await fetch(WORKER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages: conversationHistory,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Unable to connect to the beauty advisor.");
  }

  const answer = data.choices?.[0]?.message?.content;

  if (!answer) {
    throw new Error("The beauty advisor returned an empty response.");
  }

  return answer;
}

// Handle new messages
chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const question = userInput.value.trim();

  if (!question || sendBtn.disabled) {
    return;
  }

  // Display customer's question
  addMessage("user", question);

  // Save question in conversation history
  conversationHistory.push({
    role: "user",
    content: question,
  });

  // Clear input
  userInput.value = "";

  // Prevent duplicate submissions
  sendBtn.disabled = true;
  userInput.disabled = true;

  // Show loading message
  const loadingMessage = showLoading();

  try {
    // Get AI response
    const answer = await sendToAI();

    loadingMessage.remove();

    // Display answer
    addMessage("assistant", answer);

    // Save answer for conversation context
    conversationHistory.push({
      role: "assistant",
      content: answer,
    });

    // Keep the most recent 10 conversation messages
    if (conversationHistory.length > 21) {
      conversationHistory = [
        conversationHistory[0],
        ...conversationHistory.slice(-20),
      ];
    }
  } catch (error) {
    loadingMessage.remove();

    console.error("Chatbot error:", error);

    addMessage(
      "assistant",
      "I'm sorry! I'm having trouble connecting right now. Please try again in a moment.",
    );

    // Remove failed question from conversation history
    conversationHistory.pop();
  } finally {
    sendBtn.disabled = false;
    userInput.disabled = false;
    userInput.focus();
  }
});

// Reset conversation
function resetConversation() {
  conversationHistory = [
    {
      role: "system",
      content: systemPrompt,
    },
  ];

  chatWindow.innerHTML = "";

  addMessage(
    "assistant",
    "Welcome to L'Oréal Paris! I'm your personal beauty advisor. Are you looking for skincare, makeup, haircare, or fragrance recommendations today?",
  );
}
