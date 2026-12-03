function requireLogin(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.redirect("/admin/login");
}

function requireAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === "admin") return next();
  return res.status(403).render("error", { pageTitle: "Access denied", message: "You do not have permission to view this page." });
}

module.exports = { requireLogin, requireAdmin };
