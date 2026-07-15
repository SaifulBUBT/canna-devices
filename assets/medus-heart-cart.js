(() => {
  if (window.__medusHeartCartLoaded) return;
  window.__medusHeartCartLoaded = true;

  const CACHE_KEY = 'medus_cart_skus';

  function getCachedSkus() {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      return raw ? new Set(JSON.parse(raw)) : null;
    } catch { return null; }
  }

  function setCachedSkus(skus) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify([...skus]));
    } catch {}
  }

  // One shared promise per page load so all cards hit getCart() only once
  let _cartFetch = null;

  function invalidateCartFetch() {
    _cartFetch = null;
  }

  function updateCachedSku(sku, inCart) {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      const skus = raw ? new Set(JSON.parse(raw)) : new Set();
      inCart ? skus.add(sku) : skus.delete(sku);
      setCachedSkus(skus);
    } catch {}
  }

  async function fetchCartSkus() {
    if (!_cartFetch) {
      _cartFetch = Promise.resolve(window.spark.getCart()).then(cart => {
        if (!cart || !Array.isArray(cart.items)) return new Set();
        const skus = new Set(cart.items.map(i => i.sku));
        setCachedSkus(skus);
        return skus;
      }).catch(() => {
        _cartFetch = null;
        return new Set();
      });
    }
    return _cartFetch;
  }

class MedusHeartCart {
  constructor(button) {
    this.button = button;
    this.sku = button.dataset.sku;
    this.tooltip = button.querySelector('.medus-card__heart-tooltip');
    this.isInCart = false;

    this.handleClick = this.handleClick.bind(this);
    this.handleKeydown = this.handleKeydown.bind(this);
    this.init();
  }

  init() {
    if (this.button.disabled) return;

    if (!this.sku) {
      this.disable('SKU unavailable');
      return;
    }

    this.button.addEventListener('click', this.handleClick);
    this.button.addEventListener('keydown', this.handleKeydown);

    // Apply cached state immediately — inline script already set the class,
    // but we sync isInCart + tooltip text here before SparkLayer arrives
    const cached = getCachedSkus();
    if (cached !== null) {
      this.setState(cached.has(this.sku));
    }

    this.waitForSpark();
  }

  handleKeydown(event) {
    if (event.key === ' ' || event.key === 'Enter') event.stopPropagation();
  }

  handleClick = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!this.sparkReady()) return;

    this.setLoading(true);
    try {
      const cart = await window.spark.getCart();
      if (!cart || !Array.isArray(cart.items)) return;
      const exists = cart.items.find(item => item.sku === this.sku);

      await window.spark.updateCart({
        products: [{ sku: this.sku, absoluteQuantity: exists ? -exists.quantity : 1 }],
        clearCart: false
      });

      this.setState(!exists);
      updateCachedSku(this.sku, !exists);
      invalidateCartFetch();
    } finally {
      this.setLoading(false);
    }
  };

  waitForSpark() {
    if (this.sparkReady()) {
      this.refreshFromCart();
      return;
    }

    let attempts = 0;
    const intervalId = setInterval(() => {
      attempts++;
      if (this.sparkReady()) {
        clearInterval(intervalId);
        this.refreshFromCart();
        return;
      }
      if (attempts >= 20) clearInterval(intervalId);
    }, 300);
  }

  sparkReady() {
    return !!(window.spark && window.spark.updateCart && window.spark.getCart);
  }

  async refreshFromCart() {
    if (!this.sparkReady()) return;
    try {
      const skus = await fetchCartSkus();
      this.setState(skus.has(this.sku));
    } catch {}
  }

  setState(isInCart) {
    this.isInCart = isInCart;
    this.button.classList.toggle('is-in-cart', isInCart);

    const message = isInCart
      ? 'Click here to remove this product from your cart'
      : 'Click here to add this product in your cart';

    if (this.tooltip) this.tooltip.textContent = message;
    this.button.setAttribute('aria-label', message);
  }

  setLoading(loading) {
    this.button.classList.toggle('is-loading', loading);
    this.button.disabled = loading;
  }

  disable(message) {
    this.button.disabled = true;
    if (this.tooltip && message) this.tooltip.textContent = message;
  }
}

function initMedusHeartCart(root = document) {
  root.querySelectorAll('.medus-card__heart-button').forEach((button) => {
    if (button.__medusHeartCartInit) return;
    button.__medusHeartCartInit = true;
    new MedusHeartCart(button);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initMedusHeartCart();

  if (!window.MutationObserver) return;

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;

        const element = node.matches?.('.medus-card__heart-button')
          ? node
          : node.querySelector?.('.medus-card__heart-button');

        if (element) {
          initMedusHeartCart(node);
        }
      });
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
});
})();
