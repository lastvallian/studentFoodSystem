
const express = require('express');
const router = express.Router();
const pool = require('../db');
//Simulate Payment methods
function simulatePaymentMethod(method,amount){
  //Simulating methods for payment
  switch(method){
    case 'paypal':
      return {paymentstatus:'completed',transaction_time:new Date()};
    case 'credit_card':
      return {paymentstatus:'completed',transaction_time:new Date()};
    case 'meal_plan':
      return {paymentstatus:'completed',transaction_time:new Date()};
    case 'cash':
      return {paymentstatus:'completed',transaction_time:new Date()};
    default:
      return { status: 'failed', transaction_time: new Date() };
  }
}

//Get payment details for specific order
router.get('/:order_id',async(req,res)=>{
  const {order_id}=req.params;
  try{
    const [paymentDetails]=await  pool.query(
      `SELECT payment_id, amount, method, status, transaction_time
       FROM payment WHERE order_id = ?`,
      [order_id]
    );
    if (paymentDetails.length===0){
      return res.status(404).json({ message: 'No payment information found for this order' });
    }

    res.json(paymentDetails);
  }catch (err){
    res.status(500).json({error:'Error fetching payment details', details: err.message});
  }
})

//Process a payment
router.post(
  '/',async(req,res)=>{
    const {order_id,amount,method}=req.body;
    //for payment processing  on selected method
    const paymentProcess =selectedPaymentMethod(method,amount);
    if (paymentProcess.status==='failed'){
      return res.status(400).json({message:'Payment processing failed'});
    }

    try{
      const [paymentResult]=await pool.query(
        `INSERT INTO payment (order_id, amount, method, status, transaction_time)
          VALUES (?, ?, ?, ?, ?)`,
      [order_id, amount, method, paymentSimulation.status, paymentSimulation.transaction_time]
      );
      res.status(201).json{
        message:'Payment processed successfully';
        payment_id:paymentResult.insertId;
        paymentStatus:paymentProcess.status;
        transaction_time:paymentProcess.transaction_time
      }
    }catch (err) {
      res.status(500).json({ error: 'Error saving payment data', details: err.message });
    }

  }
);
module.exports = router;
