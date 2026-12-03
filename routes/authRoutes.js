const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { requireLogin, requireAdmin } = require("../middleware/auth");
const router = express.Router();

router.get("/admin/login", (req, res) => {
  if (req.session.user) return res.redirect("/admin");
  res.render("login", { pageTitle: "Admin sign in", error: "" });
});

router.post("/admin/login", async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const user = await User.findOne({ email, active: true });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).render("login", { pageTitle: "Admin sign in", error: "Invalid email or password." });
    }
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.user = { id: user._id.toString(), name: user.name, email: user.email, role: user.role };
      res.redirect("/admin");
    });
  } catch (error) { next(error); }
});

router.post("/admin/logout", requireLogin, (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("flavor.sid");
    res.redirect("/admin/login");
  });
});

router.get("/admin/users", requireLogin, requireAdmin, async (req, res, next) => {
  try {
    const users = await User.find().select("name email role active createdAt").sort({ createdAt: -1 });
    res.render("users", { pageTitle: "User management", users, error: "" });
  } catch (error) { next(error); }
});

router.post("/admin/users", requireLogin, requireAdmin, async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const role = req.body.role === "admin" ? "admin" : "editor";
    if (!name || !email || password.length < 10) {
      const users = await User.find().select("name email role active createdAt").sort({ createdAt: -1 });
      return res.status(400).render("users", { pageTitle: "User management", users, error: "Enter a name, valid email, and password with at least 10 characters." });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({ name, email, passwordHash, role });
    res.redirect("/admin/users");
  } catch (error) {
    if (error.code === 11000) {
      const users = await User.find().select("name email role active createdAt").sort({ createdAt: -1 });
      return res.status(400).render("users", { pageTitle: "User management", users, error: "That email address is already registered." });
    }
    next(error);
  }
});

router.post("/admin/users/:id/toggle", requireLogin, requireAdmin, async (req, res, next) => {
  try {
    if (req.params.id === req.session.user.id) return res.status(400).send("You cannot deactivate your own account.");
    const user = await User.findById(req.params.id);
    if (user) { user.active = !user.active; await user.save(); }
    res.redirect("/admin/users");
  } catch (error) { next(error); }
});

module.exports = router;
