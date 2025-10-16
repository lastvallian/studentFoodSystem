const express=require('express');
const session = require('express-session');
const app= express();
const cors= require('cors');

//DB connection
const pool= require('./db');
const path = require('path');

//middware
app.use(cors());
app.use(express.json());
//app.use(express.static('../client'));//
app.use(express.static(path.join(__dirname, '..')));


app.use(session({
  secret: 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false } //
}));


//module for routes
const orderRoutes=require('./routes/orders');
const userRoutes=require('./routes/users');
const menuRoutes= require('./routes/menu');
const diningRoutes= require('./routes/halls');
const cartRoutes = require('./routes/carts');

app.use('/api/orders',orderRoutes);
app.use('/api/users',userRoutes);
app.use('/api/menu',menuRoutes);
app.use('/api/dining_halls',diningRoutes);
app.use('/api/carts', cartRoutes);


//processing errors
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Server Error!');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
