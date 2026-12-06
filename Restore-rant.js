const menuTrigger = document.querySelector('.menu-trigger');
const menuDropdown = document.querySelector('.dropdown-menu');

if (menuTrigger && menuDropdown) {
    menuTrigger.addEventListener('click', () => {
        const isOpen = menuDropdown.classList.toggle('is-open');
        menuTrigger.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (event) => {
        if (!event.target.closest('.menu-dropdown')) {
            menuDropdown.classList.remove('is-open');
            menuTrigger.setAttribute('aria-expanded', 'false');
        }
    });
}

const cartStorageKey = 'mamaput-cart';
const cartCounts = document.querySelectorAll('.cart-count');
const cartLinks = document.querySelectorAll('.cart-link');
const formatPrice = (amount) => `₦${Math.round(amount).toLocaleString('en-NG')}`;
const parsePrice = (price) => Number(String(price).replace(/[^\d.]/g, '')) || 0;

const readCartItems = () => {
    try {
        const savedItems = JSON.parse(localStorage.getItem(cartStorageKey) || '[]');
        if (!Array.isArray(savedItems)) {
            return [];
        }
        return savedItems
            .filter((item) => item && typeof item.name === 'string'
                && Number.isFinite(Number(item.price)) && Number(item.price) >= 0
                && Number.isFinite(Number(item.quantity)) && Number(item.quantity) > 0)
            .map((item) => ({
                name: item.name,
                image: typeof item.image === 'string' ? item.image : '',
                description: typeof item.description === 'string' ? item.description : '',
                price: Number(item.price),
                quantity: Math.floor(Number(item.quantity))
            }));
    } catch {
        return [];
    }
};

const cartItems = readCartItems();
const getCartQuantity = () => cartItems.reduce((total, item) => total + item.quantity, 0);

const updateCartBadge = () => {
    const quantity = getCartQuantity();
    cartCounts.forEach((count) => {
        count.textContent = String(quantity);
    });
    cartLinks.forEach((link) => {
        link.setAttribute('aria-label', `Shopping cart, ${quantity} ${quantity === 1 ? 'item' : 'items'}`);
    });
};

const saveCartItems = () => {
    updateCartBadge();
    try {
        localStorage.setItem(cartStorageKey, JSON.stringify(cartItems));
    } catch {
        return;
    }
};

const addCartItem = (product, quantity) => {
    const existingItem = cartItems.find((item) => item.name === product.name && item.image === product.image);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cartItems.push({ ...product, quantity });
    }
    saveCartItems();
};

updateCartBadge();

document.querySelectorAll('.food-card').forEach((card) => {
    const details = card.querySelector('.food-card-body');
    const title = details?.querySelector('h3')?.textContent.trim();

    if (!details || !title) {
        return;
    }

    const imageElement = card.querySelector('.food-image');
    const imageSource = imageElement?.tagName === 'IMG'
        ? imageElement.getAttribute('src')
        : window.getComputedStyle(imageElement).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const description = details.querySelector('.food-description')?.textContent.trim() || '';
    const price = details.querySelector('.food-price')?.textContent.trim() || '';
    const openDetails = () => {
        const product = new URLSearchParams({
            name: title,
            image: imageSource || '',
            description,
            price
        });
        window.location.href = `food-details.html?${product.toString()}`;
    };

    card.setAttribute('role', 'link');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `View details for ${title}${price ? `, ${price}` : ''}`);
    card.addEventListener('click', openDetails);
    card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openDetails();
        }
    });
});

const productPage = document.querySelector('.product-page');
if (productPage) {
    const product = new URLSearchParams(window.location.search);
    const title = product.get('name') || 'Food details';
    const image = product.get('image') || '';
    const productImage = document.querySelector('#product-image');
    const productTitle = document.querySelector('#product-title');
    const productDescription = document.querySelector('#product-description');
    const productPrice = document.querySelector('#product-price');

    document.title = `${title} | Mama Put`;
    productTitle.textContent = title;
    productImage.alt = title;
    if (image) {
        productImage.src = image;
    } else {
        productImage.hidden = true;
    }
    productDescription.textContent = product.get('description') || '';
    productPrice.textContent = product.get('price') || '';

    const form = document.querySelector('#add-to-cart-form');
    const quantityInput = document.querySelector('#food-quantity');
    const cartFeedback = document.querySelector('#cart-feedback');

    form.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-quantity-action]');
        if (!button) {
            return;
        }

        const currentQuantity = Number(quantityInput.value) || 1;
        const change = button.dataset.quantityAction === 'increase' ? 1 : -1;
        quantityInput.value = String(Math.min(10, Math.max(1, currentQuantity + change)));
    });

    quantityInput.addEventListener('change', () => {
        const value = Number(quantityInput.value) || 1;
        quantityInput.value = String(Math.min(10, Math.max(1, Math.floor(value))));
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const quantity = Number(quantityInput.value) || 1;
        addCartItem({
            name: title,
            image,
            description: product.get('description') || '',
            price: parsePrice(product.get('price') || '')
        }, quantity);
        cartFeedback.textContent = `${quantity} ${quantity === 1 ? 'item' : 'items'} added to cart.`;
    });
}

