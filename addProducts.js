const mongoose = require("mongoose");
const Product = require("./Product");

const products = [
  // Electronics
  {
    productId: "headphones001",
    name: "Headphones",
    price: 499,
    image: "images/Headphones.jpg",
    category: "Electronics",
    stock: 50,
  },
  {
    productId: "tables001",
    name: "Tables",
    price: 799,
    image: "images/Table.jpg",
    category: "Electronics",
    stock: 50,
  },
  {
    productId: "smartwatch001",
    name: "Smart Watches",
    price: 999,
    image: "images/Smartwatch.jpg",
    category: "Electronics",
    stock: 50,
  },
  {
    productId: "audio001",
    name: "Audio Accessories",
    price: 299,
    image: "images/Audio Accessories.jpg",
    category: "Electronics",
    stock: 50,
  },
  {
    productId: "cameras001",
    name: "Cameras",
    price: 10999,
    image: "images/Cameras.jpg",
    category: "Electronics",
    stock: 50,
  },
  {
    productId: "tablets001",
    name: "Tablets",
    price: 25000,
    image: "images/Tab.jpg",
    category: "Electronics",
    stock: 50,
  },

  // Mobiles
  {
    productId: "lava001",
    name: "Lava Bold N4 Lite",
    price: 9999,
    image: "images/Lava Bold N4 Lite.jpg",
    category: "Mobiles",
    stock: 50,
  },
  {
    productId: "oneplus001",
    name: "Oneplus 15",
    price: 14999,
    image: "images/Oneplus 15.jpg",
    category: "Mobiles",
    stock: 50,
  },
  {
    productId: "redmi001",
    name: "Redmi Turbo 5",
    price: 19999,
    image: "images/Redmi Turbo 5.jpg",
    category: "Mobiles",
    stock: 50,
  },
  {
    productId: "samsung001",
    name: "Samsung Galaxy M07",
    price: 19999,
    image: "images/Samsung Galaxy M07.jpg",
    category: "Mobiles",
    stock: 50,
  },
  {
    productId: "redmi002",
    name: "Redmi 15C 5G",
    price: 19999,
    image: "images/Redmi 15C 5G.jpg",
    category: "Mobiles",
    stock: 50,
  },
  {
    productId: "lava002",
    name: "Lava Bold N2 Lite",
    price: 19999,
    image: "images/Lava Bold N2 Lite.jpg",
    category: "Mobiles",
    stock: 50,
  },

  // Home & Kitchen
  {
    productId: "kitchen001",
    name: "Kitchen Essentials",
    price: 199,
    image: "images/Kitchen.jpg",
    category: "Home",
    stock: 50,
  },
  {
    productId: "homedecor001",
    name: "Home Decor",
    price: 299,
    image: "images/home decor.jpg",
    category: "Home",
    stock: 50,
  },
  {
    productId: "bedroom001",
    name: "Bedroom Products",
    price: 166,
    image: "images/bedroom products.jpg",
    category: "Home",
    stock: 50,
  },
  {
    productId: "furniture001",
    name: "Furniture",
    price: 19999,
    image: "images/furniture.jpg",
    category: "Home",
    stock: 50,
  },
  {
    productId: "homeaccessories001",
    name: "Home Accessories",
    price: 299,
    image: "images/Home Accessories.jpg",
    category: "Home",
    stock: 50,
  },
  {
    productId: "livingroom001",
    name: "Living Room",
    price: 399,
    image: "images/Living Room.jpg",
    category: "Home",
    stock: 50,
  },

  // Browsing History
  {
    productId: "browse001",
    name: "SWAGR Women's Cotton Socks Pack of 5",
    price: 1164,
    image: "images/Divenue socks.jpg",
    category: "Fashion",
    stock: 50,
  },
  {
    productId: "browse002",
    name: "Skechers Women's Slip-on Sneakers",
    price: 1751,
    image: "images/Sketchers.webp",
    category: "Fashion",
    stock: 50,
  },
  {
    productId: "browse003",
    name: "Women's Casual Sneakers",
    price: 1999,
    image: "images/Asian.jpg",
    category: "Fashion",
    stock: 50,
  },
  {
    productId: "browse004",
    name: "Women's Cotton T-Shirt, Round Neck",
    price: 440,
    image: "images/Women Tshirt.jpg",
    category: "Fashion",
    stock: 50,
  },
  {
    productId: "browse005",
    name: "Men's Casual Sneakers",
    price: 1999,
    image: "images/Men shoes.jpg",
    category: "Fashion",
    stock: 50,
  },
  {
    productId: "browse006",
    name: "Printed Graphic T-Shirt for Men",
    price: 468,
    image: "images/Men Tshirt.jpg",
    category: "Fashion",
    stock: 50,
  },
];

async function addProducts() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/kaviva");

    console.log("MongoDB Connected");

    const operations = products.map((product) => ({
      updateOne: {
        filter: { productId: product.productId },
        update: { $set: product },
        upsert: true,
      },
    }));

    await Product.bulkWrite(operations);

    console.log("24 Products added/updated successfully!");
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

addProducts();
