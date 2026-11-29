
const mongoose = require('mongoose');

const Notification = require('../models/Notification');
const PushSubscription = require('../models/PushSubscription');
const NotificationPreference = require('../models/NotificationPreference');
const User = require('../models/User');

const {
  deliverNotification,
  sendTestEmail: sendTestEmailViaSmtp
} = require('../services/notificationDelivery');
const {
  emitToUser
} = require('../services/realtime');

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getUserId = (req) =>
  req.user?._id || req.user?.id;

const getEmail = (user) =>
  user?.email || user?.emailAddress || '';

const getRole = (user) =>
  user?.role || '';

const getPreference = async (userId) => {
  let preference = await NotificationPreference.findOne({
    user: userId
  });

  if (!preference) {
    preference = await NotificationPreference.create({
      user: userId
    });
  }

  return preference;
};

// Create notification, save it and deliver selected channels.
const createAndSend = async ({
  recipient,
  sender = null,
  title,
  message,
  type = 'info',
  link = '',
  channels = ['inapp']
}) => {
  const userId = recipient?._id || recipient?.id;
  const email = getEmail(recipient);

  if (!userId || !email) {
    throw new Error(
      'Recipient account ID or email is missing.'
    );
  }

  const selectedChannels = [
    ...new Set([
      'inapp',
      ...(Array.isArray(channels) ? channels : [])
    ])
  ].filter(channel =>
    ['inapp', 'email', 'push', 'whatsapp'].includes(channel)
  );

  const notification = await Notification.create({
    recipient: userId,
    recipientEmail: email,
    recipientRole: getRole(recipient),
    sender,
    title,
    message,
    type,
    link,
    channels: selectedChannels
  });

  const delivery = await deliverNotification(
    recipient,
    notification,
    selectedChannels
  );

  notification.delivery = delivery || {};
  await notification.save();

  // Real-time notification for connected user.
  emitToUser(userId, 'notification:new', notification);

  return notification;
};

// Used by goalReminderJob.js
const createForUser = async (
  user,
  sender,
  notificationData
) => {
  return createAndSend({
    recipient: user,
    sender,
    ...notificationData
  });
};

// --------------------------------------------------
// GET NOTIFICATIONS
// --------------------------------------------------

exports.getNotifications = async (req, res) => {
  try {
    const userId = getUserId(req);

    const notifications = await Notification.find({
      recipient: userId
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const unreadCount = await Notification.countDocuments({
      recipient: userId,
      isRead: false
    });

    return res.json({
      success: true,
      notifications,
      unreadCount
    });

  } catch (error) {
    console.error('Get notifications error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to load notifications.'
    });
  }
};

// --------------------------------------------------
// GET PREFERENCES
// --------------------------------------------------

exports.getPreferences = async (req, res) => {
  try {
    const preference = await getPreference(
      getUserId(req)
    );

    return res.json({
      success: true,
      preferences: preference
    });

  } catch (error) {
    console.error(
      'Get notification preferences error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Unable to load notification preferences.'
    });
  }
};

// --------------------------------------------------
// MARK ONE NOTIFICATION AS READ
// --------------------------------------------------

exports.markAsRead = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID.'
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        recipient: userId
      },
      {
        $set: {
          isRead: true,
          readAt: new Date()
        }
      },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found.'
      });
    }

    return res.json({
      success: true,
      notification
    });

  } catch (error) {
    console.error('Mark notification read error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to update notification.'
    });
  }
};

// --------------------------------------------------
// MARK ALL NOTIFICATIONS AS READ
// --------------------------------------------------

exports.markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      {
        recipient: getUserId(req),
        isRead: false
      },
      {
        $set: {
          isRead: true,
          readAt: new Date()
        }
      }
    );

    return res.json({
      success: true,
      message: 'All notifications marked as read.'
    });

  } catch (error) {
    console.error(
      'Mark all notifications read error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Unable to update notifications.'
    });
  }
};

// --------------------------------------------------
// UPDATE NOTIFICATION PREFERENCES
// --------------------------------------------------


exports.updatePreferences = async (req, res) => {
  try {
    const userId = getUserId(req);

    const {
      emailEnabled,
      pushEnabled,
      whatsappEnabled,
      whatsappOptIn,
      phoneE164
    } = req.body;

    const updates = {};

    // Email preference
    if (typeof emailEnabled === 'boolean') {
      updates.emailEnabled = emailEnabled;
    }

    // Browser push preference
    if (typeof pushEnabled === 'boolean') {
      updates.pushEnabled = pushEnabled;
    }

    // WhatsApp consent
    if (typeof whatsappOptIn === 'boolean') {
      updates.whatsappOptIn = whatsappOptIn;
    }

    // WhatsApp notification preference
    if (typeof whatsappEnabled === 'boolean') {
      updates.whatsappEnabled =
        whatsappEnabled && (
          whatsappOptIn === true ||
          (
            whatsappOptIn === undefined &&
            (await getPreference(userId)).whatsappOptIn
          )
        );
    }

    // Never keep WhatsApp enabled without consent
    if (whatsappOptIn === false) {
      updates.whatsappEnabled = false;
    }

    // Save phone number
    if (typeof phoneE164 === 'string') {
      updates.phoneE164 = phoneE164.trim();
    }

    // Update notification preferences in MongoDB
    const preference =
      await NotificationPreference.findOneAndUpdate(
        { user: userId },
        {
          $set: updates,
          $setOnInsert: { user: userId }
        },
        {
          new: true,
          upsert: true,
          runValidators: true
        }
      );

    // Synchronize WhatsApp details with User collection
    const userUpdates = {};

    if (typeof whatsappOptIn === 'boolean') {
      userUpdates.whatsappOptIn = whatsappOptIn;
    }

    if (typeof phoneE164 === 'string') {
      userUpdates.phone = phoneE164.trim();
    }

    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(
        userId,
        { $set: userUpdates },
        { runValidators: true }
      );
    }

    return res.json({
      success: true,
      preferences: preference,
      message: 'Notification preferences updated successfully.'
    });

  } catch (error) {
    console.error(
      'Update notification preferences error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Unable to update notification preferences.'
    });
  }
};


