const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const searchCategory = document.getElementById("searchCategory");

function searchProducts() {
  const searchText = searchInput.value.trim().toLowerCase();
  const category = searchCategory.value.toLowerCase();

  const cards = document.querySelectorAll(
    ".deals-container .deal-card, .shopping-section[data-category], .browsing-section",
  );

  document
    .querySelectorAll(".shopping-section[data-category]")
    .forEach(function (section) {
      const sectionCategory = (section.dataset.category || "").toLowerCase();

      if (sectionCategory !== "all") {
        section.style.display =
          category === "all" || sectionCategory === category ? "" : "none";
      }
    });

  console.log(cards);

  let found = false;

  document.querySelectorAll(".shopping-product").forEach(function (product) {
    const productText = product.innerText.toLowerCase();
    const productCategory = (product.dataset.category || "").toLowerCase();

    const textMatch =
      searchText === "" ||
      productText.includes(searchText) ||
      productCategory.includes(searchText);

    const categoryMatch = category === "all" || productCategory === category;

    product.style.display = textMatch && categoryMatch ? "" : "none";
  });

  document
    .querySelectorAll(".deal-card .product-item")
    .forEach(function (product) {
      const productText = product.innerText.toLowerCase();

      if (searchText !== "") {
        product.style.display = productText.includes(searchText) ? "" : "none";
      } else {
        product.style.display = "";
      }
    });

  document
    .querySelectorAll(".browsing-section .browse-product")
    .forEach(function (product) {
      const productText = product.innerText.toLowerCase();

      if (searchText !== "" && searchText !== "home") {
        product.style.display = productText.includes(searchText) ? "" : "none";
      } else {
        product.style.display = "";
      }
    });

  cards.forEach(function (card) {
    const cardText = card.innerText.toLowerCase();
    const cardCategory = (card.dataset.category || "").toLowerCase();

    const productItems = card.querySelectorAll(".product-item");

    if (productItems.length > 0) {
      const visibleProducts = Array.from(productItems).some(
        (product) => product.style.display !== "none",
      );

      if (searchText !== "" && !visibleProducts) {
        card.style.display = "none";
        return;
      }
    }

    const textMatch =
      searchText === "" ||
      (searchText === "home"
        ? cardCategory === "home"
        : cardText.includes(searchText) ||
          (cardCategory === "fashion" &&
            ["shoes", "shoe", "footwear", "sneakers"].some((word) =>
              searchText.includes(word),
            )));

    const categoryMatch =
      category === "all" ||
      cardCategory === "all" ||
      cardCategory === category ||
      (category === "electronics" && cardCategory === "electronics") ||
      (category === "fashion" && cardCategory === "fashion");

    if (textMatch && categoryMatch) {
      card.style.display = "";
      found = true;
    } else {
      card.style.display = "none";
    }
  });

  if (!found) {
    alert("No matching products found!");
  }
}

searchButton.addEventListener("click", searchProducts);

searchInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    searchProducts();
  }
});

searchCategory.addEventListener("change", searchProducts);

const cartButtons = document.querySelectorAll(".add-to-cart");
const cartCountElement = document.getElementById("cartCount");

let cart = JSON.parse(localStorage.getItem("cart")) || [];

function updateCartCount() {
  if (cartCountElement) {
    cartCountElement.textContent = cart.reduce(
      (total, product) => total + product.quantity,
      0,
    );
  }
}

cartButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    if (!localStorage.getItem("loggedInUser")) {
      alert("Please login first to add products to cart!");
      window.location.href = "login.html";
      return;
    }
    const productElement = button.closest(
      ".product-item, .shopping-product, .browse-product",
    );

    if (!productElement) return;

    const image = productElement.querySelector("img");
    const nameElement = productElement.querySelector("h3, .product-name, p");
    const priceElement = productElement.querySelector(".price, p");

    const name = nameElement?.textContent.trim() || image?.alt || "Product";
    const priceText = priceElement?.textContent || "";
    const priceMatch = priceText.replace(/,/g, "").match(/₹\s*(\d+)/);

    if (!priceMatch) {
      alert("The exact price of this product is not available in the HTML.");
      return;
    }

    const product = {
      productId: productElement.dataset.productId,
      name: name,
      price: Number(priceMatch[1]),
      image: image?.getAttribute("src") || "",
      quantity: 1,
    };

    if (!product.productId) {
      alert("Product ID not found!");
      return;
    }

    cart.push(product);
    localStorage.setItem("cart", JSON.stringify(cart));

    updateCartCount();
    alert("Product added to cart!");
  });
});

updateCartCount();

