require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./User");
const jwt = require("jsonwebtoken");
const Order = require("./Order");
const Product = require("./Product");
const cors = require("cors");
const Notification = require("./Notification");

const app = express();
const PORT = 5000;

app.use(express.json());
app.use(cors());

mongoose
  .connect("mongodb://127.0.0.1:27017/kaviva")
  .then(() => {
    console.log("MongoDB connected successfully!");
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
  });

app.post("/api/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    if (password.length > 128) {
      return res.status(400).json({
        message: "Password is too long.",
      });
    }
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email is already registered.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = new User({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    await newUser.save();

    return res.status(201).json({
      message: "Account created successfully!",
    });
  } catch (error) {
    console.error("Signup error:", error.message);

    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    if (password.length > 128) {
      return res.status(400).json({
        message: "Password is too long.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    return res.status(200).json({
      message: "Login successful!",
      token: token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

// Place Order - Secure API
app.post("/api/orders", verifyUser, async (req, res) => {
  try {
    const { products, customer } = req.body;
    if (
      !customer ||
      !customer.name ||
      !customer.phone ||
      !customer.address ||
      !customer.city ||
      !customer.pincode
    ) {
      return res.status(400).json({
        message: "Customer details are required.",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user || user.role !== "user") {
      return res.status(403).json({
        message: "Access denied. Customers only.",
      });
    }

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({
        message: "Products are required.",
      });
    }

    const orderProducts = [];
    let calculatedTotal = 0;
    const stockUpdates = [];

    for (const item of products) {
      if (
        !item.productId ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1 ||
        Number(item.quantity) > 100
      ) {
        return res.status(400).json({
          message: "Invalid product details.",
        });
      }

      const dbProduct = await Product.findOne({
        productId: item.productId,
      });

      if (!dbProduct) {
        return res.status(404).json({
          message: `Product not found: ${item.productId}`,
        });
      }

      if (dbProduct.stock < Number(item.quantity)) {
        return res.status(400).json({
          message: `${dbProduct.name} is out of stock or has insufficient stock. Available stock: ${dbProduct.stock}`,
        });
      }

      const quantity = Number(item.quantity);
      const price = dbProduct.price;

      calculatedTotal += price * quantity;

      orderProducts.push({
        productId: dbProduct.productId,
        name: dbProduct.name,
        price: price,
        quantity: quantity,
        image: dbProduct.image,
      });

      stockUpdates.push({
        productId: dbProduct.productId,
        quantity: quantity,
      });
    }

    const order = await Order.create({
      userEmail: user.email,

      // Initial Order Status History
      statusHistory: [
        {
          status: "Placed",
          updatedAt: new Date(),
        },
      ],

      customer: {
        name: customer.name,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        pincode: customer.pincode,
      },
      products: orderProducts,
      totalAmount: calculatedTotal,

      paymentMethod: "Cash on Delivery",
      paymentStatus: "Pending",
    });

    for (const item of stockUpdates) {
      await Product.updateOne(
        { productId: item.productId },
        { $inc: { stock: -item.quantity } },
      );
    }

    // Create Order Placed Notification
    await createNotification(
      user._id,
      order._id,
      "Order Placed Successfully",
      "Your KAVIVA order has been placed successfully!",
      "Order Placed",
    );

    return res.status(201).json({
      message: "Order placed successfully!",
      orderId: order._id,
      totalAmount: calculatedTotal,
    });
  } catch (error) {
    console.error("Order error:", error.message);

    return res.status(500).json({
      message: "Unable to place order.",
    });
  }
});

// Cancel Order API - Protected
app.put("/api/orders/:id/cancel", verifyUser, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }
    // Get logged-in user from JWT token
    const user = await User.findById(req.user.id);

    if (!user || user.role !== "user") {
      return res.status(403).json({
        message: "Access denied. Customers only.",
      });
    }

    // Verify order ownership
    if (order.userEmail !== user.email) {
      return res.status(403).json({
        message: "You cannot cancel this order.",
      });
    }

    console.log("Order ID:", order._id);
    console.log("Order Status:", order.status);
    console.log("Order Email:", order.userEmail);
    console.log("Logged-in User Email:", user.email);

    // Allow cancellation only for Placed or Confirmed orders
    if (!["Placed", "Confirmed"].includes(order.status)) {
      return res.status(400).json({
        message: "Order cannot be cancelled.",
      });
    }

    // Preserve existing history and add Cancelled status
    if (!order.statusHistory) {
      order.statusHistory = [];
    }

    order.status = "Cancelled";

    order.statusHistory.push({
      status: "Cancelled",
      updatedAt: new Date(),
    });

    const cancelledOrder = await order.save();

    console.log("Updated Order History:", cancelledOrder.statusHistory);

    // Restore product stock using productId
    for (const item of order.products) {
      const result = await Product.updateOne(
        { productId: item.productId },
        { $inc: { stock: item.quantity } },
      );

      if (result.matchedCount !== 1) {
        throw new Error(`Product not found: ${item.productId}`);
      }
    }

    // Create Order Cancelled Notification
    await createNotification(
      user._id,
      order._id,
      "Order Cancelled",
      "Your KAVIVA order has been cancelled successfully.",
      "Order Cancelled",
    );

    res.status(200).json({
      message: "Order cancelled successfully.",
      order: cancelledOrder,
    });
  } catch (error) {
    console.error("Cancel order error:", error.message);

    res.status(500).json({
      message: "Unable to cancel order.",
    });
  }
});
// Verify Customer Authentication
function verifyUser(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Access denied. Please login first.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id) {
      return res.status(401).json({
        message: "Invalid user token.",
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token.",
    });
  }
}

// Verify JWT and Admin Role
function verifyAdmin(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Access denied. Please login.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Access denied. Admin only.",
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token.",
    });
  }
}

