const { cleanupExpiredBeats, sendDeletionWarnings } = require('./beatCleanup');

/**
 * Start the scheduled tasks
 * This should be called when the server starts
 */
function startScheduledTasks() {
  // Run beat cleanup every hour
  setInterval(async () => {
    console.log('Running beat cleanup task...');
    const result = await cleanupExpiredBeats();
    console.log('Beat cleanup result:', result);
  }, 60 * 60 * 1000); // Every hour

  // Send deletion warnings every 30 minutes
  setInterval(async () => {
    console.log('Checking for beats expiring soon...');
    const result = await sendDeletionWarnings();
    console.log('Deletion warnings result:', result);
  }, 30 * 60 * 1000); // Every 30 minutes

  // Run cleanup immediately on start
  setTimeout(async () => {
    console.log('Running initial beat cleanup...');
    await cleanupExpiredBeats();
    await sendDeletionWarnings();
  }, 5000); // Wait 5 seconds after server start

  console.log('Scheduled tasks started');
}

module.exports = { startScheduledTasks };

