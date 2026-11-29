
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
      enum: ["mentee", "mentor", "admin"],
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
