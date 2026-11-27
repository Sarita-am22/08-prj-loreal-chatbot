// L'Oréal Smart Routine Builder
// Product selection is saved in this browser. AI requests go through the class Worker.
const WORKER_URL = "https://autumn-sound-0f3e.salvar90.workers.dev/";
const STORAGE_KEY = "lorealSelectedProducts";
const DIRECTION_KEY = "lorealPageDirection";

const productSearch = document.getElementById("productSearch");
const categoryFilter = document.getElementById("categoryFilter");
const productsContainer = document.getElementById("productsContainer");
const selectedProductsList = document.getElementById("selectedProductsList");
const selectedCount = document.getElementById("selectedCount");
const showMoreButton = document.getElementById("showMoreProducts");
const clearButton = document.getElementById("clearSelection");
const generateButton = document.getElementById("generateRoutine");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");
const sendBtn = document.getElementById("sendBtn");
const directionButton = document.getElementById("toggleDirection");

let allProducts = [];
let visibleCount = 6;
let selectedProducts = [];
let messages = [
  {
    role: "system",
    content: "You are a helpful L'Oréal beauty routine advisor. Only answer questions about beauty, skincare, haircare, makeup, fragrance, and the routine being discussed. When asked to create a routine, use only the product details supplied by the user; explain the order and whether items are generally for morning or evening. Do not invent product facts or make medical claims. Encourage patch testing and following product labels when appropriate. If the user asks an unrelated question, politely redirect them to beauty topics.",
  },
];

// Escape catalog text before inserting it into HTML.
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[character]);
}

// Create category choices from the real catalog.
function addCategories() {
  const categories = [...new Set(allProducts.map(product => product.category))].sort();
  categoryFilter.innerHTML = '<option value="all">All Categories</option>' + categories.map(category =>
    `<option value="${safeText(category)}">${safeText(category.charAt(0).toUpperCase() + category.slice(1))}</option>`
  ).join("");
}

// Render matching product cards. Clicking the card selects it; the description button expands details.
function showProducts() {
  const search = productSearch.value.toLowerCase().trim();
  const category = categoryFilter.value;
  const filtered = allProducts.filter(product => {
    const matchesCategory = category === "all" || product.category === category;
    const words = `${product.name} ${product.brand} ${product.category} ${product.description}`.toLowerCase();
    return matchesCategory && words.includes(search);
  });
  const visible = filtered.slice(0, visibleCount);

  productsContainer.innerHTML = visible.map(product => {
    const isSelected = selectedProducts.some(item => item.id === product.id);
    return `<article class="product-card ${isSelected ? "selected" : ""}" data-product="${product.id}" tabindex="0" role="button" aria-pressed="${isSelected}" aria-label="${isSelected ? "Remove" : "Select"} ${safeText(product.brand)} ${safeText(product.name)}">
      <img src="${safeText(product.image)}" alt="${safeText(product.name)}" loading="lazy" onerror="this.style.visibility='hidden'">
      <div class="product-copy"><h3>${safeText(product.brand)}</h3><p>${safeText(product.name)}</p><span class="product-category">${safeText(product.category)}</span></div>
      <button class="description-toggle" type="button" data-description="${product.id}" aria-expanded="false">Description</button>
      <p class="product-description" id="description-${product.id}" hidden>${safeText(product.description)}</p>
    </article>`;
  }).join("") || '<p class="empty-state">No products match your search. Try another keyword or category.</p>';
  showMoreButton.hidden = visibleCount >= filtered.length;
}

// Restore saved selections using current catalog records, and keep storage compact.
function restoreSelection() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const savedIds = new Set(saved.map(item => Number(typeof item === "object" ? item.id : item)));
    selectedProducts = allProducts.filter(product => savedIds.has(Number(product.id)));
    saveSelection();
  } catch (error) {
    selectedProducts = [];
    saveSelection();
  }
}

function saveSelection() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedProducts.map(product => product.id)));
}

// Update selected list, count, and clear button together.
function showSelectedProducts() {
  selectedCount.textContent = `${selectedProducts.length} selected`;
  clearButton.disabled = selectedProducts.length === 0;
  generateButton.disabled = selectedProducts.length === 0;
  if (!selectedProducts.length) {
    selectedProductsList.innerHTML = '<p class="empty-state">Choose products above to start building your routine.</p>';
    return;
  }
  selectedProductsList.innerHTML = selectedProducts.map(product =>
    `<div class="selected-item"><span><strong>${safeText(product.name)}</strong><small>${safeText(product.brand)}</small></span><button class="remove-item" type="button" data-remove="${product.id}" aria-label="Remove ${safeText(product.name)}">Remove</button></div>`
  ).join("");
}

