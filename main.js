const productContainer = document.getElementById('product');
const productApi = 'https://script.google.com/macros/s/AKfycbwvJhkThzvx50vAcGhdNekWcARl3jKgouCnHNMgk-Uym1suP_fS1bhQCA5tGKBVFKu7/exec';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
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

function formatPrice(value) {
  const price = Number(String(value).replace(/[,\s]/g, ''));
  return Number.isFinite(price) && price >= 0
    ? `${new Intl.NumberFormat('vi-VN').format(price)}đ`
    : 'Chưa có giá';
}

fetch(productApi)
  .then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  })
  .then(products => {
    if (!Array.isArray(products)) throw new Error('Dữ liệu sản phẩm không hợp lệ');

    productContainer.innerHTML = products.map(product => {
      const id = escapeHtml(product.id);
      const name = escapeHtml(product.name || 'Sản phẩm');
      const price = formatPrice(product.price);
      const description = escapeHtml(product.description || 'Chưa có mô tả cho sản phẩm này.');
      const quantity = Number(product.stock ?? product.quantity);
      const stock = Number.isFinite(quantity) && quantity >= 0
        ? `Còn ${new Intl.NumberFormat('vi-VN').format(quantity)} sản phẩm`
        : 'Chưa có thông tin tồn kho';
      const imageUrl = getImageUrl(product);
      const detailUrl = `chitiet.html?id=${encodeURIComponent(String(product.id))}`;
      const image = imageUrl
        ? `<img src="${escapeHtml(imageUrl)}" class="card-img-top p-3 object-fit-contain" height="200" alt="${name}">`
        : '<div class="d-flex align-items-center justify-content-center bg-light text-muted" style="height:200px">Chưa có hình ảnh</div>';

      return `
        <div class="col">
          <div class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden position-relative">
            <span class="badge bg-danger position-absolute top-0 start-0 m-3 px-3 py-2 rounded-pill">New</span>
            ${image}
            <div class="card-body d-flex flex-column pt-0">
              <div class="text-muted small mb-1">Mã sản phẩm: ${id}</div>
              <h6 class="card-title fw-bold text-dark flex-grow-1" style="min-height: 40px">
                <a href="${detailUrl}" class="stretched-link text-decoration-none text-dark">${name}</a>
              </h6>
              <p class="card-text text-secondary small mb-1" style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden">${description}</p>
              <div class="text-muted small">${stock}</div>
              <div class="fw-bold text-danger fs-5 my-2">${price}</div>
              <div class="d-flex gap-2">
                <button type="button" class="btn btn-danger w-100 rounded-3 fw-bold position-relative z-2"
                        data-add-to-cart
                        data-id="${id}" data-name="${name}"
                        data-price="${escapeHtml(product.price)}"
                        data-tag="" data-image="${escapeHtml(imageUrl)}">
                  Thêm vào giỏ hàng
                </button>
                <a href="${detailUrl}"
                   class="btn btn-outline-danger rounded-3 d-flex align-items-center justify-content-center px-3 position-relative z-2"
                   title="Xem chi tiết" aria-label="Xem chi tiết ${name}">
                  <i class="bi bi-heart"></i>
                </a>
              </div>
            </div>
          </div>
        </div>`;
    }).join('');
  })
  .catch(error => {
    productContainer.textContent = 'Không thể tải danh sách sản phẩm.';
    console.error('Không thể tải sản phẩm:', error);
  });
