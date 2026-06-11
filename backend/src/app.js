const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth.routes');
const expenseRoutes = require('./routes/expense.routes');
const groupRoutes = require('./routes/group.routes');
const settlementRoutes = require('./routes/settlement.routes');

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

app.use('/api/auth', authRoutes);
app.use('/api/group', groupRoutes);
app.use('/api/expense', expenseRoutes);
app.use('/api/settlement', settlementRoutes);

module.exports = app;