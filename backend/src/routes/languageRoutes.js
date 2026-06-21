const express = require('express');
const router = express.Router();
const prisma = require('../config/prisma');
router.get('/', async (req, res, next) => {
  try {
    const languages = await prisma.language.findMany({ where: { isActive: true } });
    res.json({ success: true, data: languages });
  } catch (err) { next(err); }
});
module.exports = router;
