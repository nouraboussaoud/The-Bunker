const Tournament = require('../models/Tournament.model');
const Group = require('../models/Group.model');
const Match = require('../models/Match.model');
const User = require('../models/User.model');
const Notification = require('../models/Notification.model');
const { updateGroupLeaderboard } = require('./group.controller');
const { validateScores, canUpdateMatch, errorResponse, successResponse } = require('../utils/validation');

// @desc    Draw groups for tournament
// @route   POST /api/tournaments/:id/draw-groups
// @access  Private (Admin)
exports.drawGroups = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('participants');
    
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }
    
    if (tournament.participants.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Need at least 2 participants to draw groups'
      });
    }
    
    // Check if groups are provided from frontend
    const { groups: providedGroups } = req.body;
    
    let groups = [];
    
    if (providedGroups && Array.isArray(providedGroups)) {
      // Use groups provided by frontend
      for (const groupData of providedGroups) {
        const groupParticipants = groupData.teams.map((team) => ({
          user: team.player,
          points: 0,
          wins: 0,
          losses: 0,
          draws: 0
        }));
        
        const group = await Group.create({
          tournament: tournament._id,
          name: groupData.name,
          participants: groupParticipants
        });
        
        groups.push(group._id);
        
        // Create round-robin matches for this group
        const matches = [];
        for (let j = 0; j < groupParticipants.length; j++) {
          for (let k = j + 1; k < groupParticipants.length; k++) {
            const match = await Match.create({
              tournament: tournament._id,
              group: group._id,
              round: 'Group Stage',
              matchNumber: matches.length + 1,
              team1: { user: groupParticipants[j].user },
              team2: { user: groupParticipants[k].user },
              date: new Date(Date.now() + (matches.length + 1) * 24 * 60 * 60 * 1000)
            });
            
            matches.push(match._id);
          }
        }
        
        group.matches = matches;
        await group.save();
      }
    } else {
      // Automatic draw (original logic)
      const shuffled = [...tournament.participants].sort(() => Math.random() - 0.5);
      const participantsPerGroup = 4;
      const numGroups = Math.ceil(shuffled.length / participantsPerGroup);
      
      for (let i = 0; i < numGroups; i++) {
        const groupParticipants = shuffled
          .slice(i * participantsPerGroup, (i + 1) * participantsPerGroup)
          .map(p => ({ user: p._id || p, points: 0, wins: 0, losses: 0, draws: 0 }));
        
        const group = await Group.create({
          tournament: tournament._id,
          name: String.fromCharCode(65 + i), // A, B, C, etc.
          participants: groupParticipants
        });
        
        groups.push(group._id);
        
        const matches = [];
        for (let j = 0; j < groupParticipants.length; j++) {
          for (let k = j + 1; k < groupParticipants.length; k++) {
            const match = await Match.create({
              tournament: tournament._id,
              group: group._id,
              round: 'Group Stage',
              matchNumber: matches.length + 1,
              team1: { user: groupParticipants[j].user },
              team2: { user: groupParticipants[k].user },
              date: new Date(Date.now() + (matches.length + 1) * 24 * 60 * 60 * 1000)
            });
            
            matches.push(match._id);
          }
        }
        
        group.matches = matches;
        await group.save();
      }
    }
    
    tournament.groups = groups;
    tournament.status = 'IN_PROGRESS';
    await tournament.save();
    
    // Notify all participants
    for (const participant of tournament.participants) {
      const userId = participant._id || participant;
      await Notification.create({
        user: userId,
        type: 'TOURNAMENT_START',
        title: 'Tournoi Démarré',
        message: `${tournament.name} a démarré ! Les groupes ont été tirés.`,
        link: `/tournaments/${tournament._id}`
      });
    }
    
    const populatedTournament = await Tournament.findById(tournament._id)
      .populate({
        path: 'groups',
        populate: { path: 'participants.user', select: 'username avatar' }
      });
    
    res.status(200).json({
      success: true,
      message: 'Groups drawn successfully',
      data: populatedTournament
    });
  } catch (error) {
    console.error('Draw groups error:', error);
    res.status(500).json({
      success: false,
      message: 'Error drawing groups',
      error: error.message
    });
  }
};

// @desc    Get all matches
// @route   GET /api/matches
// @access  Public
exports.getAllMatches = async (req, res) => {
  try {
    const { tournament, status } = req.query;
    const filter = {};
    
    if (tournament) filter.tournament = tournament;
    if (status) filter.status = status;
    
    const matches = await Match.find(filter)
      .populate('player1.user player2.user', 'username avatar')
      .populate('tournament', 'name')
      .sort({ scheduledTime: 1 });
    
    res.status(200).json({
      success: true,
      count: matches.length,
      data: matches
    });
  } catch (error) {
    console.error('Get matches error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching matches',
      error: error.message
    });
  }
};