const loggedInUser = localStorage.getItem("loggedInUser");
const accountElement = document.querySelector(".account");
const logoutButton = document.getElementById("logoutButton");

if (loggedInUser && accountElement) {
  accountElement.innerHTML = `
        <span>Hello, ${loggedInUser}</span>
        <strong>
            Account &amp; Lists
            <i class="fa-solid fa-caret-down"></i>
        </strong>
    `;
}

if (logoutButton) {
  logoutButton.hidden = true;
}

if (accountElement && logoutButton) {
  accountElement.addEventListener("click", function (event) {
    if (localStorage.getItem("loggedInUser")) {
      event.preventDefault();
      logoutButton.hidden = !logoutButton.hidden;
    }
  });

  logoutButton.addEventListener("click", function () {
    localStorage.removeItem("loggedInUser");
    window.location.href = "login.html";
  });
}

// Load Products from MongoDB
async function loadDynamicProducts() {
  try {
    const response = await fetch("http://localhost:5000/api/products");

    if (!response.ok) {
      throw new Error("Unable to load products.");
    }

    const products = await response.json();

    const container = document.getElementById("dynamicProducts");

    if (!container) return;

    container.replaceChildren();

    products.forEach((product) => {
      const card = document.createElement("div");
      card.className = "shopping-product";
      card.dataset.productId = product.productId;
      card.dataset.category = product.category.toLowerCase();

      const image = document.createElement("img");
      image.src = product.image;
      image.alt = product.name;

      const name = document.createElement("h3");
      name.textContent = product.name;

      const price = document.createElement("p");
      price.textContent = "₹" + product.price;

      const button = document.createElement("button");
      button.className = "add-to-cart";
      button.textContent = "Add to Cart";

      card.append(image, name, price, button);
      container.appendChild(card);

      // Open Dynamic Product Details
      card.addEventListener("click", function (event) {
        if (event.target.closest(".add-to-cart")) {
          return;
        }

        const productId = this.dataset.productId;

        window.location.href = `product-details.html?productId=${productId}`;
      });

      button.addEventListener("click", function () {
        if (!localStorage.getItem("loggedInUser")) {
          alert("Please login first to add products to cart!");
          window.location.href = "login.html";
          return;
        }

        const existingProduct = cart.find(
          (item) => item.productId === product.productId,
        );

        if (existingProduct) {
          existingProduct.quantity += 1;
        } else {
          cart.push({
            productId: product.productId,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1,
          });
        }

        localStorage.setItem("cart", JSON.stringify(cart));
        updateCartCount();

        alert("Product added to cart!");
      });
    });
  } catch (error) {
    console.error("Dynamic Products Error:", error);
  }
}

loadDynamicProducts();

// Open Product Details Page
document.querySelectorAll(".shopping-product").forEach((product) => {
  product.addEventListener("click", function (event) {
    if (event.target.closest(".add-to-cart")) {
      return;
    }

    const productId = this.dataset.productId;

    window.location.href = `product-details.html?productId=${productId}`;
  });
});

let slideIndex = 0;

const slides = document.querySelectorAll(".slide");
const dots = document.querySelectorAll(".dot");

function showSlide(index) {
  slides.forEach((slide) => {
    slide.classList.remove("active");
  });

  dots.forEach((dot) => {
    dot.classList.remove("active");
  });

  slideIndex = (index + slides.length) % slides.length;

  slides[slideIndex].classList.add("active");
  dots[slideIndex].classList.add("active");
}

function changeSlide(direction) {
  showSlide(slideIndex + direction);
}

function currentSlide(index) {
  showSlide(index);
}

// Automatic Slider

setInterval(function () {
  changeSlide(1);
}, 3000);

// KAVIVA Navbar Unread Notifications Count

async function loadUnreadNotificationCount() {
  const unreadBadge = document.getElementById("unread-count");
  const authToken = localStorage.getItem("authToken");

  if (!unreadBadge) return;

  if (!authToken) {
    unreadBadge.style.display = "none";
    return;
  }

  try {
    const response = await fetch(
      "http://localhost:5000/api/notifications/unread-count",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error("Unable to load unread count.");
    }

    const data = await response.json();

    unreadBadge.textContent = data.unreadCount;
    unreadBadge.style.display = data.unreadCount > 0 ? "inline-flex" : "none";
  } catch (error) {
    console.error("Unread Notification Count Error:", error);
    unreadBadge.style.display = "none";
  }
}

// Load count when Homepage opens
loadUnreadNotificationCount();

// Automatically refresh unread count every 15 seconds
setInterval(loadUnreadNotificationCount, 15000);
