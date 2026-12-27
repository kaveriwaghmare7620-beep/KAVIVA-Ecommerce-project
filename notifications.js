// KAVIVA Customer Notifications

const notificationsContainer = document.getElementById(
  "notifications-container",
);

const authToken = localStorage.getItem("authToken");

// Check Login
if (!authToken) {
  alert("Please login to view notifications.");
  window.location.href = "login.html";
}

// Load Notifications
async function loadNotifications() {
  try {
    const response = await fetch("http://localhost:5000/api/notifications", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to load notifications.");
    }

    const notifications = data.notifications;

    notificationsContainer.innerHTML = "";

    if (!notifications || notifications.length === 0) {
      notificationsContainer.innerHTML = "<p>No notifications available.</p>";
      return;
    }

    notifications.forEach((notification) => {
      const notificationCard = document.createElement("div");

      notificationCard.className = notification.isRead
        ? "notification-card read"
        : "notification-card unread";

      // Icon based on notification type
      let notificationIcon = "fa-bell";

      switch (notification.type) {
        case "Order Placed":
          notificationIcon = "fa-bag-shopping";
          break;

        case "Order Confirmed":
          notificationIcon = "fa-circle-check";
          break;

        case "Order Shipped":
          notificationIcon = "fa-truck";
          break;

        case "Order Delivered":
          notificationIcon = "fa-box-open";
          break;

        case "Order Cancelled":
          notificationIcon = "fa-circle-xmark";
          break;
      }

      notificationCard.innerHTML = `
        <div class="notification-icon">
            <i class="fa-solid ${notificationIcon}"></i>
        </div>

        <div class="notification-content">
            <h3>${notification.title}</h3>
            <p>${notification.message}</p>
            <small>${new Date(notification.createdAt).toLocaleString()}</small>

            ${
              notification.isRead
                ? "<p>Read</p>"
                : `<button onclick="markAsRead('${notification._id}')">
                        Mark as Read
                       </button>`
            }
        </div>
    `;

      // Open Related Order Tracking on Card Click
      notificationCard.style.cursor = "pointer";

      notificationCard.addEventListener("click", (event) => {
        // Do not navigate when Mark as Read button is clicked
        if (event.target.closest("button")) {
          return;
        }

        if (notification.orderId) {
          window.location.href = `tracking.html?orderId=${notification.orderId}`;
        } else {
          alert("Order tracking details are not available.");
        }
      });

      notificationsContainer.appendChild(notificationCard);
    });
  } catch (error) {
    console.error("Notifications Error:", error);

    notificationsContainer.innerHTML =
      "<p>Unable to load notifications. Please try again.</p>";
  }
}

// Mark Notification as Read
async function markAsRead(notificationId) {
  try {
    const response = await fetch(
      `http://localhost:5000/api/notifications/${notificationId}/read`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      },
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to mark as read.");
    }

    await loadNotifications();
  } catch (error) {
    console.error("Mark as Read Error:", error);
    alert(error.message);
  }
}

// Initial Load
if (authToken) {
  loadNotifications();
}

// KAVIVA Notification Filter Functionality

const filterButtons = document.querySelectorAll(".filter-btn");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    // Remove active class from all buttons
    filterButtons.forEach((btn) => {
      btn.classList.remove("active");
    });

    // Add active class to clicked button
    button.classList.add("active");

    const selectedFilter = button.dataset.filter;

    const notificationCards = document.querySelectorAll(".notification-card");

    notificationCards.forEach((card) => {
      if (selectedFilter === "all") {
        card.style.display = "flex";
      } else if (selectedFilter === "unread") {
        card.style.display = card.classList.contains("unread")
          ? "flex"
          : "none";
      } else if (selectedFilter === "read") {
        card.style.display = card.classList.contains("read") ? "flex" : "none";
      }
    });
  });
});

// KAVIVA Mark All Notifications as Read

const markAllReadBtn = document.getElementById("mark-all-read-btn");

if (markAllReadBtn) {
  markAllReadBtn.addEventListener("click", async () => {
    const confirmAction = confirm(
      "Are you sure you want to mark all notifications as read?",
    );

    if (!confirmAction) return;

    try {
      markAllReadBtn.disabled = true;

      const response = await fetch(
        "http://localhost:5000/api/notifications/mark-all-read",
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to mark all as read.");
      }

      alert("All notifications marked as read!");

      await loadNotifications();
      loadUnreadNotificationCount();
    } catch (error) {
      console.error("Mark All as Read Error:", error);
      alert(error.message);
    } finally {
      markAllReadBtn.disabled = false;
    }
  });
}
