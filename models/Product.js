
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  category: {
    type: String,
    required: true,
    enum: ["Juice", "Device", "Other"]
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ""
  },
  image: {
    type: String,
    default: ""
  },
  availability: {
    type: String,
    enum: ["Available", "Unavailable"],
    default: "Unavailable"
  },
  stock: {
    type: Number,
    required: true,
    min: 0,
    default: 0,
    validate: {
      validator: Number.isInteger,
      message: "Stock must be a whole number."
    }
  }
}, { timestamps: true });

module.exports = mongoose.model("Product", productSchema);
