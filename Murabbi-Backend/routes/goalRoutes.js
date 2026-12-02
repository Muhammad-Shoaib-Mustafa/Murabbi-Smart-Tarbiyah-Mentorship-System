
const express = require('express');
const mongoose = require('mongoose');

const Goal = require('../models/Goal');

const {
  protect,
  authorize
} = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

const allowedTypes = [
  'Tarbiyah',
  'Academic',
  'Career',
  'Personal',
  'Health & Wellbeing',
  'Skills Development'
];

const allowedPriorities = ['Low', 'Medium', 'High'];
const allowedFrequencies = ['once', 'daily', 'weekly'];
const allowedStatuses = ['pending', 'done', 'missed'];

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function validDate(value) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

function serialize(goal) {
  const data = goal.toObject
    ? goal.toObject()
    : goal;

  return {
    ...data,
    id: String(data._id),
    ownerEmail: data.owner?.email || data.ownerEmail || '',
    ownerName: data.owner?.fullName || data.ownerName || '',
    owner: data.owner?._id || data.owner
  };
}

// Find students assigned to this mentor.
async function getAssignedStudents(mentor) {
  return mongoose.connection
    .collection('users')
    .find({
      role: 'mentee',
      $or: [
        { assignedMentor: mentor._id },
        { assignedMentor: String(mentor._id) },
        { mentor: mentor._id },
        { mentor: String(mentor._id) },
        { mentorEmail: mentor.email }
      ]
    }, {
      projection: {
        _id: 1,
        email: 1,
        fullName: 1
      }
    })
    .toArray();
}

// GET: Student apne goals dekhe
router.get('/my', async (req, res, next) => {
  try {
    const goals = await Goal.find({
      owner: req.user._id
    })
      .populate('owner', 'email fullName')
      .sort({ createdAt: -1 });

    res.json({
      goals: goals.map(serialize)
    });
  } catch (error) {
    next(error);
  }
});

// GET: Mentor assigned students ke goals dekhe
router.get(
  '/mentees',
  authorize('mentor'),
  async (req, res, next) => {
    try {
      const students = await getAssignedStudents(req.user);

      const goals = await Goal.find({
        owner: {
          $in: students.map(student => student._id)
        }
      })
        .sort({ createdAt: -1 })
        .lean();

      const owners = new Map(
        students.map(student => [
          String(student._id),
          student
        ])
      );

      res.json({
        goals: goals.map(goal => {
          const owner = owners.get(String(goal.owner));

          return {
            ...goal,
            id: String(goal._id),
            ownerEmail: owner?.email || '',
            ownerName: owner?.fullName || ''
          };
        })
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET: Admin all goals dekhe
router.get(
  '/all',
  authorize('admin'),
  async (req, res, next) => {
    try {
      const goals = await Goal.find()
        .populate('owner', 'email fullName')
        .sort({ createdAt: -1 })
        .limit(500);

      res.json({
        goals: goals.map(serialize)
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST: Student new goal create kare
router.post(
  '/',
  authorize('mentee'),
  async (req, res, next) => {
    try {
      const title = String(req.body.title || '').trim();

      if (!title) {
        return res.status(400).json({
          message: 'Goal title is required.'
        });
      }

      const startDate = req.body.startDate
        ? validDate(req.body.startDate)
        : new Date();

      const reminderAt = req.body.reminderAt
        ? validDate(req.body.reminderAt)
        : null;

      if (startDate === undefined || reminderAt === undefined) {
        return res.status(400).json({
          message: 'Please provide valid goal dates.'
        });
      }

      const tasks = Array.isArray(req.body.tasks)
        ? req.body.tasks
            .map(task => ({
              title: String(task.title || '').trim(),
              completed: false
            }))
            .filter(task => task.title)
            .slice(0, 30)
        : [];

      const goal = await Goal.create({
        owner: req.user._id,
        title,
        description: String(
          req.body.description || ''
        ).trim(),
        type: allowedTypes.includes(req.body.type)
          ? req.body.type
          : 'Personal',
        priority: allowedPriorities.includes(req.body.priority)
          ? req.body.priority
          : 'Medium',
        startDate,
        due: String(req.body.due || ''),
        reminderAt,
        reminderFrequency: allowedFrequencies.includes(
          req.body.reminderFrequency
        )
          ? req.body.reminderFrequency
          : 'once',
        tasks
      });

      await goal.populate('owner', 'email fullName');

      res.status(201).json({
        goal: serialize(goal)
      });
    } catch (error) {
      next(error);
    }
  }
);

// PATCH: Student apna goal update kare
router.patch('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid goal ID.'
      });
    }

    const goal = await Goal.findOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!goal) {
      return res.status(404).json({
        message: 'Goal not found.'
      });
    }

    const body = req.body;

    if (Object.prototype.hasOwnProperty.call(body, 'title')) {
      const title = String(body.title || '').trim();

      if (!title) {
        return res.status(400).json({
          message: 'Goal title cannot be empty.'
        });
      }

      goal.title = title;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'description')) {
      goal.description = String(body.description || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'type')) {
      if (!allowedTypes.includes(body.type)) {
        return res.status(400).json({
          message: 'Invalid goal category.'
        });
      }

      goal.type = body.type;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'priority')) {
      if (!allowedPriorities.includes(body.priority)) {
        return res.status(400).json({
          message: 'Invalid goal priority.'
        });
      }

      goal.priority = body.priority;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'due')) {
      goal.due = String(body.due || '');
    }

    if (Object.prototype.hasOwnProperty.call(body, 'startDate')) {
      const date = validDate(body.startDate);

      if (date === undefined) {
        return res.status(400).json({
          message: 'Invalid start date.'
        });
      }

      goal.startDate = date || new Date();
    }

    if (Object.prototype.hasOwnProperty.call(body, 'reminderAt')) {
      const date = validDate(body.reminderAt);

      if (date === undefined) {
        return res.status(400).json({
          message: 'Invalid reminder date.'
        });
      }

      goal.reminderAt = date;

      // Allow a newly selected reminder to be sent.
      goal.reminderSentAt = null;
    }

    if (
      Object.prototype.hasOwnProperty.call(
        body,
        'reminderFrequency'
      )
    ) {
      if (!allowedFrequencies.includes(body.reminderFrequency)) {
        return res.status(400).json({
          message: 'Invalid reminder frequency.'
        });
      }

      goal.reminderFrequency = body.reminderFrequency;
      goal.reminderSentAt = null;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'status')) {
      if (!allowedStatuses.includes(body.status)) {
        return res.status(400).json({
          message: 'Invalid goal status.'
        });
      }

      goal.status = body.status;
    }

    if (Array.isArray(body.tasks)) {
      goal.tasks = body.tasks
        .map(task => ({
          _id: validId(task._id) ? task._id : undefined,
          title: String(task.title || '').trim(),
          completed: Boolean(task.completed),
          completedAt: task.completed
            ? (task.completedAt
                ? validDate(task.completedAt) || new Date()
                : new Date())
            : null
        }))
        .filter(task => task.title)
        .slice(0, 30);
    }

    // Automatically mark the goal complete when all its tasks are done.
    if (
      goal.tasks.length > 0 &&
      goal.tasks.every(task => task.completed)
    ) {
      goal.status = 'done';
    } else if (
      goal.status === 'done' &&
      goal.tasks.some(task => !task.completed)
    ) {
      goal.status = 'pending';
    }

    await goal.save();
    await goal.populate('owner', 'email fullName');

    res.json({
      goal: serialize(goal)
    });
  } catch (error) {
    next(error);
  }
});

