
const express = require('express');
const path = require('path');
const session = require('express-session');
const router = express.Router();
const app = express();
const pool = require('../db');

  router.post('/add', (req, res) => {
    const {item_id} = req.body;
    console.log('Received request for adding item to cart:', req.body);
    if (!req.session.cartItems) {
      req.session.cartItems = [];
    }
    //push cartItems.ID
    if (!req.session.cartItems.includes(item_id)) {
      req.session.cartItems.push(item_id);
    }
    res.json({success: true});
  });

router.get('/items',async(req,res)=>{
  const cartItemIds= req.session.cartItems||[];
  if(cartItemIds.length===0){
    return res.json([]);
  }
  try {
    const today = new Date().toISOString().split('T')[0];
    //query data
    const [rows] = await pool.execute(
      `
        SELECT mi.item_id, mi.item_name, mi.description, mi.price, mi.category, mi.availability, mi.stock
        FROM menu_item mi
               JOIN menu m ON mi.menu_id = m.menu_id
        WHERE ? BETWEEN m.start_date AND m.end_date
          AND mi.item_id IN (${cartItemIds.map(() => '?').join(',')})
      `, [today, ...cartItemIds]);
    res.json(rows);
  }catch(err){
      console.error(err);
      res.status(500).json({ error: 'Database error' });
    }
});
module.exports = router;
