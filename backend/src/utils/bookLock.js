// Runs tasks for the same book one at a time, so borrow, return and waitlist
// changes cannot interleave. This works for a single server instance.
const queues = new Map();

const withBookLock = (bookId, task) => {
  const key = String(bookId).toLowerCase();
  const result = (queues.get(key) || Promise.resolve()).then(task);
  const tail = result.catch(() => {}).then(() => {
    if (queues.get(key) === tail) queues.delete(key);
  });
  queues.set(key, tail);
  return result;
};

module.exports = withBookLock;
