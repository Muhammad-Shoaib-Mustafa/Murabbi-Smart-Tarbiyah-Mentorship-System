
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    // USER BASIC INFORMATION
    fullName: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    },

    // USER ROLE
    role: {
      type: String,
      required: true,
      enum: ["mentee", "mentor", "admin", "coordinator"],
      default: "mentee"
    },

    // ACADEMIC INFORMATION
    department: {
      type: String,
      default: ""
    },

    semester: {
      type: String,
      default: ""
    },

    rollNo: {
      type: String,
      default: ""
    },

    // MENTOR ASSIGNMENT
    assignedMentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    // ACCOUNT STATUS
    isActive: {
      type: Boolean,
      default: true
    },

    // EMAIL VERIFICATION
    isEmailVerified: {
      type: Boolean,
      default: false
    },

    emailVerificationCodeHash: {
      type: String,
      default: null,
      select: false
    },

    emailVerificationExpiresAt: {
      type: Date,
      default: null,
      select: false
    },
// PASSWORD RESET
passwordResetCodeHash: {
  type: String,
  default: null,
  select: false
},

passwordResetExpiresAt: {
  type: Date,
  default: null,
  select: false
},
    // CONTACT INFORMATION
    phone: {
      type: String,
      default: "",
      trim: true
    },

    // WHATSAPP NOTIFICATION CONSENT
    whatsappOptIn: {
      type: Boolean,
      default: false
    },

    // PROFILE DETAILS (shared by students and mentors)
    avatar: {
      type: String,
      default: "",
      maxlength: 400000
    },

    bio: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1500
    },

    gpa: {
      type: String,
      default: "",
      trim: true
    },

    // MENTOR PROFILE DETAILS
    categories: {
      type: [String],
      default: []
    },

    linkedin: { type: String, default: "", trim: true },
    github: { type: String, default: "", trim: true },
    website: { type: String, default: "", trim: true },
    officeHours: { type: String, default: "", trim: true },

    availability: {
      days: {
        type: [String],
        default: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
      },
      startTime: { type: String, default: "09:00" },
      endTime: { type: String, default: "17:00" }
    },

    // Set whenever the password changes; older session tokens stop working
    passwordChangedAt: {
      type: Date,
      default: null
    },

    // Last successful sign-in, used for login-frequency risk checks
    lastLoginAt: {
      type: Date,
      default: null
    },

    // Maximum number of mentees a mentor accepts
    capacity: {
      type: Number,
      default: 8,
      min: 1,
      max: 100
    }
  },
  {
    timestamps: true,
    collection: "users"
  }
);


// DATABASE INDEXES
userSchema.index({
  assignedMentor: 1,
  role: 1
});


// PASSWORD HASHING
userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  if (!this.isNew) {
    this.passwordChangedAt = new Date();
  }

  const salt = await bcrypt.genSalt(12);

  this.password = await bcrypt.hash(
    this.password,
    salt
  );
});


// PASSWORD COMPARISON
userSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(
    enteredPassword,
    this.password
  );
};


// EXPORT USER MODEL
const User = mongoose.model("User", userSchema);

module.exports = User;
