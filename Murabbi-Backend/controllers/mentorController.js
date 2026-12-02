
const mongoose = require("mongoose");
const User = require("../models/User");
const Goal = require("../models/Goal");

// ========================================
// HELPER: ASSIGNED MENTEE FILTER
// ========================================

const getMenteeFilter = (mentorId) => ({
  role: "mentee",
  assignedMentor: mentorId
});

// ========================================
// HELPER: GOAL STATISTICS
// ========================================

const calculateGoalStats = (goals) => {
  const totalGoals = goals.length;

  const completedGoals = goals.filter(
    (goal) => goal.status === "done"
  ).length;

  const pendingGoals = goals.filter(
    (goal) => goal.status === "pending"
  ).length;

  const missedGoals = goals.filter(
    (goal) => goal.status === "missed"
  ).length;

  const reviewedGoals = goals.filter(
    (goal) => String(goal.mentorReview || "").trim().length > 0
  ).length;

  const pendingReviews = goals.filter(
    (goal) => String(goal.mentorReview || "").trim().length === 0
  ).length;

  const completionPercentage = totalGoals
    ? Math.round((completedGoals / totalGoals) * 100)
    : 0;

  return {
    totalGoals,
    completedGoals,
    pendingGoals,
    missedGoals,
    reviewedGoals,
    pendingReviews,
    completionPercentage
  };
};

// ========================================
// MENTOR DASHBOARD
// ========================================

const getMentorDashboard = async (req, res) => {
  try {
    const mentorId = req.user._id;

    const menteeFilter = getMenteeFilter(mentorId);

    const [
      totalMentees,
      activeMentees,
      inactiveMentees,
      recentMentees
    ] = await Promise.all([
      User.countDocuments(menteeFilter),

      User.countDocuments({
        ...menteeFilter,
        isActive: true
      }),

      User.countDocuments({
        ...menteeFilter,
        isActive: false
      }),

      User.find(menteeFilter)
        .select(
          "fullName email department semester rollNo phone avatar isActive createdAt"
        )
        .sort({ createdAt: -1 })
        .limit(5)
        .lean()
    ]);

    // Retrieve IDs of assigned mentees
    const menteeIds = await User.find(menteeFilter)
      .select("_id")
      .lean();

    const ids = menteeIds.map((mentee) => mentee._id);

    // Retrieve goals belonging only to assigned mentees
    const goals = ids.length
      ? await Goal.find({
          owner: { $in: ids }
        })
          .select("owner status mentorReview reviewedAt tasks")
          .lean()
      : [];

    const goalStatistics = calculateGoalStats(goals);

    return res.status(200).json({
      success: true,
      message: "Mentor dashboard retrieved successfully.",

      mentor: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        department: req.user.department,
        role: req.user.role
      },

      statistics: {
        totalMentees,
        activeMentees,
        inactiveMentees,
        ...goalStatistics
      },

      recentMentees
    });

  } catch (error) {
    console.error("Mentor Dashboard Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve mentor dashboard."
    });
  }
};


// ========================================
// GET ASSIGNED MENTEES
// ========================================

const getAssignedMentees = async (req, res) => {
  try {
    const mentorId = req.user._id;

    const search = String(req.query.search || "").trim();

    const page = Math.max(
      parseInt(req.query.page, 10) || 1,
      1
    );

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      100
    );

    const filter = getMenteeFilter(mentorId);

    // Search assigned mentees
    if (search) {
      // Escape special regex characters
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const searchRegex = new RegExp(safeSearch, "i");

      filter.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { rollNo: searchRegex },
        { department: searchRegex }
      ];
    }

    const [mentees, totalMentees] = await Promise.all([
      User.find(filter)
        .select(
          "fullName email department semester rollNo phone avatar isActive createdAt"
        )
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter)
    ]);

    // Fetch goals for the mentees on the current page
    const menteeIds = mentees.map((mentee) => mentee._id);

    const goals = menteeIds.length
      ? await Goal.find({
          owner: { $in: menteeIds }
        })
          .select("owner status mentorReview tasks")
          .lean()
      : [];

    // Group goals by owner
    const goalsByOwner = new Map();

    for (const goal of goals) {
      const ownerId = String(goal.owner);

      if (!goalsByOwner.has(ownerId)) {
        goalsByOwner.set(ownerId, []);
      }

      goalsByOwner.get(ownerId).push(goal);
    }

    // Attach goal statistics to each mentee
    const menteesWithProgress = mentees.map((mentee) => {
      const menteeGoals =
        goalsByOwner.get(String(mentee._id)) || [];

      return {
        ...mentee,
        goalStatistics: calculateGoalStats(menteeGoals)
      };
    });

    const totalPages = Math.ceil(totalMentees / limit);

    return res.status(200).json({
      success: true,
      message: "Assigned mentees retrieved successfully.",

      mentees: menteesWithProgress,

      pagination: {
        currentPage: page,
        totalPages,
        totalMentees,
        limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    console.error("Get Assigned Mentees Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve assigned mentees."
    });
  }
};


// ========================================
// GET INDIVIDUAL MENTEE PROFILE
// ========================================

const getMenteeById = async (req, res) => {
  try {
    const mentorId = req.user._id;
    const menteeId = req.params.id;

    // Validate mentee ID
    if (!mongoose.Types.ObjectId.isValid(menteeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mentee ID."
      });
    }

    // Retrieve only a mentee assigned to this mentor
    const mentee = await User.findOne({
      _id: menteeId,
      ...getMenteeFilter(mentorId)
    })
      .select(
        "fullName email department semester rollNo isActive isEmailVerified createdAt updatedAt"
      )
      .lean();

    if (!mentee) {
      return res.status(404).json({
        success: false,
        message: "Mentee not found or not assigned to you."
      });
    }

    // Retrieve mentee goals
    const goals = await Goal.find({
      owner: mentee._id
    })
      .sort({ createdAt: -1 })
      .lean();

    // Calculate progress for each goal
    const goalsWithProgress = goals.map((goal) => {
      const tasks = goal.tasks || [];

      const totalTasks = tasks.length;

      const completedTasks = tasks.filter(
        (task) => task.completed
      ).length;

      const taskProgress = totalTasks
        ? Math.round((completedTasks / totalTasks) * 100)
        : 0;

      return {
        ...goal,
        id: String(goal._id),
        taskStatistics: {
          totalTasks,
          completedTasks,
          taskProgress
        }
      };
    });

    const goalStatistics = calculateGoalStats(goals);

    return res.status(200).json({
      success: true,
      message: "Mentee profile retrieved successfully.",

      mentee,

      goals: goalsWithProgress,

      goalStatistics
    });

  } catch (error) {
    console.error("Get Mentee Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve mentee profile."
    });
  }
};


// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {
  getMentorDashboard,
  getAssignedMentees,
  getMenteeById
};
