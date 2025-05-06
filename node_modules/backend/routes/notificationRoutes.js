const express = require("express");
const { getNotifications, markAsRead } = require("../controllers/notificationController");
const router = express.Router();

// list & mark-read endpoints
router.get("/", getNotifications);
router.patch("/:id/read", markAsRead);

module.exports = router;
