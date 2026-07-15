class ProductVariantTable {
  constructor(wrapper) {
    this.wrapper = wrapper;
    this.sectionId = wrapper.dataset.sectionId;
    this.mainImage = wrapper.querySelector('.main-product-image');
    this.thumbnails = wrapper.querySelectorAll('.thumbnail-image');
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.setupImageListeners();
  }

  setupEventListeners() {
    // Add to cart button clicks
    this.wrapper.querySelectorAll('.add-to-cart-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleAddToCartClick(e));
    });

    // Quantity increment/decrement
    this.wrapper.querySelectorAll('.qty-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleQuantityChange(e));
    });

    // Quantity input change
    this.wrapper.querySelectorAll('.qty-input').forEach(input => {
      input.addEventListener('change', (e) => this.handleQuantityInputChange(e));
    });

    // Variant image clicks to switch main image
    this.wrapper.querySelectorAll('.variant-image-large').forEach(img => {
      img.addEventListener('click', (e) => this.handleVariantImageClick(e));
    });
  }

  setupImageListeners() {
    // Thumbnail gallery clicks
    if (this.thumbnails.length > 0) {
      this.thumbnails.forEach(thumb => {
        thumb.addEventListener('click', (e) => this.handleThumbnailClick(e));
      });
    }
  }

  handleVariantImageClick(e) {
    const img = e.target;
    const mainImageUrl = img.dataset.mainImage;
    
    if (mainImageUrl && this.mainImage) {
      this.mainImage.src = mainImageUrl;
    }

    // Mark as active
    this.wrapper.querySelectorAll('.variant-image-large').forEach(el => {
      el.classList.remove('active');
    });
    img.classList.add('active');
  }

  handleThumbnailClick(e) {
    const thumb = e.target;
    const imageUrl = thumb.dataset.imageUrl;
    
    if (imageUrl && this.mainImage) {
      this.mainImage.src = imageUrl;
    }

    // Mark thumbnail as active
    this.thumbnails.forEach(t => t.classList.remove('active'));
    thumb.classList.add('active');
  }

  handleAddToCartClick(e) {
    const btn = e.target;
    const variantId = btn.dataset.variantId;
    const row = this.wrapper.querySelector(`[data-variant-id="${variantId}"]`);
      if (btn.disabled || !row) return;

      const qtyInput = row.querySelector('.qty-input');
      const quantitySelector = row.querySelector('.quantity-selector');
      const sku = row.dataset.sku;
      const newQty = 1
        if (window.spark && window.spark.updateCart) {
          window.spark.updateCart({
            products: [
              {
                sku: sku,
                absoluteQuantity: newQty
              }
            ]
          });
        }
      
      // ✅ Sync UI
      
        quantitySelector.classList.remove('hidden');

      // ✅ Hide add to cart button
        btn.classList.add('hidden');
        btn.style.display = 'none';
  
  }


  handleQuantityChange(e) {
    const btn = e.target;
    const row = btn.closest('.variant-row');
    const variantId = row.dataset.variantId;
    const qtyInput = row.querySelector('.qty-input');
    const action = btn.dataset.action;
    let currentValue = parseInt(qtyInput.value) || 0;

    if (action === 'increase') {
      currentValue++;
    } else if (action === 'decrease') {
      currentValue = Math.max(0, currentValue - 1);
    }

    qtyInput.value = currentValue;

    if (currentValue === 0) {
      this.removeFromSparkLayerCart(variantId);
      this.resetToAddToCart(variantId, row);
    } else {
      this.updateSparkLayerCartQuantity(variantId, currentValue);
    }
  }

  handleQuantityInputChange(e) {
    const input = e.target;
    const variantId = input.dataset.variantId;
    let value = parseInt(input.value) || 0;
    
    // Ensure value doesn't go below 0
    if (value < 0) {
      value = 0;
      input.value = 0;
    }

    // If value is 0, remove from cart and hide quantity selector
    if (value === 0) {
      const row = this.wrapper.querySelector(`[data-variant-id="${variantId}"]`);
      this.removeFromSparkLayerCart(variantId);
      this.resetToAddToCart(variantId, row);
    }
  }

  resetToAddToCart(variantId, row) {
    const quantitySelector = row.querySelector('.quantity-selector');
    const addToCartBtn = row.querySelector('.add-to-cart-btn');

    quantitySelector.classList.add('hidden');
    addToCartBtn.classList.remove('hidden');
    addToCartBtn.style.display = '';
  }

  addToSparkLayerCart(variantId, quantity) {
    // Add product to SparkLayer cart
    const row = this.wrapper.querySelector(`[data-variant-id="${variantId}"]`);
    const sku = row.dataset.sku;
    if (window.spark && window.spark.updateCart) {
      window.spark.updateCart({
        products: [{ sku: sku, absoluteQuantity: quantity }]
      });
    }
  }

  updateSparkLayerCartQuantity(variantId, newQuantity) {
    console.log("clickedddddd");


        // 🔥 Get REAL cart quantity (NOT input)
      // const existingQty = this.getSparkLayerQty(sku);
      // const qtyInput = row.querySelector('.qty-input');
      //   qtyInput.value = newQty;

      //  const newQty = existingQty > 0 ? existingQty : 1;

    
    const row = this.wrapper.querySelector(`[data-variant-id="${variantId}"]`);
    const sku = row.dataset.sku;
    if (window.spark && window.spark.updateCart) {
      window.spark.updateCart({
        products: [{ sku: sku, absoluteQuantity: newQuantity }]
      });
    }
  }

  removeFromSparkLayerCart(variantId) {
    // Remove product from SparkLayer cart
    const row = this.wrapper.querySelector(`[data-variant-id="${variantId}"]`);
    const sku = row.dataset.sku;
    if (window.spark && window.spark.updateCart) {
      window.spark.updateCart({
        products: [{ sku: sku, absoluteQuantity: 0 }]
      });
    }
  }

  addToCart() {
    // This will be called when user is ready to add items to cart
    const items = [];
    
    this.wrapper.querySelectorAll('.variant-row').forEach(row => {
      const qtyInput = row.querySelector('.qty-input');
      const quantitySelector = row.querySelector('.quantity-selector');
      
      // Only include items that have quantity selector visible and quantity > 0
      if (!quantitySelector.classList.contains('hidden')) {
        const quantity = parseInt(qtyInput.value) || 0;
        if (quantity > 0) {
          items.push({
            variantId: row.dataset.variantId,
            quantity: quantity
          });
        }
      }
    });

    if (items.length > 0) {
      this.submitToCart(items);
    }
  }

  submitToCart(items) {
    // Convert to Shopify cart format
    const cartItems = items.map(item => ({
      id: item.variantId,
      quantity: item.quantity
    }));

    // Add to cart via Fetch API
    fetch(window.Shopify.routes.root + 'cart/add.js', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        items: cartItems
      })
    })
    .then(response => response.json())
    .then(data => {
      console.log('Added to cart:', data);
      // Trigger cart update event if available
      window.dispatchEvent(new CustomEvent('cart:updated', { detail: data }));
    })
    .catch(error => console.error('Error adding to cart:', error));
  }
getSparkLayerQty(sku) {
  if (window.spark && window.spark.getCart) {
    const cart = window.spark.getCart();
    console.log("spark cart:", cart);

       // 🔥 SAFE CHECK
    if (!cart || !cart.items || !Array.isArray(cart.items)) {
      return 0;
    }
    const item = cart.items.find(i => i.sku === sku);
    console.log("Found item:", item);
    
    return item ? item.quantity : 0;
  }
  return 0;
}



}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.variant-table-wrapper').forEach(wrapper => {
    if (!wrapper.__productVariantTableInit) {
      wrapper.__productVariantTableInit = true;
      new ProductVariantTable(wrapper);
    }
  });
});

// Also initialize for dynamically loaded content
if (window.MutationObserver) {
  const observer = new MutationObserver(mutations => {
    mutations.forEach(mutation => {
      mutation.addedNodes.forEach(node => {
        if (node.nodeType === 1) { // Element node
          const wrapper = node.classList && node.classList.contains('variant-table-wrapper') ? node : node.querySelector?.('.variant-table-wrapper');
          if (wrapper && !wrapper.__productVariantTableInit) {
            wrapper.__productVariantTableInit = true;
            new ProductVariantTable(wrapper);
          }
        }
      });
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}
