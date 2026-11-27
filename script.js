// L'Oréal Smart Routine Builder
// Only the class Cloudflare Worker is called; no API key belongs in this file.
const WORKER_URL = "https://autumn-sound-0f3e.salvar90.workers.dev/";
const STORAGE_KEY = "lorealSelectedProducts";

const categoryFilter = document.getElementById("categoryFilter");
const productSearch = document.getElementById("productSearch");
const productsContainer = document.getElementById("productsContainer");
const selectedProductsList = document.getElementById("selectedProductsList");
const selectedCount = document.getElementById("selectedCount");
const productCount = document.getElementById("productCount");
const generateButton = document.getElementById("generateRoutine");
const clearButton = document.getElementById("clearSelection");
const showMoreButton = document.getElementById("showMoreProducts");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");
const sendButton = document.getElementById("sendBtn");
const directionToggle = document.getElementById("directionToggle");

let allProducts = [];
let selectedProducts = [];
let visibleCount = 6;

const conversationHistory = [
  {
    role: "system",
    content: "You are a helpful L'Oréal beauty and skincare advisor. Only discuss the supplied products, skincare, makeup, haircare, fragrance, and the user's generated routine. Use only selected product data when creating routines. Explain routine order and practical cautions. Do not invent product facts, diagnose medical conditions, or make medical claims. If asked about an unrelated topic, politely redirect to beauty and routine topics."
  }
];

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}

async function loadProducts() {
  try {
    const response = await fetch("products.json");
    if (!response.ok) throw new Error("Could not load products.json");
    const data = await response.json();
    allProducts = Array.isArray(data.products) ? data.products : [];
    restoreSelection();
    showProducts();
    showSelectedProducts();
    productCount.textContent = `${allProducts.length} products`;
  } catch (error) {
    productsContainer.innerHTML = '<p class="empty-state">The product catalog could not load.</p>';
  }
}

function restoreSelection() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const savedIds = new Set(saved.map(value => Number(typeof value === "object" ? value.id : value)));
    selectedProducts = allProducts.filter(product => savedIds.has(Number(product.id)));
  } catch (error) {
    selectedProducts = [];
  }
}

function saveSelection() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedProducts.map(product => product.id)));
}

function showProducts() {
  const category = categoryFilter.value;
  const search = productSearch.value.toLowerCase().trim();
  const filtered = allProducts.filter(product => {
    const matchesCategory = category === "all" || product.category === category;
    const searchable = `${product.name} ${product.brand} ${product.category} ${product.description}`.toLowerCase();
    return matchesCategory && searchable.includes(search);
  });

  const visible = filtered.slice(0, visibleCount);
  if (!visible.length) {
    productsContainer.innerHTML = '<p class="empty-state">No products match that search.</p>';
  } else {
    productsContainer.innerHTML = visible.map(product => {
      const isSelected = selectedProducts.some(item => item.id === product.id);
      return `<article class="product-card ${isSelected ? "selected" : ""}" data-product="${product.id}" tabindex="0" role="button" aria-pressed="${isSelected}" aria-label="${isSelected ? "Unselect" : "Select"} ${safeText(product.brand)} ${safeText(product.name)}">
        <img src="${safeText(product.image)}" alt="${safeText(product.name)}" loading="lazy" onerror="this.style.display='none'">
        <h3>${safeText(product.name)}</h3>
        <p class="brand">${safeText(product.brand)} · ${safeText(product.category)}</p>
        <button class="details-button" type="button" data-details="${product.id}" aria-expanded="false">Description</button>
        <p class="description" id="description-${product.id}" hidden>${safeText(product.description)}</p>
        <button class="select-button ${isSelected ? "remove" : ""}" type="button" data-select="${product.id}">${isSelected ? "✓ Selected" : "+ Add"}</button>
      </article>`;
    }).join("");
  }
  showMoreButton.hidden = visibleCount >= filtered.length;
}

function showSelectedProducts() {
  selectedCount.textContent = `${selectedProducts.length} selected`;
  clearButton.disabled = selectedProducts.length === 0;
  generateButton.disabled = selectedProducts.length === 0;
  if (!selectedProducts.length) {
    selectedProductsList.innerHTML = '<p class="empty-state">Choose products above to start building your routine.</p>';
    return;
  }
  selectedProductsList.innerHTML = selectedProducts.map(product => `
    <div class="selected-item">
      <span><strong>${safeText(product.name)}</strong><small>${safeText(product.brand)}</small></span>
      <button class="remove-item" type="button" data-remove="${product.id}" aria-label="Remove ${safeText(product.name)}">Remove</button>
    </div>`).join("");
}