// @desc    Get single match
// @route   GET /api/matches/:id
// @access  Public
exports.getMatch = async (req, res) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('player1.user player2.user', 'username avatar stats')
      .populate('tournament', 'name game')
      .populate('group', 'name');
    
    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: match
    });
  } catch (error) {
    console.error('Get match error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching match',
      error: error.message
    });
  }
};

// @desc    Update match score
// @route   PATCH /api/matches/:id/result
// @access  Private (Admin)
exports.updateMatchScore = async (req, res) => {
  try {
    console.log('=== UPDATE MATCH SCORE REQUEST ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    console.log('Raw values:', { score1: req.body.score1, score2: req.body.score2 });
    
    let { score1, score2, reason } = req.body;
    
    console.log('After destructuring:', { score1, score2, reason });
    
    // Handle the conversion more carefully
    // If score is 0 (number), keep it as 0
    // If score is "0" (string), convert to 0
    // If score is empty string, null, or undefined, set to undefined (will fail validation)
    const convertScore = (score) => {
      if (score === 0) return 0;
      if (score === '0') return 0;
      if (score === '') return undefined;
      if (score === null || score === undefined) return undefined;
      const parsed = parseInt(score, 10);
      return isNaN(parsed) ? undefined : parsed;
    };
    
    score1 = convertScore(score1);
    score2 = convertScore(score2);
    
    console.log('After conversion:', { score1, score2 });
    
    // Validate scores
    const scoreValidation = validateScores(score1, score2);
    if (!scoreValidation.valid) {
      console.error('Score validation failed:', scoreValidation.message);
      return res.status(400).json(errorResponse(scoreValidation.message));
    }
    
    console.log('Score validation passed!');
    console.log('==================================');
    
    const match = await Match.findById(req.params.id)
      .populate('player1.user player2.user');
    
    if (!match) {
      return res.status(404).json(errorResponse('Match not found', 404));
    }
    
    // Check if match can be updated
    const updateCheck = canUpdateMatch(match);
    if (!updateCheck.canUpdate) {
      return res.status(403).json(errorResponse(updateCheck.message, 403));
    }
    
    // Save score history
    match.scoreHistory.push({
      player1Score: match.player1.score,
      player2Score: match.player2.score,
      updatedBy: req.user.id,
      updatedAt: new Date(),
      reason: reason || 'Score updated by admin'
    });
    
    // Update scores
    match.player1.score = score1;
    match.player2.score = score2;
    match.status = 'COMPLETED';
    match.completedAt = new Date();
    match.lastModifiedBy = req.user.id;
    
    match.determineWinner();
    await match.save();
    
    // Update group leaderboard if group match
    if (match.group && match.phase === 'GROUP_STAGE') {
      await updateGroupLeaderboard(match.group, match._id);
    }
    
    // Update user stats
    const updateUserStats = async (userId, won, isDraw) => {
      const user = await User.findById(userId);
      if (!user) return;
      
      user.stats.matchesPlayed = (user.stats.matchesPlayed || 0) + 1;
      if (won) {
        user.stats.matchesWon = (user.stats.matchesWon || 0) + 1;
      }
      await user.save();
    };
    
    await updateUserStats(match.player1.user._id, match.player1.isWinner, match.isDraw);
    await updateUserStats(match.player2.user._id, match.player2.isWinner, match.isDraw);
    
    // Send notifications
    await Notification.create({
      user: match.player1.user._id,
      type: 'MATCH_RESULT',
      title: 'Match Result',
      message: `Your match result: ${score1} - ${score2}`,
      link: `/matches/${match._id}`
    });
    
    await Notification.create({
      user: match.player2.user._id,
      type: 'MATCH_RESULT',
      title: 'Match Result',
      message: `Your match result: ${score2} - ${score1}`,
      link: `/matches/${match._id}`
    });
    
    // Emit socket event if available
    const io = req.app.get('io');
    if (io) {
      io.emit('match:updated', {
        matchId: match._id,
        tournamentId: match.tournament
      });
    }
    
    res.status(200).json(successResponse(match, 'Match score updated successfully'));
  } catch (error) {
    console.error('Update match score error:', error);
    res.status(500).json(errorResponse('Error updating match score: ' + error.message, 500));
  }
};

// @desc    Get group standings
// @route   GET /api/groups/:id/standings
// @access  Public
exports.getGroupStandings = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('participants.user', 'username avatar')
      .populate('tournament', 'name');
    
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }
    
    await group.calculateStandings();
    await group.save();
    
    res.status(200).json({
      success: true,
      data: {
        group: group.name,
        tournament: group.tournament,
        standings: group.standings
      }
    });
  } catch (error) {
    console.error('Get standings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching standings',
      error: error.message
    });
  }
};

