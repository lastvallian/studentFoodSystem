const express = require('express');
const router = express.Router();
const pool = require('../db');
const { body, validationResult } = require('express-validator');
// get all orders
router.get('/', async (req, res) => {

  try {
    const { user_id, limit } = req.query;

    let sql = `
      SELECT
        o.order_id,
        s.full_name,
        s.student_id,
        dh.hall_name,
        CAST(o.total_amount AS DECIMAL(10,2)) AS total_amount,
        o.status,
        DATE_FORMAT(o.pickup_time, '%Y-%m-%d %H:%i') AS pickup_time,
        DATE_FORMAT(o.created_at, '%Y-%m-%d %H:%i:%s') AS created_at
      FROM orders o
      JOIN student s ON o.student_id = s.student_id
      JOIN dining_hall dh ON o.hall_id = dh.hall_id
    `
    const params = [];

    if (user_id) {
      sql += ` WHERE s.student_id = ?`;
      params.push(user_id);
    }

    sql += ` ORDER BY o.created_at DESC`;

    if (limit) {
      sql += ` LIMIT ?`;
      params.push(parseInt(limit));
    }

    const [orders] = await pool.query(sql, params);
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// create orders
router.post('/', async (req, res) => {
  const { student_id, hall_id,toatal_amount,pickup_time } = req.body;
  // ...database operation...
  const connection= await pool.getConnection();
  try{
    await connection.beginTransaction();
    //create mainOrders
    const [orderResult] = await connection.query(
      `INSERT INTO orders
        (student_id, hall_id, total_amount, pickup_time, status)
      VALUES (?, ?, ?, ?, 'pending')`,
      [student_id, hall_id, total_amount, pickup_time]
    );
    await connection.commit();
    res.status(201).json(
      {
        message:'Orders created!',
        order_id:orderResult.insertId,
        total_amount:total_amount,
        pickup_time:pickup_time
      }
    );

  }catch (err){
    await  connection.rollback();
    handleDatabaseError(res,err,'create orders failure');
  }finally{
    connection.release();
  }
});

//update orders
router.put('/:id',async (req,res)=>{
  const errors=validationResult(req);
  if(!errors.isEmpty()){
    return res.status(400).json({errors:errors.array()});
  }

  const ordersId=req.params.id;
  const{status,total_amount,pickup_time,hall_id}=req.body;
  try{
    const updates=[];
    const params=[];
    if (status){
      updates.push('status=?');
      params.push(status);
    }
    if (pickup_time){
      updates.push('pickup_time=?');
      params.push(pickup_time);
    }
    if (hall_id){
      updates.push('hall_id=?');
      params.push(hall_id);
    }

    if(updates.length===0){
       return res.status(400).json(
         {
           error:'at least one :status,total_amount,pickup_time or hall_id'
         }
       );
    }
    params.push(orderId);
    const[result]=await pool.query(
      `UPDATE orders SET ${updates.join(',')}
      WHERE order_id=?`,
      params
    );
    if(result.affectedRows===0){
      return res.status(404).json({error:'order is not existing'});
    }
    res.json(
      {  message:'update for orders',
        changes:result.changedRows}
    );
  }catch (err){
    handleDatabaseError(res,err,'update orders failure');
  }
});

//get recent orders
router.get('/orders/recent',async(req,res)=>{
  try{
    const [results]=await pool.query(`
    SELECT
      mi.item_name.
      oi.price,
      o.created_at as order_date
     FROM orders o
      JOIN order_item oi ON o.order_id=oi.order_id
      JOIN menu_item mi ON oi.item_id=mi.item_id
      WHERE O.created_at>=NOW()-INTERNVAL 70 DAY
      ORDER BY o.created_at DESC
      LIMIT 10
    `);
      res.json(results);
  } catch (err) {
    res.status(500).json({ error: '获取最近订单失败', details: err.message });
  }
});

//handle error

function handleDatabaseError(res,error,message='database open failure'){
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
