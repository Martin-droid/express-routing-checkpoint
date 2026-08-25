const express = require('express');

const router = express.Router();

router.get('/', (req, res) => {
  res.render('home', { title: 'Home', active: 'home' });
});

router.get('/services', (req, res) => {
  res.render('services', { title: 'Our Services', active: 'services' });
});

router.get('/contact', (req, res) => {
  res.render('contact', { title: 'Contact Us', active: 'contact' });
});

module.exports = router;