// --------------------------------------------------
// GET VAPID PUBLIC KEY
// --------------------------------------------------

exports.getVapidPublicKey = async (req, res) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;

  if (!publicKey) {
    return res.status(503).json({
      success: false,
      message: 'Browser push notifications are not configured.'
    });
  }

  return res.json({
    success: true,
    publicKey
  });
};

// --------------------------------------------------
// SAVE PUSH SUBSCRIPTION
// --------------------------------------------------

exports.savePushSubscription = async (req, res) => {
  try {
    const userId = getUserId(req);
    const subscription = req.body;

    if (
      !subscription?.endpoint ||
      !subscription?.keys?.p256dh ||
      !subscription?.keys?.auth
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid push subscription.'
      });
    }

    const saved = await PushSubscription.findOneAndUpdate(
      { endpoint: subscription.endpoint },
      {
        $set: {
          user: userId,
          endpoint: subscription.endpoint,
          keys: subscription.keys,
          userAgent: req.get('user-agent') || ''
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    );

    return res.status(201).json({
      success: true,
      message: 'Push subscription saved.',
      subscriptionId: saved._id
    });

  } catch (error) {
    console.error('Save push subscription error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to save push subscription.'
    });
  }
};

// --------------------------------------------------
// ADMIN: BROADCAST ANNOUNCEMENT
// --------------------------------------------------

exports.broadcastNotification = async (req, res) => {
  try {
    const {
      title,
      message,
      channels,
      recipientRole
    } = req.body;

    if (
      typeof title !== 'string' ||
      typeof message !== 'string' ||
      !title.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Title and message are required.'
      });
    }

    const allowedChannels = [
      'inapp',
      'email',
      'push',
      'whatsapp'
    ];

    const selectedChannels = Array.isArray(channels)
      ? channels.filter(channel =>
          allowedChannels.includes(channel)
        )
      : ['inapp'];

    if (!selectedChannels.includes('inapp')) {
      selectedChannels.unshift('inapp');
    }

    const filter = recipientRole
      ? { role: recipientRole }
      : {};

  const users = await User.find(filter).select(
  '_id name fullName email emailAddress role phone whatsappOptIn'
);

    let sent = 0;
    const errors = [];

    for (const user of users) {
      try {
        await createAndSend({
          recipient: user,
          sender: getUserId(req),
          title: title.trim(),
          message: message.trim(),
          type: 'announcement',
          channels: selectedChannels
        });

        sent++;

      } catch (error) {
        errors.push({
          email: getEmail(user),
          message: error.message
        });
      }
    }

    return res.json({
      success: true,
      message: `Announcement processed for ${sent} users.`,
      sent,
      failed: errors.length
    });

  } catch (error) {
    console.error('Broadcast notification error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to send announcement.'
    });
  }
};

// --------------------------------------------------
// MENTOR: SEND MESSAGE TO ASSIGNED STUDENT
// --------------------------------------------------

exports.sendMentorMessage = async (req, res) => {
  try {
    const {
      menteeId,
      title,
      message,
      channels
    } = req.body;

    if (
      !mongoose.isValidObjectId(menteeId) ||
      typeof title !== 'string' ||
      typeof message !== 'string' ||
      !title.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid mentee, title and message are required.'
      });
    }

    const mentorId = getUserId(req);

    const mentee = await User.findById(menteeId);

    if (!mentee) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.'
      });
    }

    const assignedMentor = mentee.assignedMentor;

    if (
      !assignedMentor ||
      String(assignedMentor) !== String(mentorId)
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can only message your assigned students.'
      });
    }

    const allowedChannels = [
      'inapp',
      'email',
      'push',
      'whatsapp'
    ];

    const selectedChannels = Array.isArray(channels)
      ? channels.filter(channel =>
          allowedChannels.includes(channel)
        )
      : ['inapp'];

    if (!selectedChannels.includes('inapp')) {
      selectedChannels.unshift('inapp');
    }

    const notification = await createAndSend({
      recipient: mentee,
      sender: mentorId,
      title: title.trim(),
      message: message.trim(),
      type: 'mentor_message',
      channels: selectedChannels
    });

    return res.status(201).json({
      success: true,
      message: 'Message sent to student.',
      notification
    });

  } catch (error) {
    console.error('Mentor message error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to send mentor message.'
    });
  }
};

// --------------------------------------------------
// EXPORT FOR GOAL REMINDER JOB
// --------------------------------------------------
// --------------------------------------------------
// ADMIN: TEST GMAIL SMTP CONNECTION
// --------------------------------------------------

exports.sendTestEmail = async (req, res) => {
  try {
    const recipientEmail =
      req.user?.email || req.user?.emailAddress;

    if (!recipientEmail) {
      return res.status(400).json({
        success: false,
        message: 'Admin email address not found.'
      });
    }

    const result = await sendTestEmailViaSmtp(
      recipientEmail
    );

    return res.status(200).json({
      success: true,
      message: `Test email sent to ${recipientEmail}.`,
      messageId: result.messageId
    });

  } catch (error) {
    console.error(
      'Gmail SMTP test failed:',
      error.message
    );

    return res.status(500).json({
      success: false,
      message: 'Gmail SMTP test failed.',
      error: error.message
    });
  }
};
exports.createForUser = createForUser;
