const express = require('express');
const router = express.Router();
const pool = require('../db');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');

//Register  User
router.post('/register', async (req, res) => {
 // res.status(405).send('Please use POST method to register a user.');
  const {username,email,password,user_level}=req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required.' });
  }

  try{
    //check email is existing
    const [existingUsers]=await pool.execute ('SELECT user_id FROM user WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'Email already registered.' });
    }
    const password_hash = await bcrypt.hash(password, 10);
    await  pool.execute(
      `INSERT INTO user(username, email, password_hash, user_level, user_status, last_login_time)
       VALUES (?, ?, ?, ?, 'active', NULL)`,
      [username, email, password_hash, user_level || 'student']
    );
    res.json({ success: true, message: 'Registration successful.' });
  }catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error during registration.' });
  }
});


//login user
router.post('/login',async(req,res)=>{
  const{username,password}=req.body;

  console.log('Login attempt for username:', username);
  console.log('Raw password from client:', password);
  try{
    const [rows]=await  pool.query(`SELECT * FROM user WHERE username = ?`, [username]);
    console.log('Database rows for username:', rows);
    if (rows.length===0){

      console.log('→ No user found');
      return res.status(401).json({error:'Invalid username or password'});
    }
    const user = rows[0];
    req.session.user = {
      user_id: user.user_id,
      user_name: user.username
    };

    console.log(' Current hash in DB for admin:', user.password_hash);
    console.log("Login successful:", req.session.user.user_id, req.session.user.user_name);

    console.log('Retrieved user record:', {
      user_id: user.user_id,
      password_hash: user.password_hash
    });


    const isMatch=await bcrypt.compare(password,user.password_hash);
    console.log(isMatch);
    if (!isMatch){
      return res.status(401).json({error:'111Invalid username or password'});
    }


    //Update last login Time
    await  pool.query(`UPDATE user SET last_login_time = NOW() WHERE user_id = ?`, [user.user_id]);
    res.json({
      message:'Login successful',
      user:{
        user_id:user.user_id,
        username:user.username,
        user_level:user.user_level,
        user_status:user.user_status,
      },
    });
  } catch(err){
    console.error(err);
    res.status(500).json({error:'Server error during login'});
  }
});

router.post('/reset-password', async (req, res) => {
  const { username, oldPassword, newPassword } = req.body;

  try {
    const [rows] = await pool.query(`SELECT * FROM user WHERE username = ?`, [username]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = rows[0];

    //const isMatch = await bcrypt.compare(oldPassword, user.password_hash);
    //if (!isMatch) {
    //  return res.status(401).json({ error: 'Old password is incorrect' });
   // }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    await pool.query(`UPDATE user SET password_hash = ? WHERE user_id = ?`, [
      hashedNewPassword,
      user.user_id,
    ]);

    res.json({ message: 'Password reset successful' });
  } catch (err) {
    console.error('❌ Error resetting password:', err);
    res.status(500).json({ error: 'Server error during password reset' });
  }
});
// for userInfo
router.get('/currentUser', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Not logged in' });
  }
  res.json(req.session.user);
});

// login out
router.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.clearCookie('connect.sid'); // clear session cookie
    res.json({ message: 'Logged out successfully' });
  });
});

module.exports= router;
