const mongoose = require('mongoose');

const tournamentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Tournament name is required'],
    trim: true
  },
  game: {
    type: String,
    required: [true, 'Game name is required'],
    trim: true
  },
  format: {
    type: String,
    enum: ['SINGLE_ELIMINATION', 'DOUBLE_ELIMINATION', 'ROUND_ROBIN', 'GROUP_STAGE'],
    default: 'GROUP_STAGE'
  },
  maxParticipants: {
    type: Number,
    required: true,
    min: 4
  },
  participantsPerGroup: {
    type: Number,
    default: 4,
    min: 2
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['UPCOMING', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
    default: 'REGISTRATION_OPEN'
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    registeredAt: {
      type: Date,
      default: Date.now
    },
    seed: Number,
    eliminated: {
      type: Boolean,
      default: false
    }
  }],
  groups: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group'
  }],
  brackets: [{
    round: String,
    matches: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match'
    }]
  }],
  winner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Update status based on dates and participants
tournamentSchema.methods.updateStatus = function() {
  const now = new Date();
  
  // Check if tournament is full
  const isFull = this.participants.length >= this.maxParticipants;
  
  // If tournament has already started or ended
  if (this.endDate && now >= this.endDate) {
    this.status = 'COMPLETED';
    return this.status;
  }
  
  if (this.startDate && now >= this.startDate) {
    this.status = 'IN_PROGRESS';
    return this.status;
  }
  
  // Registration open by default, closed when full
  if (isFull) {
    this.status = 'REGISTRATION_CLOSED';
  } else if (this.status !== 'IN_PROGRESS' && this.status !== 'COMPLETED') {
    this.status = 'REGISTRATION_OPEN';
  }
  
  return this.status;
};

module.exports = mongoose.model('Tournament', tournamentSchema);
