const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./User");

async function createAdmin() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/kaviva");

    const email = "admin@kaviva.com";
    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      existingAdmin.role = "admin";
      await existingAdmin.save();
      console.log("Existing account updated to Admin!");
    } else {
      const hashedPassword = await bcrypt.hash("KaveriVk143!", 12);

      await User.create({
        name: "Admin",
        email,
        password: hashedPassword,
        role: "admin",
      });

      console.log("Admin account created successfully!");
    }
  } catch (error) {
    console.error("Error creating Admin:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();
