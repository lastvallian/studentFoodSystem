const express = require('express');
const router = express.Router();
const pool = require('../db');
const { body, validationResult } = require('express-validator');

//get all of dining hall
router.get('/',async (req,res)=>{
  try{
    const [results] = await pool.query(`
      SELECT
        hall_id,
        hall_name,
        location,
        TIME_FORMAT(open_time, '%H:%i') AS open_time,
        TIME_FORMAT(close_time, '%H:%i') AS close_time,
        capacity
      FROM dining_hall
    `);
    res.json(results);
  }catch(err){
    handleDatabaseError(res,err,'get dinninghall list fa')
  }
});
module.exports = router;