const cartPage = document.querySelector('.cart-page');
if (cartPage) {
    const cartList = document.querySelector('#cart-items');
    const emptyState = document.querySelector('#cart-empty-state');
    const totalDisplay = document.querySelector('#cart-total');
    const checkoutButton = document.querySelector('#cart-checkout');

    const renderCart = () => {
        cartList.replaceChildren();
        let total = 0;

        cartItems.forEach((item, index) => {
            const lineTotal = item.price * item.quantity;
            total += lineTotal;

            const row = document.createElement('article');
            row.className = 'cart-item';

            const image = document.createElement('img');
            image.className = 'cart-item-image';
            image.alt = item.name;
            if (item.image) {
                image.src = item.image;
            } else {
                image.hidden = true;
            }

            const details = document.createElement('div');
            details.className = 'cart-item-details';
            const title = document.createElement('h2');
            title.className = 'cart-item-title';
            title.textContent = item.name;
            const description = document.createElement('p');
            description.className = 'cart-item-description';
            description.textContent = item.description;
            const unitPrice = document.createElement('p');
            unitPrice.className = 'cart-item-unit-price';
            unitPrice.textContent = `${formatPrice(item.price)} each`;
            details.append(title, description, unitPrice);

            const controls = document.createElement('div');
            controls.className = 'cart-item-controls';
            const quantityControls = document.createElement('div');
            quantityControls.className = 'cart-quantity-controls';
            const decreaseButton = document.createElement('button');
            decreaseButton.type = 'button';
            decreaseButton.dataset.cartAction = 'decrease';
            decreaseButton.dataset.cartIndex = String(index);
            decreaseButton.setAttribute('aria-label', `Decrease ${item.name} quantity`);
            decreaseButton.textContent = '-';
            const quantityLabel = document.createElement('span');
            quantityLabel.textContent = `Qty ${item.quantity}`;
            const increaseButton = document.createElement('button');
            increaseButton.type = 'button';
            increaseButton.dataset.cartAction = 'increase';
            increaseButton.dataset.cartIndex = String(index);
            increaseButton.setAttribute('aria-label', `Increase ${item.name} quantity`);
            increaseButton.textContent = '+';
            quantityControls.append(decreaseButton, quantityLabel, increaseButton);

            const removeButton = document.createElement('button');
            removeButton.type = 'button';
            removeButton.className = 'cart-remove-button';
            removeButton.dataset.cartAction = 'remove';
            removeButton.dataset.cartIndex = String(index);
            removeButton.setAttribute('aria-label', `Remove ${item.name} from cart`);
            removeButton.innerHTML = '<i class="fa-solid fa-trash" aria-hidden="true"></i>';
            controls.append(quantityControls, removeButton);

            const linePrice = document.createElement('strong');
            linePrice.className = 'cart-item-line-total';
            linePrice.textContent = formatPrice(lineTotal);
            row.append(image, details, controls, linePrice);
            cartList.append(row);
        });

        const isEmpty = cartItems.length === 0;
        emptyState.hidden = !isEmpty;
        cartList.hidden = isEmpty;
        totalDisplay.textContent = formatPrice(total);
        checkoutButton.disabled = isEmpty;
    };

    cartList.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-cart-action]');
        if (!button) {
            return;
        }
        const index = Number(button.dataset.cartIndex);
        const item = cartItems[index];
        if (!item) {
            return;
        }

        if (button.dataset.cartAction === 'remove') {
            cartItems.splice(index, 1);
        } else if (button.dataset.cartAction === 'increase') {
            item.quantity += 1;
        } else if (button.dataset.cartAction === 'decrease' && item.quantity > 1) {
            item.quantity -= 1;
        }
        saveCartItems();
        renderCart();
    });

    checkoutButton.addEventListener('click', () => {
        if (cartItems.length === 0) {
            return;
        }
        cartItems.length = 0;
        saveCartItems();
        window.location.href = 'index.html#home';
    });

    renderCart();
}