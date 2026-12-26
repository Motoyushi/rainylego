(() => {
  const STORAGE_KEY = 'rainyLegoCart';

  function readCart() {
    try {
      const cart = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(cart) ? cart : [];
    } catch (error) {
      console.error('Không thể đọc giỏ hàng đã lưu:', error);
      return [];
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
      renderCart();
    } catch (error) {
      console.error('Không thể lưu giỏ hàng:', error);
      window.alert('Không thể lưu giỏ hàng trên trình duyệt này.');
    }
  }

  function formatPrice(value) {
    return `${new Intl.NumberFormat('vi-VN').format(value)}đ`;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }

  function renderCart() {
    const cart = readCart();
    const quantity = cart.reduce((total, item) => total + Number(item.quantity || 0), 0);
    document.querySelectorAll('[data-cart-count]').forEach(element => {
      element.textContent = quantity;
    });

    const list = document.getElementById('cart-items');
    if (!list) return;

    const countLabel = document.getElementById('cart-item-count');
    if (countLabel) countLabel.textContent = `Sản phẩm đã chọn (${quantity})`;

    if (!cart.length) {
      list.innerHTML = '<div class="text-center text-muted py-4">Giỏ hàng của bạn đang trống.</div>';
    } else {
      list.innerHTML = cart.map(item => {
        const id = encodeURIComponent(String(item.id));
        const name = escapeHtml(item.name);
        const image = item.image
          ? `<img src="${escapeHtml(item.image)}" class="product-img rounded-3 border p-1" alt="${name}">`
          : '<div class="product-img rounded-3 border p-1 d-flex align-items-center justify-content-center text-muted small">Không có ảnh</div>';

        return `
          <div class="d-flex align-items-center justify-content-between border-bottom pb-3 gap-2">
            <div class="d-flex align-items-center gap-3" style="max-width: 60%;">
              <a href="chitiet.html?id=${id}">${image}</a>
              <div class="min-w-0">
                <span class="badge bg-light text-secondary border mb-1">${escapeHtml(item.tag || `Mã ${item.id}`)}</span>
                <h6 class="fw-bold mb-1 text-truncate" style="max-width: 250px;">
                  <a href="chitiet.html?id=${id}" class="text-decoration-none text-dark">${name}</a>
                </h6>
                <div class="text-danger fw-bold">${formatPrice(Number(item.price))}</div>
              </div>
            </div>
            <div class="d-flex align-items-center gap-3">
              <div class="input-group input-group-sm" style="width: 110px;">
                <button class="btn btn-outline-secondary" type="button" data-cart-action="decrease" data-id="${escapeHtml(item.id)}" aria-label="Giảm số lượng">-</button>
                <input type="text" class="form-control text-center px-1" value="${Number(item.quantity)}" readonly aria-label="Số lượng">
                <button class="btn btn-outline-secondary" type="button" data-cart-action="increase" data-id="${escapeHtml(item.id)}" aria-label="Tăng số lượng">+</button>
              </div>
              <button type="button" class="btn btn-outline-danger btn-sm rounded-circle" title="Xóa khỏi giỏ hàng" aria-label="Xóa ${name}" data-cart-action="remove" data-id="${escapeHtml(item.id)}">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>`;
      }).join('');
    }

    const subtotal = cart.reduce((total, item) => total + Number(item.price) * Number(item.quantity), 0);
    const subtotalLabel = document.getElementById('cart-subtotal');
    const totalLabel = document.getElementById('cart-total');
    const subtotalDescription = document.getElementById('cart-subtotal-description');
    if (subtotalLabel) subtotalLabel.textContent = formatPrice(subtotal);
    if (totalLabel) totalLabel.textContent = formatPrice(subtotal);
    if (subtotalDescription) subtotalDescription.textContent = `Tạm tính (${quantity} sản phẩm):`;
  }

  function addProduct(product, amount) {
    const id = String(product.id ?? '');
    const name = String(product.name || 'Sản phẩm');
    const price = Number(String(product.price ?? '').replace(/[^\d]/g, ''));
    const quantity = Math.floor(Number(amount));

    if (!id || !Number.isFinite(price) || price < 0 || !Number.isFinite(quantity) || quantity < 1) {
      window.alert('Thông tin sản phẩm không hợp lệ, vui lòng thử lại.');
      return;
    }

    const cart = readCart();
    const existing = cart.find(item => String(item.id) === id);
    if (existing) {
      existing.quantity = Number(existing.quantity) + quantity;
      existing.name = name;
      existing.price = price;
      existing.image = String(product.image || existing.image || '');
      existing.tag = String(product.tag || existing.tag || '');
    } else {
      cart.push({
        id,
        name,
        price,
        image: String(product.image || ''),
        tag: String(product.tag || ''),
        quantity
      });
    }
    saveCart(cart);
  }

  document.addEventListener('click', event => {
    const addButton = event.target.closest('[data-add-to-cart]');
    if (addButton) {
      const product = {
        id: addButton.dataset.id,
        name: addButton.dataset.name,
        price: addButton.dataset.price,
        image: addButton.dataset.image,
        tag: addButton.dataset.tag
      };
      const quantityInput = document.getElementById('quantity-input');
      addProduct(product, quantityInput ? quantityInput.value : 1);
      const originalText = addButton.dataset.originalText || addButton.textContent.trim();
      addButton.dataset.originalText = originalText;
      addButton.textContent = 'Đã thêm vào giỏ hàng';
      window.setTimeout(() => {
        if (addButton.isConnected) addButton.textContent = originalText;
      }, 1200);
      return;
    }

    const actionButton = event.target.closest('[data-cart-action]');
    if (!actionButton) return;
    const cart = readCart();
    const item = cart.find(entry => String(entry.id) === actionButton.dataset.id);
    if (actionButton.dataset.cartAction === 'remove') {
      saveCart(cart.filter(entry => String(entry.id) !== actionButton.dataset.id));
    } else if (item && actionButton.dataset.cartAction === 'increase') {
      item.quantity = Number(item.quantity) + 1;
      saveCart(cart);
    } else if (item && actionButton.dataset.cartAction === 'decrease') {
      if (Number(item.quantity) <= 1) {
        saveCart(cart.filter(entry => String(entry.id) !== actionButton.dataset.id));
      } else {
        item.quantity = Number(item.quantity) - 1;
        saveCart(cart);
      }
    }
  });

  document.addEventListener('click', event => {
    if (event.target.closest('[data-cart-clear]')) saveCart([]);
  });

  renderCart();
})();