function toggleProduct(id) {
  const product = allProducts.find(item => Number(item.id) === id);
  if (!product) return;
  if (selectedProducts.some(item => Number(item.id) === id)) {
    selectedProducts = selectedProducts.filter(item => Number(item.id) !== id);
  } else {
    selectedProducts.push(product);
  }
  saveSelection();
  showProducts();
  showSelectedProducts();
}

productsContainer.addEventListener("click", event => {
  const descriptionButton = event.target.closest("[data-description]");
  if (descriptionButton) {
    const description = document.getElementById(`description-${descriptionButton.dataset.description}`);
    const expanded = descriptionButton.getAttribute("aria-expanded") === "true";
    description.hidden = expanded;
    descriptionButton.setAttribute("aria-expanded", String(!expanded));
    descriptionButton.textContent = expanded ? "Description" : "Hide description";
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
  const button = event.target.closest("[data-remove]");
  if (button) toggleProduct(Number(button.dataset.remove));
});

productSearch.addEventListener("input", () => { visibleCount = 6; showProducts(); });
categoryFilter.addEventListener("change", () => { visibleCount = 6; showProducts(); });
showMoreButton.addEventListener("click", () => { visibleCount += 6; showProducts(); });
clearButton.addEventListener("click", () => {
  selectedProducts = [];
  saveSelection();
  showProducts();
  showSelectedProducts();
});

// Add an accessible chat bubble using textContent so replies are treated as text, not HTML.
function addMessage(role, content) {
  const bubble = document.createElement("div");
  bubble.className = `message ${role === "user" ? "user-message" : "assistant-message"}`;
  bubble.textContent = content;
  chatWindow.appendChild(bubble);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return bubble;
}

// Send the complete conversation to the secure class Worker and keep its answer for follow-ups.
async function askAssistant(userMessage) {
  messages.push({ role: "user", content: userMessage });
  sendBtn.disabled = true;
  generateButton.disabled = true;
  const loading = addMessage("assistant", "Putting together thoughtful advice...");
  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Worker returned ${response.status}`);
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) throw new Error("The Worker returned an empty answer.");
    loading.remove();
    addMessage("assistant", reply);
    messages.push({ role: "assistant", content: reply });
  } catch (error) {
    loading.remove();
    messages.pop();
    addMessage("assistant", "I couldn't connect to the beauty advisor just now. Please try again in a moment.");
    console.error("Beauty advisor request failed:", error);
  } finally {
    sendBtn.disabled = false;
    generateButton.disabled = selectedProducts.length === 0;
    userInput.focus();
  }
}

generateButton.addEventListener("click", async () => {
  if (!selectedProducts.length) {
    addMessage("assistant", "Please select at least one product before generating your routine.");
    return;
  }
  const selectedProductData = selectedProducts.map(({ name, brand, category, description }) => ({ name, brand, category, description }));
  addMessage("user", "Please create a routine with my selected products.");
  await askAssistant(`Create a personalized, easy-to-follow routine using only these selected products. Explain the order and when to use each product. Mention practical cautions without making medical claims. Product data (JSON): ${JSON.stringify(selectedProductData)}`);
});

chatForm.addEventListener("submit", async event => {
  event.preventDefault();
  const question = userInput.value.trim();
  if (!question || sendBtn.disabled) return;
  userInput.value = "";
  addMessage("user", question);
  await askAssistant(question);
});

// Optional RTL mode for Arabic layout practice; remember the choice on this device.
function setDirection(direction) {
  document.documentElement.dir = direction;
  const rtl = direction === "rtl";
  directionButton.setAttribute("aria-pressed", String(rtl));
  directionButton.textContent = rtl ? "English / LTR" : "العربية / RTL";
  localStorage.setItem(DIRECTION_KEY, direction);
}
directionButton.addEventListener("click", () => setDirection(document.documentElement.dir === "rtl" ? "ltr" : "rtl"));

setDirection(localStorage.getItem(DIRECTION_KEY) === "rtl" ? "rtl" : "ltr");
addMessage("assistant", "Welcome! Choose products to build your routine, then select Generate Routine. You can ask follow-up questions here.");

// Load catalog first, then restore selected products against the catalog records.
async function loadProducts() {
  try {
    const response = await fetch("products.json");
    if (!response.ok) throw new Error("Could not load products.json");
    const data = await response.json();
    allProducts = Array.isArray(data.products) ? data.products : [];
    addCategories();
    restoreSelection();
    showProducts();
    showSelectedProducts();
  } catch (error) {
    productsContainer.innerHTML = '<p class="empty-state">The product catalog could not load. Check that products.json is available beside this page.</p>';
    console.error("Catalog loading failed:", error);
  }
}
loadProducts();
