// KAVIVA Dynamic Demo Tracking

const params = new URLSearchParams(window.location.search);

const trackingNumber = params.get("tracking");
const courierPartner = params.get("courier");
const orderId = params.get("orderId");

const trackingNumberElement = document.getElementById("trackingNumber");
const courierPartnerElement = document.getElementById("courierPartner");
const trackingMessage = document.getElementById("trackingMessage");
const timeline = document.querySelector(".tracking-timeline");

trackingNumberElement.textContent =
  "Tracking Number: " + (trackingNumber || "Not Available");

courierPartnerElement.textContent =
  "Courier Partner: " + (courierPartner || "Not Available");

async function loadTrackingStatus() {
  try {
    const token = localStorage.getItem("authToken");

    if (!token) {
      trackingMessage.textContent = "Please login to view tracking details.";
      return;
    }

    const response = await fetch("http://localhost:5000/api/orders", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Unable to fetch order details.");
    }

    const orders = await response.json();

    const order = orders.find(
      (item) =>
        (orderId && item._id === orderId) ||
        (trackingNumber && item.trackingNumber === trackingNumber),
    );

    if (!order) {
      trackingMessage.textContent =
        "Order not found. Please check your tracking number.";
      return;
    }

    // Display Courier and Tracking Details
    trackingNumberElement.textContent = order.trackingNumber || "Not Available";

    courierPartnerElement.textContent = order.courierPartner || "Not Available";

    // Expected Delivery Date (4 Days)
    const expectedDelivery = document.getElementById("expectedDelivery");
    const actualDelivery = document.getElementById("actualDelivery");

    const expectedDate = new Date(order.createdAt);
    expectedDate.setDate(expectedDate.getDate() + 4);

    expectedDelivery.textContent =
      "Expected Delivery Date: " + expectedDate.toLocaleDateString("en-IN");

    // Actual Delivery Date
    if (order.deliveredAt) {
      const actualDate = new Date(order.deliveredAt);

      actualDelivery.textContent =
        "Actual Delivery Date: " + actualDate.toLocaleDateString("en-IN");
    } else if (order.status === "Cancelled") {
      actualDelivery.textContent = "Delivery: Order Cancelled";
    } else {
      actualDelivery.textContent = "Actual Delivery Date: Not Delivered Yet";
    }

    // Display Order Status History
    const historyContainer = document.getElementById("statusHistory");

    historyContainer.innerHTML = "";

    if (order.statusHistory && order.statusHistory.length > 0) {
      [...order.statusHistory]
        .sort((a, b) => new Date(a.updatedAt) - new Date(b.updatedAt))
        .forEach((history) => {
          const historyItem = document.createElement("div");
          historyItem.className = "history-item";

          const statusText = document.createElement("h3");
          statusText.textContent = "✓ " + history.status;

          const dateText = document.createElement("p");
          dateText.textContent = new Date(history.updatedAt).toLocaleString(
            "en-IN",
          );

          historyItem.appendChild(statusText);
          historyItem.appendChild(dateText);

          historyContainer.appendChild(historyItem);
        });
    } else {
      historyContainer.textContent = "No order history available.";
    }

    const trackingSteps = [
      "Placed",
      "Confirmed",
      "Shipped",
      "Out for Delivery",
      "Delivered",
    ];

    timeline.innerHTML = "";

    if (order.status === "Cancelled") {
      const cancelledStep = document.createElement("div");
      cancelledStep.className = "cancelled";
      cancelledStep.textContent = "✖ Order Cancelled";
      timeline.appendChild(cancelledStep);

      trackingMessage.textContent = "Your order has been cancelled.";
      return;
    }

    const currentStep = trackingSteps.indexOf(order.status);

    trackingSteps.forEach((step, index) => {
      const stepElement = document.createElement("div");

      if (currentStep >= 0 && index < currentStep) {
        stepElement.className = "completed";
        stepElement.textContent = "✓ " + step;
      } else if (index === currentStep) {
        stepElement.className = "current";
        stepElement.textContent = "📦 " + step;
      } else {
        stepElement.textContent = "○ " + step;
      }

      timeline.appendChild(stepElement);
    });

    trackingMessage.textContent = "Current Order Status: " + order.status;
  } catch (error) {
    console.error("Tracking Error:", error);
    trackingMessage.textContent =
      "Unable to load tracking details. Please try again.";
  }
}

loadTrackingStatus();
