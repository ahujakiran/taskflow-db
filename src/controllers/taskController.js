import mongoose from 'mongoose';
import Task from '../models/Task.js';

const handleDBError = (res, error) => {
  if (error.name === 'ValidationError') {
    return res.status(400).json({ success: false, error: error.message });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, error: 'Invalid task id' });
  }

  if (error.name === 'BadRequestError') {
    return res.status(400).json({ success: false, error: error.message });
  }

  return res.status(500).json({ success: false, error: 'Database operation failed' });
};

export const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    return handleDBError(res, error);
  }
};

export const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).lean();
    if (!task) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    return res.status(200).json({ success: true, data: task });
  } catch (error) {
    return handleDBError(res, error);
  }
};

export const createTask = async (req, res) => {
  try {
    const task = new Task({ text: req.body.text });
    const savedTask = await task.save();

    return res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: savedTask
    });
  } catch (error) {
    return handleDBError(res, error);
  }
};

export const updateTask = async (req, res) => {
  try {
    const updates = { lastModified: Date.now() };
    if (typeof req.body.text !== 'undefined') updates.text = req.body.text;
    if (typeof req.body.completed !== 'undefined') updates.completed = req.body.completed;

    const task = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    });

    if (!task) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: task
    });
  } catch (error) {
    return handleDBError(res, error);
  }
};

export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    return res.status(204).end();
  } catch (error) {
    return handleDBError(res, error);
  }
};

export const searchTasks = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.status(400).json({ success: false, error: 'Query parameter q is required' });
    }

    const results = await Task.find(
      { $text: { $search: q } },
      { score: { $meta: 'textScore' } }
    )
      .sort({ score: { $meta: 'textScore' } })
      .lean();

    return res.status(200).json({ success: true, count: results.length, data: results });
  } catch (error) {
    return handleDBError(res, error);
  }
};

export const getPaginatedTasks = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const [tasks, count] = await Promise.all([
      Task.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Task.countDocuments()
    ]);

    return res.status(200).json({
      success: true,
      data: tasks,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page,
        pageSize: limit
      }
    });
  } catch (error) {
    return handleDBError(res, error);
  }
};

export const bulkCompleteTasks = async (req, res) => {
  const { ids = [] } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ success: false, error: 'ids must be a non-empty array' });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length !== ids.length) {
      const badRequestError = new Error('One or more ids are invalid');
      badRequestError.name = 'BadRequestError';
      throw badRequestError;
    }

    const result = await Task.updateMany(
      { _id: { $in: validIds } },
      { $set: { completed: true, lastModified: new Date() } },
      { session }
    );

    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: 'Tasks completed successfully',
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    await session.abortTransaction();
    return handleDBError(res, error);
  } finally {
    session.endSession();
  }
};

export const explainTaskQuery = async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        error: 'Explain endpoint is disabled in production'
      });
    }

    const explanation = await Task.find({ completed: false })
      .sort({ createdAt: -1 })
      .explain('executionStats');

    return res.status(200).json({ success: true, data: explanation });
  } catch (error) {
    return handleDBError(res, error);
  }
};
