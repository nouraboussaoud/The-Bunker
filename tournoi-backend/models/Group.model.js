const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  tournament: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tournament',
    required: true
  },
  groupName: {
    type: String,
    required: true
  },
  players: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  leaderboard: [{
    player: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    position: {
      type: Number,
      default: 0
    },
    MJ: { // Matches Played (Matchs Joués)
      type: Number,
      default: 0
    },
    V: { // Wins (Victoires)
      type: Number,
      default: 0
    },
    N: { // Draws (Nuls)
      type: Number,
      default: 0
    },
    D: { // Losses (Défaites)
      type: Number,
      default: 0
    },
    BP: { // Goals For (Buts Pour)
      type: Number,
      default: 0
    },
    BC: { // Goals Against (Buts Contre)
      type: Number,
      default: 0
    },
    Diff: { // Goal Difference
      type: Number,
      default: 0
    },
    PTS: { // Points (3-1-0 rule)
      type: Number,
      default: 0
    }
  }],
  matches: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match'
  }],
  currentRound: {
    type: Number,
    default: 1
  },
  totalRounds: {
    type: Number,
    default: 1
  },
  activePlayers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  winner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  status: {
    type: String,
    enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED'],
    default: 'PENDING'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Calculate leaderboard with FlashScore ranking rules
groupSchema.methods.calculateLeaderboard = async function() {
  await this.populate('leaderboard.player');
  
  const leaderboard = this.leaderboard
    .map(entry => ({
      player: entry.player,
      MJ: entry.MJ,
      V: entry.V,
      N: entry.N,
      D: entry.D,
      BP: entry.BP,
      BC: entry.BC,
      Diff: entry.Diff,
      PTS: entry.PTS
    }))
    .sort((a, b) => {
      // 1. Sort by Points
      if (b.PTS !== a.PTS) return b.PTS - a.PTS;
      // 2. Sort by Goal Difference
      if (b.Diff !== a.Diff) return b.Diff - a.Diff;
      // 3. Sort by Goals For
      if (b.BP !== a.BP) return b.BP - a.BP;
      // 4. Head-to-head would require more complex logic
      // 5. Alphabetical fallback
      if (a.player && b.player) {
        const nameA = a.player.username || a.player.email || '';
        const nameB = b.player.username || b.player.email || '';
        return nameA.localeCompare(nameB);
      }
      return 0;
    });
  
  // Assign positions
  leaderboard.forEach((entry, index) => {
    const leaderboardEntry = this.leaderboard.find(
      lb => lb.player && entry.player && lb.player._id.toString() === entry.player._id.toString()
    );
    if (leaderboardEntry) {
      leaderboardEntry.position = index + 1;
    }
  });
  
  // Set winner (first place)
  if (leaderboard.length > 0 && leaderboard[0].player) {
    this.winner = leaderboard[0].player._id;
  }
  
  return leaderboard;
};

// Initialize leaderboard for all players in group
groupSchema.methods.initializeLeaderboard = function() {
  this.leaderboard = this.players.map(playerId => ({
    player: playerId,
    position: 0,
    MJ: 0,
    V: 0,
    N: 0,
    D: 0,
    BP: 0,
    BC: 0,
    Diff: 0,
    PTS: 0
  }));
};

module.exports = mongoose.model('Group', groupSchema);
