const ordersContainer = document.getElementById("ordersContainer");

async function loadOrders() {
  const userEmail = localStorage.getItem("loggedInEmail");

  if (!localStorage.getItem("loggedInUser") || !userEmail) {
    alert("Please login first!");
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch("http://localhost:5000/api/orders", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("authToken")}`,
      },
    });

    const orders = await response.json();

    if (!response.ok) {
      throw new Error(orders.message || "Unable to load orders.");
    }

    if (orders.length === 0) {
      ordersContainer.innerHTML = "<p>You have not placed any orders yet.</p>";
      return;
    }

    ordersContainer.innerHTML = "";

    orders.forEach(function (order) {
      const orderCard = document.createElement("div");
      orderCard.className = "order-card";

      const orderHeader = document.createElement("div");
      orderHeader.className = "order-header";

      const orderDate = document.createElement("p");
      orderDate.textContent =
        "Order Date: " + new Date(order.createdAt).toLocaleString();

      const orderId = document.createElement("p");
      orderId.textContent = "Order ID: " + order._id;

      const status = document.createElement("span");
      status.textContent = order.status;
      status.className = "order-status " + order.status.toLowerCase();

      orderHeader.appendChild(orderDate);
      orderHeader.appendChild(orderId);
      orderHeader.appendChild(status);

      // Estimated Delivery Date (4 Days)
      const estimatedDelivery = document.createElement("p");

      const deliveryDate = new Date(order.createdAt);
      deliveryDate.setDate(deliveryDate.getDate() + 4);

      estimatedDelivery.textContent =
        "Estimated Delivery: " + deliveryDate.toLocaleDateString("en-IN");

      estimatedDelivery.className = "estimated-delivery";

      if (order.status === "Cancelled") {
        estimatedDelivery.textContent = "Delivery: Order Cancelled";
      }

      if (order.status === "Delivered") {
        estimatedDelivery.textContent = "Delivery: Successfully Delivered";
      }

      estimatedDelivery.style.margin = "10px 0";
      orderHeader.appendChild(estimatedDelivery);

      // Payment Details
      const paymentInfo = document.createElement("p");

      paymentInfo.textContent =
        "Payment Method: " +
        (order.paymentMethod || "N/A") +
        " | Payment Status: " +
        (order.paymentStatus || "Pending");

      paymentInfo.className = "customer-payment-info";

      orderHeader.appendChild(paymentInfo);

      // Courier Tracking Information
      if (
        (order.courierPartner && order.trackingNumber) ||
        order.status === "Cancelled"
      ) {
        const courierInfo = document.createElement("div");
        courierInfo.className = "customer-courier-info";

        if (order.courierPartner && order.trackingNumber) {
          const courierName = order.courierPartner.trim().toLowerCase();

          const courierTrackingLinks = {
            delhivery: "https://www.delhivery.com/tracking",
            "blue dart": "https://www.bluedart.com/tracking",
            bluedart: "https://www.bluedart.com/tracking",
            dtdc: "https://www.dtdc.com/track-your-shipment/",
          };

          const trackingUrl = courierTrackingLinks[courierName];

          const courierText = document.createElement("p");
          courierText.textContent = "Courier Partner: " + order.courierPartner;

          const trackingText = document.createElement("p");
          trackingText.textContent = "Tracking Number: " + order.trackingNumber;

          courierInfo.appendChild(courierText);
          courierInfo.appendChild(trackingText);
        }

        const trackingLink = document.createElement("a");

        trackingLink.href =
          `tracking.html?orderId=${encodeURIComponent(order._id)}` +
          `&tracking=${encodeURIComponent(order.trackingNumber || "")}` +
          `&courier=${encodeURIComponent(order.courierPartner || "")}`;

        trackingLink.textContent =
          order.status === "Cancelled"
            ? "View Order History"
            : "Track Your Parcel";

        trackingLink.target = "_blank";
        trackingLink.rel = "noopener noreferrer";

        courierInfo.appendChild(trackingLink);
        orderHeader.appendChild(courierInfo);
      }

      // Order Tracking Timeline
      const trackingSteps = ["Placed", "Confirmed", "Shipped", "Delivered"];

      const trackingTimeline = document.createElement("div");
      trackingTimeline.className = "order-tracking-timeline";

      if (order.status === "Cancelled") {
        const cancelledMessage = document.createElement("p");
        cancelledMessage.textContent = "Order Cancelled";
        cancelledMessage.className = "tracking-cancelled";

        trackingTimeline.appendChild(cancelledMessage);
      } else {
        const currentStep = trackingSteps.indexOf(order.status);

        trackingSteps.forEach((step, index) => {
          const stepElement = document.createElement("div");
          stepElement.className = "tracking-step";

          if (currentStep >= 0 && index <= currentStep) {
            stepElement.classList.add("completed");
          }

          const stepCircle = document.createElement("span");
          stepCircle.className = "tracking-circle";
          stepCircle.textContent = index + 1;

          const stepLabel = document.createElement("p");
          stepLabel.textContent = step;

          stepElement.appendChild(stepCircle);
          stepElement.appendChild(stepLabel);

          trackingTimeline.appendChild(stepElement);
        });
      }

      orderHeader.appendChild(trackingTimeline);

      // Cancel Order Button
      if (["Placed", "Confirmed"].includes(order.status)) {
        const cancelButton = document.createElement("button");
        cancelButton.textContent = "Cancel Order";
        cancelButton.className = "cancel-order-btn";

        cancelButton.addEventListener("click", async function () {
          const confirmCancel = confirm(
            "Are you sure you want to cancel this order?",
          );

          if (!confirmCancel) return;

          try {
            const response = await fetch(
              `http://localhost:5000/api/orders/${order._id}/cancel`,
              {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${localStorage.getItem("authToken")}`,
                },
              },
            );

            const result = await response.json();

            if (!response.ok) {
              throw new Error(result.message || "Unable to cancel order.");
            }

            alert("Order cancelled successfully!");
            loadOrders();
          } catch (error) {
            console.error("Cancel order error:", error);
            alert(error.message || "Unable to cancel order.");
          }
        });

        orderHeader.appendChild(cancelButton);
      }

      orderCard.appendChild(orderHeader);

      const orderBody = document.createElement("div");
      orderBody.className = "order-body";

      order.products.forEach(function (product) {
        const productRow = document.createElement("div");

        productRow.style.display = "flex";
        productRow.classList.add("order-product-row");
        productRow.style.alignItems = "center";
        productRow.style.gap = "20px";
        productRow.style.padding = "5px 0";
        productRow.style.marginBottom = "15px";

        const productImage = document.createElement("img");
        productImage.src = product.image || "";
        productImage.alt = product.name;
        productImage.style.width = "120px";
        productImage.style.height = "120px";
        productImage.style.objectFit = "contain";
        productImage.style.background = "#f8fafc";
        productImage.style.borderRadius = "10px";
        productImage.style.padding = "8px";

        const productInfo = document.createElement("p");
        productInfo.textContent = `${product.name} × ${product.quantity} — ₹${product.price * product.quantity}`;

        productInfo.style.fontSize = "14px";
        productInfo.style.lineHeight = "1.6";
        productInfo.style.fontWeight = "600";
        productInfo.style.color = "#334155";
        productInfo.style.margin = "0";

        productRow.appendChild(productImage);
        productRow.appendChild(productInfo);

        orderBody.appendChild(productRow);
      });
      const total = document.createElement("h3");
      total.className = "order-total";
      total.textContent = "Total: ₹" + order.totalAmount;
      total.style.color = "#0f766e";
      total.style.fontSize = "21px";
      total.style.marginTop = "20px";

      orderBody.appendChild(total);
      orderCard.appendChild(orderBody);

      ordersContainer.appendChild(orderCard);
    });
  } catch (error) {
    console.error("Order history error:", error);
    ordersContainer.textContent =
      "Unable to load orders. Please check your backend server.";
  }
}

loadOrders();