// Admin Dashboard API
app.get("/api/admin/stats", verifyAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalOrders = await Order.countDocuments();

    const salesResult = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$totalAmount" },
        },
      },
    ]);

    const totalSales = salesResult.length > 0 ? salesResult[0].totalSales : 0;

    res.status(200).json({
      totalUsers,
      totalOrders,
      totalSales,
    });
  } catch (error) {
    console.error("Admin stats error:", error.message);

    res.status(500).json({
      message: "Unable to fetch dashboard statistics.",
    });
  }
});

// Get All Orders with Customer Details for Admin Dashboard
app.get("/api/admin/orders", verifyAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).lean();

    const ordersWithCustomerDetails = await Promise.all(
      orders.map(async (order) => {
        const customer = await User.findOne({
          email: order.userEmail,
        })
          .select("name email")
          .lean();

        return {
          ...order,
          customerName:
            order.customer?.name ||
            (customer ? customer.name : "Unknown Customer"),
          customerEmailOrMobile: order.customer?.phone || order.userEmail,
          customerAddress: order.customer?.address || "",
          customerCity: order.customer?.city || "",
          customerPincode: order.customer?.pincode || "",
        };
      }),
    );

    res.status(200).json(ordersWithCustomerDetails);
  } catch (error) {
    console.error("Admin orders error:", error.message);

    res.status(500).json({
      message: "Unable to fetch admin orders.",
    });
  }
});

// Add Product to MongoDB
app.post("/api/products", verifyAdmin, async (req, res) => {
  try {
    const {
      productId,
      name,
      price,
      image,
      category,
      brand,
      description,
      rating,
      stock,
    } = req.body;

    if (!productId || !name || price === undefined || !category) {
      return res.status(400).json({
        message: "Please provide all required product details.",
      });
    }

    if (!Number.isFinite(Number(price)) || Number(price) < 0) {
      return res.status(400).json({
        message: "Invalid product price.",
      });
    }

    const existingProduct = await Product.findOne({ productId });

    if (existingProduct) {
      return res.status(409).json({
        message: "Product ID already exists.",
      });
    }

    const product = await Product.create({
      productId,
      name,
      price: Number(price),
      image: image || "",
      category,
      brand: brand || "",
      description: description || "",
      rating: Number(rating || 0),
      stock: Number(stock || 0),
    });

    res.status(201).json({
      message: "Product added successfully!",
      product,
    });
  } catch (error) {
    console.error("Add product error:", error.message);

    res.status(500).json({
      message: "Unable to add product.",
    });
  }
});

