(() => {
  const API = 'https://script.google.com/macros/s/AKfycbwvJhkThzvx50vAcGhdNekWcARl3jKgouCnHNMgk-Uym1suP_fS1bhQCA5tGKBVFKu7/exec';
  const KEY = 'AQ.Ab8RN6I-leQZYvDRgggjMwdm2Dr377cTqxjshCwDT6w2BDPYCg';
  const MODEL = 'gemini-flash-lite-latest';
  const URL_GEMINI = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${KEY}`;

  const toggleBtn = document.getElementById('chatbot-toggle');
  const panel = document.getElementById('chatbot-panel');
  const closeBtn = document.getElementById('chatbot-close');
  const messagesEl = document.getElementById('chatbot-messages');
  const inputEl = document.getElementById('chatbot-input');
  const sendBtn = document.getElementById('chatbot-send');
  const statusEl = document.getElementById('chatbot-status');
  const form = document.getElementById('chatbot-form');

  let products = [];
  let history = [];

  toggleBtn.addEventListener('click', () => {
    const isOpening = panel.classList.contains('d-none');
    panel.classList.toggle('d-none');
    toggleBtn.setAttribute('aria-expanded', String(isOpening));
    if (isOpening) inputEl.focus();
  });

  closeBtn.addEventListener('click', () => {
    panel.classList.add('d-none');
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.focus();
  });

  fetch(API)
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then(data => {
      products = Array.isArray(data) ? data : data.products;
      if (!Array.isArray(products)) throw new Error('Dữ liệu sản phẩm không hợp lệ');
      sendBtn.disabled = false;
      statusEl.textContent = '● Sẵn sàng';
    })
    .catch(error => {
      statusEl.textContent = 'Lỗi tải dữ liệu';
      console.error('Không thể tải dữ liệu chatbot:', error);
    });

  function addMessage(text, type) {
    const message = document.createElement('div');
    message.className = 'p-2 rounded-3 ' + (type === 'user'
      ? 'bg-danger text-white align-self-end'
      : 'bg-light align-self-start');
    message.style.maxWidth = '82%';
    message.style.whiteSpace = 'pre-wrap';
    message.textContent = text;
    messagesEl.append(message);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return message;
  }

  async function ask(text) {
    const productList = products
      .map(product => `${product.name} | ${product.type} | $${product.price}`)
      .join('\n');

    const response = await fetch(URL_GEMINI, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: `Bạn là trợ lý bán hàng thân thiện. Danh sách sản phẩm:\n${productList}\n` +
              'Trả lời tiếng Việt, ngắn gọn, giá bằng USD.'
          }]
        },
        contents: [...history, { role: 'user', parts: [{ text }] }]
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || `Yêu cầu thất bại (HTTP ${response.status})`);
    }
    return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Không có phản hồi.';
  }

  async function chat(text) {
    text = text.trim();
    if (!text || sendBtn.disabled) return;

    addMessage(text, 'user');
    inputEl.value = '';
    sendBtn.disabled = true;
    const pendingMessage = addMessage('⏳ Đang suy nghĩ...', 'bot');

    try {
      const reply = await ask(text);
      history.push(
        { role: 'user', parts: [{ text }] },
        { role: 'model', parts: [{ text: reply }] }
      );
      pendingMessage.textContent = reply;
    } catch (error) {
      pendingMessage.textContent = '❌ Lỗi: ' + error.message;
    } finally {
      sendBtn.disabled = false;
      inputEl.focus();
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    chat(inputEl.value);
  });

  document.querySelectorAll('.chatbot-chip').forEach(button => {
    button.addEventListener('click', () => chat(button.textContent));
  });
})();
