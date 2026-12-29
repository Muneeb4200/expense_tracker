// Entry point: creates the Express app and starts the server.
const express = require('express');
const path = require('path');

const { requireAuth } = require('./src/auth');
const { notFound, errorHandler } = require('./src/errors');

const app = express();

app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', require('./src/routes/auth'));

// Every route below needs a valid login token.
app.use('/api/transactions', requireAuth, require('./src/routes/transactions'));
app.use('/api/categories', requireAuth, require('./src/routes/categories'));
app.use('/api/summary', requireAuth, require('./src/routes/summary'));
app.use('/api/budget', requireAuth, require('./src/routes/budget'));
app.use('/api/recurring', requireAuth, require('./src/routes/recurring'));

app.use('/api', notFound);
app.use(errorHandler);

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Expense Tracker running at http://localhost:${port}`));
}

module.exports = app;
