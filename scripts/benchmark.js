import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from '../src/db/connect.js';
import Task from '../src/models/Task.js';

dotenv.config();

const RECORD_COUNT = 10000;
const BENCHMARK_TAG = `[benchmark-${Date.now()}]`;
const BENCHMARK_PREFIX_REGEX = new RegExp(`^${BENCHMARK_TAG.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

const timeOperation = async (label, operation) => {
  const start = performance.now();
  const result = await operation();
  const end = performance.now();

  return {
    label,
    durationMs: Number((end - start).toFixed(2)),
    result
  };
};

const buildDocs = () => Array.from({ length: RECORD_COUNT }, (_, index) => ({
  text: `${BENCHMARK_TAG} Task ${index + 1}`,
  completed: index % 2 === 0
}));

const main = async () => {
  try {
    await connectDB();

    console.log(`Starting benchmark with ${RECORD_COUNT} records...`);

    const insertResult = await timeOperation('insertMany', () => Task.insertMany(buildDocs()));
    const findResult = await timeOperation('find incomplete', () => Task.find({ completed: false }).limit(50).lean());
    const updateResult = await timeOperation('updateMany', () => Task.updateMany(
      { text: BENCHMARK_PREFIX_REGEX, completed: false },
      { $set: { completed: true, lastModified: new Date() } }
    ));
    const countResult = await timeOperation('countDocuments', () => Task.countDocuments({
      text: BENCHMARK_PREFIX_REGEX
    }));
    const explain = await Task.find({
      text: BENCHMARK_PREFIX_REGEX,
      completed: true
    }).sort({ createdAt: -1 }).explain('executionStats');
    const deleteResult = await timeOperation('cleanup deleteMany', () => Task.deleteMany({
      text: BENCHMARK_PREFIX_REGEX
    }));

    console.log('\nBenchmark summary');
    console.table([
      { operation: insertResult.label, durationMs: insertResult.durationMs, details: insertResult.result.length },
      { operation: findResult.label, durationMs: findResult.durationMs, details: findResult.result.length },
      { operation: updateResult.label, durationMs: updateResult.durationMs, details: updateResult.result.modifiedCount },
      { operation: countResult.label, durationMs: countResult.durationMs, details: countResult.result },
      { operation: deleteResult.label, durationMs: deleteResult.durationMs, details: deleteResult.result.deletedCount }
    ]);

    console.log('\nExplain execution stats');
    console.log(JSON.stringify({
      executionTimeMillis: explain.executionStats?.executionTimeMillis,
      totalDocsExamined: explain.executionStats?.totalDocsExamined,
      totalKeysExamined: explain.executionStats?.totalKeysExamined
    }, null, 2));
  } catch (error) {
    console.error('Benchmark failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

main();
