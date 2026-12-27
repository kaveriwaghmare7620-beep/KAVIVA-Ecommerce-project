const checkoutItems = document.getElementById("checkoutItems");
const checkoutTotal = document.getElementById("checkoutTotal");
const placeOrderBtn = document.getElementById("placeOrderBtn");
const customerName = document.getElementById("customerName");
const customerPhone = document.getElementById("customerPhone");
const customerAddress = document.getElementById("customerAddress");
const customerCity = document.getElementById("customerCity");
const customerPincode = document.getElementById("customerPincode");

const cart = JSON.parse(localStorage.getItem("cart")) || [];

let total = 0;

if (cart.length === 0) {
  checkoutItems.innerHTML = "<p>Your cart is empty.</p>";
  placeOrderBtn.disabled = true;
} else {
  cart.forEach(function (product) {
    const quantity = product.quantity || 1;
    const price = Number(product.price) || 0;

    const item = document.createElement("p");
    item.textContent =
      product.name + " × " + quantity + " = ₹" + price * quantity;

    checkoutItems.appendChild(item);
    total += price * quantity;
  });
}

checkoutTotal.textContent = total;

placeOrderBtn.addEventListener("click", async function () {
  if (cart.length === 0) {
    alert("Your cart is empty!");
    return;
  }

  const userEmail = localStorage.getItem("loggedInEmail");

  if (!userEmail) {
    alert("Please login first!");
    window.location.href = "login.html";
    return;
  }

  // Validate Customer Details
  if (
    !customerName.value.trim() ||
    !customerPhone.value.trim() ||
    !customerAddress.value.trim() ||
    !customerCity.value.trim() ||
    !customerPincode.value.trim()
  ) {
    alert("Please fill in all customer details!");
    return;
  }

  // Validate Mobile Number
  if (!/^[6-9]\d{9}$/.test(customerPhone.value.trim())) {
    alert("Please enter a valid 10-digit mobile number!");
    return;
  }

  // Validate PIN Code
  if (!/^\d{6}$/.test(customerPincode.value.trim())) {
    alert("Please enter a valid 6-digit PIN code!");
    return;
  }

  placeOrderBtn.disabled = true;

  try {
    const response = await fetch("http://localhost:5000/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("authToken")}`,
      },
      body: JSON.stringify({
        customer: {
          name: customerName.value.trim(),
          phone: customerPhone.value.trim(),
          address: customerAddress.value.trim(),
          city: customerCity.value.trim(),
          pincode: customerPincode.value.trim(),
        },
        products: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Unable to place order.");
    }

    alert("Order placed successfully! Order ID: " + result.orderId);

    localStorage.removeItem("cart");
    window.location.href = "index.html";
  } catch (error) {
    alert(error.message || "Could not connect to the server.");
    placeOrderBtn.disabled = false;
  }
});
