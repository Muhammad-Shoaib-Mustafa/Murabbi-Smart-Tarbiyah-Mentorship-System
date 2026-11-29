
const cron = require('node-cron');
const Goal = require('../models/Goal');
const User = require('../models/User');

const {
  createForUser
} = require('../controllers/notificationController');

let started = false;
let running = false;

const ONE_DAY = 24 * 60 * 60 * 1000;
const ONE_WEEK = 7 * ONE_DAY;

// Recover reminders stuck after a backend crash.
const STALE_CLAIM_MS = 10 * 60 * 1000;

function getNextReminderDate(reminderAt, frequency) {
  const nextDate = new Date(reminderAt);

  if (frequency === 'daily') {
    return new Date(nextDate.getTime() + ONE_DAY);
  }

  if (frequency === 'weekly') {
    return new Date(nextDate.getTime() + ONE_WEEK);
  }

  return null;
}

async function processGoalReminder(goalId) {
  const claimedAt = new Date();

  const staleBefore = new Date(
    claimedAt.getTime() - STALE_CLAIM_MS
  );

  // Atomically claim a due reminder.
  const goal = await Goal.findOneAndUpdate(
    {
      _id: goalId,
      reminderAt: {
        $lte: claimedAt,
        $ne: null
      },
      status: 'pending',
      $or: [
        { reminderSentAt: null },
        { reminderSentAt: { $lte: staleBefore } }
      ]
    },
    {
      $set: {
        reminderSentAt: claimedAt
      }
    },
    { new: true }
  );

  if (!goal) return;

  try {
    const user = await User.findById(goal.owner)
      .select('_id email role');

    if (!user) {
      console.warn(
        `[Murabbi] Goal owner not found: ${goal.owner}`
      );

      await Goal.updateOne(
        {
          _id: goal._id,
          reminderSentAt: claimedAt
        },
        {
          $set: {
            reminderAt: null,
            reminderSentAt: null
          }
        }
      );

      return;
    }

    // Only In-App and Email notifications are enabled here.
    await createForUser(user, null, {
      title: `Goal reminder: ${goal.title}`,

      message:
        goal.description ||
        `It's time to work on your goal: ${goal.title}. Open Murabbi and update your progress.`,

      channels: ['inapp', 'email'],

      link: '/portal?tab=goals',

      type: 'goal-reminder'
    });

    const nextReminder = getNextReminderDate(
      goal.reminderAt,
      goal.reminderFrequency
    );

    if (nextReminder) {
      // Schedule the next daily or weekly reminder.
      await Goal.updateOne(
        {
          _id: goal._id,
          reminderSentAt: claimedAt,
          status: 'pending'
        },
        {
          $set: {
            reminderAt: nextReminder,
            reminderSentAt: null
          }
        }
      );
    } else {
      // One-time reminder: clear its scheduled date.
      await Goal.updateOne(
        {
          _id: goal._id,
          reminderSentAt: claimedAt
        },
        {
          $set: {
            reminderAt: null
          }
        }
      );
    }

    console.log(
      `[Murabbi] Goal reminder processed: ${goal.title}`
    );

  } catch (error) {
    console.error(
      `[Murabbi] Reminder failed for ${goal._id}:`,
      error.message
    );

    // Release claim if notification processing throws.
    await Goal.updateOne(
      {
        _id: goal._id,
        reminderSentAt: claimedAt,
        status: 'pending'
      },
      {
        $set: {
          reminderSentAt: null
        }
      }
    );
  }
}

function startGoalReminderJob() {
  if (started) return;

  started = true;

  cron.schedule(
    '* * * * *',
    async () => {
      if (running) return;

      running = true;

      try {
        // Clear reminders belonging to completed goals.
        await Goal.updateMany(
          { status: 'done' },
          {
            $set: {
              reminderAt: null,
              reminderSentAt: null
            }
          }
        );

        const now = new Date();

        const staleBefore = new Date(
          now.getTime() - STALE_CLAIM_MS
        );

        // Find due reminders and recover stale claims.
        const dueGoals = await Goal.find({
          reminderAt: {
            $lte: now,
            $ne: null
          },
          status: 'pending',
          $or: [
            { reminderSentAt: null },
            { reminderSentAt: { $lte: staleBefore } }
          ]
        })
          .select('_id')
          .sort({ reminderAt: 1 })
          .limit(100)
          .lean();

        for (const goal of dueGoals) {
          await processGoalReminder(goal._id);
        }

      } catch (error) {
        console.error(
          '[Murabbi] Goal reminder job failed:',
          error.message
        );

      } finally {
        running = false;
      }
    },
    {
      timezone: process.env.APP_TIMEZONE || 'Asia/Karachi'
    }
  );

  console.log(
    '[Murabbi] Goal reminder scheduler started.'
  );
}

module.exports = startGoalReminderJob;
