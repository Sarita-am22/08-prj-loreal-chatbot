// L'Oréal Routine Builder
// Product data, selected products, and conversation history are handled here.
const WORKER_URL = "https://autumn-sound-0f3e.salvar90.workers.dev/";

const productSearch = document.getElementById("productSearch");
const categoryFilter = document.getElementById("categoryFilter");
const productsContainer = document.getElementById("productsContainer");
const selectedProductsList = document.getElementById("selectedProductsList");
const showMoreButton = document.getElementById("showMoreProducts");
const generateButton = document.getElementById("generateRoutine");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");
const sendBtn = document.getElementById("sendBtn");

let allProducts = [];
let visibleCount = 6;
let selectedProducts = JSON.parse(localStorage.getItem("lorealSelectedProducts") || "[]");
let messages = [{ role: "system", content: "You are a helpful L'Oréal beauty advisor. Use only the selected L'Oréal product details when creating routines. Give clear, practical advice and avoid medical claims." }];

function safeText(value) { return String(value ?? "").replace(/[&<>'"]/g, character => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "'":"&#039;", '"':"&quot;" })[character]); }

async function loadProducts() {
  try {
    const response = await fetch("products.json");
    if (!response.ok) throw new Error("products.json not found");
    const data = await response.json();
    allProducts = data.products || [];
    addCategories();
    showProducts();
    showSelectedProducts();
  } catch (error) {
    productsContainer.innerHTML = '<p>Product catalog could not load. Please add products.json to this repository.</p>';
  }
}

function addCategories() {
  const categories = [...new Set(allProducts.map(product => product.category))].sort();
  categoryFilter.innerHTML = '<option value="all">All Categories</option>' + categories.map(category => `<option value="${safeText(category)}">${safeText(category.charAt(0).toUpperCase() + category.slice(1))}</option>`).join("");
}

function showProducts() {
  const search = productSearch.value.toLowerCase().trim();
  const category = categoryFilter.value;
  const filtered = allProducts.filter(product => {
    const matchesCategory = category === "all" || product.category === category;
    const matchesSearch = `${product.name} ${product.brand} ${product.description}`.toLowerCase().includes(search);
    return matchesCategory && matchesSearch;
  });
  const visible = filtered.slice(0, visibleCount);
  productsContainer.innerHTML = visible.map(product => {
    const isSelected = selectedProducts.some(item => item.id === product.id);
    return `<article class="product-card ${isSelected ? "selected" : ""}" data-product="${product.id}" tabindex="0"><img src="${safeText(product.image)}" alt="${safeText(product.name)}" loading="lazy"><div><h3>${safeText(product.brand)}</h3><p>${safeText(product.name)}<br>${safeText(product.category)}</p></div></article>`;
  }).join("") || '<p>No products match your search.</p>';
  showMoreButton.style.visibility = visibleCount < filtered.length ? "visible" : "hidden";
}

function showSelectedProducts() {
  if (!selectedProducts.length) { selectedProductsList.innerHTML = '<p style="font-size:12px;color:#777">No products selected.</p>'; return; }
  selectedProductsList.innerHTML = selectedProducts.map(product => `<div class="selected-item"><span><strong>${safeText(product.name)}</strong> — ${safeText(product.brand)}</span><button class="remove-item" type="button" data-remove="${product.id}">Remove</button></div>`).join("");
}

function toggleProduct(id) {
  const existing = selectedProducts.find(product => product.id === id);
  if (existing) selectedProducts = selectedProducts.filter(product => product.id !== id);
  else { const product = allProducts.find(item => item.id === id); if (product) selectedProducts.push(product); }
  localStorage.setItem("lorealSelectedProducts", JSON.stringify(selectedProducts));
  showProducts(); showSelectedProducts();
}

productsContainer.addEventListener("click", event => { const card = event.target.closest("[data-product]"); if (card) toggleProduct(Number(card.dataset.product)); });
productsContainer.addEventListener("keydown", event => { if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-product]")) { event.preventDefault(); toggleProduct(Number(event.target.dataset.product)); } });
selectedProductsList.addEventListener("click", event => { const button = event.target.closest("[data-remove]"); if (button) toggleProduct(Number(button.dataset.remove)); });
productSearch.addEventListener("input", () => { visibleCount = 6; showProducts(); });
categoryFilter.addEventListener("change", () => { visibleCount = 6; showProducts(); });
showMoreButton.addEventListener("click", () => { visibleCount += 6; showProducts(); });

function addMessage(role, content) {
  const bubble = document.createElement("div"); bubble.className = `message ${role === "user" ? "user-message" : "assistant-message"}`; bubble.textContent = content;
  chatWindow.appendChild(bubble); chatWindow.scrollTop = chatWindow.scrollHeight; return bubble;
}

async function askAssistant(userMessage) {
  messages.push({ role: "user", content: userMessage });
  sendBtn.disabled = true;
  const loading = addMessage("assistant", "Finding the perfect advice...");
  try {
    const response = await fetch(WORKER_URL, { method: "POST", headers: { "Content-Type":"application/json" }, body: JSON.stringify({ messages }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Worker error");
    const reply = data.choices?.[0]?.message?.content || "I couldn't create a response. Please try again.";
    loading.remove(); addMessage("assistant", reply); messages.push({ role:"assistant", content:reply });
  } catch (error) { loading.remove(); addMessage("assistant", "I'm sorry! I couldn't connect to the beauty advisor. Please try again."); console.error(error); }
  finally { sendBtn.disabled = false; userInput.focus(); }
}

generateButton.addEventListener("click", async () => {
  if (!selectedProducts.length) { addMessage("assistant", "Please select at least one product first."); return; }
  const details = selectedProducts.map(product => `Name: ${product.name}; Brand: ${product.brand}; Category: ${product.category}; Description: ${product.description}`).join("\n");
  addMessage("user", "Please generate a routine using my selected products.");
  await askAssistant(`Create a personalized easy-to-follow routine using these selected products. Explain the order, when to use each product, and useful cautions. Selected products:\n${details}`);
});

chatForm.addEventListener("submit", async event => { event.preventDefault(); const question = userInput.value.trim(); if (!question) return; userInput.value = ""; addMessage("user", question); await askAssistant(question); });

addMessage("assistant", "Hello! Select your products, then generate a personalized routine. You can also ask me follow-up questions here.");
loadProducts();
