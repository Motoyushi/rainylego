(() => {
  const API = 'https://script.google.com/macros/s/AKfycbwvJhkThzvx50vAcGhdNekWcARl3jKgouCnHNMgk-Uym1suP_fS1bhQCA5tGKBVFKu7/exec';
  const productId = new URLSearchParams(window.location.search).get('id');
  const statusEl = document.getElementById('product-load-status');
  const mainImage = document.getElementById('mainImage');
  const imageErrorEl = document.getElementById('product-image-error');
  const relatedProductsEl = document.getElementById('related-products');

  function showError(message, error) {
    statusEl.textContent = message;
    statusEl.className = 'alert alert-danger';
    if (error) console.error('Không thể tải chi tiết sản phẩm:', error);
  }

  function getImageUrl(product) {
    const image = String(product['image '] ?? product.image ?? '').trim();
    const markdownLink = image.match(/^\[[^\]]*\]\((https?:\/\/[^)]+)\)$/i);
    const candidate = markdownLink ? markdownLink[1] : image;

    try {
      const url = new URL(candidate);
      return url.protocol === 'https:' ? url.href : '';
    } catch {
      return '';
    }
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

  function formatPrice(value) {
    const price = Number(String(value).replace(/[,\s]/g, ''));
    if (!Number.isFinite(price) || price < 0) {
      throw new Error('Sản phẩm chưa có giá hợp lệ');
    }
    return `${new Intl.NumberFormat('vi-VN').format(price)}đ`;
  }

  function renderProduct(product) {
    const price = formatPrice(product.price);
    const quantity = Number(product.stock ?? product.quantity);
    if (!Number.isFinite(quantity) || quantity < 0) {
      throw new Error('Số lượng sản phẩm không hợp lệ');
    }

    const name = String(product.name || 'Sản phẩm');
    const imageUrl = getImageUrl(product);
    const addToCartButton = document.getElementById('add-to-cart-button');
    addToCartButton.dataset.id = String(product.id);
    addToCartButton.dataset.name = name;
    addToCartButton.dataset.price = String(product.price);
    addToCartButton.dataset.image = imageUrl;
    addToCartButton.dataset.tag = '';
    document.title = `${name} - Rainy Lego`;
    document.getElementById('productName').textContent = name;
    document.getElementById('productId').textContent = product.id;
    document.getElementById('productPrice').textContent = price;
    document.getElementById('descriptionTitle').textContent = name;
    document.getElementById('productDescription').textContent =
      product.description || 'Chưa có mô tả cho sản phẩm này.';
    document.getElementById('productStock').textContent = `Còn ${quantity} sản phẩm`;
    document.getElementById('specProductId').textContent = product.id;
    document.getElementById('specProductPrice').textContent = price;
    document.getElementById('specProductStock').textContent = quantity;
    mainImage.onerror = () => {
      mainImage.classList.add('d-none');
      imageErrorEl.classList.remove('d-none');
    };
    if (imageUrl) {
      imageErrorEl.classList.add('d-none');
      mainImage.alt = name;
      mainImage.src = imageUrl;
      mainImage.classList.remove('d-none');
    } else {
      mainImage.classList.add('d-none');
      imageErrorEl.classList.remove('d-none');
    }
    statusEl.classList.add('d-none');
  }

  function renderRelatedProducts(products) {
    const relatedProducts = products
      .filter(item => String(item.id) !== productId)
      .slice(0, 4);
    if (relatedProducts.length === 0) {
      relatedProductsEl.textContent = 'Không có sản phẩm liên quan.';
      return;
    }

    relatedProductsEl.innerHTML = relatedProducts.map(product => {
      const name = escapeHtml(product.name || 'Sản phẩm');
      const imageUrl = getImageUrl(product);
      const image = imageUrl
        ? `<img src="${escapeHtml(imageUrl)}" class="card-img-top p-3 object-fit-contain" height="160" alt="${name}">`
        : '<div class="d-flex align-items-center justify-content-center bg-light text-muted" style="height:160px">Chưa có hình ảnh</div>';
      const quantity = Number(product.stock ?? product.quantity);
      const stock = Number.isFinite(quantity) && quantity >= 0
        ? `Còn ${new Intl.NumberFormat('vi-VN').format(quantity)} sản phẩm`
        : 'Chưa có thông tin tồn kho';
      const detailUrl = `chitiet.html?id=${encodeURIComponent(String(product.id))}`;

      return `
        <div class="col">
          <a href="${detailUrl}" class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden text-decoration-none text-dark">
            ${image}
            <div class="card-body d-flex flex-column">
              <h6 class="card-title fw-bold">${name}</h6>
              <p class="card-text text-secondary small flex-grow-1">${escapeHtml(product.description || 'Chưa có mô tả cho sản phẩm này.')}</p>
              <div class="fw-bold text-danger fs-5 mb-2">${formatPrice(product.price)}</div>
              <div class="text-muted small">${stock}</div>
            </div>
          </a>
        </div>`;
    }).join('');

    relatedProductsEl.querySelectorAll('img').forEach(image => {
      image.addEventListener('error', () => {
        const placeholder = document.createElement('div');
        placeholder.className = 'd-flex align-items-center justify-content-center bg-light text-muted';
        placeholder.style.height = '160px';
        placeholder.textContent = 'Không tải được hình ảnh';
        image.replaceWith(placeholder);
      }, { once: true });
    });
  }

  if (!productId) {
    showError('Thiếu mã sản phẩm. Hãy mở trang với đường dẫn chitiet.html?id=<mã sản phẩm>.');
    return;
  }

  fetch(API)
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then(products => {
      if (!Array.isArray(products)) throw new Error('Dữ liệu sản phẩm không hợp lệ');
      const product = products.find(item => String(item.id) === productId);
      if (!product) {
        showError(`Không tìm thấy sản phẩm có mã ${productId}.`);
        return;
      }
      renderRelatedProducts(products);
      renderProduct(product);
    })
    .catch(error => {
      relatedProductsEl.textContent = 'Không thể tải sản phẩm liên quan.';
      showError('Không thể tải thông tin sản phẩm. Vui lòng thử lại sau.', error);
    });
})();
