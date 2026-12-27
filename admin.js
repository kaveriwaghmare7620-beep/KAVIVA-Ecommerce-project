document.addEventListener("DOMContentLoaded", async function () {
  // Order Notification Element
  const orderNotification = document.getElementById("orderNotification");
  console.log("Admin Dashboard Loaded Successfully!");
  const orderDetailsModal = document.getElementById("orderDetailsModal");
  const closeOrderDetails = document.getElementById("closeOrderDetails");

  closeOrderDetails.addEventListener("click", function () {
    orderDetailsModal.hidden = true;
  });

  const token = localStorage.getItem("authToken");

  if (!token || localStorage.getItem("loggedInRole") !== "admin") {
    alert("Access denied! Please login as Admin.");
    window.location.href = "login.html";
    return;
  }

  try {
    // Load dashboard statistics
    const response = await fetch("http://localhost:5000/api/admin/stats", {
      method: "GET",
      headers: {
        Authorization: "Bearer " + token,
      },
    });

    const result = await response.json();

    if (response.status === 401 || response.status === 403) {
      alert(result.message || "Admin access denied. Please login again.");
      localStorage.removeItem("authToken");
      localStorage.removeItem("loggedInRole");
      window.location.href = "login.html";
      return;
    }

    if (!response.ok) {
      throw new Error(result.message || "Failed to load dashboard data.");
    }

    document.getElementById("totalUsers").textContent = result.totalUsers;

    document.getElementById("totalOrders").textContent = result.totalOrders;

    // Show New Order Notification
    const previousOrderCount = localStorage.getItem("previousOrderCount");

    if (
      previousOrderCount !== null &&
      result.totalOrders > Number(previousOrderCount)
    ) {
      orderNotification.textContent =
        "🔔 New Order Received! Please check Recent Orders.";

      orderNotification.style.display = "block";
    }

    localStorage.setItem("previousOrderCount", result.totalOrders);

    document.getElementById("totalSales").textContent = Number(
      result.totalSales,
    ).toLocaleString("en-IN");

    // Load recent orders
    const ordersResponse = await fetch(
      "http://localhost:5000/api/admin/orders",
      {
        method: "GET",
        headers: {
          Authorization: "Bearer " + token,
        },
      },
    );

    if (!ordersResponse.ok) {
      throw new Error("Failed to load recent orders.");
    }

    const orders = await ordersResponse.json();
    const adminOrders = document.getElementById("adminOrders");
    const orderStatusFilter = document.getElementById("orderStatusFilter");

    const orderSearch = document.getElementById("orderSearch");

    function filterOrders() {
      const selectedStatus = orderStatusFilter.value;
      const searchText = orderSearch.value.toLowerCase().trim();
      const selectedDate = document.getElementById("orderDateFilter").value;

      const orderCards = adminOrders.querySelectorAll(".admin-order-card");

      orderCards.forEach((card) => {
        const matchesStatus =
          selectedStatus === "All" || card.dataset.status === selectedStatus;

        const matchesSearch = card.dataset.search.includes(searchText);
        const orderDate = card.dataset.date || "";

        const matchesDate = !selectedDate || orderDate === selectedDate;

        card.style.display =
          matchesStatus && matchesSearch && matchesDate ? "block" : "none";
      });
    }

    orderStatusFilter.addEventListener("change", filterOrders);
    orderSearch.addEventListener("input", filterOrders);
    const orderDateFilter = document.getElementById("orderDateFilter");

    orderDateFilter.addEventListener("change", filterOrders);
    const orderSort = document.getElementById("orderSort");

    function sortOrders() {
      const orderCards = Array.from(
        adminOrders.querySelectorAll(".admin-order-card"),
      );

      orderCards.sort((a, b) => {
        const dateA = Number(a.dataset.createdAt);
        const dateB = Number(b.dataset.createdAt);

        return orderSort.value === "newest" ? dateB - dateA : dateA - dateB;
      });

      adminOrders.replaceChildren();

      orderCards.forEach((card) => {
        adminOrders.appendChild(card);
        adminOrders.appendChild(document.createElement("hr"));
      });
    }

    orderSort.addEventListener("change", sortOrders);
    sortOrders();

    if (orders.length === 0) {
      adminOrders.textContent = "No orders found.";
    } else {
      adminOrders.replaceChildren();

      orders.forEach((order) => {
        const card = document.createElement("div");
        card.className = "admin-order-card";
        card.dataset.status = order.status || "Placed";
        const orderDate = order.createdAt ? new Date(order.createdAt) : null;

        card.dataset.date = orderDate
          ? [
              orderDate.getFullYear(),
              String(orderDate.getMonth() + 1).padStart(2, "0"),
              String(orderDate.getDate()).padStart(2, "0"),
            ].join("-")
          : "";
        card.dataset.createdAt = order.createdAt
          ? new Date(order.createdAt).getTime()
          : 0;
        card.dataset.search = [
          order._id,
          order.customerName,
          order.customerEmailOrMobile,
          order.products?.map((product) => product.name).join(" "),
        ]
          .join(" ")
          .toLowerCase();

        const details = [
          ["Order ID", order._id],
          ["Customer Name", order.customerName || "Unknown Customer"],
          [
            "Customer Email / Mobile",
            order.customerEmailOrMobile || order.userEmail,
          ],
          ["Delivery Address", order.customerAddress || "N/A"],
          ["City", order.customerCity || "N/A"],
          ["PIN Code", order.customerPincode || "N/A"],
          [
            "Product Name",
            order.products?.map((product) => product.name).join(", ") || "N/A",
          ],
          [
            "Quantity",
            order.products?.reduce(
              (total, product) => total + Number(product.quantity || 0),
              0,
            ) ?? 0,
          ],
          ["Order Status", order.status || "Placed"],
          ["Payment Status", order.paymentStatus || "Pending"],
          [
            "Date",
            order.createdAt
              ? new Date(order.createdAt).toLocaleDateString("en-IN")
              : "N/A",
          ],
          ["Total", "₹" + Number(order.totalAmount).toLocaleString("en-IN")],
        ];

        details.forEach(([label, value]) => {
          const p = document.createElement("p");
          const strong = document.createElement("strong");

          strong.textContent = label + ": ";
          p.appendChild(strong);

          if (label === "Order Status" || label === "Payment Status") {
            const badge = document.createElement("span");

            badge.textContent = value;

            badge.classList.add("order-status-badge");
            badge.classList.add("status-" + value.toLowerCase());

            p.appendChild(badge);
          } else {
            p.appendChild(document.createTextNode(String(value ?? "N/A")));
          }

          card.appendChild(p);
        });
        // Order Status Dropdown
        const statusLabel = document.createElement("label");
        statusLabel.textContent = "Update Status: ";
        statusLabel.htmlFor = "status-" + order._id;

        const statusSelect = document.createElement("select");
        statusSelect.id = "status-" + order._id;

        const statuses = [
          "Placed",
          "Confirmed",
          "Shipped",
          "Delivered",
          "Cancelled",
        ];

        statuses.forEach((status) => {
          const option = document.createElement("option");
          option.value = status;
          option.textContent = status;

          if (status === order.status) {
            option.selected = true;
          }

          statusSelect.appendChild(option);
        });

        // View Order Details Button
        const viewDetailsButton = document.createElement("button");
        viewDetailsButton.textContent = "View Details";
        // View Invoice Button
        const invoiceButton = document.createElement("button");
        invoiceButton.textContent = "View Invoice";
        invoiceButton.className = "invoice-btn";

        invoiceButton.addEventListener("click", function () {
          alert("Invoice feature will be added in the next step!");
        });

        invoiceButton.addEventListener("click", function () {
          const invoiceWindow = window.open("", "_blank");

          // Demo GST Calculation - 18%
          const taxableAmount = Number(order.totalAmount) || 0;

          const cgstRate = 9;
          const sgstRate = 9;

          const cgstAmount = (taxableAmount * cgstRate) / 100;
          const sgstAmount = (taxableAmount * sgstRate) / 100;

          const totalGST = cgstAmount + sgstAmount;
          const grandTotal = taxableAmount + totalGST;

          if (!invoiceWindow) {
            alert("Please allow pop-ups to view the invoice.");
            return;
          }

          const invoiceProducts = (order.products || [])
            .map(
              (product) => `
      <tr>
        <td>${product.name || "N/A"}</td>
        <td>${product.quantity || 0}</td>
        <td>₹${Number(product.price).toLocaleString("en-IN")}</td>
        <td>₹${(
          Number(product.price) * Number(product.quantity)
        ).toLocaleString("en-IN")}</td>
      </tr>
    `,
            )
            .join("");

          invoiceWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>KAVIVA Invoice</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          padding: 30px;
          color: #222;
        }
        h1 { color: #232f3e; }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 25px;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 12px;
          text-align: left;
        }
        th { background: #f2f2f2; }
        .total {
          text-align: right;
          margin-top: 25px;
          font-size: 20px;
          font-weight: bold;
        }
        @media print {
          button { display: none; }
        }


.invoice-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20px;
    padding-bottom: 15px;
}

.invoice-header h1 {
    color: #232f3e;
    font-size: 32px;
    margin: 0;
}

.invoice-header p {
    color: #666;
    margin-top: 6px;
}

.invoice-title {
    text-align: right;
}

.invoice-title h2 {
    color: #d97706;
    margin: 0;
}

.invoice-title p {
    font-size: 12px;
}

.invoice-header + hr {
    border: 0;
    border-top: 2px solid #232f3e;
    margin-bottom: 25px;
}

@media print {
    .invoice-header {
        break-inside: avoid;
    }
}

@media (max-width: 600px) {
    .invoice-header {
        flex-direction: column;
        align-items: flex-start;
    }

    .invoice-title {
        text-align: left;
    }
}


@media print {
    body {
        margin: 0;
        padding: 15px;
        background: #ffffff;
        color: #000000;
    }

    .invoice-header,
    table,
    .total,
    .invoice-footer {
        break-inside: avoid;
    }

    button {
        display: none !important;
    }

    .invoice-footer {
        margin-top: 30px;
        page-break-inside: avoid;
    }

    table {
        width: 100%;
    }

    @page {
        size: A4;
        margin: 15mm;
    }
}


      </style>
    </head>
    <body>
      <div class="invoice-header">
  <div>
    <h1>KAVIVA</h1>
    <p>Your Trusted Shopping Destination</p>
  </div>

  <div class="invoice-title">
    <h2>TAX INVOICE</h2>
    <p>Original for Recipient</p>
  </div>
</div>

<hr>

      <p><strong>Invoice Number:</strong> KAVIVA-${String(order._id).slice(-8).toUpperCase()}</p>

<p><strong>Order ID:</strong> ${order._id}</p>

<p><strong>Invoice Date:</strong> ${new Date().toLocaleDateString("en-IN")}</p>

<p><strong>Order Date:</strong> ${
            order.createdAt
              ? new Date(order.createdAt).toLocaleDateString("en-IN")
              : "N/A"
          }</p>

<p><strong>Customer:</strong> ${order.customerName || "N/A"}</p>
      <p><strong>Phone:</strong> ${order.customerEmailOrMobile || "N/A"}</p>
      <p><strong>Address:</strong> ${order.customerAddress || "N/A"}, ${order.customerCity || ""} - ${order.customerPincode || ""}</p>
      
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>Quantity</th>
            <th>Price</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>${invoiceProducts}</tbody>
      </table>


<div class="gst-details">
  <h3>GST Details (Demo)</h3>

  <p>Taxable Amount:
    ₹${taxableAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
  </p>

  <p>CGST (9%):
    ₹${cgstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
  </p>

  <p>SGST (9%):
    ₹${sgstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
  </p>

  <p>Total GST (18%):
    ₹${totalGST.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
  </p>
</div>

<div class="total">
      <br>
<button onclick="window.print()">Print Invoice</button>
  <p>Payment Method: ${order.paymentMethod || "N/A"}</p>
<p>Payment Status: ${order.paymentStatus || "N/A"}</p>
  <h2>
   Grand Total (Including GST):
₹${grandTotal.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
  </h2>
</div>


<div class="invoice-footer">
  <h3>Thank You for Shopping with KAVIVA!</h3>
  <p>We appreciate your trust and support.</p>
  <p>For assistance, please contact our customer support team.</p>
  <hr>
  <p>© 2026 KAVIVA. All Rights Reserved.</p>
  <p>This is a computer-generated invoice.</p>
</div>


      

    </body>
    </html>
  `);

          invoiceWindow.document.close();
        });

        card.appendChild(invoiceButton);

        viewDetailsButton.addEventListener("click", function () {
          const modal = document.getElementById("orderDetailsModal");
          const detailsContent = document.getElementById("orderDetailsContent");

          detailsContent.replaceChildren();

          const orderDetails = [
            ["Order ID", order._id],
            ["Customer Name", order.customerName],
            ["Customer Email / Mobile", order.customerEmailOrMobile],
            ["Delivery Address", order.customerAddress],
            ["City", order.customerCity],
            ["PIN Code", order.customerPincode],
            ["Order Status", order.status],
            [
              "Total Amount",
              "₹" + Number(order.totalAmount).toLocaleString("en-IN"),
            ],
          ];

          orderDetails.forEach(([label, value]) => {
            const p = document.createElement("p");
            const strong = document.createElement("strong");

            strong.textContent = label + ": ";
            p.appendChild(strong);
            p.appendChild(document.createTextNode(value || "N/A"));

            detailsContent.appendChild(p);
          });

          const productHeading = document.createElement("h3");
          productHeading.textContent = "Products";
          detailsContent.appendChild(productHeading);

          (order.products || []).forEach((product) => {
            const productBox = document.createElement("div");
            productBox.className = "order-detail-product";

            if (product.image) {
              const image = document.createElement("img");
              image.src = product.image;
              image.alt = product.name || "Product Image";
              image.className = "order-detail-product-image";

              productBox.appendChild(image);
            }

            const p = document.createElement("p");
            p.textContent =
              (product.name || "Product") +
              " | Quantity: " +
              product.quantity +
              " | Price: ₹" +
              product.price;

            productBox.appendChild(p);
            detailsContent.appendChild(productBox);
          });

          // Order Status History
          const historyHeading = document.createElement("h3");
          historyHeading.textContent = "Order Status History";

          detailsContent.appendChild(historyHeading);

          const historyContainer = document.createElement("div");
          historyContainer.className = "admin-status-history";

          if (order.statusHistory && order.statusHistory.length > 0) {
            [...order.statusHistory]
              .sort((a, b) => new Date(a.updatedAt) - new Date(b.updatedAt))
              .forEach((history) => {
                const historyItem = document.createElement("p");

                historyItem.textContent =
                  "✓ " +
                  history.status +
                  " - " +
                  new Date(history.updatedAt).toLocaleString("en-IN");

                historyContainer.appendChild(historyItem);
              });
          } else {
            historyContainer.textContent = "No status history available.";
          }

          detailsContent.appendChild(historyContainer);

          modal.hidden = false;
        });

        card.appendChild(viewDetailsButton);
        const updateButton = document.createElement("button");

        updateButton.textContent = "Update Status";

        updateButton.addEventListener("click", async function () {
          try {
            const updateResponse = await fetch(
              `http://localhost:5000/api/admin/orders/${order._id}/status`,
              {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: "Bearer " + token,
                },
                body: JSON.stringify({
                  status: statusSelect.value,
                }),
              },
            );

            const updateResult = await updateResponse.json();

            if (!updateResponse.ok) {
              throw new Error(
                updateResult.message || "Unable to update status.",
              );
            }

            alert("Order status updated successfully!");
            window.location.reload();
          } catch (error) {
            console.error("Status update error:", error);
            alert(error.message || "Status update failed. Please try again.");
          }
        });

        card.appendChild(statusLabel);
        card.appendChild(statusSelect);
        card.appendChild(updateButton);

        // Payment Status Dropdown
        const paymentLabel = document.createElement("label");
        paymentLabel.textContent = "Payment Status: ";

        const paymentSelect = document.createElement("select");

        const paymentStatuses = ["Pending", "Paid", "Failed", "Refunded"];

        paymentStatuses.forEach((paymentStatus) => {
          const option = document.createElement("option");
          option.value = paymentStatus;
          option.textContent = paymentStatus;

          if (paymentStatus === (order.paymentStatus || "Pending")) {
            option.selected = true;
          }

          paymentSelect.appendChild(option);
        });

        const updatePaymentButton = document.createElement("button");
        updatePaymentButton.textContent = "Update Payment";

        updatePaymentButton.addEventListener("click", async function () {
          try {
            const paymentResponse = await fetch(
              `http://localhost:5000/api/admin/orders/${order._id}/payment-status`,
              {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: "Bearer " + token,
                },
                body: JSON.stringify({
                  paymentStatus: paymentSelect.value,
                }),
              },
            );

            const paymentResult = await paymentResponse.json();

            if (!paymentResponse.ok) {
              throw new Error(
                paymentResult.message || "Unable to update payment status.",
              );
            }

            alert("Payment status updated successfully!");
            window.location.reload();
          } catch (error) {
            console.error("Payment status update error:", error);
            alert(error.message || "Payment status update failed.");
          }
        });

        card.appendChild(paymentLabel);
        card.appendChild(paymentSelect);
        card.appendChild(updatePaymentButton);

        // Courier Tracking Details
        const courierLabel = document.createElement("label");
        courierLabel.textContent = "Courier Partner: ";

        const courierInput = document.createElement("input");
        courierInput.type = "text";
        courierInput.placeholder = "Enter Courier Partner";
        courierInput.value = order.courierPartner || "";

        const trackingLabel = document.createElement("label");
        trackingLabel.textContent = "Tracking Number: ";

        const trackingInput = document.createElement("input");
        trackingInput.type = "text";
        trackingInput.placeholder = "Enter Tracking Number";
        trackingInput.value = order.trackingNumber || "";

        const updateShippingButton = document.createElement("button");
        updateShippingButton.textContent = "Save Shipping Details";

        updateShippingButton.addEventListener("click", async function () {
          const courierPartner = courierInput.value.trim();
          const trackingNumber = trackingInput.value.trim();

          if (!courierPartner || !trackingNumber) {
            alert("Please enter Courier Partner and Tracking Number.");
            return;
          }

          try {
            const shippingResponse = await fetch(
              `http://localhost:5000/api/admin/orders/${order._id}/shipping`,
              {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: "Bearer " + token,
                },
                body: JSON.stringify({
                  courierPartner,
                  trackingNumber,
                }),
              },
            );

            const shippingResult = await shippingResponse.json();

            if (!shippingResponse.ok) {
              throw new Error(
                shippingResult.message || "Unable to save shipping details.",
              );
            }

            alert("Shipping details saved successfully!");
            window.location.reload();
          } catch (error) {
            console.error("Shipping details error:", error);
            alert(error.message || "Shipping details update failed.");
          }
        });

        card.appendChild(courierLabel);
        card.appendChild(courierInput);
        card.appendChild(trackingLabel);
        card.appendChild(trackingInput);
        card.appendChild(updateShippingButton);

        adminOrders.appendChild(card);
        adminOrders.appendChild(document.createElement("hr"));
      });
    }
  } catch (error) {
    console.error("Admin Dashboard Error:", error);
    alert(
      "Dashboard data failed to load. Please check the console and backend.",
    );
  }
});