// Get All Products
app.get("/api/products", async (req, res) => {
  try {
    const products = await Product.find();

    res.status(200).json(products);
  } catch (error) {
    console.error("Get products error:", error.message);

    res.status(500).json({
      message: "Unable to fetch products.",
    });
  }
});

app.get("/", (req, res) => {
  res.send("Kaviva Backend is running!");
});

// Get Single Product Details
app.get("/api/products/:productId", async (req, res) => {
  try {
    const product = await Product.findOne({
      productId: req.params.productId,
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.status(200).json(product);
  } catch (error) {
    console.error("Product details error:", error.message);

    res.status(500).json({
      message: "Unable to fetch product details.",
    });
  }
});

// Update Order Status - Secure Admin API
app.put("/api/admin/orders/:id/status", verifyAdmin, async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = ["Placed", "Confirmed", "Shipped", "Delivered"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status.",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    // Validate Order Status Transition
    const allowedTransitions = {
      Placed: ["Confirmed"],
      Confirmed: ["Shipped"],
      Shipped: ["Delivered"],
      Delivered: [],
    };

    if (
      order.status !== status &&
      !allowedTransitions[order.status]?.includes(status)
    ) {
      return res.status(400).json({
        message: `Order cannot be changed from ${order.status} to ${status}.`,
      });
    }

    if (order.status === "Cancelled") {
      return res.status(400).json({
        message: "Cancelled orders cannot be updated.",
      });
    }

    const previousStatus = order.status;

    if (previousStatus !== status) {
      order.status = status;

      // Save Order Status History only when status changes
      order.statusHistory.push({
        status: status,
        updatedAt: new Date(),
      });
    }

    // Save Actual Delivery Date
    if (status === "Delivered" && !order.deliveredAt) {
      order.deliveredAt = new Date();
    }

    if (status !== "Delivered") {
      order.deliveredAt = null;
    }

    await order.save();

    // Create Notification When Order Status Changes
    if (previousStatus !== status) {
      const customerUser = await User.findOne({
        email: order.userEmail,
      });

      if (customerUser) {
        const notificationDetails = {
          Confirmed: {
            title: "Order Confirmed",
            message: "Your KAVIVA order has been confirmed!",
            type: "Order Confirmed",
          },
          Shipped: {
            title: "Order Shipped",
            message: "Your KAVIVA order has been shipped!",
            type: "Order Shipped",
          },
          Delivered: {
            title: "Order Delivered",
            message: "Your KAVIVA order has been delivered successfully!",
            type: "Order Delivered",
          },
        };

        const notification = notificationDetails[status];

        if (notification) {
          await createNotification(
            customerUser._id,
            order._id,
            notification.title,
            notification.message,
            notification.type,
          );
        }
      }
    }

    res.status(200).json({
      message: "Order status updated successfully!",
      order: order,
    });
  } catch (error) {
    console.error("Update order status error:", error.message);

    res.status(500).json({
      message: "Unable to update order status.",
    });
  }
});

// Update Payment Status - Secure Admin API
app.put(
  "/api/admin/orders/:id/payment-status",
  verifyAdmin,
  async (req, res) => {
    try {
      const { paymentStatus } = req.body;

      const allowedPaymentStatuses = ["Pending", "Paid", "Failed", "Refunded"];

      if (!allowedPaymentStatuses.includes(paymentStatus)) {
        return res.status(400).json({
          message: "Invalid payment status.",
        });
      }

      const order = await Order.findById(req.params.id);

      if (!order) {
        return res.status(404).json({
          message: "Order not found.",
        });
      }

      order.paymentStatus = paymentStatus;
      await order.save();

      res.status(200).json({
        message: "Payment status updated successfully!",
        order: order,
      });
    } catch (error) {
      console.error("Payment status update error:", error.message);

      res.status(500).json({
        message: "Unable to update payment status.",
      });
    }
  },
);

// Update Courier Tracking Details - Admin API
app.put("/api/admin/orders/:id/shipping", verifyAdmin, async (req, res) => {
  try {
    const { courierPartner, trackingNumber } = req.body;

    if (!courierPartner || !trackingNumber) {
      return res.status(400).json({
        message: "Courier Partner and Tracking Number are required.",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.status === "Cancelled") {
      return res.status(400).json({
        message: "Cancelled orders cannot be shipped.",
      });
    }

    order.courierPartner = courierPartner.trim();
    order.trackingNumber = trackingNumber.trim();
    order.shippedAt = new Date();

    // Automatically update Order Status and History
    const previousStatus = order.status;

    if (previousStatus !== "Shipped") {
      order.status = "Shipped";

      // Reset old delivery date
      order.deliveredAt = null;

      order.statusHistory.push({
        status: "Shipped",
        updatedAt: new Date(),
      });
    }

    await order.save();

    res.status(200).json({
      message: "Courier tracking details saved successfully!",
      order,
    });
  } catch (error) {
    console.error("Courier tracking update error:", error.message);
    res.status(500).json({
      message: "Unable to save courier tracking details.",
    });
  }
});

// Get My Orders - Secure API
app.get("/api/orders", verifyUser, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.role !== "user") {
      return res.status(403).json({
        message: "Access denied. Customers only.",
      });
    }

    const orders = await Order.find({
      userEmail: user.email,
    }).sort({ createdAt: -1 });

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Get orders error:", error.message);

    return res.status(500).json({
      message: "Unable to load orders.",
    });
  }
});

