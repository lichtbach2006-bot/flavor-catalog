const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Product = require("../models/Product");
const User = require("../models/User");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();
const uploadDir = path.join(__dirname, "..", "public", "uploads");

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = path.basename(file.originalname, ext)
      .replace(/[^a-z0-9-_]/gi, "-")
      .slice(0, 40) || "product";
    cb(null, `${Date.now()}-${safeName}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG, and WEBP images are allowed."));
    }
    cb(null, true);
  }
});

function handleImageUpload(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).send("Image is too large. Maximum allowed size is 3MB.");
    }
    return res.status(400).send(err.message || "Invalid image upload.");
  });
}

function removeUploadedImage(imagePath) {
  if (!imagePath) return;
  const filename = path.basename(imagePath);
  const fullPath = path.join(uploadDir, filename);
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.get("/", async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "").trim();
    const filter = {};

    if (search) {
      filter.name = { $regex: escapeRegex(search), $options: "i" };
    }
    if (["Juice", "Device", "Other"].includes(category)) {
      filter.category = category;
    }

    const products = await Product.find(filter).sort({ updatedAt: -1 });
    res.render("index", {
      pageTitle: "Product Information",
      products,
      search,
      category
    });
  } catch (error) {
    next(error);
  }
});

router.get("/admin", requireLogin, async (req, res, next) => {
  try {
    const [products, productCount, userCount, availableCount, unavailableCount, outOfStockJuiceCount] = await Promise.all([
      Product.find().sort({ updatedAt: -1 }),
      Product.countDocuments(),
      User.countDocuments(),
      Product.countDocuments({ availability: "Available" }),
      Product.countDocuments({ availability: "Unavailable" }),
      Product.countDocuments({ category: "Juice", stock: { $lte: 0 } })
    ]);

    res.render("admin", {
      pageTitle: "Admin dashboard",
      products,
      productCount,
      userCount,
      availableCount,
      unavailableCount,
      outOfStockJuiceCount
    });
  } catch (error) {
    next(error);
  }
});

router.get("/admin/new", requireLogin, (req, res) => {
  res.render("product-form", {
    pageTitle: "Add Record",
    product: { stock: 0, availability: "Available" },
    action: "/admin",
    method: "POST"
  });
});

router.post("/admin", requireLogin, handleImageUpload, async (req, res, next) => {
  try {
    const { name, category, description, availability } = req.body;
    const stock = Number(req.body.stock);

    if (!Number.isInteger(stock) || stock < 0) {
      if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
      return res.status(400).send("Stock must be a non-negative whole number.");
    }

    await Product.create({
      name,
      category,
      description,
      availability,
      stock,
      image: req.file ? `/uploads/${req.file.filename}` : ""
    });
    res.redirect("/admin");
  } catch (error) {
    if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
    next(error);
  }
});

router.get("/admin/:id/edit", requireLogin, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).send("Record not found.");
    }
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).send("Record not found.");

    res.render("product-form", {
      pageTitle: "Edit Record",
      product,
      action: `/admin/${product._id}?_method=PUT`,
      method: "POST"
    });
  } catch (error) {
    next(error);
  }
});

router.put("/admin/:id", requireLogin, handleImageUpload, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
      return res.status(404).send("Record not found.");
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
      return res.status(404).send("Record not found.");
    }

    const stock = Number(req.body.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
      return res.status(400).send("Stock must be a non-negative whole number.");
    }

    product.name = req.body.name;
    product.category = req.body.category;
    product.description = req.body.description || "";
    product.availability = req.body.availability;
    product.stock = stock;

    if (req.file) {
      removeUploadedImage(product.image);
      product.image = `/uploads/${req.file.filename}`;
    }

    await product.save();
    res.redirect("/admin");
  } catch (error) {
    if (req.file) removeUploadedImage(`/uploads/${req.file.filename}`);
    next(error);
  }
});

router.delete("/admin/:id", requireLogin, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).send("Record not found.");
    }
    const product = await Product.findByIdAndDelete(req.params.id);
    if (product) removeUploadedImage(product.image);
    res.redirect("/admin");
  } catch (error) {
    next(error);
  }
});

module.exports = router;