function toggleProduct(id) {
  const existing = selectedProducts.find(item => item.id === id);
  if (existing) {
    selectedProducts = selectedProducts.filter(item => item.id !== id);
  } else {
    const product = allProducts.find(item => item.id === id);
    if (product) selectedProducts.push(product);
  }
  saveSelection();
  showProducts();
  showSelectedProducts();
}

productsContainer.addEventListener("click", event => {
  const detailsButton = event.target.closest("[data-details]");
  if (detailsButton) {
    const description = document.getElementById(`description-${detailsButton.dataset.details}`);
    const expanded = detailsButton.getAttribute("aria-expanded") === "true";
    description.hidden = expanded;
    detailsButton.setAttribute("aria-expanded", String(!expanded));
    detailsButton.textContent = expanded ? "Description" : "Hide description";
    return;
  }

  const selectButton = event.target.closest("[data-select]");
  if (selectButton) {
    toggleProduct(Number(selectButton.dataset.select));
    return;
  }

  const card = event.target.closest("[data-product]");
  if (card) toggleProduct(Number(card.dataset.product));
});

productsContainer.addEventListener("keydown", event => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-product]")) {
    event.preventDefault();
    toggleProduct(Number(event.target.dataset.product));
  }
});

selectedProductsList.addEventListener("click", event => {
  const removeButton = event.target.closest("[data-remove]");
  if (removeButton) toggleProduct(Number(removeButton.dataset.remove));
});

categoryFilter.addEventListener("change", () => { visibleCount = 6; showProducts(); });
productSearch.addEventListener("input", () => { visibleCount = 6; showProducts(); });
showMoreButton.addEventListener("click", () => { visibleCount += 6; showProducts(); });

clearButton.addEventListener("click", () => {
  selectedProducts = [];
  saveSelection();
  showProducts();
  showSelectedProducts();
});

function addMessage(role, content) {
  const bubble = document.createElement("div");
  bubble.className = `message ${role === "user" ? "user-message" : "assistant-message"}`;
  bubble.textContent = content;
  chatWindow.appendChild(bubble);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return bubble;
}

async function askAssistant(userMessage) {
  conversationHistory.push({ role: "user", content: userMessage });
  sendButton.disabled = true;
  generateButton.disabled = true;
  const loading = addMessage("assistant", "Creating a personalized response...");

  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: conversationHistory })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Worker returned ${response.status}`);
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) throw new Error("The Worker returned no response.");
    loading.remove();
    addMessage("assistant", reply);
    conversationHistory.push({ role: "assistant", content: reply });
  } catch (error) {
    loading.remove();
    conversationHistory.pop();
    addMessage("assistant", "I couldn't reach the class AI service. Please check the Worker connection and try again.");
  } finally {
    sendButton.disabled = false;
    generateButton.disabled = selectedProducts.length === 0;
    userInput.focus();
  }
}

generateButton.addEventListener("click", async () => {
  if (!selectedProducts.length) {
    addMessage("assistant", "Please select at least one product before generating a routine.");
    return;
  }

  const selectedData = selectedProducts.map(product => ({
    name: product.name,
    brand: product.brand,
    category: product.category,
    description: product.description
  }));

  addMessage("user", "Please generate a routine using my selected products.");
  await askAssistant(`Create a personalized, easy-to-follow routine using only this selected product data. Explain the order and when to use each product. Include practical cautions and do not make medical claims. Selected products (JSON): ${JSON.stringify(selectedData)}`);
});

chatForm.addEventListener("submit", async event => {
  event.preventEvent?.();
  event.preventDefault();
  const question = userInput.value.trim();
  if (!question || sendButton.disabled) return;
  userInput.value = "";
  addMessage("user", question);
  await askAssistant(question);
});

const savedDirection = localStorage.getItem("lorealDirection");
function setDirection(direction) {
  document.documentElement.dir = direction;
  const isRTL = direction === "rtl";
  directionToggle.setAttribute("aria-pressed", String(isRTL));
  directionToggle.textContent = isRTL ? "English / LTR" : "العربية / RTL";
  localStorage.setItem("lorealDirection", direction);
}
directionToggle.addEventListener("click", () => setDirection(document.documentElement.dir === "rtl" ? "ltr" : "rtl"));
setDirection(savedDirection === "rtl" ? "rtl" : "ltr");

loadProducts();