// PATCH: Mentor assigned student ke goal par review de
router.patch(
  '/:id/review',
  authorize('mentor'),
  async (req, res, next) => {
    try {
      if (!validId(req.params.id)) {
        return res.status(400).json({
          message: 'Invalid goal ID.'
        });
      }

      const goal = await Goal.findById(req.params.id);

      if (!goal) {
        return res.status(404).json({
          message: 'Goal not found.'
        });
      }

      const student = await mongoose.connection
        .collection('users')
        .findOne({
          _id: goal.owner,
          role: 'mentee',
          $or: [
            { assignedMentor: req.user._id },
            { assignedMentor: String(req.user._id) },
            { mentor: req.user._id },
            { mentor: String(req.user._id) },
            { mentorEmail: req.user.email }
          ]
        });

      if (!student) {
        return res.status(403).json({
          message: 'This goal does not belong to one of your assigned students.'
        });
      }

      if (Object.prototype.hasOwnProperty.call(req.body, 'mentorReview')) {
        goal.mentorReview = String(
          req.body.mentorReview || ''
        ).trim().slice(0, 2000);
      }

      const decision = req.body.decision || req.body.approvalStatus;
      if (decision !== undefined) {
        if (!['approved', 'rejected', 'pending'].includes(decision)) {
          return res.status(400).json({
            message: 'Decision must be approved, rejected or pending.'
          });
        }
        goal.approvalStatus = decision;
      }

      goal.reviewedAt = new Date();

      await goal.save();

      try {
        const { createForUser } = require('../controllers/notificationController');
        const verdict = goal.approvalStatus === 'approved'
          ? 'approved'
          : goal.approvalStatus === 'rejected'
            ? 'asked for changes to'
            : 'reviewed';
        await createForUser(
          { _id: student._id, email: student.email, fullName: student.fullName, role: 'mentee' },
          req.user,
          {
            title: 'Goal reviewed by your mentor',
            message: req.user.fullName + ' ' + verdict + ' your goal "' + goal.title + '".',
            type: 'goal',
            link: '/mentee/goals',
            channels: ['inapp']
          }
        );
      } catch (notifyError) {
        console.error('Goal review notification failed:', notifyError.message);
      }

      res.json({
        goal: {
          id: String(goal._id),
          mentorReview: goal.mentorReview,
          approvalStatus: goal.approvalStatus,
          reviewedAt: goal.reviewedAt
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// DELETE: Student apna goal delete kare
router.delete('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid goal ID.'
      });
    }

    const result = await Goal.deleteOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!result.deletedCount) {
      return res.status(404).json({
        message: 'Goal not found.'
      });
    }

    res.json({
      message: 'Goal deleted.'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
