const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
    productId: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    image: {
        type: String,
        default: ""
    },
    category: {
        type: String,
        required: true
    },
    brand: {
    type: String,
    default: ""
    },
    description: {
    type: String,
    default: ""
    },
    rating: {
    type: Number,
    default: 0
    },
    stock: {
    type: Number,
    default: 0
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("Product", productSchema);