// @desc    Update match score (new simplified version)
// @route   PUT /api/matches/:id/score
// @access  Private (Admin)
exports.updateScore = async (req, res) => {
  try {
    const { id } = req.params;
    // Accept both formats: score1/score2 (new) and scorePlayer1/scorePlayer2 (old)
    const { scorePlayer1, scorePlayer2, score1, score2 } = req.body;
    
    // Use whichever format was provided
    const finalScore1 = score1 !== undefined ? score1 : scorePlayer1;
    const finalScore2 = score2 !== undefined ? score2 : scorePlayer2;

    console.log('=== UPDATE SCORE REQUEST ===');
    console.log('Request body:', req.body);
    console.log('Final scores:', { finalScore1, finalScore2 });

    // Validate scores (0 is a valid score!)
    if (finalScore1 === undefined || finalScore1 === null) {
      console.log('Score 1 is undefined or null');
      return res.status(400).json({
        success: false,
        message: 'Both scores are required'
      });
    }
    
    if (finalScore2 === undefined || finalScore2 === null) {
      console.log('Score 2 is undefined or null');
      return res.status(400).json({
        success: false,
        message: 'Both scores are required'
      });
    }

    // Convert to numbers
    const numScore1 = Number(finalScore1);
    const numScore2 = Number(finalScore2);

    if (isNaN(numScore1) || isNaN(numScore2)) {
      console.log('One or both scores are NaN');
      return res.status(400).json({
        success: false,
        message: 'Scores must be valid numbers'
      });
    }

    if (numScore1 < 0 || numScore2 < 0) {
      console.log('One or both scores are negative');
      return res.status(400).json({
        success: false,
        message: 'Scores cannot be negative'
      });
    }

    console.log('Validation passed. Looking for match...');

    const match = await Match.findById(id)
      .populate('player1.user', 'username')
      .populate('player2.user', 'username');

    if (!match) {
      console.log('Match not found');
      return res.status(404).json({
        success: false,
        message: 'Match not found'
      });
    }

    console.log('Match found:', {
      id: match._id,
      currentScores: {
        player1: match.player1.score,
        player2: match.player2.score
      }
    });

    // Save score history if scores already exist
    if (match.player1.score !== null && match.player1.score !== undefined) {
      if (!match.scoreHistory) match.scoreHistory = [];
      match.scoreHistory.push({
        player1Score: match.player1.score,
        player2Score: match.player2.score,
        updatedAt: new Date(),
        updatedBy: req.user.id
      });
    }

    // Update scores in the correct structure
    match.player1.score = numScore1;
    match.player2.score = numScore2;
    match.status = 'COMPLETED';
    match.completedAt = new Date();
    
    // Determine winner
    match.determineWinner();

    await match.save();

    console.log('Score updated successfully!', {
      newScores: {
        player1: match.player1.score,
        player2: match.player2.score
      },
      winner: match.player1.isWinner ? 'player1' : (match.player2.isWinner ? 'player2' : 'draw')
    });
    console.log('===========================');

    // Update group leaderboard
    if (match.group) {
      console.log('Updating group leaderboard for group:', match.group);
      await updateGroupLeaderboard(match.group, match._id);
    }

    // Send notifications
    try {
      const player1Id = match.player1.user?._id || match.player1.user;
      const player2Id = match.player2.user?._id || match.player2.user;
      
      if (player1Id) {
        await Notification.create({
          user: player1Id,
          type: 'MATCH_RESULT',
          title: 'Résultat du Match',
          message: `Votre match: ${numScore1} - ${numScore2}`,
          link: `/tournaments/${match.tournament}`
        });
      }

      if (player2Id) {
        await Notification.create({
          user: player2Id,
          type: 'MATCH_RESULT',
          title: 'Résultat du Match',
          message: `Votre match: ${numScore1} - ${numScore2}`,
          link: `/tournaments/${match.tournament}`
        });
      }
    } catch (notifError) {
      console.error('Notification error:', notifError);
      // Continue even if notifications fail
    }

    console.log('Returning success response with updated match');
    res.status(200).json({
      success: true,
      message: 'Score updated successfully',
      data: match
    });
  } catch (error) {
    console.error('Update score error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating score: ' + error.message
    });
  }
};
