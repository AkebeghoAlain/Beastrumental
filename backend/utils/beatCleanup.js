const Beat = require('../models/Beat');
const Notification = require('../models/Notification');

/**
 * Clean up beats that have been sold for more than 24 hours
 * This should be run periodically (e.g., via cron job)
 */
async function cleanupExpiredBeats() {
  try {
    const now = new Date();
    
    // Find beats that are sold and past their deletion time
    const expiredBeats = await Beat.find({
      status: 'sold',
      deletionScheduledAt: { $lte: now }
    });

    console.log(`Found ${expiredBeats.length} expired beats to delete`);

    for (const beat of expiredBeats) {
      // Notify producer and buyer before deletion
      await Notification.create({
        user: beat.producer,
        type: 'deletion',
        title: 'Beat Deleted',
        message: `Your beat "${beat.title}" has been automatically deleted 24 hours after sale.`,
        relatedBeat: beat._id
      });

      if (beat.buyer) {
        await Notification.create({
          user: beat.buyer,
          type: 'deletion',
          title: 'Beat Deleted',
          message: `The beat "${beat.title}" you purchased has been deleted. Make sure you downloaded it!`,
          relatedBeat: beat._id
        });
      }

      // Delete the beat
      await beat.deleteOne();
      console.log(`Deleted beat: ${beat.title} (ID: ${beat._id})`);
    }

    return {
      success: true,
      deletedCount: expiredBeats.length
    };
  } catch (error) {
    console.error('Error cleaning up beats:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Send notifications for beats that will be deleted soon (e.g., 1 hour before)
 */
async function sendDeletionWarnings() {
  try {
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
    const now = new Date();

    // Find beats that will be deleted within the next hour
    const soonToExpireBeats = await Beat.find({
      status: 'sold',
      deletionScheduledAt: { $gt: now, $lte: oneHourFromNow }
    });

    console.log(`Found ${soonToExpireBeats.length} beats expiring soon`);

    for (const beat of soonToExpireBeats) {
      if (beat.buyer) {
        // Check if we already sent a warning
        const existingWarning = await Notification.findOne({
          user: beat.buyer,
          relatedBeat: beat._id,
          type: 'deletion',
          title: 'Beat Expiring Soon'
        });

        if (!existingWarning) {
          await Notification.create({
            user: beat.buyer,
            type: 'deletion',
            title: 'Beat Expiring Soon',
            message: `Your purchased beat "${beat.title}" will be deleted in less than 1 hour. Download it now!`,
            relatedBeat: beat._id
          });
          console.log(`Sent deletion warning for beat: ${beat.title}`);
        }
      }
    }

    return {
      success: true,
      warningsSent: soonToExpireBeats.length
    };
  } catch (error) {
    console.error('Error sending deletion warnings:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

module.exports = {
  cleanupExpiredBeats,
  sendDeletionWarnings
};