// Create Customer Notification
async function createNotification(userId, orderId, title, message, type) {
  try {
    const notification = await Notification.create({
      userId,
      orderId,
      title,
      message,
      type,
    });

    return notification;
  } catch (error) {
    console.error("Notification creation error:", error.message);
    return null;
  }
}

// Get Customer Notifications
app.get("/api/notifications", verifyUser, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.role !== "user") {
      return res.status(403).json({
        message: "Access denied. Customers only.",
      });
    }

    const notifications = await Notification.find({
      userId: user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      notifications,
    });
  } catch (error) {
    console.error("Get Notifications Error:", error.message);

    return res.status(500).json({
      message: "Unable to load notifications.",
    });
  }
});

// Mark Notification as Read
app.put("/api/notifications/:id/read", verifyUser, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.role !== "user") {
      return res.status(403).json({
        message: "Access denied. Customers only.",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: user._id,
      },
      {
        isRead: true,
      },
      { new: true },
    );

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      message: "Notification marked as read.",
      notification,
    });
  } catch (error) {
    console.error("Mark Notification Error:", error.message);

    return res.status(500).json({
      message: "Unable to update notification.",
    });
  }
});

// Mark All Notifications as Read
app.put("/api/notifications/mark-all-read", verifyUser, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.role !== "user") {
      return res.status(403).json({
        message: "Access denied. Customers only.",
      });
    }

    const result = await Notification.updateMany(
      {
        userId: user._id,
        isRead: false,
      },
      {
        $set: { isRead: true },
      },
    );

    return res.status(200).json({
      message: "All notifications marked as read.",
      updatedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Mark All Notifications Error:", error.message);

    return res.status(500).json({
      message: "Unable to mark all notifications as read.",
    });
  }
});

// Get Unread Notifications Count
app.get("/api/notifications/unread-count", verifyUser, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.role !== "user") {
      return res.status(403).json({
        message: "Access denied. Customers only.",
      });
    }

    const unreadCount = await Notification.countDocuments({
      userId: user._id,
      isRead: false,
    });

    return res.status(200).json({
      unreadCount,
    });
  } catch (error) {
    console.error("Unread Count Error:", error.message);

    return res.status(500).json({
      message: "Unable to get unread notifications count.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
