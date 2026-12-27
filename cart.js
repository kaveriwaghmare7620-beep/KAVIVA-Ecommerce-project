const cartItemsContainer = document.getElementById("cartItems");
const cartTotalElement = document.getElementById("cartTotal");
const clearCartButton = document.getElementById("clearCart");

let cart = JSON.parse(localStorage.getItem("cart")) || [];

// Remove invalid old cart items
cart = cart.filter(function (product) {
  return (
    product &&
    product.name &&
    Number.isFinite(Number(product.price)) &&
    Number(product.price) >= 0
  );
});

function displayCart() {
  cartItemsContainer.innerHTML = "";
  let total = 0;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = "<p>Your cart is empty.</p>";
  }

  cart.forEach(function (product) {
    const item = document.createElement("div");
    item.className = "cart-product";

    const image = document.createElement("img");
    image.src = product.image || "";
    image.alt = product.name;
    image.className = "cart-product-image";

    const details = document.createElement("div");
    details.className = "cart-product-details";

    const name = document.createElement("h3");
    name.textContent = product.name;

    const price = document.createElement("p");
    price.textContent = "Price: ₹" + Number(product.price);

    const quantity = document.createElement("p");
    quantity.className = "cart-quantity";
    quantity.textContent = "Quantity: " + (product.quantity || 1);

    const controls = document.createElement("div");
    controls.className = "cart-controls";

    const minusButton = document.createElement("button");
    minusButton.textContent = "−";
    minusButton.className = "quantity-btn";

    const plusButton = document.createElement("button");
    plusButton.textContent = "+";
    plusButton.className = "quantity-btn";

    const removeButton = document.createElement("button");
    removeButton.textContent = "Remove";
    removeButton.className = "remove-btn";

    minusButton.addEventListener("click", function () {
      if ((product.quantity || 1) > 1) {
        product.quantity--;
        localStorage.setItem("cart", JSON.stringify(cart));
        displayCart();
      }
    });

    plusButton.addEventListener("click", function () {
      product.quantity = (product.quantity || 1) + 1;
      localStorage.setItem("cart", JSON.stringify(cart));
      displayCart();
    });

    removeButton.addEventListener("click", function () {
      cart = cart.filter(function (cartProduct) {
        return cartProduct !== product;
      });

      localStorage.setItem("cart", JSON.stringify(cart));
      displayCart();
    });

    controls.appendChild(minusButton);
    controls.appendChild(plusButton);
    controls.appendChild(removeButton);

    details.appendChild(name);
    details.appendChild(price);
    details.appendChild(quantity);
    details.appendChild(controls);

    item.appendChild(image);
    item.appendChild(details);

    cartItemsContainer.appendChild(item);

    total += Number(product.price) * (product.quantity || 1);
  });

  cartTotalElement.textContent = total;
  localStorage.setItem("cart", JSON.stringify(cart));
}

clearCartButton.addEventListener("click", function () {
  cart = [];
  localStorage.setItem("cart", JSON.stringify(cart));
  displayCart();
});

displayCart();

const checkoutBtn = document.getElementById("checkoutBtn");

if (checkoutBtn) {
  checkoutBtn.addEventListener("click", function () {
    if (cart.length === 0) {
      alert("Your cart is empty! Please add products first.");
      return;
    }

    if (!localStorage.getItem("loggedInUser")) {
      alert("Please login first to proceed to checkout!");
      window.location.href = "login.html";
      return;
    }

    window.location.href = "checkout.html";
  });
}
