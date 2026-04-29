import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';
import dotenv from 'dotenv';
import taskRouter from './src/routes/taskRoutes.js';
import connectDB from './src/db/connect.js';
import { securityHeaders, notFound, errorHandler } from './src/middleware/security.js';
import { ensureDbConnection, databaseErrorHandler } from './src/middleware/database.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(securityHeaders);

app.get('/', (req, res) => {
  res.json({
    message: 'TaskFlow API is running',
    version: '2.0.0',
    endpoints: {
      getAllTasks: 'GET    /api/tasks',
      getOneTask: 'GET    /api/tasks/:id',
      createTask: 'POST   /api/tasks',
      updateTask: 'PUT    /api/tasks/:id',
      deleteTask: 'DELETE /api/tasks/:id',
      searchTasks: 'GET    /api/tasks/search?q=keyword',
      paginatedTasks: 'GET    /api/tasks/paginated?page=1&limit=10',
      bulkComplete: 'POST   /api/tasks/bulk/complete'
    }
  });
});

app.use('/api/tasks', ensureDbConnection, taskRouter);

app.use(notFound);
app.use(databaseErrorHandler);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`TaskFlow API running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
};

startServer();
