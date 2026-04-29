# TaskFlow DB

Cloud-powered data persistence for task management using MongoDB Atlas and Mongoose.

## Overview

This project upgrades the TaskFlow API from in-memory task storage to MongoDB Atlas. It includes:

- MongoDB Atlas integration with environment-based configuration
- Mongoose schema validation and indexing
- Refactored CRUD operations using database queries
- Transaction-based bulk updates
- Query optimization with text search, pagination, and `explain()`
- Database-aware error handling and connection health checks

## Tech Stack

- Node.js
- Express
- MongoDB Atlas
- Mongoose
- dotenv
- helmet
- cors
- morgan

## Project Structure

```text
.
|-- server.js
|-- src/
|   |-- controllers/taskController.js
|   |-- db/connect.js
|   |-- middleware/database.js
|   |-- middleware/security.js
|   |-- models/Task.js
|   `-- routes/taskRoutes.js
|-- scripts/benchmark.js
|-- .env.example
`-- README.md
```

## Environment Setup

Create a `.env` file using `.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.abc123.mongodb.net/taskflow?retryWrites=true&w=majority
```

## MongoDB Atlas Configuration

Submission checklist for Atlas:

1. Create an `M0` free cluster.
2. Add your current IP address to Atlas Network Access.
3. Create a database user with `readWrite` access.
4. Use the Atlas connection string in `MONGODB_URI`.
5. Confirm the `taskflow` database is reachable from the API.

Note: Atlas dashboard screenshots should be attached separately if your internship submission expects visual proof.

## Database Model

The task schema includes:

- `text`: required, trimmed, min length 3, max length 255
- `completed`: boolean with default `false`
- `createdAt`: creation timestamp
- `lastModified`: update timestamp

Indexes:

- text index on `text` for keyword search
- single-field index on `completed`
- compound index on `completed` + `createdAt`

Middleware:

- `pre('findOneAndUpdate')` updates `lastModified`

## API Endpoints

- `GET /api/tasks` - fetch all tasks
- `GET /api/tasks/:id` - fetch one task
- `POST /api/tasks` - create a task
- `PUT /api/tasks/:id` - update a task
- `DELETE /api/tasks/:id` - delete a task
- `GET /api/tasks/search?q=keyword` - text search
- `GET /api/tasks/paginated?page=1&limit=10` - paginated fetch
- `POST /api/tasks/bulk/complete` - transaction-based bulk completion
- `GET /api/tasks/explain` - index usage diagnostics, disabled in production

## Error Handling

Implemented safeguards include:

- startup connection retry attempts before shutdown
- request blocking when MongoDB is unavailable
- validation error handling
- invalid ObjectId handling
- duplicate conflict handling
- generic MongoDB operation failure responses

## Performance and Optimization

Optimizations included:

- `.lean()` for read-heavy queries
- sorted retrieval by `createdAt`
- `Promise.all()` for pagination data + count
- indexed search and filtering
- connection pool settings:
  - `maxPoolSize: 10`
  - `minPoolSize: 2`
  - `socketTimeoutMS: 30000`

## Transaction Support

`POST /api/tasks/bulk/complete` uses a Mongoose session and transaction to update multiple tasks atomically.

## Benchmark / Validation

Run the benchmark script:

```bash
npm run benchmark
```

This script:

- inserts 10,000 benchmark tasks
- measures insert, find, update, count, and cleanup timings
- prints `explain('executionStats')` summary

Recommended evidence to include in submission:

1. Terminal output from `npm run benchmark`
2. Sample API responses for CRUD operations
3. Atlas cluster and network access screenshots
4. `GET /api/tasks/explain` output screenshot in development mode

## Resilience Notes

- The app retries MongoDB connection on startup before failing.
- Requests return `503` while the database is unavailable.
- The explain endpoint is intentionally blocked in production mode.

## How to Run

```bash
npm install
npm run dev
```

Server base URL:

```text
http://localhost:5000
```

## Submission Status

This project now covers the main Task 4 requirements:

- cloud database integration
- Mongoose schema design and validation
- refactored CRUD with MongoDB
- atomic transaction example
- query optimization
- database error handling
- environment management
- performance validation support

## Final Submission Notes

Before submitting, replace placeholder values in `.env`, run the benchmark once against your Atlas cluster, and attach screenshots or terminal evidence requested by your internship reviewer.
