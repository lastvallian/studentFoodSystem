const express = require('express');
const router = express.Router();
const pool = require('../db');
const { body, validationResult } = require('express-validator');

// get all orders
router.get('/current', async (req, res) => {
  try {
    const [menulist] = await pool.query(`
       SELECT
      JSON_ARRAYAGG(
          JSON_OBJECT(
            'item_id', mi.item_id,
            'item_name', mi.item_name,
            'description', mi.description,
            'price', mi.price,
            'category', mi.category,
            'availability', mi.availability,
            'stock', mi.stock
          )
        ) AS items
      FROM menu m
      JOIN menu_item mi ON m.menu_id = mi.menu_id
      JOIN dining_hall d ON m.hall_id = d.hall_id
      WHERE CURDATE() BETWEEN m.start_date AND m.end_date
        AND mi.availability = TRUE
       `);
    res.json(menulist[0] || { items: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//get menu as dinning hall
router.get(
  '/by-hall/:hallId',async(req,res)=>{
    try{
      const hallId= parseInt(req.params.hallId);
      if(isNaN(hallId)){
        return res.status(400).json({error:'invalid dinninghallId'});
      }

      const [results] = await pool.query(`
      SELECT
        m.menu_name,
        mi.item_name,
        mi.description,
        mi.price,
        mi.category
      FROM menu m
      JOIN menu_item mi ON m.menu_id = mi.menu_id
      WHERE m.hall_id = ?
        AND mi.availability = TRUE
        AND CURDATE() BETWEEN m.start_date AND m.end_date
      ORDER BY mi.category
    `, [hallId]);
      res.json(results);
    }catch (err){
      handleDatabaseError(res,err,'get dinning hall menu failured');
    }
  }
);

//get menu page
router.get('/categories',async(req,res)=>{
  try{
    const [results]=await pool.query(
      `SELECT DISTINCT category
      FROM menu_item
      WHERE availability = TRUE
    `
    );
    res.json(results.map(r=>r.category));
  }catch (err){
    handleDatabaseError(res,err,'get category failure');
  }
});
//update storage
router.put('/stock/:itemId',[
  body('quantity').isInt({min:0})
],async (req,res)=>{
  const errors= validationResult(req);
  if (!errors.isEmpty()){
    return res.status(400).json({errors:errors.array()});
  }

  const itemId=parseInt(req.params.itemId);
  const {quantity}=req.body;
   const connection =await pool.getConnection();
    try{
      await connection.beginTransaction();
      //check storage
      const [current]=await connection.query(
        'SELECT stock FROM menu_item WHERE item_id=? FOR UPDATE',
        [itemId]
      );
      if (current[0].stock + quantity < 0) {
        throw new Error('stock inefficient');
      }
      //update stock

      await connection.query(
        'UPDATE menu_item SET stock=stock+? WHERE item_id=?',
        [quantity,itemId]
      );
      await connection.commit();
      res.json({message:'update storage'});
    }catch(err){
      await connection.rollback();
      handleDatabaseError(res,err,'update storage error');
    }finally{
      connection.release();
    }
  }
  );

//popular menu

router.get('/popular',async(req,res)=>{
  try{

    const [items] = await pool.query(`
      SELECT
        item_id,
        item_name,
        price,
        (SELECT COUNT(*) FROM order_items
         WHERE item_id = menu_item.item_id) AS sales
      FROM menu_item
      ORDER BY sales DESC
      LIMIT 3
    `);
    res.json(items);
  } catch (err) {
    handleDatabaseError(res, err, 'getPopular dishes');
  }
})
//handle error

function handleDatabaseError(res,error,message='database open failure'){
  console.error(error);
  res.status(500).json({
    //console.error(error);
    error:message,
    details:{
      code:error.code,
      sqlMessage:error.sqlMessage,
      sql:error.sql
    }
  })
}
module.exports = router;