// Add New Product
document
  .getElementById("addProductBtn")
  .addEventListener("click", async function () {
    try {
      const token = localStorage.getItem("authToken");

      const product = {
        productId: document.getElementById("productId").value.trim(),
        name: document.getElementById("productName").value.trim(),
        price: Number(document.getElementById("productPrice").value),
        category: document.getElementById("productCategory").value.trim(),
        image: document.getElementById("productImage").value.trim(),
        brand: document.getElementById("productBrand").value.trim(),
        description: document.getElementById("productDescription").value.trim(),
        rating: Number(document.getElementById("productRating").value || 0),
        stock: Number(document.getElementById("productStock").value || 0),
      };
      if (
        !product.productId ||
        !product.name ||
        !product.category ||
        document.getElementById("productPrice").value === "" ||
        !Number.isFinite(product.price) ||
        product.price < 0 ||
        !Number.isFinite(product.rating) ||
        product.rating < 0 ||
        product.rating > 5 ||
        !Number.isFinite(product.stock) ||
        product.stock < 0
      ) {
        alert("Please enter valid product details.");
        return;
      }

      const response = await fetch("http://localhost:5000/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(product),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to add product.");
      }

      document.getElementById("productMessage").textContent =
        "Product added successfully!";

      alert("Product added successfully!");

      document.getElementById("productId").value = "";
      document.getElementById("productName").value = "";
      document.getElementById("productPrice").value = "";
      document.getElementById("productCategory").value = "";
      document.getElementById("productImage").value = "";
      document.getElementById("productBrand").value = "";
      document.getElementById("productDescription").value = "";
      document.getElementById("productRating").value = "";
      document.getElementById("productStock").value = "";
    } catch (error) {
      console.error("Add Product Error:", error);
      alert(error.message);
    }
  });
