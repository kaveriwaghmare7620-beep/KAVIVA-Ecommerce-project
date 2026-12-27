
const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get("productId");

async function loadProductDetails() {
    try {
        const response = await fetch(
            `http://localhost:5000/api/products/${productId}`
        );

        if (!response.ok) {
            throw new Error("Product not found");
        }

        const product = await response.json();

        document.getElementById("productImage").src = product.image;
        document.getElementById("productName").textContent = product.name;
        document.getElementById("productPrice").textContent =
            "₹" + product.price;

        document.getElementById("productBrand").textContent =
            "Brand: " + (product.brand || "Not available");

        document.getElementById("productDescription").textContent =
            product.description || "No description available";

        document.getElementById("productRating").textContent =
            "Rating: ⭐ " + (product.rating || 0) + "/5";

        document.getElementById("productStock").textContent =
            "Available Stock: " + (product.stock ?? 0);

        document.getElementById("productCategory").textContent =
            "Category: " + product.category;

        // Check Product Stock
const addToCartBtn = document.getElementById("addToCartBtn");
const buyNowBtn = document.getElementById("buyNowBtn");

if (product.stock <= 0) {
    addToCartBtn.disabled = true;
    buyNowBtn.disabled = true;

    addToCartBtn.textContent = "Out of Stock";
    buyNowBtn.textContent = "Out of Stock";
} else {
    addToCartBtn.disabled = false;
    buyNowBtn.disabled = false;
}

        // Add to Cart Button
        document.getElementById("addToCartBtn").addEventListener("click", function () {

            if (!localStorage.getItem("loggedInUser")) {
                alert("Please login first to add products to cart!");
                window.location.href = "login.html";
                return;
            }

            const cart = JSON.parse(localStorage.getItem("cart")) || [];

            const existingProduct = cart.find(
                item => item.productId === product.productId
            );

            const currentQuantity = existingProduct
    ? existingProduct.quantity
    : 0;

if (currentQuantity >= product.stock) {
    alert("Sorry! Available stock limit reached.");
    return;
}

            if (existingProduct) {
                existingProduct.quantity += 1;
            } else {
                cart.push({
                    productId: product.productId,
                    name: product.name,
                    price: product.price,
                    image: product.image,
                    quantity: 1
                });
            }

            localStorage.setItem("cart", JSON.stringify(cart));

            alert("Product added to cart successfully!");
        });

        // Buy Now Button
        document.getElementById("buyNowBtn").addEventListener("click", function () {

    // Check Login
    if (!localStorage.getItem("loggedInUser")) {
        alert("Please login first to buy this product!");
        window.location.href = "login.html";
        return;
    }

    // Check Stock
    if (product.stock <= 0) {
        alert("Sorry! Product is out of stock.");
        return;
    }

    // Get Existing Cart
    const cart = JSON.parse(localStorage.getItem("cart")) || [];

    // Check Existing Product
    const existingProduct = cart.find(
        item => item.productId === product.productId
    );

    // Check Available Stock
const currentQuantity = existingProduct
    ? existingProduct.quantity
    : 0;

if (currentQuantity >= product.stock) {
    alert("Sorry! Available stock limit reached.");
    return;
}

    if (existingProduct) {
        existingProduct.quantity += 1;
    } else {
        cart.push({
            productId: product.productId,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }

    // Save Cart
    localStorage.setItem("cart", JSON.stringify(cart));

    // Open Checkout Page
    window.location.href = "checkout.html";
});

    } catch (error) {
        console.error("Error:", error);
        document.getElementById("productDetails").textContent =
            "Product details not found.";

            
    }
}


loadProductDetails();
