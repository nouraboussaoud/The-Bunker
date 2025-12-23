const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  tournament: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tournament',
    required: true
  },
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group'
  },
  phase: {
    type: String,
    enum: ['GROUP_STAGE', 'SEMIFINAL', 'FINAL'],
    default: 'GROUP_STAGE'
  },
  matchNumber: {
    type: Number,
    required: true
  },
  round: {
    type: Number,
    default: 1
  },
  player1: {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    score: {
      type: Number,
      default: null
    },
    isWinner: {
      type: Boolean,
      default: false
    }
  },
  player2: {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    score: {
      type: Number,
      default: null
    },
    isWinner: {
      type: Boolean,
      default: false
    }
  },
  scheduledTime: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'LOCKED'],
    default: 'PENDING'
  },
  isDraw: {
    type: Boolean,
    default: false
  },
  notes: {
    type: String,
    default: ''
  },
  completedAt: {
    type: Date
  },
  locked: {
    type: Boolean,
    default: false
  },
  scoreHistory: [{
    player1Score: Number,
    player2Score: Number,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    updatedAt: {
      type: Date,
      default: Date.now
    },
    reason: String
  }],
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Determine winner when scores are set
matchSchema.methods.determineWinner = function() {
  if (this.player1.score !== null && this.player2.score !== null) {
    if (this.player1.score > this.player2.score) {
      this.player1.isWinner = true;
      this.player2.isWinner = false;
      this.isDraw = false;
    } else if (this.player2.score > this.player1.score) {
      this.player1.isWinner = false;
      this.player2.isWinner = true;
      this.isDraw = false;
    } else {
      this.player1.isWinner = false;
      this.player2.isWinner = false;
      this.isDraw = true;
    }
  }
};

module.exports = mongoose.model('Match', matchSchema);
